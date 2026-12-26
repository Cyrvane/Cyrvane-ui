import { cyrStyles, type CyrStyle } from '@cyrvane/ui';
import { convertColor, formatColor, parseColor, readColor, type ColorFormat } from './theme-color';
import { firstFamily, fontStack } from './theme-fonts';
import {
  COLOR_TOKENS,
  CONTROL_SIZES,
  DEFAULT_THEME,
  SPACE_STEPS,
  STYLE_SHAPES,
  readFont,
  readNumber,
  type ColorToken,
  type Theme,
  type ThemeNumber,
  type ThemeScheme,
} from './theme-model';

/** One layer of a shadow at the default settings: vertical offset, blur, spread and opacity. */
type ShadowLayer = readonly [y: number, blur: number, spread: number, opacity: number];

/** The scale of the library. The sizes grow from the same controls, so they keep their proportions. */
const SHADOWS: Readonly<Record<string, readonly ShadowLayer[]>> = {
  '2xs': [[1, 0, 0, 0.05]],
  xs: [[1, 2, 0, 0.05]],
  sm: [
    [1, 3, 0, 0.1],
    [1, 2, -1, 0.1],
  ],
  md: [
    [4, 6, -1, 0.1],
    [2, 4, -2, 0.1],
  ],
  lg: [
    [10, 15, -3, 0.1],
    [4, 6, -4, 0.1],
  ],
  xl: [
    [20, 25, -5, 0.1],
    [8, 10, -6, 0.1],
  ],
  '2xl': [[25, 50, -12, 0.25]],
};

export const SHADOW_SIZES = Object.keys(SHADOWS);
const SHADOW_NUMBERS = [
  'shadowX',
  'shadowY',
  'shadowBlur',
  'shadowSpread',
  'shadowOpacity',
] as const satisfies readonly ThemeNumber[];

const trim = (value: number, digits = 4): string => String(Number(value.toFixed(digits)));

/**
 * One size of the shadow. The controls describe the small one; the larger ones scale with them by the
 * square root of their own size, so an offset of 4px does not turn into 100px in the largest.
 */
export function shadowValue(theme: Theme, size: string, format: ColorFormat = 'rgb'): string {
  const { shadowX, shadowY, shadowBlur, shadowSpread, shadowOpacity } = theme.numbers;
  const color = parseColor(theme.shadowColor) ?? { l: 0, c: 0, h: 0, a: 1 };
  const base = DEFAULT_THEME.numbers;
  // The second layer softens the first; without blur it would only cut a step in its corners.
  const layers = shadowBlur === 0 ? SHADOWS[size].slice(0, 1) : SHADOWS[size];
  return layers
    .map(([y, blur, spread, opacity]) => {
      const growth = Math.sqrt(y);
      const offset =
        shadowY >= 0 && shadowY <= 1
          ? y * shadowY
          : shadowY > 1
            ? y + (shadowY - 1) * growth
            : shadowY * growth;
      const soft =
        shadowBlur <= base.shadowBlur
          ? (blur * shadowBlur) / base.shadowBlur
          : blur + (shadowBlur - base.shadowBlur) * Math.sqrt(blur / base.shadowBlur);
      const strength = Math.min(1, (opacity * shadowOpacity) / base.shadowOpacity);
      const lengths = [shadowX * growth, offset, soft, spread + shadowSpread].map((value) =>
        value === 0 ? '0' : `${trim(value, 1)}px`,
      );
      return `${lengths.join(' ')} ${formatColor({ ...color, a: strength }, format)}`;
    })
    .join(', ');
}

/** What the components take from the standard names. The class of a style sets them, so a theme with one says it again. */
const FOLLOWERS = {
  '--ui-font': 'var(--font-sans)',
  '--ui-tracking': 'var(--tracking-normal, 0em)',
} as const;

/** Empty with the shadow of the library: fields and outlined buttons are flat until a theme sets its own. */
function shadowVariables(theme: Theme, format: ColorFormat): Record<string, string> {
  const { numbers } = theme;
  const base = DEFAULT_THEME;
  const untouched =
    SHADOW_NUMBERS.every((id) => numbers[id] === base.numbers[id]) &&
    convertColor(theme.shadowColor, 'oklch') === convertColor(base.shadowColor, 'oklch');
  if (untouched) {
    return {};
  }
  return {
    '--shadow-x': `${trim(numbers.shadowX)}px`,
    '--shadow-y': `${trim(numbers.shadowY)}px`,
    '--shadow-blur': `${trim(numbers.shadowBlur)}px`,
    '--shadow-spread': `${trim(numbers.shadowSpread)}px`,
    '--shadow-opacity': trim(numbers.shadowOpacity),
    '--shadow-color': convertColor(theme.shadowColor, format),
    ...Object.fromEntries(
      SHADOW_SIZES.map((size) => [`--shadow-${size}`, shadowValue(theme, size, format)]),
    ),
    '--shadow': shadowValue(theme, 'sm', format),
  };
}

