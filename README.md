<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Cyrvane/Cyrvane-ui/main/.github/assets/logo-dark.svg">
    <img src="https://raw.githubusercontent.com/Cyrvane/Cyrvane-ui/main/.github/assets/logo.svg" alt="" width="56" height="64">
  </picture>
</p>

<h1 align="center">Cyrvane UI</h1>

<p align="start">
  <a href="https://www.npmjs.com/package/@cyrvane/ui"><img src="https://img.shields.io/npm/v/@cyrvane/ui?label=NPM%20package&logo=npm" alt="NPM package"></a>
</p>

Next-gen Angular components. Free and open source, forever.

Built on signals and Tailwind CSS. Install the whole package, or copy only the components you need into your project with the CLI. Every component is standalone, follows WCAG AA and works with the keyboard and screen readers.

**Documentation:** [ui.cyrvane.com](https://ui.cyrvane.com)

- 160 components: forms, navigation, overlays, data tables, charts (2D and 3D), media, feedback, AI chat and utilities.
- Two ways to use them: as a package that you update, or as source code that you own.
- 93 [blocks](https://ui.cyrvane.com/blocks): whole screens made with the components, from sign in to a store's admin.
- Themes made of CSS variables, with a [theme editor](https://ui.cyrvane.com/theme), a dark mode and eight style presets.
- Texts in English, Spanish and nine more languages, and right-to-left support.
- Server-side rendering and hydration.
- An MCP server and `llms.txt`, so AI assistants can read the documentation.

## Requirements

- Angular 22.2 or later.
- Tailwind CSS 4.1 or later, imported in the global stylesheet.

## Installation

### With the CLI

The CLI copies the source of each component into your project, so you can read and change it. `init` prepares Tailwind, the `@ui` path alias and the folder (by default `src/app/shared/ui`).

```bash
npx @cyrvane/ui init
```

Then add the components you need. Their dependencies (other components and shared utilities) are copied too.

```bash
npx @cyrvane/ui add button
npx @cyrvane/ui add dialog input-text
npx @cyrvane/ui add --all
```

To see every component that can be added:

```bash
npx @cyrvane/ui list
```

### With the package

If you prefer to receive updates instead of owning the code, install the package:

```bash
npm install @cyrvane/ui
```

### Styles

Import the library styles in your global stylesheet, after Tailwind:

```css
@import 'tailwindcss';
@import '@cyrvane/ui/styles.css';
```

Keep this order: the library styles extend the Tailwind theme, so they must come after it.

## Usage

Every component is standalone: import it where you use it.

```ts
import { Component } from '@angular/core';
import { CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-toolbar',
  imports: [CyrButtonComponent],
  template: `<cyr-button label="Save" icon="check" />`,
})
export class Toolbar {}
```

With the CLI, import from the `@ui` alias instead of the package:

```ts
import { CyrButtonComponent } from '@ui/button';
```

### Global options

`provideCyrvaneUi` sets the language of the components' texts, the locale, the ripple effect and other options. It is optional.

```ts
import { ApplicationConfig } from '@angular/core';
import { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideCyrvaneUi({
      texts: CYR_TEXTS_EN,
      locale: 'en-US',
      ripple: true,
    }),
  ],
};
```

## Theming

Colors, corners, spacing, shadows and fonts are CSS variables. Design a theme in the [theme editor](https://ui.cyrvane.com/theme), with a live preview and contrast checks, and paste its CSS after the import of the library styles. Or write the variables yourself:

```css
:root {
  --primary: oklch(0.55 0.2 260);
  --primary-foreground: oklch(0.98 0 0);
  --ring: oklch(0.55 0.2 260);
  --radius: 0.5rem;
  --spacing: 0.24rem;
  --font-sans: "Geist", sans-serif;
}

.dark {
  --primary: oklch(0.7 0.16 260);
  --primary-foreground: oklch(0.15 0 0);
}
```

- **The names are the standard ones** (`--primary`, `--radius`, `--spacing`, `--shadow-*`, `--font-sans`…), so a theme that uses them can be pasted as it is.
- **Charts** start with the primary color, until you set `--chart-1`.
- **Dark mode** turns on with the `dark` class on an ancestor, usually the `html` element.
- **Style presets** change the shape of every component at once: corner radius, spacing, control height and type. Add `cyr-<name>` to the `html` element; without a class, the components use `quartz`.

See the [theming guide](https://ui.cyrvane.com/guides/theming) for the full list of tokens and styles.

## AI assistants

The package includes an MCP server with the documentation of every component: inputs, outputs, examples and keyboard behavior. It only reads; it never changes files. Add it to your client's configuration:

```json
{
  "mcpServers": {
    "cyrvane-ui": {
      "command": "npx",
      "args": ["-y", "@cyrvane/ui", "mcp"]
    }
  }
}
```

It needs Node.js 22 or later and works offline once installed. The site also publishes [`llms.txt`](https://ui.cyrvane.com/llms.txt) and [`llms-full.txt`](https://ui.cyrvane.com/llms-full.txt).

## Compatibility

| Cyrvane UI | Angular | Tailwind CSS |
| ---------- | ------- | ------------ |
| 0.6.x      | 22.2+   | 4.1+         |
| 0.5.x      | 22.2+   | 4.1+         |

The library is in **0.x**: the API may still change between minor versions.

## Repository

This is a pnpm workspace:

| Folder          | Contents                                                |
| --------------- | ------------------------------------------------------- |
| `packages/ui`   | The library, its CLI and the MCP server.                |
| `apps/landing`  | The documentation site, a static build of Angular.      |

```bash
pnpm install
pnpm dev            # documentation site on http://localhost:4200
pnpm build:ui       # build the library
pnpm build:landing  # build and prerender the site
pnpm test:landing   # unit tests
pnpm test:e2e       # end-to-end tests
```

Node.js 22 or later and pnpm 10 are required. The list of fonts of the theme editor needs a key: copy `.env.example` to `.env` and write it there. Everything else works without it.

## Changelog

Changes are listed in [CHANGELOG.md](CHANGELOG.md) and in the GitHub releases. While the version is 0.x, a minor version may include breaking changes; pin the minor version (for example `~0.6.0`) to update safely.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the setup, the checks and how to open a pull request.

## Security

To report a vulnerability, follow the [security policy](SECURITY.md). Do not open a public issue.

## License

[MIT](LICENSE) © Cyrvane
