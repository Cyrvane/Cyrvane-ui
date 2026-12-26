/**
 * Content of the guides. Each section has an id (also its anchor) and a list of blocks. Texts are
 * i18n keys relative to `guides.<slug>.<section>.`; in them, `code` and [label](/route) are rendered inline.
 */
export type GuideBlock =
  | { readonly kind: 'text'; readonly key: string }
  | { readonly kind: 'note'; readonly key: string }
  | { readonly kind: 'list'; readonly keys: readonly string[] }
  /** Subheading inside a section, for example one per version in the changelog. */
  | { readonly kind: 'heading'; readonly key: string; readonly id: string }
  | { readonly kind: 'code'; readonly code: string; readonly language: string }
  /** First column is shown as code; the second is an i18n key. */
  | { readonly kind: 'table'; readonly head: readonly [string, string]; readonly rows: readonly (readonly [string, string])[] };

export interface GuideSection {
  readonly id: string;
  readonly blocks: readonly GuideBlock[];
}

const text = (key: string): GuideBlock => ({ kind: 'text', key });
const note = (key: string): GuideBlock => ({ kind: 'note', key });
const list = (...keys: string[]): GuideBlock => ({ kind: 'list', keys });
const heading = (key: string, id: string): GuideBlock => ({ kind: 'heading', key, id });
const code = (language: string, source: string): GuideBlock => ({ kind: 'code', language, code: source });
const table = (head: [string, string], rows: [string, string][]): GuideBlock => ({ kind: 'table', head, rows });

const installation: readonly GuideSection[] = [
  { id: 'requirements', blocks: [text('body'), list('angular', 'tailwind')] },
  {
    id: 'cli',
    blocks: [
      text('body'),
      code('bash', 'npx @cyrvane/ui init'),
      text('add'),
      code('bash', 'npx @cyrvane/ui add button\nnpx @cyrvane/ui add dialog input-text\nnpx @cyrvane/ui add --all'),
      text('list'),
      code('bash', 'npx @cyrvane/ui list'),
    ],
  },
  {
    id: 'package',
    blocks: [
      text('body'),
      code('bash', 'npm install @cyrvane/ui'),
      code('bash', 'pnpm add @cyrvane/ui'),
      code('bash', 'yarn add @cyrvane/ui'),
    ],
  },
  { id: 'styles', blocks: [text('body'), code('css', "@import 'tailwindcss';\n@import '@cyrvane/ui/styles.css';"), note('order')] },
  {
    id: 'usage',
    blocks: [
      text('body'),
      code(
        'ts',
        "import { Component } from '@angular/core';\nimport { CyrButtonComponent } from '@cyrvane/ui';\n\n@Component({\n  selector: 'app-toolbar',\n  imports: [CyrButtonComponent],\n  template: `<cyr-button label=\"Save\" icon=\"check\" />`,\n})\nexport class Toolbar {}",
      ),
      text('cli'),
      code('ts', "import { CyrButtonComponent } from '@ui/button';"),
    ],
  },
  { id: 'next', blocks: [list('configuration', 'theming', 'icons', 'assistants')] },
];

