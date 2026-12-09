import { Directive, computed, input } from '@angular/core';
import { cn } from '../utils/cn';

/**
 * How a link stands out from the text around it:
 * - `default`: the color of the text, with a medium weight; underlined on hover.
 * - `underline`: the color of the text, always underlined.
 * - `primary`: the primary color; underlined on hover.
 * - `secondary`: the muted color, underlined; the text color on hover.
 */
export type CyrLinkVariant = 'default' | 'underline' | 'primary' | 'secondary';

// Tailwind reads the classes from the source, so each one is written out in full.
const LINK_BASE =
  'cursor-pointer rounded-sm font-medium underline-offset-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring';

const LINK_VARIANTS: Record<CyrLinkVariant, string> = {
  default: 'text-foreground hover:underline',
  underline: 'text-foreground underline decoration-foreground/40 hover:decoration-foreground',
  primary: 'text-primary hover:underline',
  secondary: 'text-muted-foreground underline decoration-muted-foreground/50 hover:text-foreground',
};

// The same classes for the links inside a cyrText that have no cyrLink of their own.
const NESTED_BASE =
  '[&_a:not([data-cyr-link])]:cursor-pointer [&_a:not([data-cyr-link])]:rounded-sm [&_a:not([data-cyr-link])]:font-medium [&_a:not([data-cyr-link])]:underline-offset-4 [&_a:not([data-cyr-link])]:outline-none [&_a:not([data-cyr-link])]:transition-colors [&_a:not([data-cyr-link])]:focus-visible:ring-2 [&_a:not([data-cyr-link])]:focus-visible:ring-ring';

const NESTED_VARIANTS: Record<CyrLinkVariant, string> = {
  default: '[&_a:not([data-cyr-link])]:text-foreground [&_a:not([data-cyr-link])]:hover:underline',
  underline:
    '[&_a:not([data-cyr-link])]:text-foreground [&_a:not([data-cyr-link])]:underline [&_a:not([data-cyr-link])]:decoration-foreground/40 [&_a:not([data-cyr-link])]:hover:decoration-foreground',
  primary: '[&_a:not([data-cyr-link])]:text-primary [&_a:not([data-cyr-link])]:hover:underline',
  secondary:
    '[&_a:not([data-cyr-link])]:text-muted-foreground [&_a:not([data-cyr-link])]:underline [&_a:not([data-cyr-link])]:decoration-muted-foreground/50 [&_a:not([data-cyr-link])]:hover:text-foreground',
};

/** Classes of a link with the given variant, for elements that cannot take `cyrLink`. */
export function cyrLinkClass(variant: CyrLinkVariant = 'default'): string {
  return cn(LINK_BASE, LINK_VARIANTS[variant]);
}

/**
 * Text that highlights the links it contains. Put it on the element that holds the text
 * (`p`, `span`, `li`…): every `<a>` inside takes the style of `linkVariant`, with its focus ring.
 * A link with its own `cyrLink` keeps its own variant.
 */
@Directive({
  selector: '[cyrText]',
  host: { '[class]': 'classes()' },
})
export class CyrTextDirective {
  /** Style of the links inside the text. */
  readonly linkVariant = input<CyrLinkVariant>('default');

  protected readonly classes = computed(() => `${NESTED_BASE} ${NESTED_VARIANTS[this.linkVariant()]}`);
}

/** A link on its own, with the style of `variant`. Inside a `cyrText` it keeps its own variant. */
@Directive({
  selector: 'a[cyrLink]',
  host: {
    'data-cyr-link': '',
    '[class]': 'classes()',
  },
})
export class CyrLinkDirective {
  /** How the link stands out from the text around it. */
  readonly variant = input<CyrLinkVariant>('default');

  protected readonly classes = computed(() => cyrLinkClass(this.variant()));
}
