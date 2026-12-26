import { cyrStyles, type CyrStyle } from '@cyrvane/ui';
import { readColor } from './theme-color';

export type ThemeScheme = 'light' | 'dark';

/** Groups of color tokens, in the order the panel shows them. Each token is a CSS variable without its dashes. */
export const COLOR_GROUPS = [
  { id: 'primary', tokens: ['primary', 'primary-foreground'] },
  { id: 'secondary', tokens: ['secondary', 'secondary-foreground'] },
  { id: 'base', tokens: ['background', 'foreground'] },
  { id: 'card', tokens: ['card', 'card-foreground'] },
  { id: 'popover', tokens: ['popover', 'popover-foreground'] },
  { id: 'accent', tokens: ['accent', 'accent-foreground'] },
  { id: 'muted', tokens: ['muted', 'muted-foreground'] },
  { id: 'destructive', tokens: ['destructive', 'destructive-solid', 'destructive-foreground'] },
  { id: 'lines', tokens: ['border', 'input', 'ring'] },
  {
    id: 'chart',
    tokens: [
      'chart-1',
      'chart-2',
      'chart-3',
      'chart-4',
      'chart-5',
      'chart-6',
      'chart-7',
      'chart-8',
      'ui-chart-positive',
      'ui-chart-negative',
    ],
  },
  {
    id: 'sidebar',
    tokens: [
      'sidebar',
      'sidebar-foreground',
      'sidebar-accent',
      'sidebar-accent-foreground',
      'sidebar-border',
      'sidebar-primary',
      'sidebar-primary-foreground',
      'sidebar-ring',
    ],
  },
] as const;

export type ColorGroupId = (typeof COLOR_GROUPS)[number]['id'];
export type ColorToken = (typeof COLOR_GROUPS)[number]['tokens'][number];

export const COLOR_TOKENS: readonly ColorToken[] = COLOR_GROUPS.flatMap(
  (group): readonly ColorToken[] => group.tokens,
);

export type ThemeColors = Readonly<Record<ColorToken, string>>;

/** Everything of a theme that is a number, with the limits of its control. */
export const THEME_NUMBERS = {
  radius: { min: 0, max: 2, step: 0.025, unit: 'rem' },
  /** `--spacing`: paddings, gaps, heights and icons, in the components and in the app. */
  spacing: { min: 0.15, max: 0.4, step: 0.005, unit: 'rem' },
  text: { min: 0.6875, max: 1.125, step: 0.0125, unit: 'rem' },
  textXs: { min: 0.625, max: 1, step: 0.0125, unit: 'rem' },
  weight: { min: 400, max: 700, step: 100, unit: '' },
  tracking: { min: -0.05, max: 0.15, step: 0.005, unit: 'em' },
  shadowOpacity: { min: 0, max: 1, step: 0.01, unit: '' },
  shadowBlur: { min: 0, max: 40, step: 1, unit: 'px' },
  shadowSpread: { min: -10, max: 10, step: 1, unit: 'px' },
  shadowX: { min: -20, max: 20, step: 1, unit: 'px' },
  shadowY: { min: -20, max: 20, step: 1, unit: 'px' },
} as const satisfies Record<string, { min: number; max: number; step: number; unit: string }>;

export type ThemeNumber = keyof typeof THEME_NUMBERS;
export const THEME_NUMBER_IDS = Object.keys(THEME_NUMBERS) as ThemeNumber[];

export interface Theme {
  /** The style preset it starts from: its spacing scale and control heights. */
  readonly style: CyrStyle;
  readonly colors: Readonly<Record<ThemeScheme, ThemeColors>>;
  readonly numbers: Readonly<Record<ThemeNumber, number>>;
  /** Family of the interface, or an empty text for the one of the system. */
  readonly font: string;
  /** Monospaced family, or an empty text for the one of the system. */
  readonly mono: string;
  readonly shadowColor: string;
}

