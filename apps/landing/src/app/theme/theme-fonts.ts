import { signal } from '@angular/core';

/** Set when the site is built, from the variable of the same name (see scripts/ng.mjs). */
declare const GOOGLE_FONTS_API_KEY: string;

export type FontKind = 'sans' | 'serif' | 'display' | 'handwriting' | 'mono';

export interface ThemeFont {
  readonly name: string;
  readonly kind: FontKind;
  /** The weights the components use that the family has. */
  readonly weights: readonly number[];
  /** How many weights it has, counting its italics apart. */
  readonly styles: number;
  readonly variable: boolean;
  readonly italic: boolean;
  /** The writing systems it covers, such as `latin` or `cyrillic-ext`. */
  readonly subsets: readonly string[];
  /** Date of its last version, as `2026-02-19`. */
  readonly updated: string;
}

export type FontCatalogStatus = 'idle' | 'loading' | 'ready' | 'failed';

const KINDS: Readonly<Record<string, FontKind>> = {
  'sans-serif': 'sans',
  serif: 'serif',
  display: 'display',
  handwriting: 'handwriting',
  monospace: 'mono',
};
const WEIGHTS = [400, 500, 600, 700];
/** Families that draw symbols instead of letters. */
const SYMBOLS = /^(?:Material (?:Icons|Symbols)|Noto (?:Color )?Emoji|Libre Barcode)/;
const NAME = /^[\p{L}\d][\p{L}\d \-_.]{0,59}$/u;

const catalog = signal<ReadonlyMap<string, ThemeFont>>(new Map());
const status = signal<FontCatalogStatus>('idle');
let request: Promise<void> | undefined;

/** The families of Google Fonts by name, the most used first. Empty until they arrive. */
export const fontCatalog = catalog.asReadonly();
export const fontCatalogStatus = status.asReadonly();

/** The families of an answer of the API that can write the interface. */
export function readFontCatalog(data: unknown): ThemeFont[] {
  const items = (data as { items?: unknown } | null)?.items;
  return (Array.isArray(items) ? items : []).flatMap((item: unknown) => {
    const { family, category, variants, subsets, axes, lastModified } = (item ?? {}) as Record<
      string,
      unknown
    >;
    if (
      typeof family !== 'string' ||
      typeof category !== 'string' ||
      !Object.hasOwn(KINDS, category) ||
      !Array.isArray(variants) ||
      !NAME.test(family) ||
      SYMBOLS.test(family)
    ) {
      return [];
    }
    const range = (Array.isArray(axes) ? axes : []).find(
      (axis): axis is { start: number; end: number } => axis?.tag === 'wght',
    );
    // A variable family lists only "regular" and "italic": its weights are the ones of its axis.
    const has = (weight: number) =>
      range === undefined
        ? variants.includes(weight === 400 ? 'regular' : String(weight))
        : weight >= range.start && weight <= range.end;
    const weights = WEIGHTS.filter(has);
    const italic = variants.some((variant) => String(variant).endsWith('italic'));
    const steps = [100, 200, 300, 400, 500, 600, 700, 800, 900].filter(has).length;
    return weights[0] === 400
      ? [
          {
            name: family,
            kind: KINDS[category],
            weights,
            styles: range === undefined ? variants.length : steps * (italic ? 2 : 1),
            variable: Array.isArray(axes) && axes.length > 0,
            italic,
            subsets: (Array.isArray(subsets) ? subsets : []).filter(
              (subset): subset is string => typeof subset === 'string' && /^[a-z-]+$/.test(subset),
            ),
            updated: typeof lastModified === 'string' ? lastModified : '',
          },
        ]
      : [];
  });
}

export function setFontCatalog(fonts: readonly ThemeFont[]): void {
  catalog.set(new Map(fonts.map((font) => [font.name, font])));
  status.set('ready');
}

async function ask(parameters: Record<string, string>): Promise<unknown> {
  const query = new URLSearchParams({ key: GOOGLE_FONTS_API_KEY, ...parameters });
  const response = await fetch(`https://www.googleapis.com/webfonts/v1/webfonts?${query}`);
  return response.ok ? response.json() : null;
}

let trending: Promise<readonly string[]> | undefined;