const configuration: readonly GuideSection[] = [
  {
    id: 'provider',
    blocks: [
      text('body'),
      code(
        'ts',
        "import { ApplicationConfig } from '@angular/core';\nimport { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';\n\nexport const appConfig: ApplicationConfig = {\n  providers: [\n    provideCyrvaneUi({\n      texts: CYR_TEXTS_EN,\n      locale: 'en-US',\n      ripple: true,\n      scrollToInvalid: { offset: 64 },\n    }),\n  ],\n};",
      ),
      note('optional'),
    ],
  },
  {
    id: 'options',
    blocks: [
      table(['option', 'description'], [
        ['texts', 'texts'],
        ['locale', 'locale'],
        ['ripple', 'ripple'],
        ['scrollToInvalid', 'scrollToInvalid'],
        ['size', 'size'],
      ]),
    ],
  },
  {
    id: 'texts',
    blocks: [
      text('body'),
      code('ts', "// Everything in English:\nprovideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en-US' });\n\n// Only some texts, on top of the defaults:\nprovideCyrvaneUi({ texts: { table: { empty: 'No orders yet' } } });"),
      text('runtime'),
      code(
        'ts',
        "import { Component, inject } from '@angular/core';\nimport { CYR_TEXTS_EN, CyrI18n } from '@cyrvane/ui';\n\n@Component({ selector: 'app-language-switch', template: '' })\nexport class LanguageSwitch {\n  private readonly ui = inject(CyrI18n);\n\n  useEnglish(): void {\n    this.ui.use(CYR_TEXTS_EN, 'en-US');\n  }\n\n  useSpanish(): void {\n    this.ui.use({}, 'es-AR');\n  }\n}",
      ),
    ],
  },
  {
    id: 'ripple',
    blocks: [
      text('body'),
      code('ts', 'provideCyrvaneUi({\n  // Buttons and the items of lists and menus:\n  ripple: true,\n  // Or one group only:\n  // ripple: { buttons: true, items: false },\n});'),
      text('custom'),
      code('html', '<a class="relative rounded-md px-3 py-2" data-cyr-ripple="item" href="/orders">Orders</a>'),
      note('directive'),
    ],
  },
  {
    id: 'size',
    blocks: [
      text('body'),
      code('ts', "provideCyrvaneUi({ size: 'sm' });"),
      text('own'),
      code('html', '<cyr-button label="Save" />\n<!-- Keeps its own size whatever the global one: -->\n<cyr-button label="Save" size="lg" />'),
      text('runtime'),
      code('ts', "inject(CyrConfig).configure({ size: 'lg' });"),
    ],
  },
  {
    id: 'scroll-to-invalid',
    blocks: [
      text('body'),
      code('ts', "provideCyrvaneUi({\n  scrollToInvalid: true,\n  // Or with options:\n  // scrollToInvalid: { behavior: 'smooth', block: 'center', offset: 64, focus: true },\n});"),
      table(['option', 'description'], [
        ['behavior', 'behavior'],
        ['block', 'block'],
        ['offset', 'offset'],
        ['focus', 'focus'],
      ]),
      text('manual'),
      code(
        'ts',
        "import { Component, ElementRef, inject } from '@angular/core';\nimport { CyrInvalidScroller } from '@cyrvane/ui';\n\n@Component({ selector: 'app-checkout', templateUrl: './checkout.html' })\nexport class Checkout {\n  private readonly scroller = inject(CyrInvalidScroller);\n  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);\n\n  next(): void {\n    this.form.markAllAsTouched();\n    if (this.form.invalid) {\n      this.scroller.scrollToFirstInvalid(this.host.nativeElement);\n    }\n  }\n}",
      ),
    ],
  },
  {
    id: 'runtime',
    blocks: [
      text('body'),
      code('ts', "import { inject } from '@angular/core';\nimport { CyrConfig } from '@cyrvane/ui';\n\nconst config = inject(CyrConfig);\nconfig.configure({ ripple: false });\nconfig.ripple(); // { buttons: false, items: false }"),
      note('partial'),
    ],
  },
];

