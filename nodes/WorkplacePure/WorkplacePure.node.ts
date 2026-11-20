import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const CREDENTIALS = 'workplacePureOAuth2Api';

async function apiBase(context: IExecuteFunctions): Promise<string> {
	const credentials = await context.getCredentials(CREDENTIALS);
	const host = String(credentials.host ?? '').replace(/\/+$/, '');

	if (!host) {
		throw new NodeOperationError(
			context.getNode(),
			'The Workplace Pure URL is missing from the credentials',
		);
	}

	return `${host}/api/3.0`;
}

export class WorkplacePure implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Workplace Pure',
		name: 'workplacePure',
		icon: { light: 'file:workplacePure.svg', dark: 'file:workplacePure.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["operation"]}}',
		description: 'Work with the files and users behind a Workplace Pure job',
		defaults: {
			name: 'Workplace Pure',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: CREDENTIALS,
				required: true,
				displayOptions: {
					show: {
						operation: ['getUser', 'listConnectors'],
					},
				},
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				default: 'downloadFile',
				options: [
					{
						name: 'Download File',
						value: 'downloadFile',
						description: 'Fetch one of the files a job produced',
						action: 'Download a file',
					},
					{
						name: 'Get User',
						value: 'getUser',
						description: 'Look up the user who triggered the job',
						action: 'Get a user',
					},
					{
						name: 'List Connectors',
						value: 'listConnectors',
						description: 'List the active Workplace Pure connectors of this organisation',
						action: 'List connectors',
					},
				],
			},
			{
				displayName: 'File URL',
				name: 'fileUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'https://workplace.example.com/api/3.0/webhook-files/…/download?hash=…',
				description: 'A URL from the trigger\'s "attachments" list',
				displayOptions: {
					show: {
						operation: ['downloadFile'],
					},
				},
			},
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: '',
				description: 'Name to give the downloaded file. Defaults to the name in the URL.',
				displayOptions: {
					show: {
						operation: ['downloadFile'],
					},
				},
			},
			{
				displayName: 'Put Output File in Field',
				name: 'binaryProperty',
				type: 'string',
				default: 'data',
				required: true,
				hint: 'The name of the output binary field to put the file in',
				displayOptions: {
					show: {
						operation: ['downloadFile'],
					},
				},
			},
			{
				displayName: 'User ID',
				name: 'userId',
				type: 'string',
				default: '',
				required: true,
				description: 'The user to look up, as delivered by a connector variable with source "User: ID"',
				displayOptions: {
					show: {
						operation: ['getUser'],
					},
				},
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			const operation = this.getNodeParameter('operation', itemIndex) as string;

			try {
				if (operation === 'downloadFile') {
					const fileUrl = this.getNodeParameter('fileUrl', itemIndex) as string;
					const fileName = this.getNodeParameter('fileName', itemIndex, '') as string;
					const binaryProperty = this.getNodeParameter('binaryProperty', itemIndex) as string;

					// Unauthenticated on purpose: the URL's one-time hash is rejected
					// when a bearer token is sent alongside it.
					const file = (await this.helpers.httpRequest({
						method: 'GET',
						url: fileUrl,
						encoding: 'arraybuffer',
						returnFullResponse: true,
					})) as { body: Buffer; headers: IDataObject };

					const nameFromUrl = decodeURIComponent(
						new URL(fileUrl).pathname.split('/').filter(Boolean).pop() ?? 'file',
					);

					returnData.push({
						json: { fileName: fileName || nameFromUrl },
						binary: {
							[binaryProperty]: await this.helpers.prepareBinaryData(
								Buffer.from(file.body),
								fileName || nameFromUrl,
								String(file.headers['content-type'] ?? '') || undefined,
							),
						},
						pairedItem: { item: itemIndex },
					});

					continue;
				}

				const base = await apiBase(this);

				let url: string;
				if (operation === 'getUser') {
					url = `${base}/users/${encodeURIComponent(this.getNodeParameter('userId', itemIndex) as string)}`;
				} else if (operation === 'listConnectors') {
					// limit=100 is the API maximum (default 30).
					url = `${base}/webhook-connectors?type=n8n&isActive=true&limit=100`;
				} else {
					throw new NodeOperationError(this.getNode(), `Unknown operation "${operation}"`, {
						itemIndex,
					});
				}

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					CREDENTIALS,
					{ method: 'GET', url, json: true },
				)) as IDataObject | IDataObject[];

				for (const entry of Array.isArray(response) ? response : [response]) {
					returnData.push({ json: entry, pairedItem: { item: itemIndex } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: itemIndex },
					});
					continue;
				}

				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
			}
		}

		return [returnData];
	}
}
