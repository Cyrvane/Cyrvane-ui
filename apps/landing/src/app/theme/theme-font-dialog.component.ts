import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrSelectComponent,
  CyrToggleSwitchComponent,
  CyrVirtualScrollerComponent,
} from '@cyrvane/ui';
import { ThemeFontSampleDirective } from './theme-font-sample.directive';
import {
  fontCatalog,
  fontCatalogStatus,
  loadFontCatalog,
  loadTrendingFonts,
  type FontKind,
} from './theme-fonts';
import { readFont } from './theme-model';

const ALL = 'all';
const KINDS: readonly FontKind[] = ['sans', 'serif', 'display', 'handwriting', 'mono'];
const SORTS = ['popular', 'trending', 'newest', 'name'] as const;
type FontSort = (typeof SORTS)[number];

const plain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** The font catalog, with its filters and a text to try each family. */
@Component({
  selector: 'app-theme-font-dialog',
  imports: [
    TranslocoPipe,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrSelectComponent,
    CyrToggleSwitchComponent,
    CyrVirtualScrollerComponent,
    ThemeFontSampleDirective,
  ],
  template: `
    <cyr-dialog
      width="min(56rem, 94vw)"
      appendTo="body"
      [header]="'theme.fonts.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <div class="grid gap-3">
          <div class="grid gap-3 sm:grid-cols-2">
            <cyr-input-text
              type="search"
              fluid
              [debounce]="0"
              [label]="'theme.fonts.search' | transloco"
              [(value)]="query"
            />
            <cyr-input-text
              fluid
              autocomplete="off"
              [debounce]="250"
              [maxlength]="60"
              [label]="'theme.fonts.preview' | transloco"
              [placeholder]="'theme.fonts.sample' | transloco"
              [(value)]="text"
            />
          </div>
          <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
            @for (filter of filters; track filter.id) {
              <cyr-select
                fluid
                optionLabel="label"
                optionValue="value"
                appendTo="body"
                [filter]="filter.id === 'language'"
                [resetFilterOnHide]="true"
                [label]="'theme.fonts.' + filter.id | transloco"
                [options]="filter.options()"
                [value]="filter.value()"
                (valueChange)="filter.value.set($event)"
              />
            }
          </div>
          <div class="flex min-h-9 flex-wrap items-center gap-x-6 gap-y-2">
            <cyr-toggle-switch [label]="'theme.fonts.variable' | transloco" [(value)]="variable" />
            <cyr-toggle-switch [label]="'theme.fonts.italic' | transloco" [(value)]="italic" />
            <p class="ms-auto text-sm text-muted-foreground" role="status">
              {{ 'theme.fonts.count' | transloco: { count: fonts().length } }}
            </p>
            <cyr-button size="sm" variant="ghost" [disabled]="!filtered()" (pressed)="clear()">{{
              'theme.fonts.clear' | transloco
            }}</cyr-button>
          </div>
          <div class="h-[min(26rem,45dvh)] overflow-hidden border border-border">
            @if (fonts().length > 0) {
              <!-- Another filter is another list, which starts at the top. -->
              @for (list of [listKey()]; track list) {
                <cyr-virtual-scroller
                  height="min(26rem, 45dvh)"
                  [items]="fonts()"
                  [itemSize]="84"
                  [trackBy]="byName"
                >
                  <ng-template #item let-font>
                    <cyr-button
                      fluid
                      variant="ghost"
                      [ariaLabel]="font.name"
                      [ariaPressed]="font.name === current()"
                      [buttonClass]="
                        'h-[84px] flex-col items-stretch justify-center gap-1 rounded-none border-b border-border px-4 text-start ' +
                        (font.name === current() ? 'bg-accent' : '')
                      "
                      (pressed)="choose(font.name)"
                    >
                      <span class="flex items-baseline justify-between gap-3 text-xs font-normal">
                        <span class="truncate font-medium">{{ font.name }}</span>
                        <span class="shrink-0 text-muted-foreground">{{
                          (font.styles === 1 ? 'theme.type.single' : 'theme.fonts.stylesCount')
                            | transloco: { count: font.styles }
                        }}</span>
                      </span>
                      <span
                        class="truncate text-2xl font-normal leading-10 tracking-normal"
                        [appThemeFontSample]="font.name"
                        [sampleText]="shown()"
                        [kind]="font.kind"
                        >{{ shown() }}</span
                      >
                    </cyr-button>
                  </ng-template>
                </cyr-virtual-scroller>
              }
            } @else if (status() === 'ready') {
              <p class="p-8 text-center text-sm text-muted-foreground">
                {{ 'theme.fonts.none' | transloco }}
              </p>
            } @else if (status() === 'failed') {
              <p class="p-8 text-center text-sm text-muted-foreground" role="alert">
                {{ 'theme.type.failed' | transloco }}
              </p>
            }
          </div>
          <form class="flex flex-wrap items-end gap-2" (submit)="useTyped($event)">
            <cyr-input-text
              class="min-w-48 flex-1"
              fluid
              autocomplete="off"
              [debounce]="0"
              [label]="'theme.type.other' | transloco"
              [invalid]="typed() !== '' && typedFont() === null"
              [invalidText]="'theme.type.familyInvalid' | transloco"
              [(value)]="typed"
            />
            <cyr-button type="submit" variant="outline" [disabled]="!typedFont()">{{
              'theme.fonts.use' | transloco
            }}</cyr-button>
            <cyr-button variant="outline" (pressed)="choose('')">{{
              'theme.type.system' | transloco
            }}</cyr-button>
          </form>
        </div>
      }
    </cyr-dialog>
  `,
})
export class ThemeFontDialogComponent {
  readonly visible = model(false);
  /** The font of the theme that is being chosen: a monospaced one starts with that category. */
  readonly mono = input(false);
  readonly current = input('');
  /** The chosen family, or an empty text for the one of the system. */
  readonly chosen = output<string>();

