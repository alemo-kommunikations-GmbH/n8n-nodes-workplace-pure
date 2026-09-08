# Changelog

## 0.1.1

- **Workplace Pure Trigger**: the connector list no longer coerces the connector
  id to a number. Connector ids are UUIDs, so every entry collapsed to `NaN` and
  the dropdown could not be used.

## 0.1.0

Initial release.

- **Workplace Pure Trigger**: starts a workflow when a Workplace Pure job produces
  files. Publishing the workflow registers it with the connector; unpublishing
  removes the registration again.
- **Workplace Pure**: download a file a job produced, look up the user who
  triggered it, or list the available connectors.
- **Workplace Pure OAuth2 API** credential: instance URL plus client ID and
  secret; the authorization and token URLs are derived from the URL.