/** The names of the families in the order of the ones that grow the most, or an empty list when it fails. */
export function loadTrendingFonts(): Promise<readonly string[]> {
  trending ??= ask({ sort: 'trending', fields: 'items(family)' })
    .then((data) => {
      const { items } = (data ?? {}) as { items?: { family: string }[] };
      return (items ?? []).map((item) => item.family);
    })
    .catch(() => [])
    .then((names) => {
      if (names.length === 0) {
        trending = undefined;
      }
      return names;
    });
  return trending;
}

/** Asks for the families once. A request that fails is made again the next time. */
export function loadFontCatalog(): Promise<void> {
  if (status() === 'ready') {
    return Promise.resolve();
  }
  request ??= (async () => {
    status.update((value) => (value === 'failed' ? value : 'loading'));
    try {
      const fonts = readFontCatalog(
        await ask({
          sort: 'popularity',
          capability: 'VF',
          fields: 'items(family,category,variants,subsets,lastModified,axes(tag,start,end))',
        }),
      );
      if (fonts.length === 0) {
        throw new Error('No fonts');
      }
      setFontCatalog(fonts);
    } catch {
      status.set('failed');
    } finally {
      request = undefined;
    }
  })();
  return request;
}

const FALLBACKS: Readonly<Record<FontKind, string>> = {
  sans: 'ui-sans-serif, system-ui, sans-serif',
  serif: 'ui-serif, Georgia, serif',
  display: 'ui-sans-serif, system-ui, sans-serif',
  handwriting: 'cursive',
  mono: 'ui-monospace, monospace',
};

/** Tailwind's own monospaced stack, which a theme without a family keeps. */
export const SYSTEM_MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

/** CSS value of a family, with fallbacks of its kind. */
export function fontStack(name: string, kind: FontKind = 'sans'): string {
  if (name === '') {
    return kind === 'mono' ? SYSTEM_MONO : FALLBACKS[kind];
  }
  return `"${name}", ${FALLBACKS[catalog().get(name)?.kind ?? kind]}`;
}

/** The first family of a `font-family` value, or an empty text when it is one of the system. */
export function firstFamily(stack: string): string {
  const name = stack
    .split(',')[0]
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim();
  return /^(ui-|system-ui$|-apple-system$|BlinkMacSystemFont$|sans-serif$|serif$|monospace$|SFMono)/i.test(
    name,
  )
    ? ''
    : name;
}

export function isKnownFont(name: string): boolean {
  return catalog().has(name);
}

function addStylesheet(document: Document, id: string, query: string): void {
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
  document.head.append(link);
}

const familyQuery = (name: string) => `family=${encodeURIComponent(name).replace(/%20/g, '+')}`;

/**
 * Loads a family of the catalog into a document, once. Any other name is only used when the device has
 * it: a theme that comes in a link cannot choose what the page downloads.
 */
export async function loadFont(document: Document, name: string): Promise<void> {
  const id = `theme-font-${name.toLowerCase().replace(/ /g, '-')}`;
  if (name === '' || document.getElementById(id) !== null) {
    return;
  }
  // Every change of the theme comes through here: after a failure only the list of fonts tries again.
  if (status() !== 'failed') {
    await loadFontCatalog();
  }
  const font = catalog().get(name);
  if (font !== undefined && document.getElementById(id) === null) {
    addStylesheet(document, id, `${familyQuery(name)}:wght@${font.weights.join(';')}`);
  }
}

const sampled = new Set<string>();
/** The families that wait for a request, by the text they will write. */
const waiting = new Map<string, string[]>();
let samples = 0;

/** Loads only the letters of a text in a family, to show how it looks. Close calls share a request. */
export function loadFontSample(document: Document, name: string, text = name): void {
  const letters = [...new Set(text)].sort().join('');
  const key = `${name}|${letters}`;
  if (letters === '' || sampled.has(key) || !isKnownFont(name)) {
    return;
  }
  sampled.add(key);
  const group = waiting.get(letters);
  if (group !== undefined) {
    group.push(name);
    return;
  }
  waiting.set(letters, [name]);
  setTimeout(() => {
    const names = waiting.get(letters) ?? [];
    waiting.delete(letters);
    addStylesheet(
      document,
      `theme-font-sample-${++samples}`,
      `${names.map(familyQuery).join('&')}&text=${encodeURIComponent(letters)}`,
    );
  }, 120);
}
