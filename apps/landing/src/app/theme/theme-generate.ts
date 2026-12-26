import { contrastRatio, formatColor, reachContrast, toGamut, type Oklch } from './theme-color';
import { SOFT_TINT, fixContrast } from './theme-contrast';
import { DEFAULT_COLORS, type ColorToken, type ThemeColors, type ThemeScheme } from './theme-model';

export type SurfaceTone = 'neutral' | 'tinted';

/** What changes between two themes of the same brand color. Without one the surfaces and the accent keep its hue. */
export interface ThemeVariation {
  /** Degrees from the brand to the hue of the surfaces. */
  readonly surface: number;
  /** From 0 to 1, how far the page is from white or black: with more, the cards stand out more. */
  readonly depth: number;
  /** From 0 to 1, how much color the surfaces have, within their tone. */
  readonly tint: number;
  /** Degrees from the brand to the hue of the accent: hovered and selected items. */
  readonly accent: number;
  /** How much color the accent has. */
  readonly accentChroma: number;
  /** Degrees from the brand to each series of the charts. */
  readonly charts: readonly number[];
}

/** Hues that go well together, from the closest to the brand to the opposite one. */
const HARMONIES: readonly (readonly number[])[] = [
  [0, 30, 330, 60, 300, 90, 270, 180],
  [0, 180, 30, 210, 330, 150, 60, 240],
  [0, 120, 240, 30, 150, 270, 60, 180],
  [0, 150, 210, 60, 300, 105, 255, 30],
  [0, 90, 180, 270, 45, 135, 225, 315],
];

/** Another variation, with the surfaces away from the ones of the last one so that they are seen to change. */
export function randomVariation(
  random: () => number = Math.random,
  last?: ThemeVariation,
): ThemeVariation {
  const charts = HARMONIES[Math.floor(random() * HARMONIES.length)];
  return {
    surface: (random() - 0.5) * 120,
    depth: last === undefined ? random() : (last.depth + 0.3 + random() * 0.4) % 1,
    tint: random(),
    accent: charts[Math.floor(random() * 4)],
    accentChroma: 0.02 + random() * 0.04,
    charts,
  };
}

/** A lively color for a brand, with a hue away from the last one so the change is seen. */
export function randomBrand(last: Oklch, random: () => number = Math.random): Oklch {
  return toGamut({
    l: 0.48 + random() * 0.16,
    c: 0.12 + random() * 0.1,
    h: (last.h + 40 + random() * 280) % 360,
    a: 1,
  });
}

const gray = (l: number, c: number, h: number, a = 1): Oklch => toGamut({ l, c, h, a });

/** White or near black, whichever reads better over a color; white when both do. */
export function textOver(background: Oklch, hue = 0, tint = 0): Oklch {
  const light = gray(0.985, tint * 0.3, hue);
  const dark = gray(0.18, tint, hue);
  return contrastRatio(light, background) >= 4.5 ||
    contrastRatio(light, background) >= contrastRatio(dark, background)
    ? light
    : dark;
}

