/**
 * Whether an address can be opened from code (`location.assign`, `window.open`): one that does not
 * run a script. Addresses bound to `href` in a template already go through Angular's own check.
 */
export function cyrIsSafeUrl(url: string): boolean {
  // Browsers drop tabs, new lines and control characters from an address, so "java\tscript:" is
  // still a script: they are removed before looking at the scheme.
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url.replace(/[\u0000-\u0020\u007f]/g, ''))?.[1]?.toLowerCase();
  return scheme !== 'javascript' && scheme !== 'vbscript' && scheme !== 'data';
}
