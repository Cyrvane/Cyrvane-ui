import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LucideCheck, LucideTriangleAlert, LucideWandSparkles } from '@lucide/angular';
import {
  CyrAccordionComponent,
  CyrAccordionItemComponent,
  CyrButtonComponent,
  CyrInputTextComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrSliderComponent,
  CyrToggleSwitchComponent,
  CyrTooltipDirective,
  type CyrAccordionValue,
  type SliderValue,
} from '@cyrvane/ui';
import {
  PRIMARY_OPTIONS,
  SURFACE_OPTIONS,
  type PrimaryOption,
  type SurfaceOption,
} from '../core/theme/palettes';
import { COLOR_FORMATS, formatColor, parseColor, type ColorFormat } from './theme-color';
import { ThemeColorFieldComponent } from './theme-color-field.component';
import { CONTRAST_PAIRS, measurePair, pairBackground, pairNames } from './theme-contrast';
import {
  generateColors,
  randomBrand,
  randomVariation,
  type SurfaceTone,
  type ThemeVariation,
} from './theme-generate';
import { COLOR_GROUPS, type ColorGroupId, type ColorToken, type Theme } from './theme-model';
import { NO_SHIFT, matchSidebar, withPrimary, withSurface, type ColorShift } from './theme-presets';
import { ThemeEditorStore } from './theme-store';

/** Lowercase and without accents, to compare what is searched. */
const plain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const SHIFTS = [
  { id: 'hue', min: -180, max: 180, step: 1 },
  { id: 'chroma', min: 0, max: 2, step: 0.05 },
  { id: 'lightness', min: -0.3, max: 0.3, step: 0.01 },
] as const;

