import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { readStored, readStoredObject, writeStored } from '../core/storage';
import { formatColor, parseColor, type Oklch } from './theme-color';
import { fixContrast, measureTheme } from './theme-contrast';
import {
  DEFAULT_THEME,
  compactTheme,
  followPrimary,
  readTheme,
  sameTheme,
  type ColorToken,
  type Theme,
  type ThemeColors,
  type ThemeNumber,
  type ThemeScheme,
} from './theme-model';
import { NO_SHIFT, type ColorShift } from './theme-presets';

export interface SavedTheme {
  readonly id: string;
  readonly name: string;
  readonly theme: Theme;
}

/** One step of the history: the theme, where it started from and its name. */
interface Snapshot {
  readonly theme: Theme;
  /** What "reset" goes back to: the theme that was opened last. */
  readonly base: Theme;
  /** Name of a saved theme, or `preset:<id>` for one of the site. */
  readonly name: string;
}

/** What the panel should bring into view, asked for by the inspector or the contrast report. */
export type ThemeTarget =
  | { readonly kind: 'color'; readonly token: ColorToken }
  | { readonly kind: 'number'; readonly id: ThemeNumber }
  | { readonly kind: 'font' | 'mono' };

const DRAFT_KEY = 'cyrvane-theme-editor';
const SAVED_KEY = 'cyrvane-theme-saved';
const HISTORY_LIMIT = 100;
/** Changes of the same control closer than this are one step: a drag, or a few presses of an arrow. */
const MERGE_MS = 900;
export const NAME_LIMIT = 60;

const START: Snapshot = { theme: DEFAULT_THEME, base: DEFAULT_THEME, name: 'preset:default' };

function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** The theme being edited, with its history, its draft and the saved ones. One per editor page. */
@Injectable()
export class ThemeEditorStore {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private readonly past = signal<readonly Snapshot[]>([]);
  private readonly future = signal<readonly Snapshot[]>([]);
  private readonly present = signal<Snapshot>(START);
  private readonly loaded = signal(false);
  private lastKey = '';
  private lastChange = 0;

  readonly theme = computed(() => this.present().theme);
  readonly base = computed(() => this.present().base);
  readonly name = computed(() => this.present().name);
  /** The mode the preview shows, which is also the one whose colors are edited. */
  readonly scheme = signal<ThemeScheme>('light');
  readonly colors = computed(() => this.theme().colors[this.scheme()]);
  /** The colors the theme started from. The first series goes back to the primary color in use, when it started so. */
  readonly baseColors = computed(() => {
    const base = this.base().colors[this.scheme()];
    return base['chart-1'] === base.primary ? { ...base, 'chart-1': this.colors().primary } : base;
  });
  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  readonly changed = computed(() => !sameTheme(this.theme(), this.base()));
  readonly contrast = computed(() => measureTheme(this.theme()));
  readonly failing = computed(() => this.contrast().filter((result) => !result.passes));
  readonly saved = signal<readonly SavedTheme[]>([]);
  readonly target = signal<ThemeTarget | null>(null);

  constructor() {
    effect(() => {
      const { theme, base, name } = this.present();
      const scheme = this.scheme();
      if (this.loaded()) {
        writeStored(
          DRAFT_KEY,
          JSON.stringify({ theme: compactTheme(theme), base: compactTheme(base), name, scheme }),
        );
      }
    });
  }

  /** Brings back the draft and the saved themes. Call once in the browser. */
  load(): void {
    if (!this.browser || this.loaded()) {
      return;
    }
    const draft = readStoredObject<{
      theme: unknown;
      base: unknown;
      name: unknown;
      scheme: unknown;
    }>(DRAFT_KEY);
    const theme = readTheme(draft?.theme);
    if (draft !== null && theme !== null) {
      const name = typeof draft.name === 'string' ? draft.name.slice(0, NAME_LIMIT) : START.name;
      this.present.set({ theme, base: readTheme(draft.base) ?? DEFAULT_THEME, name });
      this.scheme.set(draft.scheme === 'dark' ? 'dark' : 'light');
    }
    this.saved.set(this.readSaved());
    this.loaded.set(true);
  }

  /** Changes the theme. Changes with the same `key` one after the other are a single step to undo. */
  change(update: (theme: Theme) => Theme, key = ''): void {
    const current = this.present();
    const theme = followPrimary(current.theme, update(current.theme));
    if (sameTheme(theme, current.theme)) {
      return;
    }
    const now = Date.now();
    const merge =
      key !== '' &&
      key === this.lastKey &&
      now - this.lastChange < MERGE_MS &&
      this.future().length === 0;
    this.lastKey = key;
    this.lastChange = now;
    if (!merge) {
      this.past.update((past) => [...past, current].slice(-HISTORY_LIMIT));
    }
    this.future.set([]);
    this.present.set({ ...current, theme });
  }

  setColor(token: ColorToken, value: string, scheme = this.scheme()): void {
    this.change(
      (theme) => ({
        ...theme,
        colors: { ...theme.colors, [scheme]: { ...theme.colors[scheme], [token]: value } },
      }),
      `color:${scheme}:${token}`,
    );
  }

  setNumber(id: ThemeNumber, value: number): void {
    this.change(
      (theme) => ({ ...theme, numbers: { ...theme.numbers, [id]: value } }),
      `number:${id}`,
    );
  }

  /** Opens a theme as the new starting point. It can be undone, so the one being edited is not lost. */
  open(theme: Theme, name: string): void {
    this.commit({ theme, base: theme, name });
  }

  reset(): void {
    this.commit({ ...this.present(), theme: this.base() });
  }

