import { Component, computed, input } from '@angular/core';
import { cn } from '../utils/cn';

export type CyrSkeletonShape = 'rectangle' | 'circle';
export type CyrSkeletonAnimation = 'wave' | 'pulse' | 'none';

/** Placeholder shown while content loads. It is hidden from assistive technologies. */
@Component({
  selector: 'cyr-skeleton',
  template: `
    <div [class]="classes()" [style.border-radius]="borderRadius()"></div>
  `,
  // The size goes on the host, so a percentage width also works inside a centered flex container.
  host: {
    class: 'block max-w-full cyr-chrome',
    'aria-hidden': 'true',
    '[style.width]': 'size() ?? width()',
    '[style.height]': 'size() ?? height()',
  },
})
export class CyrSkeletonComponent {
  readonly shape = input<CyrSkeletonShape>('rectangle');
  readonly width = input('100%');
  readonly height = input('1rem');
  /** Width and height at once, useful for circles and squares. */
  readonly size = input<string | undefined>(undefined);
  readonly borderRadius = input<string | undefined>(undefined);
  readonly animation = input<CyrSkeletonAnimation>('wave');

  protected readonly classes = computed(() =>
    cn(
      'relative size-full overflow-hidden bg-muted',
      this.shape() === 'circle' ? 'rounded-full' : 'rounded-md',
      this.animation() === 'wave' && 'cyr-skeleton-wave',
      this.animation() === 'pulse' && 'animate-pulse',
    ),
  );
}
