import { COLOR_TOKENS, type ColorToken, type ThemeNumber } from './theme-model';
import type { ThemeTarget } from './theme-store';

/** A part of the theme that an element uses, with the utility it comes from. */
export interface InspectedToken {
  readonly key: string;
  /** The CSS variable, or its family, as it is shown. */
  readonly label: string;
  readonly target: ThemeTarget;
}

/** Variants that say in which screen or mode a utility applies. The others are states, such as `hover`. */
const SETTINGS = new Set(['dark', 'sm', 'md', 'lg', 'xl', '2xl', 'rtl', 'ltr']);
const COLOR =
  /^(?:bg|text|border(?:-[xytrbse])?|ring|fill|stroke|from|via|to|outline|divide|decoration)-([a-z][a-z-]*?(?:-\d)?)(?:\/\d+)?$/;
const VARIABLE = /--(?:color-)?([a-z]+(?:-[a-z]+)*(?:-\d)?)/g;

const NUMBERS: readonly (readonly [RegExp, ThemeNumber, string])[] = [
  [/^rounded(?:-(?:[trblse]{1,2}|sm|md|lg|xl))*$/, 'radius', '--radius'],
  [/^-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy])-ui-/, 'spacing', '--spacing'],
  [/^(?:min-)?(?:h|size)-ui-control-/, 'spacing', '--spacing'],
  [/^-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy])-[\d.]+$/, 'spacing', '--spacing'],
  [/^text-ui$/, 'text', '--ui-text'],
  [/^text-ui-xs$/, 'textXs', '--ui-text-xs'],
  [/^font-ui$/, 'weight', '--ui-weight'],
  [/^tracking-ui$/, 'tracking', '--tracking-normal'],
  [/^shadow(?:-(?:field|thumb|2xs|xs|sm|md|lg|xl|2xl))?$/, 'shadowBlur', '--shadow-*'],
];

function color(name: string): ColorToken | undefined {
  // The charts read their series from `--ui-chart-1` first.
  const plain = /^ui-chart-\d$/.test(name) ? name.slice(3) : name;
  return COLOR_TOKENS.find((token) => token === plain);
}

/** What an element takes from the theme, read from its classes and from the variables of its own styles. */
export function tokensOf(element: Element): readonly InspectedToken[] {
  const found = new Map<string, InspectedToken>();
  const add = (label: string, target: ThemeTarget) =>
    found.set(label, { key: label, label, target });
  const addColor = (token: ColorToken | undefined) => {
    if (token !== undefined) {
      add(`--${token}`, { kind: 'color', token });
    }
  };
  for (const name of element.classList) {
    if (name.startsWith('[')) {
      continue;
    }
    const parts = name.split(':');
    const utility = parts.pop() ?? '';
    if (!parts.every((variant) => SETTINGS.has(variant))) {
      continue;
    }
    if (/^border(?:-[xytrbse])?(?:-\d)?$/.test(utility)) {
      // A border without a color of its own takes the one of the theme.
      if (
        ![...element.classList].some(
          (other) =>
            COLOR.test(other) &&
            other.startsWith('border-') &&
            color(COLOR.exec(other)?.[1] ?? '') !== undefined,
        )
      ) {
        addColor('border');
      }
      continue;
    }
    addColor(color(COLOR.exec(utility)?.[1] ?? ''));
    if (utility === 'font-theme') {
      add('--font-sans', { kind: 'font' });
    } else if (utility === 'font-mono') {
      add('--font-mono', { kind: 'mono' });
    }
    const number = NUMBERS.find(([pattern]) => pattern.test(utility));
    if (number !== undefined) {
      add(number[2], { kind: 'number', id: number[1] });
    }
  }
  for (const attribute of ['style', 'fill', 'stroke']) {
    for (const [, name] of (element.getAttribute(attribute) ?? '').matchAll(VARIABLE)) {
      addColor(color(name));
    }
  }
  // Colors first: they are what is looked for most.
  return [...found.values()].sort(
    (a, b) => Number(b.target.kind === 'color') - Number(a.target.kind === 'color'),
  );
}

/** The nearest element, from the one under the pointer up, that takes something from the theme. */
export function inspect(
  element: Element,
): { element: Element; tokens: readonly InspectedToken[] } | null {
  let current: Element | null = element;
  while (current !== null && current !== current.ownerDocument.body) {
    const tokens = tokensOf(current);
    if (tokens.length > 0) {
      return { element: current, tokens };
    }
    current = current.parentElement;
  }
  return null;
}
