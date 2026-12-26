export interface PrimaryTokens {
  color: string;
  foreground: string;
  text: string;
}

export interface PrimaryOption {
  id: string;
  light: PrimaryTokens;
  dark: PrimaryTokens;
}

export interface SurfaceTokens {
  swatch: string;
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  input: string;
  /** Page background behind the content; `background` when absent. */
  paper?: string;
  /** Background of code blocks; `muted` when absent. */
  code?: string;
  /** Background of demo frames; `secondary` when absent. */
  frame?: string;
}

export interface SurfaceOption {
  id: string;
  light: SurfaceTokens;
  dark: SurfaceTokens;
}

/** Primary colors of the site menu, also starting points of the theme editor. */
export const PRIMARY_OPTIONS: readonly PrimaryOption[] = [
  {
    id: 'noir',
    light: {
      color: 'oklch(0.22 0.008 230)',
      foreground: 'oklch(0.985 0.002 220)',
      text: 'oklch(0.42 0.05 235)',
    },
    dark: {
      color: 'oklch(0.93 0.004 220)',
      foreground: 'oklch(0.2 0.006 230)',
      text: 'oklch(0.8 0.05 220)',
    },
  },
  {
    id: 'emerald',
    light: {
      color: '#059669',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.12 163)',
    },
    dark: {
      color: '#34d399',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.78 0.12 163)',
    },
  },
  {
    id: 'green',
    light: {
      color: '#16a34a',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.14 149)',
    },
    dark: {
      color: '#4ade80',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.8 0.16 149)',
    },
  },
  {
    id: 'lime',
    light: {
      color: '#65a30d',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.42 0.12 119)',
    },
    dark: {
      color: '#a3e635',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.84 0.18 119)',
    },
  },
  {
    id: 'orange',
    light: {
      color: '#EA580E',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.48 0.16 41)',
    },
    dark: {
      color: '#FF8904',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.8 0.14 55)',
    },
  },
  {
    id: 'amber',
    light: {
      color: '#d97706',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.48 0.13 58)',
    },
    dark: {
      color: '#fbbf24',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.84 0.14 75)',
    },
  },
  {
    id: 'yellow',
    light: {
      color: '#ca8a04',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.45 0.11 76)',
    },
    dark: {
      color: '#facc15',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.88 0.14 90)',
    },
  },
  {
    id: 'teal',
    light: {
      color: '#0d9488',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.09 184)',
    },
    dark: {
      color: '#2dd4bf',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.8 0.12 184)',
    },
  },
  {
    id: 'cyan',
    light: {
      color: '#0891b2',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.1 205)',
    },
    dark: {
      color: '#22d3ee',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.8 0.12 210)',
    },
  },
  {
    id: 'sky',
    light: {
      color: '#0284c7',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.12 237)',
    },
    dark: {
      color: '#38bdf8',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.78 0.12 232)',
    },
  },
  {
    id: 'blue',
    light: {
      color: '#2563eb',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.18 262)',
    },
    dark: {
      color: '#60a5fa',
      foreground: 'oklch(0.205 0 0)',
      text: 'oklch(0.78 0.12 254)',
    },
  },
  {
    id: 'indigo',
    light: {
      color: '#4f46e5',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.18 277)',
    },
    dark: {
      color: '#818cf8',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.78 0.14 277)',
    },
  },
  {
    id: 'violet',
    light: {
      color: '#7c3aed',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.2 293)',
    },
    dark: {
      color: '#a78bfa',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.8 0.14 293)',
    },
  },
  {
    id: 'purple',
    light: {
      color: '#9333ea',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.2 304)',
    },
    dark: {
      color: '#c084fc',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.8 0.14 305)',
    },
  },
  {
    id: 'fuchsia',
    light: {
      color: '#c026d3',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.2 322)',
    },
    dark: {
      color: '#e879f9',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.82 0.16 322)',
    },
  },
  {
    id: 'pink',
    light: {
      color: '#db2777',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.18 0)',
    },
    dark: {
      color: '#f472b6',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.82 0.14 350)',
    },
  },
  {
    id: 'rose',
    light: {
      color: '#e11d48',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.18 17)',
    },
    dark: {
      color: '#fb7185',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.82 0.14 13)',
    },
  },
  {
    id: 'red',
    light: {
      color: '#dc2626',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.45 0.18 27)',
    },
    dark: {
      color: '#f87171',
      foreground: 'oklch(0.985 0 0)',
      text: 'oklch(0.8 0.14 22)',
    },
  },
];

