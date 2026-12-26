/** Anything `cn` accepts: strings, numbers, nested arrays and objects whose truthy keys are kept. */
export type ClassValue = string | number | bigint | boolean | null | undefined | ClassDictionary | ClassValue[];

/** Object form of a class list: the keys with a truthy value are kept. */
export type ClassDictionary = Record<string, unknown>;

/** Joins class values into one string, skipping falsy ones. */
export function cyrClassList(...inputs: ClassValue[]): string {
  let out = '';
  for (const input of inputs) {
    const part = toClassString(input);
    if (part) {
      out = out ? `${out} ${part}` : part;
    }
  }
  return out;
}

function toClassString(value: ClassValue): string {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return value ? String(value) : '';
  }
  if (!value || typeof value !== 'object') {
    return '';
  }
  if (Array.isArray(value)) {
    return cyrClassList(...value);
  }
  let out = '';
  for (const key of Object.keys(value)) {
    if (value[key] && key) {
      out = out ? `${out} ${key}` : key;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Conflict resolution between utility classes: when two classes set the same
// property (`p-2` and `p-4`, `text-sm` and `text-lg`), the last one wins and the
// earlier one is removed, so a `class` input can override the defaults.
// ---------------------------------------------------------------------------

type Classifier = (value: string, arbitrary: ArbitraryValue | null) => string | null;

interface ArbitraryValue {
  /** Type hint of `[length:...]` or `(color:...)`, if any. */
  hint: string | null;
  /** The value inside the brackets. */
  value: string;
}

const KEYWORDS: Record<string, string> = {};
function keywords(group: string, names: readonly string[]): void {
  for (const name of names) {
    KEYWORDS[name] = group;
  }
}
keywords('display', [
  'block', 'inline-block', 'inline', 'flex', 'inline-flex', 'table', 'inline-table', 'table-caption', 'table-cell',
  'table-column', 'table-column-group', 'table-footer-group', 'table-header-group', 'table-row-group', 'table-row',
  'flow-root', 'grid', 'inline-grid', 'contents', 'list-item', 'hidden',
]);
keywords('position', ['static', 'fixed', 'absolute', 'relative', 'sticky']);
keywords('visibility', ['visible', 'invisible', 'collapse']);
keywords('isolation', ['isolate', 'isolation-auto']);
keywords('font-style', ['italic', 'not-italic']);
keywords('text-transform', ['uppercase', 'lowercase', 'capitalize', 'normal-case']);
keywords('text-decoration-line', ['underline', 'overline', 'line-through', 'no-underline']);
keywords('font-smoothing', ['antialiased', 'subpixel-antialiased']);
keywords('sr', ['sr-only', 'not-sr-only']);
keywords('text-overflow', ['truncate', 'text-ellipsis', 'text-clip']);
keywords('border-collapse', ['border-collapse', 'border-separate']);
keywords('table-layout', ['table-auto', 'table-fixed']);
keywords('grow', ['grow']);
keywords('shrink', ['shrink']);
keywords('resize', ['resize']);
keywords('transition', ['transition']);
keywords('container', ['container']);
keywords('box-sizing', ['box-border', 'box-content']);
keywords('box-decoration', ['box-decoration-clone', 'box-decoration-slice']);
keywords('word-break', ['break-normal', 'break-all', 'break-keep']);
keywords('overflow-wrap', ['break-words', 'wrap-break-word', 'wrap-anywhere', 'wrap-normal']);
keywords('space-x-reverse', ['space-x-reverse']);
keywords('space-y-reverse', ['space-y-reverse']);
keywords('divide-x-reverse', ['divide-x-reverse']);
keywords('divide-y-reverse', ['divide-y-reverse']);
keywords('ring-w-inset', ['ring-inset']);
keywords('list-position', ['list-inside', 'list-outside']);
keywords('blur', ['blur']);
keywords('grayscale', ['grayscale']);
keywords('invert', ['invert']);
keywords('sepia', ['sepia']);
keywords('drop-shadow', ['drop-shadow']);
keywords('filter', ['filter', 'filter-none']);

const TEXT_SIZES = new Set([
  'xs', '2xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl', 'ui', 'ui-xs',
]);
const SHADOW_SIZES = new Set(['', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', 'none', 'inner', 'field', 'thumb']);
const FONT_WEIGHTS = new Set([
  'thin', 'extralight', 'light', 'normal', 'medium', 'semibold', 'bold', 'extrabold', 'black', 'ui',
]);
const LINE_STYLES = new Set(['solid', 'dashed', 'dotted', 'double', 'hidden', 'none']);
const BG_POSITIONS = new Set([
  'bottom', 'center', 'left', 'left-bottom', 'left-top', 'right', 'right-bottom', 'right-top', 'top',
  'top-left', 'top-right', 'bottom-left', 'bottom-right',
]);

const LENGTH = /^(-?(\d+(\.\d+)?|\.\d+)(px|r?em|%|vh|vw|vmin|vmax|svh|lvh|dvh|svw|lvw|dvw|ch|ex|lh|rlh|cm|mm|in|pt|pc|q|cqw|cqh|cqi|cqb)?|0)$/i;
const NUMBER = /^\d+(\.\d+)?$/;
const LENGTH_HINTS = new Set(['length', 'size', 'number', 'percentage', 'dimension']);

function isLength(arbitrary: ArbitraryValue): boolean {
  if (arbitrary.hint !== null) {
    return LENGTH_HINTS.has(arbitrary.hint);
  }
  return LENGTH.test(arbitrary.value) || /^(calc|min|max|clamp)\(/.test(arbitrary.value);
}

function isNumberValue(value: string, arbitrary: ArbitraryValue | null): boolean {
  if (arbitrary !== null) {
    return isLength(arbitrary);
  }
  return value === '' || NUMBER.test(value);
}

const SIDES = ['x', 'y', 't', 'r', 'b', 'l', 's', 'e'] as const;

/** Values of spacing and sizing utilities: numbers, fractions, keywords, theme names and arbitrary values. */
const SPACING_VALUE =
  /^(\d+(\.\d+)?|\d+\/\d+|px|auto|full|screen|min|max|fit|prose|none|svh|lvh|dvh|svw|lvw|dvw|lh|ui-[\w.-]+|\d?x[sl]|sm|md|lg|\[.+\]|\(.+\))$/;
const SPACING = new Set([
  'p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe', 'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me', 'space-x',
  'space-y', 'w', 'min-w', 'max-w', 'h', 'min-h', 'max-h', 'size', 'inset', 'inset-x', 'inset-y', 'top', 'right',
  'bottom', 'left', 'start', 'end', 'gap', 'gap-x', 'gap-y', 'basis', 'translate', 'translate-x', 'translate-y',
]);

/** Grid placement shorthands whose value is a line number. */
const GRID_LINE = new Set(['col', 'row', 'col-start', 'col-end', 'row-start', 'row-end', 'order', 'z']);

const PREFIXES: [string, string | Classifier | null][] = [];
function simple(group: string, ...names: string[]): void {
  for (const name of names.length ? names : [group]) {
    PREFIXES.push([name, group === '' ? name : group]);
  }
}
['p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe', 'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me'].forEach((n) =>
  simple(n),
);
[
  'space-x', 'space-y', 'w', 'min-w', 'max-w', 'h', 'min-h', 'max-h', 'size', 'inset', 'inset-x', 'inset-y', 'top',
  'right', 'bottom', 'left', 'start', 'end', 'z', 'order', 'gap', 'gap-x', 'gap-y', 'basis', 'grow', 'shrink',
  'grid-cols', 'grid-rows', 'grid-flow', 'col-span', 'col-start', 'col-end', 'col', 'row-span', 'row-start', 'row-end',
  'row', 'auto-cols', 'auto-rows', 'items', 'justify', 'justify-items', 'justify-self', 'self', 'place-content',
  'place-items', 'place-self', 'leading', 'tracking', 'opacity', 'cursor', 'select', 'pointer-events', 'overflow',
  'overflow-x', 'overflow-y', 'overscroll', 'overscroll-x', 'overscroll-y', 'whitespace', 'line-clamp', 'aspect',
  'columns', 'duration', 'ease', 'delay', 'animate', 'transition', 'rotate', 'scale', 'scale-x', 'scale-y',
  'translate', 'translate-x', 'translate-y', 'skew-x', 'skew-y', 'origin', 'underline-offset', 'mix-blend',
  'bg-blend', 'accent', 'caret', 'fill', 'from', 'via', 'to', 'will-change', 'appearance', 'field-sizing', 'touch',
  'resize', 'blur', 'brightness', 'contrast', 'grayscale', 'invert', 'saturate', 'sepia', 'hue-rotate',
  'drop-shadow', 'backdrop-blur', 'backdrop-brightness', 'backdrop-contrast', 'backdrop-grayscale',
  'backdrop-invert', 'backdrop-opacity', 'backdrop-saturate', 'backdrop-sepia', 'backdrop-hue-rotate',
  'border-spacing', 'border-spacing-x', 'border-spacing-y', 'ring-offset-w', 'outline-offset', 'text-shadow',
  'perspective', 'transform', 'backface', 'break-before', 'break-after', 'break-inside', 'indent',
].forEach((n) => simple(n));
PREFIXES.push(['inset-shadow', null], ['inset-ring', null], ['scroll', null], ['snap', null]);

PREFIXES.push(['text', (value, arbitrary) => {
  if (arbitrary !== null) {
    return isLength(arbitrary) ? 'font-size' : 'text-color';
  }
  if (TEXT_SIZES.has(value)) return 'font-size';
  if (['left', 'center', 'right', 'justify', 'start', 'end'].includes(value)) return 'text-align';
  if (['wrap', 'nowrap', 'balance', 'pretty'].includes(value)) return 'text-wrap';
  return 'text-color';
}]);
PREFIXES.push(['bg', (value, arbitrary) => {
  if (arbitrary !== null) {
    if (arbitrary.hint === 'url' || arbitrary.hint === 'image' || /^(url|(repeating-)?(linear|radial|conic)-gradient)\(/.test(arbitrary.value)) return 'bg-image';
    if (arbitrary.hint === 'position') return 'bg-position';
    if (arbitrary.hint !== null && LENGTH_HINTS.has(arbitrary.hint)) return 'bg-size';
    return 'bg-color';
  }
  if (value === 'none' || /^(linear|radial|conic|gradient)(-|$)/.test(value)) return 'bg-image';
  if (['auto', 'cover', 'contain'].includes(value)) return 'bg-size';
  if (['fixed', 'local', 'scroll'].includes(value)) return 'bg-attachment';
  if (value.startsWith('repeat') || value === 'no-repeat') return 'bg-repeat';
  if (value.startsWith('clip-')) return 'bg-clip';
  if (value.startsWith('origin-')) return 'bg-origin';
  if (BG_POSITIONS.has(value)) return 'bg-position';
  return 'bg-color';
}]);
for (const side of ['', ...SIDES]) {
  const prefix = side ? `border-${side}` : 'border';
  const suffix = side ? `-${side}` : '';
  PREFIXES.push([prefix, (value, arbitrary) => {
    if (isNumberValue(value, arbitrary)) return `border-w${suffix}`;
    if (!side && arbitrary === null && LINE_STYLES.has(value)) return 'border-style';
    return `border-color${suffix}`;
  }]);
}
for (const corner of ['', 't', 'r', 'b', 'l', 's', 'e', 'ss', 'se', 'es', 'ee', 'tl', 'tr', 'br', 'bl']) {
  PREFIXES.push([corner ? `rounded-${corner}` : 'rounded', corner ? `rounded-${corner}` : 'rounded']);
}
PREFIXES.push(['ring', (value, arbitrary) => (isNumberValue(value, arbitrary) ? 'ring-w' : 'ring-color')]);
PREFIXES.push(['ring-offset', (value, arbitrary) => (isNumberValue(value, arbitrary) ? 'ring-offset-w' : 'ring-offset-color')]);
PREFIXES.push(['outline', (value, arbitrary) => {
  if (arbitrary === null && (LINE_STYLES.has(value) || value === 'hidden')) return 'outline-style';
  return isNumberValue(value, arbitrary) ? 'outline-w' : 'outline-color';
}]);
PREFIXES.push(['shadow', (value, arbitrary) => {
  if (arbitrary !== null) return arbitrary.hint === 'color' ? 'shadow-color' : 'shadow';
  return SHADOW_SIZES.has(value) ? 'shadow' : 'shadow-color';
}]);
PREFIXES.push(['font', (value, arbitrary) => {
  if (arbitrary !== null) return arbitrary.hint === 'number' || NUMBER.test(arbitrary.value) ? 'font-weight' : 'font-family';
  return FONT_WEIGHTS.has(value) || NUMBER.test(value) ? 'font-weight' : 'font-family';
}]);
PREFIXES.push(['stroke', (value, arbitrary) => (isNumberValue(value, arbitrary) ? 'stroke-w' : 'stroke-color')]);
PREFIXES.push(['decoration', (value, arbitrary) => {
  if (arbitrary === null && ['solid', 'double', 'dotted', 'dashed', 'wavy'].includes(value)) return 'decoration-style';
  if (isNumberValue(value, arbitrary) || value === 'auto' || value === 'from-font') return 'decoration-thickness';
  return 'decoration-color';
}]);
PREFIXES.push(['divide-x', 'divide-x'], ['divide-y', 'divide-y']);
PREFIXES.push(['divide', (value, arbitrary) => (arbitrary === null && LINE_STYLES.has(value) ? 'divide-style' : 'divide-color')]);
PREFIXES.push(['flex', (value) => {
  if (['row', 'row-reverse', 'col', 'col-reverse'].includes(value)) return 'flex-direction';
  if (['wrap', 'wrap-reverse', 'nowrap'].includes(value)) return 'flex-wrap';
  return 'flex';
}]);
PREFIXES.push(['object', (value) => (['contain', 'cover', 'fill', 'none', 'scale-down'].includes(value) ? 'object-fit' : 'object-position')]);
PREFIXES.push(['list', (value, arbitrary) => {
  if (['inside', 'outside'].includes(value)) return 'list-position';
  return arbitrary !== null || ['disc', 'decimal', 'none'].includes(value) ? 'list-type' : null;
}]);
PREFIXES.push(['content', (_value, arbitrary) => (arbitrary !== null ? 'content' : 'align-content')]);
PREFIXES.push(['transition', 'transition']);
// Longest prefixes are tried first, so `border-x-2` is not read as `border` with `x-2`.
PREFIXES.sort((a, b) => b[0].length - a[0].length);

const CONFLICTS: Record<string, readonly string[]> = {
  p: ['px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe'],
  px: ['pr', 'pl', 'ps', 'pe'],
  py: ['pt', 'pb'],
  m: ['mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me'],
  mx: ['mr', 'ml', 'ms', 'me'],
  my: ['mt', 'mb'],
  size: ['w', 'h'],
  inset: ['inset-x', 'inset-y', 'top', 'right', 'bottom', 'left', 'start', 'end'],
  'inset-x': ['right', 'left'],
  'inset-y': ['top', 'bottom'],
  gap: ['gap-x', 'gap-y'],
  overflow: ['overflow-x', 'overflow-y'],
  overscroll: ['overscroll-x', 'overscroll-y'],
  'font-size': ['leading'],
  'line-clamp': ['display', 'overflow'],
  rounded: ['rounded-t', 'rounded-r', 'rounded-b', 'rounded-l', 'rounded-s', 'rounded-e', 'rounded-ss', 'rounded-se', 'rounded-es', 'rounded-ee', 'rounded-tl', 'rounded-tr', 'rounded-br', 'rounded-bl'],
  'rounded-t': ['rounded-tl', 'rounded-tr'],
  'rounded-r': ['rounded-tr', 'rounded-br'],
  'rounded-b': ['rounded-br', 'rounded-bl'],
  'rounded-l': ['rounded-tl', 'rounded-bl'],
  'rounded-s': ['rounded-ss', 'rounded-es'],
  'rounded-e': ['rounded-se', 'rounded-ee'],
  'border-spacing': ['border-spacing-x', 'border-spacing-y'],
  scale: ['scale-x', 'scale-y'],
  translate: ['translate-x', 'translate-y'],
};
for (const kind of ['border-w', 'border-color']) {
  CONFLICTS[kind] = SIDES.map((side) => `${kind}-${side}`);
  CONFLICTS[`${kind}-x`] = [`${kind}-r`, `${kind}-l`, `${kind}-s`, `${kind}-e`];
  CONFLICTS[`${kind}-y`] = [`${kind}-t`, `${kind}-b`];
}

interface ParsedClass {
  /** Variants and the important flag; classes only conflict with the same modifiers. */
  modifiers: string;
  group: string | null;
}

/** Splits `md:hover:!px-2` into its variants and the utility, ignoring colons inside brackets. */
function splitVariants(token: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const char = token[i];
    if (char === '[' || char === '(') depth++;
    else if (char === ']' || char === ')') depth--;
    else if (char === ':' && depth === 0) {
      parts.push(token.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(token.slice(start));
  return parts;
}

/** Removes a `/modifier` (opacity, line height) at depth zero. */
function stripModifier(value: string): string {
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === '[' || char === '(') depth++;
    else if (char === ']' || char === ')') depth--;
    else if (char === '/' && depth === 0) return value.slice(0, i);
  }
  return value;
}

function readArbitrary(value: string): ArbitraryValue | null {
  const match = /^\[(.*)\]$/.exec(value) ?? /^\((.*)\)$/.exec(value);
  if (match === null) {
    return null;
  }
  const inner = match[1];
  const hint = /^([a-z-]+):(.*)$/.exec(inner);
  if (hint !== null && !inner.startsWith('--')) {
    return { hint: hint[1], value: hint[2] };
  }
  return { hint: value.startsWith('(') ? 'var' : null, value: inner };
}

function classify(utility: string): string | null {
  if (utility.startsWith('[') && utility.endsWith(']')) {
    const property = /^\[([a-z-]+):/.exec(utility);
    return property === null ? null : `arbitrary-${property[1]}`;
  }
  const keyword = KEYWORDS[utility];
  if (keyword !== undefined) {
    return keyword;
  }
  for (const [prefix, rule] of PREFIXES) {
    let value: string;
    if (utility === prefix) {
      value = '';
    } else if (utility.startsWith(`${prefix}-`)) {
      value = utility.slice(prefix.length + 1);
    } else {
      continue;
    }
    if (typeof rule !== 'function') {
      if (rule !== null && GRID_LINE.has(rule) && !/^(auto|first|last|none|-?\d+|\[.+\]|\(.+\))$/.test(value)) {
        return null;
      }
      if (rule !== null && SPACING.has(rule) && !SPACING_VALUE.test(value)) {
        return null;
      }
      // Words such as `size` or `text` alone are not utilities.
      if (value === '' && rule !== null && !STANDALONE.has(prefix)) {
        return null;
      }
      return rule;
    }
    if (value === '' && !STANDALONE.has(prefix)) {
      return null;
    }
    const plain = stripModifier(value);
    return rule(plain, readArbitrary(plain));
  }
  return null;
}

function parse(token: string): ParsedClass {
  const parts = splitVariants(token);
  let utility = parts.pop() ?? '';
  let important = false;
  if (utility.startsWith('!')) {
    important = true;
    utility = utility.slice(1);
  } else if (utility.endsWith('!')) {
    important = true;
    utility = utility.slice(0, -1);
  }
  if (utility.startsWith('-')) {
    utility = utility.slice(1);
  }
  // Variant order does not matter, except around arbitrary variants.
  const variants = parts.some((part) => part.startsWith('[')) ? parts : [...parts].sort();
  return { modifiers: `${variants.join(':')}${important ? '!' : ''}|`, group: classify(utility) };
}

/** Prefixes that are also a utility on their own (`rounded`, `border-t`, `transition`). */
const STANDALONE = new Set([
  'transition', 'grow', 'shrink', 'resize', 'blur', 'grayscale', 'invert', 'sepia', 'drop-shadow', 'transform',
  'backdrop-blur', 'backdrop-grayscale', 'backdrop-invert', 'backdrop-sepia', 'rounded', 'border', 'ring', 'shadow',
  'outline', 'divide-x', 'divide-y', ...['x', 'y', 't', 'r', 'b', 'l', 's', 'e'].map((side) => `border-${side}`),
  ...['t', 'r', 'b', 'l', 's', 'e', 'ss', 'se', 'es', 'ee', 'tl', 'tr', 'br', 'bl'].map((corner) => `rounded-${corner}`),
]);

const cache = new Map<string, string>();
const CACHE_SIZE = 1000;

/** Removes the earlier of two classes that set the same property; the last one wins. */
export function cyrMergeClasses(classes: string): string {
  const cached = cache.get(classes);
  if (cached !== undefined) {
    return cached;
  }
  const tokens = classes.split(/\s+/).filter(Boolean);
  const kept: string[] = [];
  const taken = new Set<string>();
  for (let i = tokens.length - 1; i >= 0; i--) {
    const token = tokens[i];
    const { modifiers, group } = parse(token);
    if (group === null) {
      kept.push(token);
      continue;
    }
    const key = modifiers + group;
    if (taken.has(key)) {
      continue;
    }
    taken.add(key);
    for (const other of CONFLICTS[group] ?? []) {
      taken.add(modifiers + other);
    }
    kept.push(token);
  }
  const result = kept.reverse().join(' ');
  if (cache.size >= CACHE_SIZE) {
    cache.delete(cache.keys().next().value as string);
  }
  cache.set(classes, result);
  return result;
}

/** Joins class values and resolves conflicts between utility classes, so later classes override earlier ones. */
export function cn(...inputs: ClassValue[]): string {
  return cyrMergeClasses(cyrClassList(...inputs));
}