const theming: readonly GuideSection[] = [
  { id: 'editor', blocks: [text('body')] },
  {
    id: 'tokens',
    blocks: [
      text('body'),
      table(['token', 'description'], [
        ['--background / --foreground', 'background'],
        ['--card / --card-foreground', 'card'],
        ['--popover / --popover-foreground', 'popover'],
        ['--primary / --primary-foreground', 'primary'],
        ['--secondary / --secondary-foreground', 'secondary'],
        ['--muted / --muted-foreground', 'muted'],
        ['--accent / --accent-foreground', 'accent'],
        ['--destructive / --destructive-solid / --destructive-foreground', 'destructive'],
        ['--border / --input / --ring', 'lines'],
        ['--chart-1 … --chart-8', 'chart'],
        ['--sidebar-*', 'sidebar'],
      ]),
    ],
  },
  {
    id: 'colors',
    blocks: [
      text('body'),
      code(
        'css',
        "@import 'tailwindcss';\n@import '@cyrvane/ui/styles.css';\n\n:root {\n  --primary: oklch(0.55 0.2 260);\n  --primary-foreground: oklch(0.98 0 0);\n  --ring: oklch(0.55 0.2 260);\n}\n\n.dark {\n  --primary: oklch(0.7 0.16 260);\n  --primary-foreground: oklch(0.15 0 0);\n}",
      ),
      note('contrast'),
    ],
  },
  {
    id: 'dark',
    blocks: [
      text('body'),
      code('ts', "toggleDark(): void {\n  document.documentElement.classList.toggle('dark');\n}"),
      text('scope'),
      code('html', '<section class="dark rounded-lg bg-background p-6 text-foreground">\n  <cyr-button label="Deploy" />\n</section>'),
    ],
  },
  {
    id: 'styles',
    blocks: [
      text('body'),
      table(['style', 'description'], [
        ['quartz', 'quartz'],
        ['steel', 'steel'],
        ['clay', 'clay'],
        ['basalt', 'basalt'],
        ['carbon', 'carbon'],
        ['pearl', 'pearl'],
        ['concrete', 'concrete'],
        ['linen', 'linen'],
      ]),
      code('html', '<html class="cyr-steel">'),
      text('picker'),
      code('ts', "import { cyrStyles, type CyrStyle } from '@cyrvane/ui';\n\nsetStyle(style: CyrStyle): void {\n  const root = document.documentElement;\n  root.classList.remove(...cyrStyles.map((name) => `cyr-${name}`));\n  root.classList.add(`cyr-${style}`);\n}"),
    ],
  },
  {
    id: 'shape',
    blocks: [
      text('body'),
      table(['token', 'description'], [
        ['--radius', 'radius'],
        ['--spacing', 'spacing'],
        ['--ui-space-1 … --ui-space-6', 'space'],
        ['--ui-control-sm / -md / -lg', 'control'],
        ['--ui-font', 'font'],
        ['--ui-text / --ui-text-xs', 'text'],
        ['--ui-weight', 'weight'],
        ['--ui-tracking', 'tracking'],
        ['--shadow-2xs … --shadow-2xl', 'shadow'],
      ]),
      text('custom'),
      code('css', '.cyr-compact {\n  --radius: 0.25rem;\n  --ui-space-2: 0.25rem;\n  --ui-space-3: 0.5rem;\n  --ui-control-md: 2rem;\n  --ui-text: 0.8125rem;\n}'),
    ],
  },
  {
    id: 'utilities',
    blocks: [
      text('body'),
      code('html', '<div class="rounded-lg border border-border bg-card p-ui-4 text-card-foreground">\n  <p class="font-theme text-ui text-muted-foreground">Invoices are sent on the 1st.</p>\n  <button class="h-ui-control-md rounded-md bg-primary px-ui-4 text-primary-foreground">Pay now</button>\n</div>'),
      text('override'),
      code('html', '<cyr-button label="Archive" class="w-full rounded-full" />'),
    ],
  },
];

const customIcons: readonly GuideSection[] = [
  { id: 'ways', blocks: [text('body'), list('builtin', 'font', 'template')] },
  {
    id: 'builtin',
    blocks: [
      text('body'),
      code('html', '<cyr-button icon="check" label="Save" />\n<cyr-input-text icon="search" label="Search" />'),
      text('names'),
      code(
        'text',
        'check  times  plus  minus  search  refresh  undo  trash  chevron-down  chevron-up  chevron-left  chevron-right\nchevrons-left  chevrons-right  chevrons-up  chevrons-down  spinner  calendar  clock  eye  eye-off  maximize\nminimize  star  star-off  play  pause  stop  warning  info  danger  question  map  compass  map-pin  home  user\ndownload  external-link  folder  file  file-code  pencil  copy  lock  panel-left  menu  settings  circle\ncircle-dot  circle-check  globe  arrow-up  arrow-up-right  terminal  flask  list-todo  list-checks  route\nlayers  paperclip  thumbs-up  thumbs-down  bot  book-open  history  bookmark  bell',
      ),
      note('aliases'),
    ],
  },
  {
    id: 'font',
    blocks: [
      text('body'),
      code('css', "@import 'tailwindcss';\n@import 'lucide-static/font/lucide.css';\n@import '@cyrvane/ui/styles.css';"),
      code('html', '<!-- Renders <i class="icon-rocket"> -->\n<cyr-button icon="rocket" label="Launch" />\n\n<!-- Classes with a space are used as they are -->\n<cyr-button icon="icon icon-rocket" label="Launch" />'),
      note('precedence'),
    ],
  },
  {
    id: 'template',
    blocks: [
      text('body'),
      code(
        'html',
        '<cyr-button label="Share">\n  <ng-template #icon>\n    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">\n      <circle cx="18" cy="5" r="3" />\n      <circle cx="6" cy="12" r="3" />\n      <circle cx="18" cy="19" r="3" />\n      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />\n    </svg>\n  </ng-template>\n</cyr-button>',
      ),
      text('reuse'),
    ],
  },
  {
    id: 'accessibility',
    blocks: [text('body'), code('html', '<cyr-button icon="trash" ariaLabel="Delete invoice" />'), note('color')],
  },
];