/** The colors of the mode on screen, by group, with the ways to set all of them at once. */
@Component({
  selector: 'app-theme-colors-panel',
  imports: [
    TranslocoPipe,
    LucideCheck,
    LucideTriangleAlert,
    LucideWandSparkles,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrButtonComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrSliderComponent,
    CyrToggleSwitchComponent,
    CyrTooltipDirective,
    ThemeColorFieldComponent,
  ],
  template: `
    <cyr-select-button
      size="sm"
      fluid
      [ariaLabel]="'theme.color.scheme' | transloco"
      [allowEmpty]="false"
      [options]="[
        { label: 'theme.color.lightColors' | transloco, value: 'light' },
        { label: 'theme.color.darkColors' | transloco, value: 'dark' },
      ]"
      [value]="store.scheme()"
      (valueChange)="store.scheme.set($event)"
    />
    <div class="mt-3 flex gap-2">
      <div class="min-w-0 flex-1">
        <cyr-input-text
          type="search"
          size="sm"
          fluid
          [debounce]="0"
          [ariaLabel]="'theme.color.search' | transloco"
          [placeholder]="'theme.color.search' | transloco"
          [(value)]="query"
        />
      </div>
      <div class="w-24 shrink-0">
        <cyr-select
          size="sm"
          fluid
          [ariaLabel]="'theme.color.format' | transloco"
          [options]="formats"
          [(value)]="format"
        />
      </div>
    </div>

    <cyr-accordion class="mt-2" multiple [value]="opened()" (valueChange)="toggleGroups($event)">
      @if (terms() === '') {
        <cyr-accordion-item value="start" [header]="'theme.groups.start' | transloco">
          <div class="grid gap-3 text-foreground">
            <app-theme-color-field
              variable="--primary"
              [label]="'theme.generate.brand' | transloco"
              [value]="brand()"
              [base]="brand()"
              [format]="format()"
              [alpha]="false"
              [change]="setBrand"
            />
            <div class="flex gap-2">
              <cyr-select-button
                class="min-w-0 flex-1"
                size="sm"
                fluid
                [ariaLabel]="'theme.generate.tone' | transloco"
                [allowEmpty]="false"
                [options]="[
                  { label: 'theme.generate.neutral' | transloco, value: 'neutral' },
                  { label: 'theme.generate.tinted' | transloco, value: 'tinted' },
                ]"
                [(value)]="tone"
              />
              <cyr-button size="sm" (pressed)="generate()">
                <svg lucideWandSparkles size="14" aria-hidden="true"></svg>
                {{ 'theme.generate.action' | transloco }}
              </cyr-button>
            </div>
            <cyr-toggle-switch
              size="small"
              [label]="'theme.generate.keep' | transloco"
              [(value)]="keepBrand"
            />
            <p class="text-xs text-muted-foreground">{{ 'theme.generate.hint' | transloco }}</p>

            @for (palette of palettes; track palette.id) {
              <div>
                <p class="mb-1.5 text-xs font-medium text-muted-foreground">
                  {{ 'theme.palettes.' + palette.id | transloco }}
                </p>
                <div
                  class="flex flex-wrap gap-1.5"
                  role="group"
                  [attr.aria-label]="'theme.palettes.' + palette.id | transloco"
                >
                  @for (option of palette.options; track option.id) {
                    <cyr-button
                      size="icon"
                      variant="outline"
                      buttonClass="size-7 rounded-sm bg-(--swatch) hover:bg-(--swatch) active:bg-(--swatch)"
                      [style.--swatch]="option[store.scheme()]"
                      [ariaLabel]="option.id"
                      [cyrTooltip]="option.id"
                      (pressed)="option.apply()"
                    />
                  }
                </div>
              </div>
            }
          </div>
        </cyr-accordion-item>
      }

      @for (group of groups(); track group.id) {
        <cyr-accordion-item [value]="group.id" [attr.data-theme-group]="group.id">
          <ng-template #header>
            {{ 'theme.groups.' + group.id | transloco }}
            @if (group.failing > 0) {
              <svg lucideTriangleAlert size="14" class="text-destructive" aria-hidden="true"></svg>
              <span class="sr-only">{{ 'theme.contrast.groupFails' | transloco }}</span>
            }
          </ng-template>
          <div class="grid gap-2 text-foreground">
            @if (group.id === 'sidebar') {
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="min-w-0 flex-1 text-xs text-muted-foreground">
                  {{ 'theme.color.sidebarHint' | transloco }}
                </p>
                <cyr-button size="sm" variant="outline" (pressed)="store.change(matchSidebar)">{{
                  'theme.color.sidebarMatch' | transloco
                }}</cyr-button>
              </div>
            }
            @for (field of group.fields; track field.token) {
              <app-theme-color-field
                [attr.data-theme-token]="field.token"
                [variable]="'--' + field.token"
                [label]="'theme.tokens.' + field.token | transloco"
                [value]="field.value"
                [base]="field.base"
                [format]="format()"
                [change]="setters[field.token]"
              />
            }
            @if (group.modified) {
              <div>
                <cyr-button
                  size="sm"
                  variant="outline"
                  (pressed)="store.resetColors(group.tokens)"
                  >{{ 'theme.resetSection' | transloco }}</cyr-button
                >
              </div>
            }
            @for (pair of group.pairs; track $index) {
              <div class="flex items-center gap-2 text-xs">
                <span
                  class="grid h-7 w-8 shrink-0 place-items-center rounded-md border border-border text-sm font-semibold before:content-['Aa']"
                  aria-hidden="true"
                  [style.color]="store.colors()[pair.text]"
                  [style.background]="pair.swatch"
                ></span>
                <span class="min-w-0 flex-1 text-muted-foreground">
                  {{
                    'theme.contrast.pair'
                      | transloco
                        : {
                            text: ('theme.names.' + pair.names.text | transloco),
                            background: ('theme.names.' + pair.names.background | transloco),
                          }
                  }}
                </span>
                <span
                  class="inline-flex items-center gap-1 font-mono tabular-nums"
                  [class.text-destructive]="!pair.passes"
                >
                  @if (pair.passes) {
                    <svg lucideCheck size="13" aria-hidden="true"></svg>
                  } @else {
                    <svg lucideTriangleAlert size="13" aria-hidden="true"></svg>
                  }
                  {{ pair.ratio }}:1
                  <span class="sr-only">{{
                    (pair.passes ? 'theme.contrast.passes' : 'theme.contrast.fails')
                      | transloco: { minimum: pair.minimum }
                  }}</span>
                </span>
              </div>
            }
          </div>
        </cyr-accordion-item>
      }

      @if (terms() === '') {
        <cyr-accordion-item value="adjust" [header]="'theme.groups.adjust' | transloco">
          <div class="grid gap-4 text-foreground">
            <p class="text-xs text-muted-foreground">{{ 'theme.adjust.hint' | transloco }}</p>
            @for (control of shifts; track control.id) {
              <div>
                <div class="mb-2 flex justify-between text-[0.8125rem]">
                  <span class="font-medium">{{ 'theme.adjust.' + control.id | transloco }}</span>
                  <span class="font-mono text-xs tabular-nums text-muted-foreground">{{
                    shiftText(control.id)
                  }}</span>
                </div>
                <cyr-slider
                  [ariaLabel]="'theme.adjust.' + control.id | transloco"
                  [min]="control.min"
                  [max]="control.max"
                  [step]="control.step"
                  [value]="shift()[control.id]"
                  (valueChange)="setShift(control.id, $event)"
                />
              </div>
            }
          </div>
        </cyr-accordion-item>
      }
    </cyr-accordion>
    @if (groups().length === 0) {
      <p class="py-8 text-center text-sm text-muted-foreground" role="status">
        {{ 'theme.color.none' | transloco }}
      </p>
    }
  `,
  host: { class: 'block' },
})
export class ThemeColorsPanelComponent {
  protected readonly store = inject(ThemeEditorStore);
  private readonly transloco = inject(TranslocoService);
  private readonly lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  protected readonly formats = COLOR_FORMATS;
  protected readonly format = signal<ColorFormat>('oklch');
  protected readonly query = signal('');
  protected readonly terms = computed(() => plain(this.query().trim()).replace(/^--/, ''));
  private readonly open = signal<readonly string[]>(['start', 'primary', 'base']);
  /** While searching, every group with a result is open. */
  protected readonly opened = computed<CyrAccordionValue>(() =>
    this.terms() === '' ? [...this.open()] : this.groups().map((group) => group.id),
  );

