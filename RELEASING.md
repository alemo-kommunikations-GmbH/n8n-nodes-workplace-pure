# Releasing

This repository is a mirror: the node is developed in a private repository and copied
here with every change. Changes are made there, not here.

## How a release happens

1. A change bumps `version` in `package.json` and adds a `## <version>` section to
   `CHANGELOG.md`.
2. When it reaches `main`, `ci.yml` lints and builds, and `publish.yml` publishes every
   version that npm does not have yet, with npm provenance. npm accepts it only from
   that workflow through trusted publishing; there is no npm token. The publish job
   waits for a maintainer to approve it, then tags the version and creates a GitHub
   release whose notes are that version's `CHANGELOG.md` section. Without that section
   the release stops before publishing.
3. A failed check, build or release on `main` opens an issue (`report-failures.yml`).

A change that does not bump the version publishes nothing.

Do not run `npm run release` or `n8n-node release` yourself. Outside GitHub Actions they
run release-it, which commits, tags and pushes from wherever it runs.