const llmsTxt: readonly GuideSection[] = [
  {
    id: 'files',
    blocks: [
      text('body'),
      table(['file', 'description'], [
        ['/llms.txt', 'index'],
        ['/llms-full.txt', 'full'],
      ]),
    ],
  },
  { id: 'usage', blocks: [text('body'), list('url', 'project', 'prompt')] },
  { id: 'sync', blocks: [text('body'), code('bash', 'pnpm --filter @cyrvane/ui docs:export'), note('mcp')] },
];

const accessibility: readonly GuideSection[] = [
  { id: 'approach', blocks: [text('body'), list('native', 'keyboard', 'focus', 'announce', 'motion')] },
  {
    id: 'names',
    blocks: [
      text('body'),
      code('html', '<cyr-input-text label="Email" type="email" />\n<cyr-button icon="trash" ariaLabel="Delete invoice" />\n<cyr-select [options]="countries" ariaLabel="Country" />'),
      note('visible'),
    ],
  },
  { id: 'keyboard', blocks: [text('body'), list('tab', 'arrows', 'escape', 'typeahead'), note('pages')] },
  {
    id: 'focus',
    blocks: [
      text('body'),
      code('html', '<section cyrFocusTrap aria-label="Filters">\n  <cyr-input-text label="Search" cyrAutoFocus />\n  <cyr-button label="Apply" />\n</section>'),
      note('ring'),
    ],
  },
  { id: 'announcements', blocks: [text('body'), note('texts')] },
  { id: 'contrast', blocks: [text('body'), note('custom')] },
  { id: 'testing', blocks: [text('body'), list('auto', 'manual', 'reader')] },
];

const animations: readonly GuideSection[] = [
  { id: 'overview', blocks: [text('body'), list('overlays', 'feedback', 'drawers', 'ripple')] },
  { id: 'reduced', blocks: [text('body'), note('test')] },
  {
    id: 'speed',
    blocks: [
      text('body'),
      table(['variable', 'description'], [
        ['--ui-overlay-duration', 'overlay'],
        ['--ui-overlay-easing', 'easing'],
        ['--ui-ripple-duration', 'ripple'],
      ]),
      code('css', ':root {\n  --ui-overlay-duration: 180ms;\n  --ui-ripple-duration: 450ms;\n}'),
    ],
  },
  {
    id: 'per-component',
    blocks: [
      text('body'),
      code('html', '<cyr-select\n  [options]="cities"\n  label="City"\n  [motionOptions]="{ duration: \'200ms\', easing: \'ease-out\' }"\n/>\n\n<cyr-confirm-dialog [motionOptions]="{ disabled: true }" />'),
      table(['option', 'description'], [
        ['disabled', 'disabled'],
        ['duration', 'duration'],
        ['easing', 'easing'],
      ]),
    ],
  },
  {
    id: 'own',
    blocks: [
      text('body'),
      code('html', '@if (open()) {\n  <div class="fixed inset-0 bg-black/40" animate.enter="cyr-fade-enter" animate.leave="cyr-fade-leave"></div>\n}'),
    ],
  },
];

