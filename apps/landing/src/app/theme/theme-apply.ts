import { cyrStyles } from '@cyrvane/ui';
import { themeVariables } from './theme-css';
import { loadFont } from './theme-fonts';
import type { Theme, ThemeScheme } from './theme-model';
import { readFragment } from './theme-share';

/** The site paints its pages with variables of its own; in a preview they follow the theme. */
const SITE_VARIABLES: Readonly<Record<string, string>> = {
  '--font-body': 'var(--ui-font)',
  '--font-title': 'var(--ui-font)',
  '--site-paper': 'var(--background)',
  '--site-card': 'var(--card)',
  '--site-ink': 'var(--foreground)',
  '--site-ink-soft': 'var(--foreground)',
  '--site-muted': 'var(--muted-foreground)',
  '--site-line': 'var(--border)',
  '--site-code': 'var(--muted)',
  '--site-frame': 'var(--muted)',
  '--site-accent': 'var(--primary)',
  '--site-accent-2': 'var(--primary)',
};

/** Dresses a document with a theme: its variables, the class of its style, the mode and its fonts. */
export function applyTheme(document: Document, theme: Theme, scheme: ThemeScheme): void {
  const root = document.documentElement;
  const variables: Record<string, string> = { ...themeVariables(theme, scheme), ...SITE_VARIABLES };
  // A theme that goes back to the shadow of the library has none of its own.
  for (const name of [...root.style].filter(
    (item) => item.startsWith('--shadow') && !(item in variables),
  )) {
    root.style.removeProperty(name);
  }
  for (const [name, value] of Object.entries(variables)) {
    if (root.style.getPropertyValue(name) !== value) {
      root.style.setProperty(name, value);
    }
  }
  // The frame has the scroll bar of its own page: no room kept for one that is not there.
  root.style.scrollbarGutter = 'auto';
  root.classList.toggle('dark', scheme === 'dark');
  for (const style of cyrStyles) {
    root.classList.toggle(`cyr-${style}`, style === theme.style && style !== 'quartz');
  }
  void loadFont(document, theme.font);
  void loadFont(document, theme.mono);
}

/** A preview opened in a tab of its own has no editor around it: the theme comes in its address. */
export function applyThemeFromAddress(document: Document): void {
  const location = document.defaultView?.location;
  const theme = readFragment(location?.hash ?? '');
  if (theme !== null && theme !== 'broken') {
    applyTheme(
      document,
      theme,
      new URLSearchParams(location?.search).get('scheme') === 'dark' ? 'dark' : 'light',
    );
  }
}
