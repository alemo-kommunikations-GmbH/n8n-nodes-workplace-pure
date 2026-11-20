import type {
	IDataObject,
	IHookFunctions,
	ILoadOptionsFunctions,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const CREDENTIALS = 'workplacePureOAuth2Api';

async function apiBase(
	context: IHookFunctions | ILoadOptionsFunctions | IWebhookFunctions,
): Promise<string> {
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

async function apiRaw(
	context: IHookFunctions | ILoadOptionsFunctions,
	method: 'GET' | 'POST' | 'DELETE',
	path: string,
	body?: IDataObject,
): Promise<{ body: IDataObject; headers: IDataObject }> {
	const url = path.startsWith('http') ? path : `${await apiBase(context)}${path}`;

	try {
		return (await context.helpers.httpRequestWithAuthentication.call(context, CREDENTIALS, {
			method,
			url,
			body,
			json: true,
			returnFullResponse: true,
		})) as { body: IDataObject; headers: IDataObject };
	} catch (error) {
		const apiError = new NodeApiError(context.getNode(), error as JsonObject);

		// For a refusal n8n shows only the status text; the sentence the user can act on
		// is `reason` (`error` holds just a code such as "invalid"). Assigned rather than
		// passed as the `message` option: the helper already threw a NodeApiError, which
		// the constructor returns as is, ignoring its options.
		const reason = (apiError.context.data as IDataObject | undefined)?.reason;
		if (typeof reason === 'string' && reason !== '') {
			apiError.message = reason;
		}

		throw apiError;
	}
}

async function api(
	context: IHookFunctions | ILoadOptionsFunctions,
	method: 'GET' | 'POST' | 'DELETE',
	path: string,
	body?: IDataObject,
): Promise<IDataObject> {
	return (await apiRaw(context, method, path, body)).body;
}

// No `usableAsTool`: an agent cannot invoke a trigger and the type accepts only `true`.
// eslint-disable-next-line @n8n/community-nodes/node-usable-as-tool
export class WorkplacePureTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Workplace Pure Trigger',
		name: 'workplacePureTrigger',
		icon: { light: 'file:workplacePure.svg', dark: 'file:workplacePure.dark.svg' },
		group: ['trigger'],
		version: [1],
		subtitle: '="Job output"',
		description: 'Starts the workflow when a Workplace Pure job produces files',
		defaults: {
			name: 'Workplace Pure Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: CREDENTIALS,
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Connector Name or ID',
				name: 'connector',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getConnectors',
				},
				default: '',
				required: true,
				description:
					'The Workplace Pure connector whose job output starts this workflow. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
		],
	};

	methods = {
		loadOptions: {
			async getConnectors(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				// limit=100 is the API maximum (default 30).
				const connectors = (await api(
					this,
					'GET',
					'/webhook-connectors?type=n8n&isActive=true&limit=100',
				)) as unknown;

				if (!Array.isArray(connectors)) {
					return [];
				}

				return connectors.map((connector: IDataObject) => ({
					name: String(connector.name ?? connector.id),
					value: String(connector.id),
				}));
			},
		},
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const connector = this.getNodeParameter('connector') as string;
				const webhookUrl = this.getNodeWebhookUrl('default');

				const response = await api(this, 'GET', `/webhook-connectors/${connector}`);
				const subscriptions = (response.subscriptionList ?? []) as IDataObject[];

				const existing = subscriptions.find((subscription) => subscription.callbackUrl === webhookUrl);
				if (!existing) {
					return false;
				}

				this.getWorkflowStaticData('node').subscriptionId = existing.id;

				return true;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const connector = this.getNodeParameter('connector') as string;
				const webhookUrl = this.getNodeWebhookUrl('default');

				const response = await apiRaw(
					this,
					'POST',
					`/webhook-connectors/${connector}/subscriptions`,
					{ callbackUrl: webhookUrl },
				);

				if (!response.body.id) {
					throw new NodeOperationError(
						this.getNode(),
						'Workplace Pure did not return a subscription id, so deliveries would not arrive',
					);
				}

				const staticData = this.getWorkflowStaticData('node');
				staticData.subscriptionId = response.body.id;

				// Keep `Location` verbatim: only the server knows the public API
				// prefix its deployment sits behind.
				const location = response.headers.location;
				if (typeof location === 'string' && location !== '') {
					staticData.unsubscribeUrl = location;
				}

				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node');
				const unsubscribeUrl = staticData.unsubscribeUrl as string | undefined;
				const subscriptionId = staticData.subscriptionId as string | undefined;

				if (!unsubscribeUrl && !subscriptionId) {
					return true;
				}

				const connector = this.getNodeParameter('connector') as string;
				await api(
					this,
					'DELETE',
					unsubscribeUrl ?? `/webhook-connectors/${connector}/subscriptions/${subscriptionId}`,
				);

				delete staticData.subscriptionId;
				delete staticData.unsubscribeUrl;

				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		return {
			workflowData: [this.helpers.returnJsonArray(this.getBodyData() as IDataObject)],
		};
	}
}
