# @alemo/n8n-nodes-workplace-pure

This is an n8n community node. It lets you use [Workplace Pure](https://workplacepure.com)
in your n8n workflows.

Workplace Pure is Konica Minolta's cloud platform for scanning, printing and
document workflows. A job run from an MFP panel or from the web app can hand its
output to an automation instead of a storage target — that hand-off is what these
nodes receive.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)

## Installation

**From the n8n UI**: follow the
[installation guide](https://docs.n8n.io/integrations/community-nodes/installation/)
and enter `@alemo/n8n-nodes-workplace-pure` as the package name.

This package is not verified by n8n yet. n8n Cloud installs only verified
packages, and since n8n 3 a self-hosted instance does too: it installs and loads
unverified packages only with `N8N_UNVERIFIED_PACKAGES_ENABLED=true` (the default
is `false`). If you would rather not change that setting, install from the
prebuilt files instead.

**Self-hosted, from the prebuilt files**: no npm and no internet access needed,
and `N8N_UNVERIFIED_PACKAGES_ENABLED` does not apply — it covers packages installed
from npm, not custom extensions. The prebuilt files are the `node/` folder of the
connector package that you download in Workplace Pure with **Download connector
package** on the connector's page (`workplace-pure-n8n.zip`): a handful of compiled
`.js` files and their icons, without runtime dependencies. Copy them into your
instance's custom-extensions folder and restart:

```bash
# from the unpacked connector package, into the n8n data volume
docker exec n8n mkdir -p /home/node/.n8n/custom/n8n-nodes-workplace-pure
docker cp node/. n8n:/home/node/.n8n/custom/n8n-nodes-workplace-pure/
docker restart n8n
```

Any folder works if you point `N8N_CUSTOM_EXTENSIONS` at it (separate several paths
with `;`), for example a read-only mount that survives recreating the container.
n8n picks up nodes and credentials anywhere below those folders — the nesting does
not matter — but only at startup, so the restart is required.

> One caveat with this route: nodes loaded from a custom folder are named
> `CUSTOM.workplacePure…` instead of `@alemo/n8n-nodes-workplace-pure.workplacePure…`.
> Workflows built this way therefore cannot be exported to an instance that
> installed the package from the UI, and vice versa. Pick one route per instance
> and keep it.

## Operations

**Workplace Pure Trigger** starts the workflow when a job produces files. You pick
the connector from a list; publishing the workflow registers it with Workplace
Pure and unpublishing it removes the registration again, so no deliveries are left
pointing at a workflow that no longer answers.

**Workplace Pure** acts on what the trigger delivered:

| Operation | What it does |
|---|---|
| Download File | Fetches one of the files a job produced |
| Get User | Looks up the user who triggered the job |
| List Connectors | Lists the active connectors available to you |

## Credentials

Both nodes share one credential, **Workplace Pure OAuth2 API**. It needs three
values:

| Field | Where it comes from |
|---|---|
| Workplace Pure URL | Your instance, e.g. `https://workplace.example.com` |
| Client ID | The connector's *Subscriptions* tab in Workplace Pure |
| Client Secret | The same tab |

Save, then **Connect** and sign in to Workplace Pure. Everything else — the
authorization and token URLs and the scopes — is derived from the URL you entered.

Your n8n has to be reachable from the internet in both directions: Workplace Pure
calls your webhook URL, and these nodes call the Workplace Pure API.

### Self-hosted n8n

Workplace Pure only delivers to hosts it knows, and n8n Cloud is known already.
For a self-hosted instance, register it once:

1. While creating the credential, copy the **OAuth Redirect URL** n8n shows you —
   `https://<your-n8n>/rest/oauth2-credential/callback`.
2. In Workplace Pure, add it under the OAuth redirect URIs on the connector's
   *Subscriptions* tab.

That single step both enables the sign-in and authorises deliveries to your
instance. Without it, publishing a workflow fails with *"The callback URL host is
not an allowed endpoint for this connector type."*

## Compatibility

Tested against n8n 3.4.2 and 2.28, self-hosted. Older releases may work but are
not tested.

## Usage

Add **Workplace Pure Trigger**, select your credential, pick the **Connector**,
and publish the workflow. The connector's *Subscriptions* tab then lists it.

The connector also has to be **assigned** to whoever runs the jobs — its
*Assignments* tab, by user or by group. An unassigned connector accepts the
registration and then rejects every job with *"User does not have access to
webhook connector"*, which reads like a permission problem rather than a missing
assignment.

### Working with the files

Deliveries carry **links**, not bytes:

```json
{
  "attachments": [
    { "name": "scan.pdf", "url": "https://…/webhook-files/<id>/download?hash=…" }
  ]
}
```

Use *Download File* with the `url` of an attachment; the bytes arrive in a binary
property. For several files, split `attachments` into one item each first (n8n's
**Split Out** node), then download.

To act on all of a job's files together, add n8n's **Aggregate** node after the
download (*All Item Data*, with *Include Binaries* switched on). It hands back a
single item whose binaries are `data`, `data_1`, `data_2`, …, so your next step runs
once per job instead of once per file. The example workflow in the connector's setup
package is wired that way.

The link carries its own credential in its `hash` parameter, so *Download File*
sends no authorization of its own. The link is short-lived — download it in the
same run rather than storing it for later.

`attachments` is the only key Workplace Pure adds itself. **Everything else in the
body is yours**: it is the connector's *body template*, with `{{placeholder}}`
markers filled in per job. Add a variable on the connector's *Variables* tab,
reference it in the template, and it arrives at the top level of the trigger's
output — `{{ $json.yourField }}`, reachable from any later node as
`{{ $('Workplace Pure Trigger').item.json.yourField }}`. Numbers and booleans in
the template stay numbers and booleans. *View sample payload* in Workplace Pure
shows the exact shape.

## Resources

* [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
* [Workplace Pure](https://workplacepure.com)

## Licence

[MIT](LICENSE.md)
