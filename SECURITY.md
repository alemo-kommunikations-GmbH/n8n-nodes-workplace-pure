# Security policy

## Supported versions

Security fixes go into a new version of `@alemo/n8n-nodes-workplace-pure` on npm. Only
the latest version is supported; update to it before reporting.

## Reporting a vulnerability

Please do not open a public issue. Report it privately through GitHub instead:
[Report a vulnerability](https://github.com/alemo-kommunikations-GmbH/n8n-nodes-workplace-pure/security/advisories/new)
(the repository's **Security** tab, then **Report a vulnerability**).

Include the affected version, the steps to reproduce and what an attacker gains. We
confirm the report, keep you informed while we work on a fix and agree on the disclosure
with you.

A vulnerability in Workplace Pure itself rather than in this node can be reported the
same way; we pass it on.

## How releases are protected

Every version is published by this repository's `publish.yml`, with npm provenance; see
[RELEASING.md](RELEASING.md) for how a release happens. 0.1.1, the first version on npm,
went out through that workflow with an npm token, since revoked, because npm registers
trusted publishing only for a package that already exists. Every later version uses
trusted publishing.

Run `npm audit signatures` in the project that installs the package to check its
signatures and provenance attestation; the provenance shown on the npm package page
names this repository and `publish.yml`.