const rtl: readonly GuideSection[] = [
  { id: 'enable', blocks: [text('body'), code('html', '<html dir="rtl" lang="ar">'), text('scope'), code('html', '<section dir="rtl" lang="he">\n  <cyr-input-text label="שם" />\n</section>')] },
  { id: 'how', blocks: [text('body'), list('logical', 'keys', 'mirror', 'drawer')] },
  { id: 'yours', blocks: [text('body'), code('html', '<div class="flex items-center gap-2 ps-4 text-start">\n  <svg class="size-4 rtl:-scale-x-100" aria-hidden="true"><!-- arrow --></svg>\n  Next step\n</div>')] },
  { id: 'status', blocks: [text('body'), note('report')] },
];

const ssr: readonly GuideSection[] = [
  { id: 'support', blocks: [text('body'), list('render', 'browser', 'hydrate')] },
  {
    id: 'setup',
    blocks: [
      text('body'),
      code('ts', "import { ApplicationConfig } from '@angular/core';\nimport { provideClientHydration } from '@angular/platform-browser';\nimport { provideCyrvaneUi } from '@cyrvane/ui';\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideClientHydration(), provideCyrvaneUi({ locale: 'en-US' })],\n};"),
    ],
  },
  { id: 'browser-only', blocks: [text('body'), list('canvas', 'measure', 'storage'), note('placeholder')] },
  { id: 'yours', blocks: [text('body'), code('ts', "import { Component, afterNextRender, signal } from '@angular/core';\n\n@Component({ selector: 'app-greeting', template: `{{ name() }}` })\nexport class Greeting {\n  readonly name = signal('');\n\n  constructor() {\n    // Runs only in the browser, after hydration.\n    afterNextRender(() => this.name.set(localStorage.getItem('name') ?? ''));\n  }\n}"), note('mismatch')] },
];

const i18n: readonly GuideSection[] = [
  { id: 'what', blocks: [text('body'), list('labels', 'announcements', 'validation', 'formats')] },
  {
    id: 'language',
    blocks: [
      text('body'),
      code('ts', "import { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';\n\nprovideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en-GB' });"),
    ],
  },
  {
    id: 'locales',
    blocks: [
      text('body'),
      code('ts', "import { provideCyrvaneUi } from '@cyrvane/ui';\nimport { CYR_TEXTS_DE } from '@cyrvane/ui/locales/de';\n\nprovideCyrvaneUi({ texts: CYR_TEXTS_DE, locale: 'de-DE' });"),
      table(['entry', 'language'], [
        ['@cyrvane/ui/locales/de', 'de'],
        ['@cyrvane/ui/locales/fr', 'fr'],
        ['@cyrvane/ui/locales/it', 'it'],
        ['@cyrvane/ui/locales/pt-br', 'ptBr'],
        ['@cyrvane/ui/locales/es-es', 'esEs'],
        ['@cyrvane/ui/locales/ru', 'ru'],
        ['@cyrvane/ui/locales/tr', 'tr'],
        ['@cyrvane/ui/locales/zh-cn', 'zhCn'],
        ['@cyrvane/ui/locales/ar', 'ar'],
      ]),
      text('lazy'),
      code('ts', "const ui = inject(CyrI18n);\nconst { CYR_TEXTS_FR } = await import('@cyrvane/ui/locales/fr');\nui.use(CYR_TEXTS_FR, 'fr-FR');"),
    ],
  },
  {
    id: 'override',
    blocks: [
      text('body'),
      code('ts', "provideCyrvaneUi({\n  texts: {\n    ...CYR_TEXTS_EN,\n    table: { ...CYR_TEXTS_EN.table, empty: 'No invoices this month' },\n    validation: { ...CYR_TEXTS_EN.validation, required: 'Please fill in this field.' },\n  },\n  locale: 'en-US',\n});"),
      note('placeholders'),
    ],
  },
  {
    id: 'new',
    blocks: [
      text('body'),
      code('ts', "import { type CyrTexts, CYR_TEXTS_EN } from '@cyrvane/ui';\n\nexport const CYR_TEXTS_NL: CyrTexts = {\n  ...CYR_TEXTS_EN,\n  common: { ...CYR_TEXTS_EN.common /* , translated texts */ },\n  // ...one entry per group\n};"),
      note('typed'),
    ],
  },
  {
    id: 'runtime',
    blocks: [
      text('body'),
      code('ts', "import { inject } from '@angular/core';\nimport { CYR_TEXTS_EN, CyrI18n } from '@cyrvane/ui';\n\nconst ui = inject(CyrI18n);\nui.use(CYR_TEXTS_EN, 'en-US');\nui.texts().table.empty; // current texts, as a signal"),
      note('app'),
    ],
  },
  { id: 'locale', blocks: [text('body'), note('direction')] },
];