/** The variables of a theme that are the same in light and dark, by name. */
function shapeVariables(theme: Theme, format: ColorFormat = 'rgb'): Record<string, string> {
  const { numbers } = theme;
  const shape = STYLE_SHAPES[theme.style];
  const rem = (value: number) => `${trim(value)}rem`;
  const steps = (value: number) =>
    `calc(var(--spacing) * ${trim(value / DEFAULT_THEME.numbers.spacing)})`;
  return {
    '--radius': rem(numbers.radius),
    '--spacing': rem(numbers.spacing),
    ...Object.fromEntries(
      SPACE_STEPS.map((step, index) => [`--ui-space-${step}`, steps(shape.spaces[index])]),
    ),
    ...Object.fromEntries(
      CONTROL_SIZES.map((size, index) => [`--ui-control-${size}`, steps(shape.controls[index])]),
    ),
    '--font-sans': fontStack(theme.font),
    '--font-mono': fontStack(theme.mono, 'mono'),
    '--ui-text': rem(numbers.text),
    '--ui-text-xs': rem(numbers.textXs),
    '--ui-weight': trim(numbers.weight),
    '--tracking-normal': `${trim(numbers.tracking)}em`,
    ...FOLLOWERS,
    ...shadowVariables(theme, format),
  };
}

/** Every variable of the theme in one scheme, ready to set on an element. */
export function themeVariables(theme: Theme, scheme: ThemeScheme): Record<string, string> {
  return {
    ...Object.fromEntries(COLOR_TOKENS.map((token) => [`--${token}`, theme.colors[scheme][token]])),
    ...shapeVariables(theme),
  };
}

export interface ThemeCssOptions {
  readonly format: ColorFormat;
  /** Every variable, or only the ones that differ from the library. */
  readonly scope: 'changes' | 'all';
}

/** The theme as CSS to paste after the import of the library styles. Empty when there is nothing to change. */
export function themeCss(theme: Theme, { format, scope }: ThemeCssOptions): string {
  const defaults = DEFAULT_THEME.colors;
  const same = (scheme: ThemeScheme, token: ColorToken) =>
    convertColor(theme.colors[scheme][token], 'oklch') ===
    convertColor(defaults[scheme][token], 'oklch');
  // A color that changes in one scheme goes in both: `:root` in the app comes after the `.dark` of the library and wins over it.
  const changed = (token: ColorToken) => !same('light', token) || !same('dark', token);
  // Without a value of its own the filled red follows `--destructive`, so it is written whenever that one changes.
  // The first series is the primary color unless it is told otherwise.
  const follows = (['light', 'dark'] as const).every(
    (scheme) => theme.colors[scheme]['chart-1'] === theme.colors[scheme].primary,
  );
  const tokens = COLOR_TOKENS.filter(
    (token) =>
      scope === 'all' ||
      (token === 'chart-1' ? !follows : changed(token)) ||
      (token === 'destructive-solid' && changed('destructive')),
  );
  const colors = (scheme: ThemeScheme) =>
    tokens.map((token) => `  --${token}: ${convertColor(theme.colors[scheme][token], format)};`);
  const base = shapeVariables(DEFAULT_THEME, format);
  const shape = Object.entries(shapeVariables(theme, format))
    .filter(
      ([name, value]) =>
        scope === 'all' ||
        value !== base[name] ||
        (theme.style === 'concrete' && name in FOLLOWERS),
    )
    .map(([name, value]) => `  ${name}: ${value};`);

  const notes = [
    ...new Set(
      [theme.font, theme.mono].filter(
        (name) =>
          name !== '' &&
          (scope === 'all' || (name !== DEFAULT_THEME.font && name !== DEFAULT_THEME.mono)),
      ),
    ),
  ].map((name) => `/* Load the font "${name}" in your app: the theme only names it. */`);
  if (theme.style === 'concrete') {
    notes.push('/* Add class="cyr-concrete" to the html element for the uppercase labels. */');
  }
  const block = (selector: string, lines: readonly string[]) =>
    lines.length === 0 ? [] : [`${selector} {\n${lines.join('\n')}\n}`];
  return [
    ...(notes.length > 0 ? [notes.join('\n')] : []),
    ...block(':root', [...colors('light'), ...shape]),
    ...block('.dark', colors('dark')),
  ].join('\n\n');
}

