// Literal classes so Tailwind generates them: they cannot be built with an expression.
const MIN_HEIGHT_CLASS: Readonly<Record<string, string>> = {
  'h-ui-control-sm': 'min-h-ui-control-sm',
  'h-ui-control-md': 'min-h-ui-control-md',
  'h-ui-control-lg': 'min-h-ui-control-lg',
  'h-12': 'min-h-12',
  'h-14': 'min-h-14',
};

/** Replaces fixed height classes with their minimum height, for fields that grow (for example with chips). */
export function toMinHeight(classes: string): string {
  return classes
    .split(' ')
    .map((name) => MIN_HEIGHT_CLASS[name] ?? name)
    .join(' ');
}