const forms: readonly GuideSection[] = [
  { id: 'apis', blocks: [text('body'), list('signal', 'reactive', 'model')] },
  {
    id: 'reactive',
    blocks: [
      text('body'),
      code('ts', "import { Component } from '@angular/core';\nimport { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';\nimport { CyrButtonComponent, CyrInputTextComponent } from '@cyrvane/ui';\n\n@Component({\n  selector: 'app-sign-up',\n  imports: [ReactiveFormsModule, CyrInputTextComponent, CyrButtonComponent],\n  template: `\n    <form [formGroup]=\"form\" (ngSubmit)=\"save()\" class=\"flex flex-col gap-3\">\n      <cyr-input-text label=\"Name\" formControlName=\"name\" />\n      <cyr-input-text label=\"Email\" type=\"email\" formControlName=\"email\" />\n      <cyr-button type=\"submit\" label=\"Create account\" />\n    </form>\n  `,\n})\nexport class SignUp {\n  readonly form = new FormGroup({\n    name: new FormControl('', Validators.required),\n    email: new FormControl('', [Validators.required, Validators.email]),\n  });\n\n  save(): void {\n    this.form.markAllAsTouched();\n  }\n}"),
    ],
  },
  { id: 'states', blocks: [text('body'), list('required', 'invalid', 'message', 'help')] },
  {
    id: 'messages',
    blocks: [
      text('body'),
      table(['error', 'description'], [
        ['required', 'required'],
        ['minlength / maxlength', 'length'],
        ['min / max', 'range'],
        ['email', 'email'],
        ['pattern', 'pattern'],
        ['other', 'other'],
      ]),
      text('custom'),
      code('ts', "import { AbstractControl, ValidationErrors } from '@angular/forms';\n\nexport function noSpaces(control: AbstractControl): ValidationErrors | null {\n  return /\\s/.test(control.value ?? '') ? { noSpaces: 'Use a username without spaces.' } : null;\n}"),
      text('fixed'),
      code('html', '<cyr-input-text label="Coupon" formControlName="coupon" invalidText="This coupon has expired." helpText="Codes have 8 characters." />'),
    ],
  },
  { id: 'submit', blocks: [text('body'), code('ts', 'provideCyrvaneUi({ scrollToInvalid: { offset: 72 } });'), note('more')] },
];

const testing: readonly GuideSection[] = [
  {
    id: 'setup',
    blocks: [
      text('body'),
      code(
        'ts',
        "await TestBed.configureTestingModule({\n  imports: [ProfileFormComponent],\n  providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],\n}).compileComponents();",
      ),
      note('texts'),
    ],
  },
  {
    id: 'query',
    blocks: [
      text('body'),
      code(
        'ts',
        "const root: HTMLElement = fixture.nativeElement;\nconst email = root.querySelector<HTMLInputElement>('input[type=\"email\"]')!;\nconst save = [...root.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Save')!;",
      ),
      text('avoid'),
    ],
  },
  {
    id: 'interact',
    blocks: [
      text('body'),
      code(
        'ts',
        "email.value = 'ana@example.com';\nemail.dispatchEvent(new Event('input'));\nsave.click();\nawait fixture.whenStable();\n\nexpect(component.saved()).toBe(true);",
      ),
      list('stable', 'keys', 'popups'),
    ],
  },
  { id: 'motion', blocks: [text('body'), code('html', '<cyr-select [options]="cities" [motionOptions]="{ disabled: true }" />'), text('ripple'), code('ts', 'provideCyrvaneUi({ ripple: false });')] },
  { id: 'e2e', blocks: [text('body'), list('flows', 'a11y', 'visual')] },
];

