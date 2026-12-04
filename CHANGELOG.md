# Changelog

## 0.1.2

- **Package**: published from GitHub Actions through npm trusted publishing. No npm
  token can publish this package any more. The nodes are unchanged from 0.1.1.

## 0.1.1

- **Package**: the first version on npm, published as
  `@alemo/n8n-nodes-workplace-pure`. Installed from the n8n UI, its nodes are
  `@alemo/n8n-nodes-workplace-pure.workplacePure` and
  `@alemo/n8n-nodes-workplace-pure.workplacePureTrigger`.
- **Compatibility**: tested against n8n 3.4.2 and 2.28. n8n 3 installs packages
  that n8n has not verified only with `N8N_UNVERIFIED_PACKAGES_ENABLED=true`; see
  the README for the alternative.
- **Workplace Pure Trigger**: the connector list no longer coerces the connector
  id to a number. Connector ids are UUIDs, so every entry collapsed to `NaN` and
  the dropdown could not be used.
- **Workplace Pure Trigger**: when Workplace Pure refuses the registration, the
  error now names the reason — for example that the callback host is not allowed
  or that the connector already has the maximum of 20 registrations — instead of
  only "Bad request - please check your parameters".
- **Workplace Pure Trigger**: the connector list offers only active connectors. A
  deactivated connector delivers nothing, yet it was listed without any hint.
- **Workplace Pure**: **List Connectors** returns only active connectors.

## 0.1.0

Initial release.

- **Workplace Pure Trigger**: starts a workflow when a Workplace Pure job produces
  files. Publishing the workflow registers it with the connector; unpublishing
  removes the registration again.
- **Workplace Pure**: download a file a job produced, look up the user who
  triggered it, or list the available connectors.
- **Workplace Pure OAuth2 API** credential: instance URL plus client ID and
  secret; the authorization and token URLs are derived from the URL.
