import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

export class WorkplacePureOAuth2Api implements ICredentialType {
	name = 'workplacePureOAuth2Api';

	icon: Icon = { light: 'file:workplacePure.svg', dark: 'file:workplacePure.dark.svg' };

	extends = ['oAuth2Api'];

	displayName = 'Workplace Pure OAuth2 API';

	documentationUrl = 'https://github.com/alemo/n8n-nodes-workplace-pure';

	properties: INodeProperties[] = [
		{
			displayName: 'Workplace Pure URL',
			name: 'host',
			type: 'string',
			default: '',
			placeholder: 'https://workplace.example.com',
			required: true,
			description:
				'Base URL of your Workplace Pure instance, without a trailing slash. It must be reachable from this n8n instance.',
		},
		{
			displayName: 'Grant Type',
			name: 'grantType',
			type: 'hidden',
			default: 'authorizationCode',
		},
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: '={{$self["host"]}}/oauth2/authorize',
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: '={{$self["host"]}}/oauth2/token',
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: 'webhook_connector.read webhook_connector.write',
		},
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
		{
			// Header auth makes the token endpoint answer 400; credentials must go in the body.
			displayName: 'Authentication',
			name: 'authentication',
			type: 'hidden',
			default: 'body',
		},
	];
}