  private readonly transloco = inject(TranslocoService);
  private readonly lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });
  protected readonly status = fontCatalogStatus;
  protected readonly query = signal('');
  protected readonly text = signal('');
  protected readonly typed = signal('');
  protected readonly variable = signal(false);
  protected readonly italic = signal(false);
  private readonly category = signal<string>(ALL);
  private readonly language = signal<string>(ALL);
  private readonly sort = signal<string>('popular');
  private readonly styles = signal<string>('1');
  private readonly trending = signal<readonly string[]>([]);

  protected readonly filters = [
    {
      id: 'category',
      value: this.category,
      options: computed(() => [
        { value: ALL, label: this.say('fonts.allCategories') },
        ...KINDS.map((kind) => ({ value: kind as string, label: this.say(`type.${kind}`) })),
      ]),
    },
    {
      id: 'language',
      value: this.language,
      options: computed(() => [
        { value: ALL, label: this.say('fonts.allLanguages') },
        ...[...new Set([...fontCatalog().values()].flatMap((font) => font.subsets))]
          .filter((subset) => subset !== 'menu')
          .sort()
          .map((subset) => ({
            value: subset,
            label: (subset[0].toUpperCase() + subset.slice(1))
              .replace(/-ext$/, ' (extended)')
              .replace(/-/g, ' '),
          })),
      ]),
    },
    {
      id: 'styles',
      value: this.styles,
      options: computed(() => [
        { value: '1', label: this.say('fonts.anyStyles') },
        ...[2, 4, 8, 12, 18].map((count) => ({
          value: String(count),
          label: this.say('fonts.atLeast', { count }),
        })),
      ]),
    },
    {
      id: 'sort',
      value: this.sort,
      options: computed(() =>
        SORTS.map((sort) => ({ value: sort as string, label: this.say(`fonts.${sort}`) })),
      ),
    },
  ];

  protected readonly shown = computed(() => this.text().trim() || this.say('fonts.sample'));
  protected readonly typedFont = computed(() => readFont(this.typed()));
  protected readonly filtered = computed(
    () =>
      this.query() !== '' ||
      this.category() !== ALL ||
      this.language() !== ALL ||
      this.styles() !== '1' ||
      this.variable() ||
      this.italic(),
  );

  protected readonly listKey = computed(() =>
    [
      this.query(),
      this.category(),
      this.language(),
      this.styles(),
      this.sort(),
      this.variable(),
      this.italic(),
    ].join('|'),
  );

  protected readonly fonts = computed(() => {
    const terms = plain(this.query().trim());
    const [category, language, styles] = [this.category(), this.language(), Number(this.styles())];
    const found = [...fontCatalog().values()].filter(
      (font) =>
        plain(font.name).includes(terms) &&
        (category === ALL || font.kind === category) &&
        (language === ALL || font.subsets.includes(language)) &&
        font.styles >= styles &&
        (!this.variable() || font.variable) &&
        (!this.italic() || font.italic),
    );
    switch (this.sort() as FontSort) {
      case 'name':
        return found.sort((a, b) => a.name.localeCompare(b.name));
      case 'newest':
        return found.sort((a, b) => b.updated.localeCompare(a.updated));
      case 'trending': {
        const order = new Map(this.trending().map((name, index) => [name, index]));
        return found.sort(
          (a, b) => (order.get(a.name) ?? Infinity) - (order.get(b.name) ?? Infinity) || 0,
        );
      }
      default:
        return found;
    }
  });

  constructor() {
    effect(() => {
      if (this.visible()) {
        untracked(() => {
          this.clear();
          this.typed.set('');
          this.category.set(this.mono() ? 'mono' : ALL);
          void loadFontCatalog();
        });
      }
    });
    effect(() => {
      if (this.sort() === 'trending') {
        void loadTrendingFonts().then((names) => this.trending.set(names));
      }
    });
  }

  protected readonly byName = (font: unknown): unknown => (font as { name: string }).name;

  protected clear(): void {
    this.query.set('');
    this.category.set(ALL);
    this.language.set(ALL);
    this.styles.set('1');
    this.variable.set(false);
    this.italic.set(false);
  }

  protected choose(name: string): void {
    this.chosen.emit(name);
    this.visible.set(false);
  }

  protected useTyped(event: Event): void {
    event.preventDefault();
    const name = this.typedFont();
    if (name) {
      this.choose(name);
    }
  }

  private say(key: string, values: Record<string, unknown> = {}): string {
    return this.transloco.translate(`theme.${key}`, values, this.lang());
  }
}