/** The variables a style preset sets, as `styles.css` of the library has them (a test compares both). */
export interface StyleShape {
  readonly radius: number;
  /** `--ui-space-1`, `-2`, `-3`, `-4` and `-6` with the default `--spacing`. */
  readonly spaces: readonly [number, number, number, number, number];
  /** `--ui-control-sm`, `-md` and `-lg` with the default `--spacing`. */
  readonly controls: readonly [number, number, number];
  readonly font: string;
  readonly text: number;
  readonly textXs: number;
  readonly weight: number;
  readonly tracking: number;
}

export const SPACE_STEPS = [1, 2, 3, 4, 6] as const;
export const CONTROL_SIZES = ['sm', 'md', 'lg'] as const;

export const STYLE_SHAPES: Readonly<Record<CyrStyle, StyleShape>> = {
  quartz: {
    radius: 0.625,
    spaces: [0.25, 0.5, 0.75, 1, 1.5],
    controls: [2, 2.5, 2.75],
    font: 'Inter',
    text: 0.875,
    textXs: 0.75,
    weight: 500,
    tracking: 0,
  },
  steel: {
    radius: 0.5,
    spaces: [0.125, 0.375, 0.5, 0.75, 1],
    controls: [1.75, 2, 2.25],
    font: 'Geist',
    text: 0.8125,
    textXs: 0.6875,
    weight: 500,
    tracking: 0,
  },
  clay: {
    radius: 1.25,
    spaces: [0.375, 0.625, 1, 1.25, 1.75],
    controls: [2.25, 2.75, 3.25],
    font: 'Figtree',
    text: 0.9375,
    textXs: 0.8125,
    weight: 500,
    tracking: 0,
  },
  basalt: {
    radius: 0,
    spaces: [0.125, 0.375, 0.5, 0.75, 1],
    controls: [1.75, 2, 2.25],
    font: 'JetBrains Mono',
    text: 0.75,
    textXs: 0.6875,
    weight: 500,
    tracking: 0,
  },
  carbon: {
    radius: 0.375,
    spaces: [0.125, 0.25, 0.5, 0.625, 1],
    controls: [1.5, 1.75, 2],
    font: 'Inter',
    text: 0.75,
    textXs: 0.6875,
    weight: 500,
    tracking: -0.01,
  },
  pearl: {
    radius: 1.5,
    spaces: [0.25, 0.5, 0.875, 1.125, 1.5],
    controls: [2, 2.5, 2.75],
    font: 'Inter',
    text: 0.875,
    textXs: 0.75,
    weight: 500,
    tracking: 0,
  },
  concrete: {
    radius: 0,
    spaces: [0.25, 0.5, 0.75, 1, 1.5],
    controls: [2, 2.5, 2.75],
    font: 'Noto Sans',
    text: 0.8125,
    textXs: 0.6875,
    weight: 600,
    tracking: 0.08,
  },
  linen: {
    radius: 0.875,
    spaces: [0.1875, 0.375, 0.625, 0.875, 1.25],
    controls: [1.875, 2.25, 2.5],
    font: 'Inter',
    text: 0.875,
    textXs: 0.75,
    weight: 500,
    tracking: 0,
  },
};

const CHARTS = {
  'chart-2': 'oklch(0.561 0.092 214.8)',
  'chart-3': 'oklch(0.645 0.117 82.9)',
  'chart-4': 'oklch(0.557 0.156 295)',
  'chart-5': 'oklch(0.59 0.108 155.5)',
  'chart-6': 'oklch(0.567 0.174 3.8)',
  'chart-7': 'oklch(0.574 0.139 257.5)',
  'chart-8': 'oklch(0.589 0.066 61.1)',
  'ui-chart-positive': '#2f9a62',
  'ui-chart-negative': '#d0433a',
} as const;

