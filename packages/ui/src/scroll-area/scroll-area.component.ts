import { Component, computed, input } from '@angular/core';
import { cn } from '../utils/cn';

export type CyrScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

/**
 * Box with its own scroll and a thin scrollbar that follows the theme. It uses the native
 * scroll, so touch, wheel and keyboard work as usual. With `label`, it is a focusable region.
 */
@Component({
  selector: 'cyr-scroll-area',
  template: `<ng-content />`,
  host: {
    '[class]': 'classes()',
    '[style.max-height]': 'maxHeight()',
    '[style.height]': 'height()',
    '[attr.role]': "label() ? 'region' : null",
    '[attr.aria-label]': 'label() || null',
    '[attr.tabindex]': 'label() ? 0 : null',
  },
})
export class CyrScrollAreaComponent {
  readonly orientation = input<CyrScrollAreaOrientation>('vertical');
  readonly maxHeight = input<string | undefined>(undefined);
  readonly height = input<string | undefined>(undefined);
  /** Name of the region. It makes the area focusable, so the keyboard can scroll it. */
  readonly label = input<string | undefined>(undefined);
  readonly class = input('');

  protected readonly classes = computed(() =>
    cn(
      'cyr-scroll-area block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring',
      this.orientation() === 'vertical' && 'overflow-y-auto overflow-x-hidden',
      this.orientation() === 'horizontal' && 'overflow-x-auto overflow-y-hidden',
      this.orientation() === 'both' && 'overflow-auto',
      this.class(),
    ),
  );
}