function build(
  brand: Oklch,
  scheme: ThemeScheme,
  tone: SurfaceTone,
  variation?: ThemeVariation,
): ThemeColors {
  const dark = scheme === 'dark';
  // A gray brand has no hue to tint the surfaces with. A neutral surface is gray, at most warm or cool.
  const tint =
    brand.c < 0.02
      ? 0
      : tone === 'neutral'
        ? (variation?.tint ?? 0) * 0.006
        : variation === undefined
          ? Math.min(0.018, brand.c * 0.12)
          : 0.012 + variation.tint * 0.016;
  const h = (brand.h + (variation?.surface ?? 0) + 360) % 360;
  const depth = variation?.depth ?? 0;
  // Lightness of the page; the other surfaces keep their distance to it.
  const page = dark
    ? variation === undefined
      ? 0.17
      : 0.14 + depth * 0.09
    : 0.993 - depth * 0.043;
  const background = gray(page, dark ? tint : tint * (0.2 + depth * 0.8), h);
  const card = dark ? gray(page + 0.045, tint, h) : gray(1, 0, h);
  const softness = dark ? page + 0.105 : page - 0.031;
  const soft = gray(softness, dark ? tint : tint * (0.6 + depth * 0.4), h);
  const ink = dark ? gray(0.975, tint * 0.4, h) : gray(0.17, tint, h);
  // The brand is kept when links and tags can be read with it; if not, it moves in lightness.
  const primary =
    reachContrast(
      { ...brand, a: 1 },
      [background, card, { alpha: SOFT_TINT, over: background }, { alpha: SOFT_TINT, over: card }],
      4.55,
      background,
      dark ? 'lighter' : 'darker',
    ) ?? ink;
  const primaryText = textOver(primary, h, tint);
  const ring = reachContrast({ ...primary, c: primary.c * 0.8 }, [background], 3.05) ?? primary;
  const line = dark ? { l: 1, c: 0, h: 0, a: 0.1 } : gray(page - 0.078, tint * 0.6, h);
  const field = dark ? { l: 1, c: 0, h: 0, a: 0.15 } : gray(page - 0.098, tint * 0.6, h);
  const charts = chartColors(brand, dark, variation?.charts);
  const accentHue = (brand.h + (variation?.accent ?? 0)) % 360;
  const accent =
    variation === undefined
      ? soft
      : gray(
          dark ? softness + 0.03 : softness - 0.012,
          variation.accentChroma * (dark ? 1.2 : 0.8),
          accentHue,
        );
  const accentText =
    variation === undefined
      ? dark
        ? ink
        : gray(0.24, tint, h)
      : gray(dark ? 0.94 : 0.32, variation.accentChroma * 1.5, accentHue);

  const colors: Partial<Record<ColorToken, Oklch>> = {
    background,
    foreground: ink,
    card,
    'card-foreground': ink,
    popover: card,
    'popover-foreground': ink,
    primary,
    'primary-foreground': primaryText,
    secondary: soft,
    'secondary-foreground': dark ? ink : gray(0.24, tint, h),
    muted: soft,
    'muted-foreground': dark ? gray(0.74, tint, h) : gray(0.5, tint, h),
    accent,
    'accent-foreground': accentText,
    border: line,
    input: field,
    ring,
    sidebar: dark ? gray(page + 0.03, tint, h) : gray(page - 0.013, tint * (0.4 + depth * 0.6), h),
    'sidebar-foreground': ink,
    'sidebar-primary': primary,
    'sidebar-primary-foreground': primaryText,
    'sidebar-accent': accent,
    'sidebar-accent-foreground': accentText,
    'sidebar-border': line,
    'sidebar-ring': ring,
  };
  const written = Object.fromEntries(
    Object.entries({ ...colors, ...charts }).map(([token, color]) => [token, formatColor(color)]),
  );
  const result = fixContrast({ ...DEFAULT_COLORS[scheme], ...written });
  return { ...result, 'chart-1': result.primary };
}

/** Eight series that start at the brand and go round the hues, with the lightness going up and down so neighbors differ. */
function chartColors(
  brand: Oklch,
  dark: boolean,
  hues: readonly number[] = [0, 150, 60, 210, 105, 300, 30, 255],
): Partial<Record<ColorToken, Oklch>> {
  const start = brand.c < 0.02 ? 250 : brand.h;
  const chroma = Math.min(0.17, Math.max(0.1, brand.c));
  return Object.fromEntries(
    hues.map((shift, index) => [
      `chart-${index + 1}`,
      toGamut({
        l: (dark ? 0.68 : 0.58) + (index % 2 === 0 ? 0 : 0.05),
        c: chroma,
        h: (start + shift) % 360,
        a: 1,
      }),
    ]),
  );
}

/** A whole set of colors, light and dark, from one brand color. Every pair of text and background reaches AA. */
export function generateColors(
  brand: Oklch,
  tone: SurfaceTone,
  variation?: ThemeVariation,
): Readonly<Record<ThemeScheme, ThemeColors>> {
  return {
    light: build(brand, 'light', tone, variation),
    dark: build(brand, 'dark', tone, variation),
  };
}