export interface ThemeImport {
  readonly theme: Theme;
  /** How many variables of the text were used. */
  readonly applied: number;
  /** The ones that were left out, because the editor does not know them or cannot read their value. */
  readonly skipped: readonly { readonly name: string; readonly reason: 'unknown' | 'invalid' }[];
}

/** Longest text the import reads. */
export const IMPORT_LIMIT = 200_000;

/** Names other themes give to the variables of the shape, all of them in the `:root` block. */
const NUMBER_NAMES: Readonly<Record<string, ThemeNumber>> = {
  radius: 'radius',
  spacing: 'spacing',
  'ui-text': 'text',
  'ui-text-xs': 'textXs',
  'ui-weight': 'weight',
  'ui-tracking': 'tracking',
  'tracking-normal': 'tracking',
  'letter-spacing': 'tracking',
  'shadow-opacity': 'shadowOpacity',
  'shadow-blur': 'shadowBlur',
  'shadow-spread': 'shadowSpread',
  'shadow-x': 'shadowX',
  'shadow-offset-x': 'shadowX',
  'shadow-y': 'shadowY',
  'shadow-offset-y': 'shadowY',
};

/** A length in the unit of its control: rem, em or px, with px and rem converted at 16px. */
function readLength(id: ThemeNumber, text: string): number | null {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(rem|em|px)?$/.exec(text);
  if (match === null) {
    return null;
  }
  const value = Number(match[1]);
  const unit = match[2];
  if (id === 'weight' || id === 'shadowOpacity') {
    return unit === undefined ? readNumber(id, value) : null;
  }
  if (id.startsWith('shadow')) {
    return readNumber(id, unit === 'rem' || unit === 'em' ? value * 16 : value);
  }
  if (id === 'tracking') {
    return readNumber(id, unit === 'px' ? value / 16 : value);
  }
  return unit === undefined && value !== 0
    ? null
    : readNumber(id, unit === 'px' ? value / 16 : value);
}

/**
 * Reads the variables of a stylesheet over `current`: `:root` (or `html`) for light and `.dark` for dark.
 * It takes what `themeCss` writes and any theme with the same variable names, whatever else the text has.
 */
export function importThemeCss(text: string, current: Theme): ThemeImport {
  const colors = { light: { ...current.colors.light }, dark: { ...current.colors.dark } } as Record<
    ThemeScheme,
    Record<ColorToken, string>
  >;
  const numbers = { ...current.numbers };
  const found: Record<ThemeScheme, Set<string>> = { light: new Set(), dark: new Set() };
  // The scale of the components, as multiples of `--spacing` or as lengths.
  const steps = new Map<string, number>();
  const lengths = new Map<string, number>();
  let shadow: ReturnType<typeof readShadow> = null;
  const skipped = new Map<string, 'unknown' | 'invalid'>();
  let { style, font, mono, shadowColor } = current;
  let applied = 0;

  for (const [, selector, body] of text
    .slice(0, IMPORT_LIMIT)
    .replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '')
    .matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    // What comes before the selector on the same stretch: the end of an @import or another declaration.
    const names = (selector.split(';').at(-1) ?? '').trim();
    const scheme: ThemeScheme | null = /(^|[\s,.])\.?dark\b|data-theme=["']?dark/.test(names)
      ? 'dark'
      : /^(:root|html|:host|\.light)\b/.test(names)
        ? 'light'
        : null;
    if (scheme === null) {
      continue;
    }
    for (const [, name, raw] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)) {
      const value = raw.trim().replace(/\s*!important$/, '');
      const token = COLOR_TOKENS.find((item) => item === name);
      const number = NUMBER_NAMES[name];
      if (FOLLOWERS[`--${name}` as keyof typeof FOLLOWERS] === value) {
        applied += 1;
        continue;
      }
      const scale = /^ui-(?:space-[12346]|control-(?:sm|md|lg))$/.test(name);
      let used = false;
      if (token !== undefined) {
        const color = readColor(value);
        used = color !== null;
        if (color !== null) {
          colors[scheme][token] = color;
          found[scheme].add(token);
        }
      } else if (name === 'shadow-color') {
        // A theme has one shadow color, the one of the light block.
        used = parseColor(value) !== null;
        if (used && (scheme === 'light' || !found.light.has(name))) {
          shadowColor = formatColor({
            ...(parseColor(value) as NonNullable<ReturnType<typeof parseColor>>),
            a: 1,
          });
          found[scheme].add(name);
        }
      } else if (number !== undefined) {
        const read = readLength(number, value);
        used = read !== null;
        if (read !== null && (scheme === 'light' || !found.light.has(name))) {
          numbers[number] = read;
          found[scheme].add(name);
        }
      } else if (name === 'ui-font' || name === 'font-sans' || name === 'font-mono') {
        const family = readFont(firstFamily(value));
        used = family !== null;
        if (family !== null && scheme === 'light') {
          if (name === 'font-mono') {
            mono = family;
          } else if (name === 'ui-font' || !found.light.has('ui-font')) {
            font = family;
          }
          found.light.add(name);
        }
      } else if (scale) {
        const step = /^calc\(\s*var\(--spacing\)\s*\*\s*(\d*\.?\d+)\s*\)$/.exec(value);
        const length = /^(\d*\.?\d+)(rem|px)$/.exec(value);
        used = step !== null || length !== null;
        if (step !== null) {
          steps.set(name, Number(step[1]));
        } else if (length !== null) {
          lengths.set(name, Number(length[1]) / (length[2] === 'px' ? 16 : 1));
        }
      } else if (name === 'shadow-sm') {
        shadow = (scheme === 'light' ? null : shadow) ?? readShadow(value);
        used = shadow !== null;
      } else if (/^shadow(?:-(?:2xs|xs|md|lg|xl|2xl))?$/.test(name)) {
        // The other sizes come out of the small one.
        used = true;
      } else {
        skipped.set(`--${name}`, 'unknown');
        continue;
      }
      if (used) {
        applied += 1;
      } else {
        skipped.set(`--${name}`, 'invalid');
      }
    }
  }

  for (const scheme of ['light', 'dark'] as const) {
    const before = current.colors[scheme];
    if (!found[scheme].has('chart-1') && before['chart-1'] === before.primary) {
      colors[scheme]['chart-1'] = colors[scheme].primary;
    }
  }
  // Themes that do not know the filled red mean their `--destructive` to be it.
  for (const scheme of ['light', 'dark'] as const) {
    if (found[scheme].has('destructive') && !found[scheme].has('destructive-solid')) {
      colors[scheme]['destructive-solid'] = filledRed(colors[scheme].destructive, scheme);
    }
  }
  // The controls of the shadow say more than its result.
  if (
    shadow !== null &&
    ![...found.light, ...found.dark].some((name) => name.startsWith('shadow-'))
  ) {
    Object.assign(numbers, shadow.numbers);
    shadowColor = shadow.color;
  }
  lengths.forEach((length, name) => steps.set(name, length / numbers.spacing));
  if (steps.size > 0) {
    const match = readStyle(steps, style);
    if (match !== null) {
      style = match;
    } else {
      steps.forEach((_, name) => skipped.set(`--${name}`, 'invalid'));
      applied -= steps.size;
    }
  }
  return {
    theme: { style, colors, numbers, font, mono, shadowColor },
    applied,
    skipped: [...skipped].map(([name, reason]) => ({ name, reason })),
  };
}