/** The colors of the library without a theme, as its `styles.css` has them. */
export const DEFAULT_COLORS: Readonly<Record<ThemeScheme, ThemeColors>> = {
  light: {
    background: 'oklch(1 0 0)',
    foreground: 'oklch(0.145 0 0)',
    card: 'oklch(1 0 0)',
    'card-foreground': 'oklch(0.145 0 0)',
    popover: 'oklch(1 0 0)',
    'popover-foreground': 'oklch(0.145 0 0)',
    primary: 'oklch(0.205 0 0)',
    'primary-foreground': 'oklch(0.985 0 0)',
    secondary: 'oklch(0.97 0 0)',
    'secondary-foreground': 'oklch(0.205 0 0)',
    muted: 'oklch(0.97 0 0)',
    'muted-foreground': 'oklch(0.556 0 0)',
    accent: 'oklch(0.97 0 0)',
    'accent-foreground': 'oklch(0.205 0 0)',
    destructive: 'oklch(0.577 0.245 27.325)',
    'destructive-solid': 'oklch(0.577 0.245 27.325)',
    'destructive-foreground': 'oklch(1 0 0)',
    border: 'oklch(0.922 0 0)',
    input: 'oklch(0.922 0 0)',
    ring: 'oklch(0.708 0 0)',
    'chart-1': 'oklch(0.205 0 0)',
    ...CHARTS,
    sidebar: 'oklch(0.985 0 0)',
    'sidebar-foreground': 'oklch(0.145 0 0)',
    'sidebar-primary': 'oklch(0.205 0 0)',
    'sidebar-primary-foreground': 'oklch(0.985 0 0)',
    'sidebar-accent': 'oklch(0.97 0 0)',
    'sidebar-accent-foreground': 'oklch(0.205 0 0)',
    'sidebar-border': 'oklch(0.922 0 0)',
    'sidebar-ring': 'oklch(0.708 0 0)',
  },
  dark: {
    background: 'oklch(0.145 0 0)',
    foreground: 'oklch(0.985 0 0)',
    card: 'oklch(0.205 0 0)',
    'card-foreground': 'oklch(0.985 0 0)',
    popover: 'oklch(0.205 0 0)',
    'popover-foreground': 'oklch(0.985 0 0)',
    primary: 'oklch(0.922 0 0)',
    'primary-foreground': 'oklch(0.205 0 0)',
    secondary: 'oklch(0.269 0 0)',
    'secondary-foreground': 'oklch(0.985 0 0)',
    muted: 'oklch(0.269 0 0)',
    'muted-foreground': 'oklch(0.708 0 0)',
    accent: 'oklch(0.269 0 0)',
    'accent-foreground': 'oklch(0.985 0 0)',
    destructive: 'oklch(0.704 0.191 22.216)',
    'destructive-solid': 'oklch(0.577 0.191 22.216)',
    'destructive-foreground': 'oklch(1 0 0)',
    border: 'oklch(1 0 0 / 10%)',
    input: 'oklch(1 0 0 / 15%)',
    ring: 'oklch(0.556 0 0)',
    'chart-1': 'oklch(0.922 0 0)',
    ...CHARTS,
    sidebar: 'oklch(0.205 0 0)',
    'sidebar-foreground': 'oklch(0.985 0 0)',
    'sidebar-primary': 'oklch(0.488 0.243 264.376)',
    'sidebar-primary-foreground': 'oklch(0.985 0 0)',
    'sidebar-accent': 'oklch(0.269 0 0)',
    'sidebar-accent-foreground': 'oklch(0.985 0 0)',
    'sidebar-border': 'oklch(1 0 0 / 10%)',
    'sidebar-ring': 'oklch(0.556 0 0)',
  },
};

/** The part of the numbers that a style preset sets. */
function styleNumbers(shape: StyleShape) {
  const { radius, text, textXs, weight, tracking } = shape;
  return { radius, text, textXs, weight, tracking };
}

/** The library as it comes, without a theme. */
export const DEFAULT_THEME: Theme = {
  style: 'quartz',
  colors: DEFAULT_COLORS,
  numbers: {
    ...styleNumbers(STYLE_SHAPES.quartz),
    spacing: 0.25,
    shadowOpacity: 0.1,
    shadowBlur: 3,
    shadowSpread: 0,
    shadowX: 0,
    shadowY: 1,
  },
  font: STYLE_SHAPES.quartz.font,
  mono: '',
  shadowColor: 'oklch(0 0 0)',
};

/** The same colors and shadow with the shape and font of a style preset. */
export function applyStyle(theme: Theme, style: CyrStyle): Theme {
  const shape = STYLE_SHAPES[style];
  return {
    ...theme,
    style,
    font: shape.font,
    numbers: { ...theme.numbers, ...styleNumbers(shape) },
  };
}

