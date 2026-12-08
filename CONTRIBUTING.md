# Contributing

Issues for Stellar Wave contributors are listed in [docs/wave-issues.md](docs/wave-issues.md).
Comment on an issue before starting, and put `Closes #<issue>` in the pull request.

## Setup and checks (CI runs the same)

Node 20 or later.

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

Use Conventional Commits. The action runs the scripts directly with no runtime
dependencies, so keep it that way. Pass action inputs to scripts through `env`,
never by interpolating them into `run:` blocks.
