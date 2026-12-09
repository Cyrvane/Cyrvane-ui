# Contributing to Cyrvane UI

Thanks for helping. This guide explains how to set up the project, how to propose a change and what a pull request needs before it can be merged.

To report a vulnerability, do not open an issue: follow the [security policy](SECURITY.md).

## Before you start

- For a bug, open an issue with the steps to reproduce it, unless the fix is small and obvious.
- For a new component or a change to the API, open an issue first and wait for a reply. It avoids work that may not be merged.
- Issues labeled `good first issue` are a good place to start.

## Setup

Requirements: Node.js 22 or later and pnpm 10.

```bash
git clone https://github.com/Cyrvane/Cyrvane-ui.git
cd Cyrvane-ui
pnpm install
pnpm dev
```

The documentation site opens at `http://localhost:4201` and uses the components from `packages/ui/src` directly, so changes appear as you save.

| Folder          | Contents                                 |
| --------------- | ---------------------------------------- |
| `packages/ui`   | The library, its CLI and the MCP server. |
| `apps/landing`  | The documentation site.                  |

## Making a change

1. Fork the repository and create a branch from `main` with a short name, for example `fix/select-keyboard` or `feat/rating-half-stars`.
2. Make the change. Keep each pull request to one topic.
3. Add or update tests, and the documentation when the change is visible to users.
4. Run the checks listed below.
5. Open the pull request against `main` and fill in the template.

### Components

- Follow the conventions of the existing components: standalone, `input()` and `output()`, signals, the `cyr-` prefix and Tailwind classes.
- Every component must pass AXE checks and meet WCAG AA: keyboard support, visible focus, color contrast and ARIA attributes.
- Texts shown to users come from the library's text set, in English and Spanish.
- A new component also needs its entry in `packages/ui/src/registry.json`, its page and examples in the documentation site, and its texts in `apps/landing/src/i18n` (`en.json` and `es.json`). The site loads them split by `pnpm --filter cyrvane-ui-landing i18n`, which `start` and `build` run.
- [Adding a component](docs/contributing/new-component.md) walks through every file to touch, step by step. AI coding assistants find it through [AGENTS.md](AGENTS.md).

### Dependencies

Do not add new runtime dependencies without discussing it in an issue first. The library aims to work with Angular and Tailwind CSS only.

## Checks

Run them before opening the pull request; CI runs them again.

```bash
pnpm build:ui
pnpm --filter @cyrvane/ui test:mcp
pnpm test:landing
pnpm build:landing
pnpm test:e2e
```

The end-to-end tests need the documentation site running at `http://localhost:4201` (`pnpm dev`).

## Commits

Use short messages in English, in the imperative, with a type prefix:

```
feat(select): add virtual scroll
fix(tooltip): sanitize HTML content
docs: explain the versioning policy
```

Common types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.

## Pull requests

- Describe what changes and why, and link the related issue (`Closes #123`).
- Add screenshots or a short recording for visual changes.
- Mark breaking changes clearly and explain how to migrate.
- Add a line to the `Unreleased` section of [CHANGELOG.md](CHANGELOG.md) when the change affects users.
- A maintainer reviews every pull request. Pull requests are merged with squash, so the title becomes the commit message: write it with the commit format above.

## License

By contributing, you agree that your contribution is published under the [project license](LICENSE).