/** A number inside the limits of its control, or `null` when it is not one. */
export function readNumber(id: ThemeNumber, value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  const { min, max } = THEME_NUMBERS[id];
  return Math.round(Math.min(max, Math.max(min, value)) * 10_000) / 10_000;
}

/** A font family as a theme can hold it: letters, digits, spaces and dashes, so it cannot break out of its quotes. */
export function readFont(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const name = value.trim().replace(/\s+/g, ' ');
  return name === '' || (name.length <= 60 && /^[\p{L}\d][\p{L}\d \-_.]*$/u.test(name))
    ? name
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * A theme from data of unknown origin (a link, the storage): what is missing or not valid takes the
 * default, and nothing passes without being read as a color, a number in range or a font name.
 */
export function readTheme(data: unknown): Theme | null {
  if (!isRecord(data)) {
    return null;
  }
  const style = cyrStyles.find((name) => name === data['style']) ?? DEFAULT_THEME.style;
  const base = applyStyle(DEFAULT_THEME, style);
  const colors = isRecord(data['colors']) ? data['colors'] : {};
  const readColors = (scheme: ThemeScheme): ThemeColors => {
    const source = isRecord(colors[scheme]) ? colors[scheme] : {};
    const result: Record<ColorToken, string> = { ...base.colors[scheme] };
    for (const token of COLOR_TOKENS) {
      result[token] = readColor(source[token]) ?? result[token];
    }
    if (readColor(source['chart-1']) === null) {
      result['chart-1'] = result.primary;
    }
    return result;
  };
  const numbers: Record<ThemeNumber, number> = { ...base.numbers };
  const source = isRecord(data['numbers']) ? data['numbers'] : {};
  for (const id of THEME_NUMBER_IDS) {
    numbers[id] = readNumber(id, source[id]) ?? numbers[id];
  }
  return {
    style,
    colors: { light: readColors('light'), dark: readColors('dark') },
    numbers,
    font: readFont(data['font']) ?? base.font,
    mono: readFont(data['mono']) ?? base.mono,
    shadowColor: readColor(data['shadowColor']) ?? base.shadowColor,
  };
}

/**
 * The first series of the charts is the primary color until it has one of its own, as in the library. After a
 * change to `before`, it goes where the primary color went.
 */
export function followPrimary(before: Theme, after: Theme): Theme {
  const follow = (scheme: ThemeScheme): ThemeColors => {
    const [from, to] = [before.colors[scheme], after.colors[scheme]];
    return from['chart-1'] === from.primary &&
      to['chart-1'] === from['chart-1'] &&
      to.primary !== from.primary
      ? { ...to, 'chart-1': to.primary }
      : to;
  };
  return { ...after, colors: { light: follow('light'), dark: follow('dark') } };
}

/** Only what differs from the default of its style, for the links and the storage. `readTheme` reads it back. */
export function compactTheme(theme: Theme): Record<string, unknown> {
  const base = applyStyle(DEFAULT_THEME, theme.style);
  const differing = <T extends string, V>(
    values: Readonly<Record<T, V>>,
    from: Readonly<Record<T, V>>,
  ) =>
    Object.fromEntries(
      (Object.keys(values) as T[])
        .filter((key) => values[key] !== from[key])
        .map((key) => [key, values[key]]),
    );
  // The first series is only written when it is not the primary color.
  const colors = (scheme: ThemeScheme) => {
    const own = theme.colors[scheme];
    return differing(own, { ...base.colors[scheme], 'chart-1': own.primary });
  };
  return {
    style: theme.style,
    colors: { light: colors('light'), dark: colors('dark') },
    numbers: differing(theme.numbers, base.numbers),
    ...(theme.font === base.font ? {} : { font: theme.font }),
    ...(theme.mono === base.mono ? {} : { mono: theme.mono }),
    ...(theme.shadowColor === base.shadowColor ? {} : { shadowColor: theme.shadowColor }),
  };
}

export function sameTheme(a: Theme, b: Theme): boolean {
  return a === b || JSON.stringify(readTheme(a)) === JSON.stringify(readTheme(b));
}