/** The filled red that the library makes of a `--destructive` without one of its own. */
function filledRed(value: string, scheme: ThemeScheme): string {
  const color = parseColor(value);
  return scheme === 'light' || color === null || color.l <= 0.577
    ? value
    : formatColor({ ...color, l: 0.577 });
}

/** The controls that give a `--shadow-sm`, read from its first layer. */
function readShadow(
  value: string,
): { numbers: Partial<Record<ThemeNumber, number>>; color: string } | null {
  const match =
    /^(-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? ((?:rgb|hsl|oklch)\([^)]*\)|#[0-9a-f]+)/i.exec(
      value,
    );
  const color = match === null ? null : parseColor(match[5]);
  if (match === null || color === null) {
    return null;
  }
  const read = (id: ThemeNumber, text: string) =>
    readNumber(id, Number(text)) ?? DEFAULT_THEME.numbers[id];
  return {
    numbers: {
      shadowX: read('shadowX', match[1]),
      shadowY: read('shadowY', match[2]),
      shadowBlur: read('shadowBlur', match[3]),
      shadowSpread: read('shadowSpread', match[4]),
      shadowOpacity: readNumber('shadowOpacity', color.a) ?? 1,
    },
    color: formatColor({ ...color, a: 1 }),
  };
}

/** The style that has those steps of the spacing, the current one when several do. */
function readStyle(steps: ReadonlyMap<string, number>, current: CyrStyle): CyrStyle | null {
  const unit = DEFAULT_THEME.numbers.spacing;
  const matches = (style: CyrStyle) => {
    const { spaces, controls } = STYLE_SHAPES[style];
    const own = new Map<string, number>([
      ...SPACE_STEPS.map((step, index) => [`ui-space-${step}`, spaces[index]] as const),
      ...CONTROL_SIZES.map((size, index) => [`ui-control-${size}`, controls[index]] as const),
    ]);
    return [...steps].every(([name, step]) => Math.abs((own.get(name) ?? 0) / unit - step) < 0.02);
  };
  return [current, ...cyrStyles].find(matches) ?? null;
}