const performance: readonly GuideSection[] = [
  { id: 'bundle', blocks: [text('body'), list('standalone', 'copy', 'heavy')] },
  {
    id: 'defer',
    blocks: [
      text('body'),
      code('html', '@defer (on viewport) {\n  <cyr-pdf-viewer [src]="report" />\n} @placeholder {\n  <cyr-skeleton height="24rem" />\n}'),
      note('when'),
    ],
  },
  {
    id: 'virtual',
    blocks: [
      text('body'),
      table(
        ['head.component', 'head.how'],
        [
          ['cyr-virtual-scroller', 'rows.scroller'],
          ['cyr-table', 'rows.table'],
          ['cyr-select', 'rows.select'],
        ],
      ),
      code('html', '<cyr-table [rows]="orders" [columns]="columns" scrollHeight="32rem" [virtualRowHeight]="44" />'),
      note('size'),
    ],
  },
  {
    id: 'server',
    blocks: [
      text('body'),
      code(
        'html',
        '<cyr-table\n  lazy\n  paginator\n  [rows]="pageRows()"\n  [columns]="columns"\n  [totalRecords]="total()"\n  [(page)]="page"\n  [(pageSize)]="pageSize"\n  [(sort)]="sort"\n  [(filters)]="filters"\n/>',
      ),
      text('effect'),
      text('lists'),
    ],
  },
  { id: 'lazy-content', blocks: [text('body'), list('tabs', 'images', 'libraries')] },
  { id: 'signals', blocks: [text('body'), list('track', 'computed', 'push')] },
];

const versioning: readonly GuideSection[] = [
  { id: 'scheme', blocks: [text('body'), list('major', 'minor', 'patch')] },
  { id: 'zero', blocks: [text('body'), note('pin')] },
  { id: 'compatibility', blocks: [text('body'), table(['head.version', 'head.angular'], [['0.6.x', 'rows.v06'], ['0.5.x', 'rows.v05'], ['0.4.x', 'rows.v04'], ['0.3.x', 'rows.v03'], ['0.2.x', 'rows.v02'], ['0.1.x', 'rows.v01']])] },
  { id: 'update', blocks: [text('body'), code('bash', 'npm install @cyrvane/ui@latest'), text('cli'), note('diff')] },
];

const changelog: readonly GuideSection[] = [
  { id: 'where', blocks: [text('body'), list('file', 'releases')] },
  { id: 'format', blocks: [text('body'), list('added', 'changed', 'fixed', 'removed', 'security')] },
  {
    id: 'releases',
    blocks: [
      text('body'),
      heading('v060.title', 'v0-6-0'),
      list('v060.editor', 'v060.theming', 'v060.additions', 'v060.breaking', 'v060.security', 'v060.fixed'),
      heading('v050.title', 'v0-5-0'),
      list('v050.spreadsheet', 'v050.locales', 'v050.inputs', 'v050.breaking', 'v050.security', 'v050.fixed'),
      heading('v041.title', 'v0-4-1'),
      list('v041.fixed'),
      heading('v040.title', 'v0-4-0'),
      list('v040.blocks', 'v040.components', 'v040.inputs', 'v040.changed', 'v040.fixed'),
      heading('v030.title', 'v0-3-0'),
      list('v030.blocks', 'v030.animate', 'v030.mcp'),
      heading('v020.title', 'v0-2-0'),
      list('v020.video', 'v020.image', 'v020.controlled', 'v020.radioChange', 'v020.homepage', 'v020.checkbox'),
      heading('v010.title', 'v0-1-0'),
      list('v010.first'),
    ],
  },
];

export const GUIDE_CONTENT: Readonly<Record<string, readonly GuideSection[]>> = {
  installation,
  configuration,
  theming,
  'custom-icons': customIcons,
  'llms-txt': llmsTxt,
  accessibility,
  animations,
  rtl,
  ssr,
  i18n,
  forms,
  testing,
  performance,
  versioning,
  changelog,
};
