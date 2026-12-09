# Forkast Action

**Documentation:** <https://joseph-6.gitbook.io/forkast-documentation/>

Replay your Soroban contract's recent traffic in CI, comment the diff on the pull request, and fail
the job when a call would break or get much dearer.

## Why it matters for Stellar

Protocol upgrades and settings votes can change what your contract costs and does. This action
checks your real traffic against them on every pull request. It is read-only and needs no keys.

> **Status:** no tag or CLI release exists yet. Until `Forkast667/Forkast-cli` publishes `v0.1.0`,
> build the CLI in your job and pass `cli-path`.

## Quick start

```yaml
permissions:
  contents: read
  pull-requests: write
jobs:
  replay:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: Forkast667/Forkast-action@v1
        with:
          contracts: ${{ vars.CONTRACT_IDS }}
          ledgers: last-1000
          rpc-url: ${{ secrets.STELLAR_RPC_URL }}
          fail-on: "fee:+25%,new-failure,no-replay"
```

A complete file is in [examples/pull-request.yml](examples/pull-request.yml).

## Inputs

| Input | Default | Meaning |
|---|---|---|
| `contracts` | required | Contract IDs, comma or newline separated |
| `ledgers` | `last-1000` | `last-N` or `FIRST-LAST` |
| `rpc-url` | | Stellar RPC endpoint |
| `source` | `rpc` | `rpc` or `file` |
| `file` | | Bundle for `source: file` |
| `target` | `next` | `next` or a protocol number |
| `settings-override` | | JSON file with proposed network settings |
| `fail-on` | | [Rules](https://github.com/Forkast667/Forkast-cli#--fail-on) that fail the job |
| `max-txs` | `5000` | Selection limit |
| `comment` | `true` | Post or update one pull request comment |
| `comment-id` | `default` | Separates comments from several steps |
| `artifact-name` | `forkast-report` | Must be unique per step in a workflow |
| `version` | `v0.1.0` | CLI release to download (checksum verified) |
| `cli-path` | | Use a local binary instead |
| `github-token` | `github.token` | Used only for the comment |

## Outputs

| Output | Meaning |
|---|---|
| `replayed` | Calls that passed the control check |
| `changed` | Calls that differ under the target |
| `failures` | Calls that newly fail |
| `max-fee-delta` | Largest per-call fee change in percent |
| `report-path` | JSON report on the runner |

The report also goes to the job summary and an artifact. It is uploaded and commented even when a
rule fails the job.

## Compatibility and limits

- Release archives: Linux x64, macOS x64 and arm64, Windows x64. Needs Node 20 or later on the runner.
- Protocols 29 and 30. See [engine limitations](https://github.com/Forkast667/Forkast-engine#limitations).
- RPC servers keep a limited history; a large `last-N` can exceed it.
- Pull requests from forks get a read-only token and no secrets: the comment is skipped with a
  warning, and an RPC secret is unavailable. Do not switch to `pull_request_target` to get around it.

## Security

The RPC URL is passed through the environment, never the command line. Inputs reach scripts only as
environment variables. See [SECURITY.md](SECURITY.md).

## Contributing and license

[CONTRIBUTING.md](CONTRIBUTING.md), [docs/wave-issues.md](docs/wave-issues.md). Apache-2.0.

## Maintainers

| GitHub |
| --- |
| [precious1joe](https://github.com/precious1joe) |

## Contributors

[![Contributors](https://contrib.rocks/image?repo=Forkast667/Forkast-action)](https://github.com/Forkast667/Forkast-action/graphs/contributors)
