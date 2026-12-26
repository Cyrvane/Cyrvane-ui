import type { CyrStyle } from '@cyrvane/ui';
import type { PrimaryOption, SurfaceOption } from '../core/theme/palettes';
import { contrastRatio, formatColor, parseColor, type Oklch } from './theme-color';
import { generateColors, textOver, type SurfaceTone } from './theme-generate';
import {
  DEFAULT_THEME,
  applyStyle,
  type ColorToken,
  type Theme,
  type ThemeColors,
  type ThemeNumber,
  type ThemeScheme,
} from './theme-model';

export interface ThemePreset {
  /** Key of its name in the texts (`theme.presets.<id>`). */
  readonly id: string;
  readonly theme: Theme;
}

interface Recipe {
  readonly brand: string;
  readonly tone: SurfaceTone;
  readonly style: CyrStyle;
  readonly font?: string;
  readonly mono?: string;
  readonly numbers?: Partial<Record<ThemeNumber, number>>;
  readonly colors?: Readonly<Record<ThemeScheme, Partial<Record<ColorToken, string>>>>;
}

/** Ready-made themes. Their colors come from one brand color, so every text keeps its contrast. */
const RECIPES: Readonly<Record<string, Recipe>> = {
  cobalt: { brand: '#2563eb', tone: 'neutral', style: 'quartz', font: 'Geist', mono: 'Geist Mono' },
  grove: { brand: '#15803d', tone: 'tinted', style: 'linen', font: 'Figtree' },
  ember: {
    brand: '#c2410c',
    tone: 'tinted',
    style: 'quartz',
    font: 'Outfit',
    numbers: { radius: 0.75 },
  },
  orchid: {
    brand: '#7c3aed',
    tone: 'tinted',
    style: 'clay',
    font: 'Plus Jakarta Sans',
    numbers: { shadowBlur: 10, shadowY: 3, shadowOpacity: 0.12 },
  },
  blush: {
    brand: '#db2777',
    tone: 'tinted',
    style: 'pearl',
    font: 'Nunito',
    numbers: { weight: 600 },
  },
  lagoon: { brand: '#0e7490', tone: 'tinted', style: 'linen', font: 'Manrope' },
  gazette: {
    brand: '#7f1d1d',
    tone: 'tinted',
    style: 'quartz',
    font: 'Source Serif 4',
    numbers: { radius: 0.125, shadowOpacity: 0.05 },
  },
  terminal: {
    brand: '#16a34a',
    tone: 'neutral',
    style: 'basalt',
    font: 'JetBrains Mono',
    mono: 'JetBrains Mono',
  },
  poster: {
    brand: '#dc2626',
    tone: 'neutral',
    style: 'quartz',
    font: 'Space Grotesk',
    numbers: { radius: 0, weight: 700, shadowX: 4, shadowY: 4, shadowBlur: 0, shadowOpacity: 1 },
    colors: {
      light: {
        border: 'oklch(0.18 0 0)',
        input: 'oklch(0.18 0 0)',
        'sidebar-border': 'oklch(0.18 0 0)',
      },
      dark: {
        border: 'oklch(0.8 0 0)',
        input: 'oklch(0.8 0 0)',
        'sidebar-border': 'oklch(0.8 0 0)',
      },
    },
  },
  ledger: {
    brand: '#334155',
    tone: 'tinted',
    style: 'carbon',
    font: 'IBM Plex Sans',
    mono: 'IBM Plex Mono',
  },
};

function build({ brand, tone, style, font, mono, numbers, colors }: Recipe): Theme {
  const base = applyStyle(DEFAULT_THEME, style);
  const generated = generateColors(parseColor(brand) as Oklch, tone);
  return {
    ...base,
    colors: {
      light: { ...generated.light, ...colors?.light },
      dark: { ...generated.dark, ...colors?.dark },
    },
    numbers: { ...base.numbers, ...numbers },
    font: font ?? base.font,
    mono: mono ?? base.mono,
  };
}

export const THEME_PRESETS: readonly ThemePreset[] = [
  { id: 'default', theme: DEFAULT_THEME },
  ...Object.entries(RECIPES).map(([id, recipe]) => ({ id, theme: build(recipe) })),
];

/** The colors with a primary color of the site menu, in light and dark. */
export function withPrimary(theme: Theme, option: PrimaryOption): Theme {
  const paint = (scheme: ThemeScheme): ThemeColors => {
    const { color } = option[scheme];
    const written = parseColor(option[scheme].foreground) as Oklch;
    const primary = parseColor(color) as Oklch;
    // The text the menu pairs with some colors is hard to read over them; there it takes the other one.
    const foreground = formatColor(
      contrastRatio(written, primary) >= 4.5 ? written : textOver(primary),
    );
    return {
      ...theme.colors[scheme],
      primary: color,
      'primary-foreground': foreground,
      ring: color,
      // Also over a first series of its own: the charts go with the color that is chosen.
      'chart-1': color,
      'sidebar-primary': color,
      'sidebar-primary-foreground': foreground,
      'sidebar-ring': color,
    };
  };
  return { ...theme, colors: { light: paint('light'), dark: paint('dark') } };
}

/** The colors with a surface of the site menu, in light and dark. */
export function withSurface(theme: Theme, option: SurfaceOption): Theme {
  const paint = (scheme: ThemeScheme): ThemeColors => {
    const tokens = option[scheme];
    return {
      ...theme.colors[scheme],
      background: tokens.background,
      foreground: tokens.foreground,
      card: tokens.card,
      'card-foreground': tokens.cardForeground,
      popover: tokens.popover,
      'popover-foreground': tokens.popoverForeground,
      secondary: tokens.secondary,
      'secondary-foreground': tokens.secondaryForeground,
      muted: tokens.muted,
      'muted-foreground': tokens.mutedForeground,
      accent: tokens.accent,
      'accent-foreground': tokens.accentForeground,
      border: tokens.border,
      input: tokens.input,
      sidebar: tokens.card,
      'sidebar-foreground': tokens.cardForeground,
      'sidebar-accent': tokens.accent,
      'sidebar-accent-foreground': tokens.accentForeground,
      'sidebar-border': tokens.border,
    };
  };
  return { ...theme, colors: { light: paint('light'), dark: paint('dark') } };
}

/** The sidebar with the colors of the cards and the primary color. */
export function matchSidebar(theme: Theme): Theme {
  const paint = (scheme: ThemeScheme): ThemeColors => {
    const colors = theme.colors[scheme];
    return {
      ...colors,
      sidebar: colors.card,
      'sidebar-foreground': colors['card-foreground'],
      'sidebar-accent': colors.accent,
      'sidebar-accent-foreground': colors['accent-foreground'],
      'sidebar-border': colors.border,
      'sidebar-primary': colors.primary,
      'sidebar-primary-foreground': colors['primary-foreground'],
      'sidebar-ring': colors.ring,
    };
  };
  return { ...theme, colors: { light: paint('light'), dark: paint('dark') } };
}

export interface ColorShift {
  /** Degrees added to the hue. */
  readonly hue: number;
  /** Times the chroma. */
  readonly chroma: number;
  /** Added to the lightness, -0.3 to 0.3. */
  readonly lightness: number;
}

export const NO_SHIFT: ColorShift = { hue: 0, chroma: 1, lightness: 0 };
