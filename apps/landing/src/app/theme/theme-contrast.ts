import {
  contrastRatio,
  formatColor,
  parseColor,
  reachContrast,
  type Oklch,
  type OwnBackground,
} from './theme-color';
import type { ColorToken, Theme, ThemeColors, ThemeScheme } from './theme-model';

export interface ContrastPair {
  /** The color that is read, and the one to correct. */
  readonly text: ColorToken;
  readonly background: ColorToken;
  /** 4.5 for text and 3 for the focus ring (WCAG AA). */
  readonly minimum: number;
  /** Opacity of the background, for the soft ones. They are drawn over the page and over cards. */
  readonly tint?: number;
}

/** The soft background of the tags, as the library paints it (`bg-primary/15`). */
export const SOFT_TINT = 0.15;

/** The pairs of colors the components draw one over the other. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { text: 'foreground', background: 'background', minimum: 4.5 },
  { text: 'card-foreground', background: 'card', minimum: 4.5 },
  { text: 'popover-foreground', background: 'popover', minimum: 4.5 },
  { text: 'primary-foreground', background: 'primary', minimum: 4.5 },
  // Links and outlined buttons write with the primary color.
  { text: 'primary', background: 'background', minimum: 4.5 },
  { text: 'primary', background: 'card', minimum: 4.5 },
  { text: 'primary', background: 'primary', minimum: 4.5, tint: SOFT_TINT },
  { text: 'secondary-foreground', background: 'secondary', minimum: 4.5 },
  { text: 'accent-foreground', background: 'accent', minimum: 4.5 },
  { text: 'muted-foreground', background: 'background', minimum: 4.5 },
  { text: 'muted-foreground', background: 'card', minimum: 4.5 },
  { text: 'muted-foreground', background: 'muted', minimum: 4.5 },
  { text: 'destructive', background: 'background', minimum: 4.5 },
  { text: 'destructive', background: 'card', minimum: 4.5 },
  { text: 'destructive-foreground', background: 'destructive-solid', minimum: 4.5 },
  { text: 'sidebar-foreground', background: 'sidebar', minimum: 4.5 },
  { text: 'sidebar-accent-foreground', background: 'sidebar-accent', minimum: 4.5 },
  { text: 'ring', background: 'background', minimum: 3 },
];

export interface ContrastResult extends ContrastPair {
  readonly scheme: ThemeScheme;
  readonly ratio: number;
  readonly passes: boolean;
}

const WHITE: Oklch = { l: 1, c: 0, h: 0, a: 1 };

function read(colors: ThemeColors, token: ColorToken): Oklch {
  return parseColor(colors[token]) ?? WHITE;
}

/** Keys of the names of a pair in the texts, under `theme.names`. */
export function pairNames({ text, background, tint }: ContrastPair): {
  text: string;
  background: string;
} {
  if (tint !== undefined) {
    return { text: 'tag', background: 'tagBackground' };
  }
  return { text: text === 'primary' ? 'link' : text, background };
}

/** CSS background of a pair, to show a sample of it. */
export function pairBackground(colors: ThemeColors, { background, tint }: ContrastPair): string {
  return tint === undefined
    ? colors[background]
    : `color-mix(in oklab, ${colors[background]} ${tint * 100}%, ${colors.background})`;
}

export function measurePair(
  colors: ThemeColors,
  pair: ContrastPair,
  scheme: ThemeScheme,
): ContrastResult {
  const background = read(colors, pair.background);
  const text = read(colors, pair.text);
  const { tint } = pair;
  const ratio =
    tint === undefined
      ? contrastRatio(text, background, read(colors, 'background'))
      : Math.min(
          ...(['background', 'card'] as const).map((token) =>
            contrastRatio(text, { ...background, a: tint }, read(colors, token)),
          ),
        );
  // Compared as it is shown, with one decimal cut: 4.49 is not 4.5.
  return { ...pair, scheme, ratio: Math.floor(ratio * 100) / 100, passes: ratio >= pair.minimum };
}

export function measureTheme(theme: Theme): readonly ContrastResult[] {
  return (['light', 'dark'] as const).flatMap((scheme) =>
    CONTRAST_PAIRS.map((pair) => measurePair(theme.colors[scheme], pair, scheme)),
  );
}

/**
 * The colors with every text readable over its backgrounds. Each text moves only in lightness and as
 * little as it can. The primary color goes first, since the text over it depends on it.
 */
export function fixContrast(colors: ThemeColors): ThemeColors {
  const result: Record<ColorToken, string> = { ...colors };
  const base = read(colors, 'background');
  const texts = ['primary', ...new Set(CONTRAST_PAIRS.map((pair) => pair.text))].filter(
    (token, index, all) => all.indexOf(token) === index,
  ) as ColorToken[];
  for (const token of texts) {
    const pairs = CONTRAST_PAIRS.filter((pair) => pair.text === token);
    if (pairs.every((pair) => measurePair(result, pair, 'light').passes)) {
      continue;
    }
    // A little over the minimum, so that rounding when it is written in hex does not bring it below.
    const minimum = pairs[0].minimum + 0.05;
    const color = { ...read(result, token), a: 1 };
    const fixed = reachContrast(
      color,
      pairs.flatMap(({ background, tint }): (Oklch | OwnBackground)[] =>
        tint === undefined
          ? [read(result, background)]
          : [
              { alpha: tint, over: base },
              { alpha: tint, over: read(result, 'card') },
            ],
      ),
      minimum,
      base,
    );
    if (fixed !== null) {
      result[token] = formatColor(fixed);
    }
  }
  return result;
}