/** Surfaces of the site menu: background, cards, borders and grays. */
export const SURFACE_OPTIONS: readonly SurfaceOption[] = [
  {
    // Brand surface ("future white" / graphite): cool grays with a faint blue tint.
    id: 'frost',
    light: {
      swatch: '#dfe5e8',
      background: 'oklch(0.985 0.002 220)',
      foreground: 'oklch(0.2 0.008 230)',
      card: 'oklch(0.985 0.002 220)',
      cardForeground: 'oklch(0.2 0.008 230)',
      popover: 'oklch(0.99 0.002 220)',
      popoverForeground: 'oklch(0.2 0.008 230)',
      secondary: 'oklch(0.94 0.005 220)',
      secondaryForeground: 'oklch(0.3 0.008 230)',
      muted: 'oklch(0.94 0.005 220)',
      mutedForeground: 'oklch(0.47 0.012 225)',
      accent: 'oklch(0.94 0.005 220)',
      accentForeground: 'oklch(0.22 0.008 230)',
      border: 'oklch(0.87 0.006 220)',
      input: 'oklch(0.86 0.006 220)',
      paper: 'oklch(0.955 0.004 220)',
      code: 'oklch(0.935 0.005 220)',
      frame: 'oklch(0.94 0.005 220)',
    },
    dark: {
      swatch: '#2a3034',
      background: 'oklch(0.2 0.006 230)',
      foreground: 'oklch(0.95 0.004 220)',
      card: 'oklch(0.215 0.007 230)',
      cardForeground: 'oklch(0.95 0.004 220)',
      popover: 'oklch(0.235 0.007 230)',
      popoverForeground: 'oklch(0.95 0.004 220)',
      secondary: 'oklch(0.28 0.008 230)',
      secondaryForeground: 'oklch(0.9 0.005 220)',
      muted: 'oklch(0.28 0.008 230)',
      mutedForeground: 'oklch(0.76 0.01 220)',
      accent: 'oklch(0.28 0.008 230)',
      accentForeground: 'oklch(0.95 0.004 220)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
      paper: 'oklch(0.185 0.006 230)',
      code: 'oklch(0.235 0.007 230)',
      frame: 'oklch(0.24 0.007 230)',
    },
  },
  {
    id: 'zinc',
    light: {
      swatch: '#71717a',
      background: 'oklch(1 0 0)',
      foreground: 'oklch(0.145 0 0)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.145 0 0)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.145 0 0)',
      secondary: 'oklch(0.97 0 0)',
      secondaryForeground: 'oklch(0.205 0 0)',
      muted: 'oklch(0.97 0 0)',
      mutedForeground: 'oklch(0.45 0 0)',
      accent: 'oklch(0.97 0 0)',
      accentForeground: 'oklch(0.205 0 0)',
      border: 'oklch(0.922 0 0)',
      input: 'oklch(0.922 0 0)',
    },
    dark: {
      swatch: '#a1a1aa',
      background: 'oklch(0.145 0 0)',
      foreground: 'oklch(0.985 0 0)',
      card: 'oklch(0.205 0 0)',
      cardForeground: 'oklch(0.985 0 0)',
      popover: 'oklch(0.205 0 0)',
      popoverForeground: 'oklch(0.985 0 0)',
      secondary: 'oklch(0.269 0 0)',
      secondaryForeground: 'oklch(0.985 0 0)',
      muted: 'oklch(0.269 0 0)',
      mutedForeground: 'oklch(0.78 0 0)',
      accent: 'oklch(0.269 0 0)',
      accentForeground: 'oklch(0.985 0 0)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'slate',
    light: {
      swatch: '#64748b',
      background: 'oklch(0.985 0.002 247.839)',
      foreground: 'oklch(0.208 0.042 265.755)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.208 0.042 265.755)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.208 0.042 265.755)',
      secondary: 'oklch(0.968 0.007 247.896)',
      secondaryForeground: 'oklch(0.208 0.042 265.755)',
      muted: 'oklch(0.968 0.007 247.896)',
      mutedForeground: 'oklch(0.45 0.03 257)',
      accent: 'oklch(0.968 0.007 247.896)',
      accentForeground: 'oklch(0.208 0.042 265.755)',
      border: 'oklch(0.929 0.013 255.508)',
      input: 'oklch(0.929 0.013 255.508)',
    },
    dark: {
      swatch: '#94a3b8',
      background: 'oklch(0.129 0.042 264.695)',
      foreground: 'oklch(0.984 0.003 247.858)',
      card: 'oklch(0.208 0.042 265.755)',
      cardForeground: 'oklch(0.984 0.003 247.858)',
      popover: 'oklch(0.208 0.042 265.755)',
      popoverForeground: 'oklch(0.984 0.003 247.858)',
      secondary: 'oklch(0.279 0.041 260.031)',
      secondaryForeground: 'oklch(0.984 0.003 247.858)',
      muted: 'oklch(0.279 0.041 260.031)',
      mutedForeground: 'oklch(0.78 0.03 257)',
      accent: 'oklch(0.279 0.041 260.031)',
      accentForeground: 'oklch(0.984 0.003 247.858)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'gray',
    light: {
      swatch: '#6b7280',
      background: 'oklch(0.985 0.002 247.839)',
      foreground: 'oklch(0.21 0.034 264.665)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.21 0.034 264.665)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.21 0.034 264.665)',
      secondary: 'oklch(0.967 0.003 264.542)',
      secondaryForeground: 'oklch(0.21 0.034 264.665)',
      muted: 'oklch(0.967 0.003 264.542)',
      mutedForeground: 'oklch(0.45 0.02 264)',
      accent: 'oklch(0.967 0.003 264.542)',
      accentForeground: 'oklch(0.21 0.034 264.665)',
      border: 'oklch(0.928 0.006 264.531)',
      input: 'oklch(0.928 0.006 264.531)',
    },
    dark: {
      swatch: '#9ca3af',
      background: 'oklch(0.145 0.022 261.692)',
      foreground: 'oklch(0.985 0.002 247.839)',
      card: 'oklch(0.21 0.034 264.665)',
      cardForeground: 'oklch(0.985 0.002 247.839)',
      popover: 'oklch(0.21 0.034 264.665)',
      popoverForeground: 'oklch(0.985 0.002 247.839)',
      secondary: 'oklch(0.278 0.033 256.848)',
      secondaryForeground: 'oklch(0.985 0.002 247.839)',
      muted: 'oklch(0.278 0.033 256.848)',
      mutedForeground: 'oklch(0.78 0.02 261)',
      accent: 'oklch(0.278 0.033 256.848)',
      accentForeground: 'oklch(0.985 0.002 247.839)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'neutral',
    light: {
      swatch: '#737373',
      background: 'oklch(0.985 0 0)',
      foreground: 'oklch(0.205 0 0)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.205 0 0)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.205 0 0)',
      secondary: 'oklch(0.97 0 0)',
      secondaryForeground: 'oklch(0.205 0 0)',
      muted: 'oklch(0.97 0 0)',
      mutedForeground: 'oklch(0.45 0 0)',
      accent: 'oklch(0.97 0 0)',
      accentForeground: 'oklch(0.205 0 0)',
      border: 'oklch(0.922 0 0)',
      input: 'oklch(0.922 0 0)',
    },
    dark: {
      swatch: '#a3a3a3',
      background: 'oklch(0.145 0 0)',
      foreground: 'oklch(0.985 0 0)',
      card: 'oklch(0.205 0 0)',
      cardForeground: 'oklch(0.985 0 0)',
      popover: 'oklch(0.205 0 0)',
      popoverForeground: 'oklch(0.985 0 0)',
      secondary: 'oklch(0.269 0 0)',
      secondaryForeground: 'oklch(0.985 0 0)',
      muted: 'oklch(0.269 0 0)',
      mutedForeground: 'oklch(0.78 0 0)',
      accent: 'oklch(0.269 0 0)',
      accentForeground: 'oklch(0.985 0 0)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'stone',
    light: {
      swatch: '#78716c',
      background: 'oklch(0.985 0.001 106.423)',
      foreground: 'oklch(0.216 0.006 56.043)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.216 0.006 56.043)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.216 0.006 56.043)',
      secondary: 'oklch(0.97 0.001 106.424)',
      secondaryForeground: 'oklch(0.216 0.006 56.043)',
      muted: 'oklch(0.97 0.001 106.424)',
      mutedForeground: 'oklch(0.45 0.01 58)',
      accent: 'oklch(0.97 0.001 106.424)',
      accentForeground: 'oklch(0.216 0.006 56.043)',
      border: 'oklch(0.923 0.003 48.717)',
      input: 'oklch(0.923 0.003 48.717)',
    },
    dark: {
      swatch: '#a8a29e',
      background: 'oklch(0.147 0.004 49.25)',
      foreground: 'oklch(0.985 0.001 106.423)',
      card: 'oklch(0.216 0.006 56.043)',
      cardForeground: 'oklch(0.985 0.001 106.423)',
      popover: 'oklch(0.216 0.006 56.043)',
      popoverForeground: 'oklch(0.985 0.001 106.423)',
      secondary: 'oklch(0.268 0.007 34.298)',
      secondaryForeground: 'oklch(0.985 0.001 106.423)',
      muted: 'oklch(0.268 0.007 34.298)',
      mutedForeground: 'oklch(0.78 0.01 56)',
      accent: 'oklch(0.268 0.007 34.298)',
      accentForeground: 'oklch(0.985 0.001 106.423)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'soho',
    light: {
      swatch: '#5a5a6e',
      background: 'oklch(0.985 0.004 286)',
      foreground: 'oklch(0.22 0.03 286)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.22 0.03 286)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.22 0.03 286)',
      secondary: 'oklch(0.96 0.01 286)',
      secondaryForeground: 'oklch(0.22 0.03 286)',
      muted: 'oklch(0.96 0.01 286)',
      mutedForeground: 'oklch(0.45 0.03 286)',
      accent: 'oklch(0.96 0.01 286)',
      accentForeground: 'oklch(0.22 0.03 286)',
      border: 'oklch(0.91 0.015 286)',
      input: 'oklch(0.91 0.015 286)',
    },
    dark: {
      swatch: '#8b8ba3',
      background: 'oklch(0.16 0.02 286)',
      foreground: 'oklch(0.98 0.004 286)',
      card: 'oklch(0.22 0.03 286)',
      cardForeground: 'oklch(0.98 0.004 286)',
      popover: 'oklch(0.22 0.03 286)',
      popoverForeground: 'oklch(0.98 0.004 286)',
      secondary: 'oklch(0.28 0.03 286)',
      secondaryForeground: 'oklch(0.98 0.004 286)',
      muted: 'oklch(0.28 0.03 286)',
      mutedForeground: 'oklch(0.78 0.03 286)',
      accent: 'oklch(0.28 0.03 286)',
      accentForeground: 'oklch(0.98 0.004 286)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'viva',
    light: {
      swatch: '#6b7c6e',
      background: 'oklch(0.985 0.004 145)',
      foreground: 'oklch(0.22 0.025 145)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.22 0.025 145)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.22 0.025 145)',
      secondary: 'oklch(0.96 0.01 145)',
      secondaryForeground: 'oklch(0.22 0.025 145)',
      muted: 'oklch(0.96 0.01 145)',
      mutedForeground: 'oklch(0.45 0.025 145)',
      accent: 'oklch(0.96 0.01 145)',
      accentForeground: 'oklch(0.22 0.025 145)',
      border: 'oklch(0.91 0.015 145)',
      input: 'oklch(0.91 0.015 145)',
    },
    dark: {
      swatch: '#8fa193',
      background: 'oklch(0.16 0.02 145)',
      foreground: 'oklch(0.98 0.004 145)',
      card: 'oklch(0.22 0.025 145)',
      cardForeground: 'oklch(0.98 0.004 145)',
      popover: 'oklch(0.22 0.025 145)',
      popoverForeground: 'oklch(0.98 0.004 145)',
      secondary: 'oklch(0.28 0.025 145)',
      secondaryForeground: 'oklch(0.98 0.004 145)',
      muted: 'oklch(0.28 0.025 145)',
      mutedForeground: 'oklch(0.78 0.02 145)',
      accent: 'oklch(0.28 0.025 145)',
      accentForeground: 'oklch(0.98 0.004 145)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
  {
    id: 'ocean',
    light: {
      swatch: '#5b7c99',
      background: 'oklch(0.985 0.006 230)',
      foreground: 'oklch(0.22 0.03 230)',
      card: 'oklch(1 0 0)',
      cardForeground: 'oklch(0.22 0.03 230)',
      popover: 'oklch(1 0 0)',
      popoverForeground: 'oklch(0.22 0.03 230)',
      secondary: 'oklch(0.96 0.012 230)',
      secondaryForeground: 'oklch(0.22 0.03 230)',
      muted: 'oklch(0.96 0.012 230)',
      mutedForeground: 'oklch(0.45 0.03 230)',
      accent: 'oklch(0.96 0.012 230)',
      accentForeground: 'oklch(0.22 0.03 230)',
      border: 'oklch(0.91 0.018 230)',
      input: 'oklch(0.91 0.018 230)',
    },
    dark: {
      swatch: '#7f9db8',
      background: 'oklch(0.16 0.025 230)',
      foreground: 'oklch(0.98 0.006 230)',
      card: 'oklch(0.22 0.03 230)',
      cardForeground: 'oklch(0.98 0.006 230)',
      popover: 'oklch(0.22 0.03 230)',
      popoverForeground: 'oklch(0.98 0.006 230)',
      secondary: 'oklch(0.28 0.03 230)',
      secondaryForeground: 'oklch(0.98 0.006 230)',
      muted: 'oklch(0.28 0.03 230)',
      mutedForeground: 'oklch(0.78 0.025 230)',
      accent: 'oklch(0.28 0.03 230)',
      accentForeground: 'oklch(0.98 0.006 230)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
    },
  },
];