  protected readonly matchSidebar = matchSidebar;
  protected readonly setters = Object.fromEntries(
    COLOR_GROUPS.flatMap((group) => group.tokens as readonly ColorToken[]).map((token) => [
      token,
      (value: string) => this.store.setColor(token, value),
    ]),
  ) as Record<ColorToken, (value: string) => void>;

  protected readonly groups = computed(() => {
    this.lang();
    const terms = this.terms();
    const scheme = this.store.scheme();
    const colors = this.store.colors();
    const base = this.store.baseColors();
    const matches = (group: ColorGroupId, token: ColorToken) =>
      terms === '' ||
      [
        token,
        this.transloco.translate(`theme.tokens.${token}`),
        this.transloco.translate(`theme.groups.${group}`),
      ].some((text) => plain(text).includes(terms));
    return COLOR_GROUPS.flatMap((group) => {
      const all: readonly ColorToken[] = group.tokens;
      const tokens = all.filter((token) => matches(group.id, token));
      const pairs = CONTRAST_PAIRS.filter((pair) => all.includes(pair.text)).map((pair) => ({
        ...measurePair(colors, pair, scheme),
        names: pairNames(pair),
        swatch: pairBackground(colors, pair),
      }));
      return tokens.length === 0
        ? []
        : [
            {
              id: group.id,
              tokens: all,
              modified: terms === '' && tokens.some((token) => colors[token] !== base[token]),
              fields: tokens.map((token) => ({ token, value: colors[token], base: base[token] })),
              pairs: terms === '' ? pairs : [],
              failing: pairs.filter((pair) => !pair.passes).length,
            },
          ];
    });
  });

  // Start from a color or a palette
  protected readonly brand = signal('#2563eb');
  protected readonly tone = signal<SurfaceTone>('neutral');
  /** Every theme that is generated keeps the brand color; without it each one has another. */
  protected readonly keepBrand = signal(false);
  protected readonly setBrand = (value: string) => {
    this.brand.set(value);
    // Someone who chooses a color wants themes with it.
    this.keepBrand.set(true);
  };
  protected readonly palettes = [
    {
      id: 'primary',
      options: PRIMARY_OPTIONS.map((option: PrimaryOption) => ({
        id: option.id,
        light: option.light.color,
        dark: option.dark.color,
        apply: () => this.store.change((theme) => withPrimary(theme, option)),
      })),
    },
    {
      id: 'surface',
      options: SURFACE_OPTIONS.map((option: SurfaceOption) => ({
        id: option.id,
        light: option.light.swatch,
        dark: option.dark.swatch,
        apply: () => this.store.change((theme) => withSurface(theme, option)),
      })),
    },
  ];

  // Adjust all the colors
  protected readonly shifts = SHIFTS;
  /** The theme the sliders started from and the one they left; another change to the colors starts them again. */
  private readonly shifted = signal<{ from: Theme; to: Theme; shift: ColorShift } | null>(null);
  protected readonly shift = computed(() => {
    const current = this.shifted();
    return current !== null && current.to.colors === this.store.theme().colors
      ? current.shift
      : NO_SHIFT;
  });

  private variation: ThemeVariation | undefined;

  protected generate(): void {
    const current = parseColor(this.brand());
    if (current === null) {
      return;
    }
    const brand = this.keepBrand() ? current : randomBrand(current);
    this.brand.set(this.keepBrand() ? this.brand() : formatColor(brand, 'hex'));
    this.variation = randomVariation(Math.random, this.variation);
    const colors = generateColors(brand, this.tone(), this.variation);
    this.store.change((theme) => ({ ...theme, colors }));
  }

  protected setShift(id: keyof ColorShift, value: SliderValue): void {
    const amount = typeof value === 'number' ? value : value[0];
    const shift = { ...this.shift(), [id]: amount };
    if (shift[id] === this.shift()[id]) {
      return;
    }
    const current = this.shifted();
    const from =
      current !== null && current.to.colors === this.store.theme().colors
        ? current.from
        : this.store.theme();
    this.store.shiftColors(from, shift);
    this.shifted.set({ from, to: this.store.theme(), shift });
  }

  protected shiftText(id: keyof ColorShift): string {
    const value = this.shift()[id];
    return id === 'hue'
      ? `${value}°`
      : id === 'chroma'
        ? `×${value.toFixed(2)}`
        : `${value > 0 ? '+' : ''}${Math.round(value * 100)}%`;
  }

  protected toggleGroups(value: CyrAccordionValue): void {
    if (this.terms() === '') {
      this.open.set(value === null ? [] : typeof value === 'string' ? [value] : value);
    }
  }

  /** Opens the group of a token and clears the search, so that its field is on screen. */
  reveal(token: ColorToken): void {
    this.query.set('');
    const group = COLOR_GROUPS.find((item) =>
      (item.tokens as readonly ColorToken[]).includes(token),
    );
    if (group !== undefined && !this.open().includes(group.id)) {
      this.open.update((open) => [...open, group.id]);
    }
  }
}
