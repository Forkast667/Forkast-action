# Starter Wave issues

Maintainers: copy these into GitHub issues, most valuable first. Every pull request
must say `Closes #<issue>`. Test command for all of them:

```sh
npm ci && npm run lint && npm run typecheck && npm test
```

## 1. Cache replay bundles between runs (Medium, 150)

**Context.** Each run downloads the same ledgers again.
**Scope.** An opt-in `cache` input that records a bundle and restores it with `actions/cache`
for a fixed ledger range.
**Hints.** `action.yml`, `scripts/run.mjs` (`--record`, `--source=file`). Never cache for `last-N`.
**Done when.** Argument building is tested and a second run in CI uses the cache.

## 2. Pass the data lake source through (Medium, 150)

**Context.** The CLI supports `--source datalake` but the action does not.
**Scope.** A `datalake-url` input, passed as `FORKAST_DATALAKE_URL`, not as a flag.
**Hints.** `replayArgs` in `scripts/lib.mjs`.
**Done when.** Tests check the URL never appears in the arguments.

## 3. Verify release provenance (Medium, 150)

**Context.** The checksum is downloaded from the same release as the binary.
**Scope.** Attest release binaries in Forkast-cli and verify the attestation here.
**Hints.** `scripts/install.mjs`, `gh attestation verify`.
**Done when.** A tampered archive is rejected in a test.

## 4. Compare against the base branch's report (High, 200)

**Context.** A pull request that upgrades a settings override should show what it changed.
**Scope.** Download the latest base branch artifact and add a delta section to the comment.
**Hints.** GitHub artifacts API; handle the first run with no baseline.
**Done when.** Delta rendering is unit tested with two fixture reports.

## 5. Example workflow with a scheduled run and README badge (Trivial, 100)

**Context.** Protocol upgrades happen without a pull request.
**Scope.** `examples/scheduled.yml` that opens the job summary weekly, plus a badge snippet.
**Hints.** `examples/`.
**Done when.** The workflow passes `actionlint` and is linked from the README.
