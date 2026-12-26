import { compactTheme, readTheme, type Theme } from './theme-model';

/** Start of the fragment of a shared link: `/theme#theme=…`. The server never sees it. */
const PREFIX = 'theme=';
/** Longest link that is read. A theme with every value changed takes about 5,000 characters. */
const LIMIT = 20_000;

/** The theme as the fragment of a link. */
export function themeFragment(theme: Theme): string {
  const bytes = new TextEncoder().encode(JSON.stringify(compactTheme(theme)));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return PREFIX + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The theme of a fragment; `null` when it has none, and `'broken'` when it cannot be read. */
export function readFragment(fragment: string): Theme | 'broken' | null {
  const text = fragment.replace(/^#/, '');
  if (!text.startsWith(PREFIX)) {
    return null;
  }
  const code = text.slice(PREFIX.length);
  if (code.length > LIMIT || !/^[\w-]+$/.test(code)) {
    return 'broken';
  }
  try {
    const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return (
      readTheme(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))) ?? 'broken'
    );
  } catch {
    return 'broken';
  }
}
