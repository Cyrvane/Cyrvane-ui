const FORMULA_START = /^[=+\-@\t\r]/;
/**
 * A signed number, maybe with a currency sign or a percent: "-5", "+1,234.50", "-$5.00", "-5 %".
 * Each space can be read in one way only, so a long text is checked in one pass.
 */
const SIGNED_NUMBER = /^[-+]\s*(?:\p{Sc}\s*)?\d[\d\s.,]*(?:%|\p{Sc})?$/u;

/**
 * Makes a text safe for a CSV file that a spreadsheet program opens. A text that starts with `=`,
 * `+`, `-`, `@`, a tab or a carriage return is run there as a formula, so it gets an apostrophe
 * before it, which those programs read as "this is text". Signed numbers are left as they are.
 */
export function cyrEscapeCsvFormula(text: string): string {
  return FORMULA_START.test(text) && !SIGNED_NUMBER.test(text) ? `'${text}` : text;
}