  /** Brings back a group of colors, in the mode on screen. */
  resetColors(tokens: readonly ColorToken[]): void {
    const scheme = this.scheme();
    const base = this.baseColors();
    this.change((theme) => ({
      ...theme,
      colors: {
        ...theme.colors,
        [scheme]: {
          ...theme.colors[scheme],
          ...Object.fromEntries(tokens.map((token) => [token, base[token]])),
        },
      },
    }));
  }

  /** Brings back some of the numbers, and the other parts of the theme set next to them. */
  resetPart(
    numbers: readonly ThemeNumber[],
    parts: readonly ('font' | 'mono' | 'style' | 'shadowColor')[] = [],
  ): void {
    const base = this.base();
    this.change((theme) => ({
      ...theme,
      ...Object.fromEntries(parts.map((part) => [part, base[part]])),
      numbers: {
        ...theme.numbers,
        ...Object.fromEntries(numbers.map((id) => [id, base.numbers[id]])),
      },
    }));
  }

  undo(): void {
    const previous = this.past().at(-1);
    if (previous !== undefined) {
      this.future.update((future) => [this.present(), ...future]);
      this.past.update((past) => past.slice(0, -1));
      this.present.set(previous);
      this.lastKey = '';
    }
  }

  redo(): void {
    const next = this.future()[0];
    if (next !== undefined) {
      this.past.update((past) => [...past, this.present()]);
      this.future.update((future) => future.slice(1));
      this.present.set(next);
      this.lastKey = '';
    }
  }

  /** Moves hue, chroma and lightness of every color of `from`, a theme kept since the controls started to move. */
  shiftColors(from: Theme, shift: ColorShift): void {
    const move = (colors: ThemeColors): ThemeColors =>
      Object.fromEntries(
        Object.entries(colors).map(([token, value]) => {
          const color = parseColor(value) as Oklch;
          const l = Math.min(1, Math.max(0, color.l + shift.lightness));
          return [
            token,
            formatColor({
              l,
              c: Math.min(0.4, color.c * shift.chroma),
              h: (color.h + shift.hue + 360) % 360,
              a: color.a,
            }),
          ];
        }),
      ) as ThemeColors;
    const none =
      shift.hue === NO_SHIFT.hue &&
      shift.chroma === NO_SHIFT.chroma &&
      shift.lightness === NO_SHIFT.lightness;
    this.change(
      (theme) => ({
        ...theme,
        colors: none
          ? from.colors
          : { light: move(from.colors.light), dark: move(from.colors.dark) },
      }),
      'shift',
    );
  }

  /** Makes every text readable, in light and dark. */
  fixContrast(): void {
    this.change((theme) => ({
      ...theme,
      colors: { light: fixContrast(theme.colors.light), dark: fixContrast(theme.colors.dark) },
    }));
  }

  /** Keeps the theme with a name: a new one, or over the one with the same name. */
  save(name: string): void {
    const text = name.trim().slice(0, NAME_LIMIT);
    const theme = this.theme();
    const existing = this.readSaved().find((item) => item.name === text);
    this.writeSaved(
      existing === undefined
        ? [...this.readSaved(), { id: newId(), name: text, theme }]
        : this.readSaved().map((item) => (item.id === existing.id ? { ...item, theme } : item)),
    );
    this.present.update((current) => ({ ...current, base: theme, name: text }));
  }

  rename(id: string, name: string): void {
    const text = name.trim().slice(0, NAME_LIMIT);
    const before = this.saved().find((item) => item.id === id)?.name;
    this.writeSaved(
      this.readSaved().map((item) => (item.id === id ? { ...item, name: text } : item)),
    );
    if (before !== undefined && before === this.name()) {
      this.present.update((current) => ({ ...current, name: text }));
    }
  }

  duplicate(id: string, name: string): void {
    this.writeSaved(
      this.readSaved().flatMap((item) =>
        item.id === id ? [item, { ...item, id: newId(), name: name.slice(0, NAME_LIMIT) }] : [item],
      ),
    );
  }

  remove(id: string): void {
    this.writeSaved(this.readSaved().filter((item) => item.id !== id));
  }

  /** Whether the browser remembers: without storage the saved themes last until the page closes. */
  remembers(): boolean {
    writeStored(`${SAVED_KEY}-test`, '1');
    const works = readStored(`${SAVED_KEY}-test`) === '1';
    try {
      this.document.defaultView?.localStorage.removeItem(`${SAVED_KEY}-test`);
    } catch {
      // Blocked: there was nothing to remove.
    }
    return works;
  }

  private commit(next: Snapshot): void {
    const current = this.present();
    if (
      sameTheme(next.theme, current.theme) &&
      next.name === current.name &&
      sameTheme(next.base, current.base)
    ) {
      return;
    }
    this.past.update((past) => [...past, current].slice(-HISTORY_LIMIT));
    this.future.set([]);
    this.present.set(next);
    this.lastKey = '';
  }

  /** Read again each time, so two tabs of the editor do not drop what the other one saved. */
  private readSaved(): readonly SavedTheme[] {
    const stored: unknown = readStoredObject(SAVED_KEY);
    if (!Array.isArray(stored)) {
      return this.saved();
    }
    return stored.flatMap((item: unknown): SavedTheme[] => {
      const { id, name, theme } = (item ?? {}) as Record<string, unknown>;
      const read = readTheme(theme);
      return typeof id === 'string' && typeof name === 'string' && read !== null
        ? [{ id, name: name.slice(0, NAME_LIMIT), theme: read }]
        : [];
    });
  }

  private writeSaved(items: readonly SavedTheme[]): void {
    this.saved.set(items);
    writeStored(
      SAVED_KEY,
      JSON.stringify(items.map((item) => ({ ...item, theme: compactTheme(item.theme) }))),
    );
  }
}
