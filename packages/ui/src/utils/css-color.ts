/**
 * A color of the data that is safe to write in a style or in a drawing, or undefined, for the default one to be used.
 * Data can come from someone else: a text with more than a color in it could add its own rules, or make the browser
 * ask a server for a picture. Any color of CSS is one (`#1d4ed8`, `teal`, `oklch(…)`, `var(--brand, teal)`,
 * `color-mix(…)`), and so is a gradient of the page, `url(#id)`, which asks nobody.
 */
export function cyrSafeColor(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 200) {
    return undefined;
  }
  const plain = /^[\p{L}\p{N}_\s#%.,()/+*-]+$/u.test(value) && !/\/\*|(?:url|src|image|image-set|element|paint)\s*\(/i.test(value);
  return plain || /^url\(#[\w-]+\)$/.test(value) ? value : undefined;
}
