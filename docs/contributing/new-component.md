# Adding a component

A step-by-step guide to adding a component to Cyrvane UI, written for people and for AI coding assistants alike. Follow it in order: each step names the exact files to touch, so you do not need to read other components to find out where things go. Use an existing component (for example `image`) only as a reference for style.

In the examples below, the new component is `video`: slug `video`, selector `cyr-video`, class `CyrVideoComponent`.

## 0. Before writing code

- **One responsibility.** If the component overlaps an existing one, extend that one instead.
- **No new runtime dependencies.** The library works with Angular and Tailwind CSS only (see [CONTRIBUTING.md](../../CONTRIBUTING.md#dependencies)). Prefer platform APIs (native `<dialog>`, `<video>`, `IntersectionObserver`, ...).
- **Do not name third-party libraries, products or services** in code, comments, docs or examples. The only exceptions are the approved ones: Lucide (icons), PDF.js (the PDF viewer engine) and the official MCP SDK (the MCP server).
- **Icons come from Lucide.** Use it first, everywhere; see the icon notes in steps 1 and 3.2.
- **Agree on the public API first** (inputs, outputs, slots, keyboard behavior) when the component is not trivial. It is far cheaper to change before the docs exist.

## 1. The component (`packages/ui/src/<slug>/`)

Create the folder with:

| File | Content |
| --- | --- |
| `<slug>.component.ts` | The component. Add `<slug>.models.ts` only if it exports public types. |
| `public-api.ts` | `export { CyrVideoComponent } from './video.component';` plus any public types. |

Then add `export * from './<slug>/public-api';` to [`packages/ui/src/public-api.ts`](../../packages/ui/src/public-api.ts), next to related components.

### Conventions

- **Angular:** standalone (do not write `standalone: true`), default `OnPush` (do not write it), `input()` / `output()` / `model()` functions, `computed()` and `linkedSignal()` for derived state, `inject()` instead of constructor parameters. Host bindings go in the `host` object, never `@HostBinding` / `@HostListener`. Native control flow (`@if`, `@for`, `@switch`).
- **Naming:** selector `cyr-<slug>`, class `Cyr<Name>Component` (directives: `[cyr<Name>]` and `Cyr<Name>Directive`).
- **Inputs:** boolean inputs use `{ transform: booleanAttribute }` so `<cyr-x preview />` works; numeric ones use `numberAttribute`. Accept a `class` input and merge it with `cn()` from `../utils/cn`, so consumers can extend the styles.
- **SSR safe:** no `window` / `document` at construction time. Use `afterNextRender`, `DestroyRef` and `inject(DOCUMENT)`.
- **Styles:** Tailwind utility classes with the theme tokens only (`bg-background`, `text-muted-foreground`, `border-border`, `ring-ring`, ...), never raw colors. Use the scale-aware utilities for spacing and text inside controls: `p-ui-*`, `gap-ui-*`, `text-ui-*`, `h-ui-control-md`, so the style presets can resize them. Animations get `motion-reduce:` fallbacks.
- **Icons:** Lucide is the icon set of the project. The library has no runtime dependency on it, so components draw their icons with `<cyr-builtin-icon icon="..." sizeClass="size-4" />` (`../icon/builtin-icon.component`), a small built-in set based on Lucide. The available names are in [`icon.models.ts`](../../packages/ui/src/icon/icon.models.ts). If none fits, add one there, taking the shape of the matching Lucide icon (24 × 24, `stroke-width="2"`, round caps and joins); draw your own only when Lucide has nothing similar.
- **Overlays:** reuse the helpers in `../overlay` (`cyrPlaceOverlay`, `CyrOverlayRef`, `cyrHideWithAnchor`) instead of positioning panels by hand.
- **IDs:** use a module-level counter (`let nextId = 0;` ... `cyr-video-${nextId++}`), never `Math.random`.
- **JSDoc:** one short comment on the class and on each non-obvious input. These comments are copied into users' projects by the CLI.

### Texts shown to users

Components never hard-code visible text or accessible labels. In [`packages/ui/src/utils/i18n.ts`](../../packages/ui/src/utils/i18n.ts):

1. Add a group to the `CyrTexts` interface, for example `video: { play: string; pause: string; ... }`.
2. Add the Spanish values to `CYR_TEXTS_ES` and the English values to `CYR_TEXTS_EN`, in the same position.
3. In the component: `protected readonly texts = inject(CyrI18n).texts;` and use `texts().video.play` in the template. Use `cyrFormat(template, ...args)` for `{0}` placeholders.

Reuse `texts().common.*` (close, loading, previous, next, ...) before adding new keys.

### Accessibility (required)

Every component must pass the AXE checks and meet WCAG 2.2 AA:

- Full keyboard support with a visible focus ring (`focus-visible:ring-2 focus-visible:ring-ring`).
- Correct roles, names and states (`aria-*`), with labels coming from the texts above.
- At least 4.5:1 contrast for text and 3:1 for UI parts, in light and dark themes.
- Live updates announced with `aria-live` when they matter.
- Respect `prefers-reduced-motion`.

## 2. The registry (`packages/ui/src/registry.json`)

Add an entry, in alphabetical order. The CLI (`cyrvane-ui add <slug>`) and the MCP server read it.

```json
"video": {
  "description": "One sentence, in English, that says what it is for.",
  "dependencies": ["icon"]
}
```

`dependencies` lists the other folders of `packages/ui/src` that the component imports (`icon`, `overlay`, `slider`, ...). `utils` is always included and is not listed.

## 3. The documentation page (`apps/landing`)

### 3.1 Catalog file

Create `apps/landing/src/app/docs/catalog/<slug>.ts` exporting `DOC: ComponentDoc` (types in [`catalog/types.ts`](../../apps/landing/src/app/docs/catalog/types.ts)):

- `slug`, `name`, `category` (`form`, `button`, `navigation`, `layout`, `overlay`, `data`, `charts`, `display`, `media`, `feedback`, `ai` or `utility`), `selector`, `importStatement`, `usageHtml`.
- `api`: one entry per input, with `type` and `defaultValue` matching the code exactly.
- `emitters`, `templates`, `interfaces`, `methods`: when they apply.
- `examples`: each with an `id`, `usageHtml` (the exact template of its demo) and an optional `usageTs`. Leave `usageTs` out when the generated class is enough; give a partial body (fields and methods) or a full file when the demo needs state.
- `accessibility`: `screenReaderKey` and the `keyboard` table.

Every `*Key` points to a translation (step 3.3). Use the `components.<slug>.` prefix.

Then regenerate the two generated lists (never edit them by hand):

```bash
node apps/landing/src/app/docs/catalog/build-index.mjs
```

This rewrites `component-index.ts` (navigation, search and lazy loading) and `component-catalog.ts` (the full list used by scripts and tests). The home page and the catalog count components from this index.

### 3.2 Live examples

Each example `id` needs a live demo whose template is identical to its `usageHtml`.

- Write small demo components (one per example) plus a switcher component, in the `*-demo.component.ts` file of the closest family under `apps/landing/src/app/docs/` (for example `medium-demo.component.ts` for media). Follow the pattern already in that file:

  ```ts
  @Component({
    selector: 'app-video-demo',
    imports: [VideoBasicDemo, VideoCaptionsDemo],
    host: { class: 'block w-full' },
    template: `
      @switch (example()) {
        @case ('captions') { <app-video-captions-demo /> }
        @default { <app-video-basic-demo /> }
      }
    `,
  })
  export class VideoDemoComponent {
    readonly example = input('preview');
  }
  ```

- In [`component-demo.component.ts`](../../apps/landing/src/app/docs/component-demo.component.ts), import the switcher, add it to `imports`, and add a deferred case with the standard placeholder:

  ```html
  @case ('video') {
    @defer (on viewport; prefetch on idle; hydrate on viewport) {
      <app-video-demo [example]="example()" />
    } @placeholder {
      <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
    }
  }
  ```

  Components with a heavy runtime are imported from their own entry, `@cyrvane/ui/<slug>/public-api`, so they stay out of the main bundle.

- Icons in the docs site (demos, pages, blocks) always come from `@lucide/angular`: `<svg lucideZap></svg>` or `<svg [lucideIcon]="icon"></svg>`. Never paste SVG paths by hand or add a custom icon component.
- Demo data and text are in English. Assets go in `apps/landing/public/` (`images/`, `files/`, ...) and must be made for the project or be free to redistribute. Never hotlink third-party media.
- A small demo that should be centered goes in the list at the end of [`apps/landing/src/styles.css`](../../apps/landing/src/styles.css) (`app-image-basic-demo`, ...).

### 3.3 Translations

Add `components.<slug>` to both [`apps/landing/src/i18n/en.json`](../../apps/landing/src/i18n/en.json) and [`es.json`](../../apps/landing/src/i18n/es.json), with the same keys:

```json
"video": {
  "name": "Video",
  "description": "...",
  "api": { "src": "..." },
  "emitters": { "...": "..." },
  "examples": { "basic": { "title": "...", "description": "..." } },
  "accessibility": { "screenReader": "...", "space": "..." }
}
```

- English first; the Spanish is neutral and formal (`usted`). The `docs-language` test rejects regional forms such as `vos` / `podés`, and accented characters in the English file.
- Short, plain sentences. Describe what something does for the user, not how it is built.
- The site loads these files split per component. `pnpm dev` and the build do it for you; while serving, run `pnpm --filter cyrvane-ui-landing i18n` after editing them.

### 3.4 Thumbnail (optional)

The catalog cards draw a small schematic per component. By default a slug gets the generic drawing. To give it its own, add an `@case ('<kind>')` SVG to [`component-thumb.component.ts`](../../apps/landing/src/app/shared/component-thumb/component-thumb.component.ts), add `<kind>` to `ThumbKind`, and map the slug in `BY_SLUG` in [`component-thumb.ts`](../../apps/landing/src/app/shared/component-thumb/component-thumb.ts) if the kind name differs from the slug.

### 3.5 Preview pictures

The cards of the component index and the docs menu show a picture of the first example, in light and dark mode. With the dev server running, once the examples are final:

```bash
pnpm --filter cyrvane-ui-landing components:previews <slug>
```

This writes `apps/landing/public/images/components/<slug>-light.jpg` and `-dark.jpg`; commit them with the component. The script opens the first control that opens something (a menu, a listbox) so overlays show in their picture. When that control is not the component itself, such as the view menu of the calendar, add the slug to `ACTIONS` in [`component-previews.mjs`](../../apps/landing/scripts/component-previews.mjs) with `'none'`. Open both pictures before committing. `pnpm test:e2e` fails while a component has no pictures. A dev server started before the pictures existed shows them only after a restart.

## 4. Generated docs for AI assistants

```bash
pnpm --filter @cyrvane/ui docs:export
```

This regenerates `packages/ui/mcp/docs.json` (served by the MCP server) and `apps/landing/public/llms.txt` / `llms-full.txt` from the catalog and translations. Commit the two `llms` files with the component; `mcp/docs.json` is ignored by git and rebuilt by `pnpm build:ui`.

## 5. Project files

- [`CHANGELOG.md`](../../CHANGELOG.md): one line under `## [Unreleased]` → `### Added`.
- [`README.md`](../../README.md): update the component count in the feature list.

## 6. Check it

1. `pnpm dev` and open `http://localhost:4201/components/<slug>`. Go through every example with the keyboard only, in light and dark themes, at a narrow width and with right-to-left text (`dir="rtl"`) when the layout depends on direction.
2. Run the checks in [CONTRIBUTING.md](../../CONTRIBUTING.md#checks). `pnpm test:e2e` audits every example of every catalog page with AXE in light and dark themes, so a new page is covered automatically.

## Checklist

- [ ] `packages/ui/src/<slug>/` with the component and `public-api.ts`
- [ ] Export in `packages/ui/src/public-api.ts`
- [ ] Texts in `CyrTexts`, `CYR_TEXTS_ES` and `CYR_TEXTS_EN`
- [ ] Entry in `packages/ui/src/registry.json`
- [ ] `apps/landing/src/app/docs/catalog/<slug>.ts`, then `build-index.mjs`
- [ ] Demos, plus the `@case` in `component-demo.component.ts`
- [ ] `components.<slug>` in `en.json` and `es.json`
- [ ] Thumbnail (optional)
- [ ] Preview pictures in light and dark mode, opened and checked
- [ ] `pnpm --filter @cyrvane/ui docs:export`
- [ ] `CHANGELOG.md` and the count in `README.md`
- [ ] Keyboard, themes and AXE checks pass
