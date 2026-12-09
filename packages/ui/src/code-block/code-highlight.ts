/** Kinds of token the built-in highlighter recognizes. */
export type CyrCodeTokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'literal'
  | 'function'
  | 'type'
  | 'property'
  | 'operator'
  | 'punctuation'
  | 'tag'
  | 'attribute';

export interface CyrCodeToken {
  text: string;
  kind: CyrCodeTokenKind;
}

const KEYWORDS = new Set(
  (
    'abstract as async await break case catch class const constructor continue debugger declare default delete do else enum ' +
    'export extends finally for from function get if implements import in infer instanceof interface is keyof let module ' +
    'namespace new of package private protected public readonly return satisfies set static super switch this throw try ' +
    'type typeof var void while with yield def elif except lambda pass raise fn pub use mut impl struct trait match ' +
    'echo then fi esac done local'
  ).split(' '),
);

const PRIMITIVES = new Set(['string', 'number', 'boolean', 'any', 'unknown', 'never', 'object', 'bigint', 'symbol']);

const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'None', 'True', 'False', 'NaN', 'Infinity']);

/**
 * One regular expression with a named group per kind. Order matters: comments and strings
 * first so their content is not split into other tokens. Block comments read one character at a
 * time until their end, or the end of the line when left open, with a single way to match each
 * character, so a long line never makes the expression backtrack.
 */
const TOKEN =
  /(?<comment>\/\/.*|\/\*(?:[^*]|\*(?!\/))*(?:\*\/)?|<!--(?:[^-]|-(?!-!?>))*(?:--!?>)?|#(?![\w-]*\s*[{:(]).*)|(?<string>"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`(?:[^`\\]|\\.)*`?)|(?<tag><\/?[A-Za-z][\w-]*|\/?>)|(?<number>\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b)|(?<word>[A-Za-z_$][\w$-]*)|(?<operator>=>|===?|!==?|<=|>=|&&|\|\||\?\?|\?\.|[+\-*\/%=!<>&|^~?:])|(?<punctuation>[{}()[\];,.@])/g;

/** Splits one line of code into tokens. Language-agnostic: tuned for C-like code, shell, CSS and HTML. */
export function cyrTokenizeCodeLine(line: string): CyrCodeToken[] {
  const tokens: CyrCodeToken[] = [];
  let last = 0;
  let afterTag = false;
  // Text between HTML tags is content, not code.
  let tagText = false;
  for (const match of line.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) {
      tokens.push({ text: line.slice(last, index), kind: 'plain' });
    }
    const groups = match.groups ?? {};
    const text = match[0];
    let kind: CyrCodeTokenKind = 'plain';
    if (groups['comment'] != null) {
      kind = 'comment';
    } else if (groups['string'] != null) {
      kind = 'string';
    } else if (groups['tag'] != null) {
      kind = 'tag';
      afterTag = !text.endsWith('>');
      tagText = text.endsWith('>') && !text.startsWith('</') && text !== '/>';
    } else if (groups['number'] != null) {
      kind = 'number';
    } else if (groups['word'] != null) {
      const rest = line.slice(index + text.length);
      const previous = line.slice(0, index).trimEnd();
      if (tagText) {
        kind = 'plain';
      } else if (KEYWORDS.has(text)) {
        kind = 'keyword';
      } else if (LITERALS.has(text)) {
        kind = 'literal';
      } else if (afterTag && /^\s*=/.test(rest)) {
        kind = 'attribute';
      } else if (/^\s*\(/.test(rest)) {
        kind = 'function';
      } else if (previous.endsWith('.')) {
        kind = 'property';
      } else if (/^[A-Z]/.test(text) || PRIMITIVES.has(text)) {
        kind = 'type';
      } else if (/^\s*:(?!:)/.test(rest) && !/[?]\s*$/.test(previous)) {
        kind = 'property';
      }
    } else if (groups['operator'] != null) {
      kind = 'operator';
    } else if (groups['punctuation'] != null) {
      kind = 'punctuation';
    }
    const previousToken = tokens[tokens.length - 1];
    if (previousToken != null && previousToken.kind === kind && kind === 'plain') {
      previousToken.text += text;
    } else {
      tokens.push({ text, kind });
    }
    last = index + text.length;
  }
  if (last < line.length) {
    tokens.push({ text: line.slice(last), kind: 'plain' });
  }
  return tokens;
}

/** Colors per token kind, readable in light and dark themes. */
export const CYR_CODE_TOKEN_CLASS: Record<CyrCodeTokenKind, string> = {
  plain: '',
  comment: 'italic text-muted-foreground',
  string: 'text-emerald-700 dark:text-emerald-300',
  number: 'text-orange-700 dark:text-orange-300',
  keyword: 'text-violet-700 dark:text-violet-300',
  literal: 'text-orange-700 dark:text-orange-300',
  function: 'text-sky-700 dark:text-sky-300',
  type: 'text-amber-700 dark:text-amber-200',
  property: 'text-rose-700 dark:text-rose-300',
  operator: 'text-cyan-700 dark:text-cyan-300',
  punctuation: 'text-muted-foreground',
  tag: 'text-rose-700 dark:text-rose-300',
  attribute: 'text-amber-700 dark:text-amber-200',
};

/** Same colors on a highlighted line: one step darker in light, so they keep 4.5:1 on its tint. */
export const CYR_CODE_TOKEN_CLASS_HIGHLIGHTED: Record<CyrCodeTokenKind, string> = {
  ...CYR_CODE_TOKEN_CLASS,
  string: 'text-emerald-800 dark:text-emerald-300',
  number: 'text-orange-800 dark:text-orange-300',
  keyword: 'text-violet-800 dark:text-violet-300',
  literal: 'text-orange-800 dark:text-orange-300',
  function: 'text-sky-800 dark:text-sky-300',
  type: 'text-amber-800 dark:text-amber-200',
  property: 'text-rose-800 dark:text-rose-300',
  operator: 'text-cyan-800 dark:text-cyan-300',
  tag: 'text-rose-800 dark:text-rose-300',
  attribute: 'text-amber-800 dark:text-amber-200',
};
