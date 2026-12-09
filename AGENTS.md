# Cyrvane UI: notes for AI coding assistants

Angular component library styled with Tailwind CSS, in a pnpm monorepo.

## Layout

- `packages/ui`: the library (`@cyrvane/ui`). Components in `src/<slug>/`, the CLI and MCP server in `bin/`, blocks in `blocks/`.
- `apps/landing`: the documentation site. Component docs in `src/app/docs/catalog/`, live examples in `src/app/docs/*-demo.component.ts`, translations in `src/i18n/`.

## Tasks

- **Adding a component:** follow [docs/contributing/new-component.md](docs/contributing/new-component.md). It lists every file to touch, in order, so you do not need to read other components first.
- **Everything else:** read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, checks and commit conventions.

## Rules

- Angular: standalone components, signals, `input()` / `output()` / `model()`, `host` object instead of `@HostBinding` / `@HostListener`, native control flow.
- Accessibility is required: AXE clean and WCAG AA, with keyboard support and visible focus, in light and dark themes.
- Visible text comes from the library's texts (`packages/ui/src/utils/i18n.ts`) and the site's translations, in English and Spanish. Docs are written in English first; the Spanish is neutral and formal (`usted`).
- No new runtime dependencies. Do not name third-party libraries, products or services in code, docs or examples, except the approved ones: Lucide (icons), PDF.js (PDF viewer engine) and the official MCP SDK (MCP server).
- Icons come from Lucide, first and everywhere. In the docs site, use `@lucide/angular` (`<svg lucideZap></svg>`). Library components use `<cyr-builtin-icon>`, a built-in set based on Lucide; new built-in icons take the shape of the matching Lucide icon.
- Generated files are not edited by hand: `component-index.ts`, `component-catalog.ts`, `public/i18n/`, `mcp/docs.json`, `llms.txt` and `llms-full.txt`. Regenerate them with the scripts named in the guide.

## Commands

```bash
pnpm dev                                    # docs site at http://localhost:4201
pnpm build:ui                               # build the library
pnpm --filter @cyrvane/ui docs:export       # regenerate MCP docs and llms files
pnpm test:landing                           # unit tests
pnpm test:e2e                               # end-to-end and AXE checks (needs pnpm dev)
```
