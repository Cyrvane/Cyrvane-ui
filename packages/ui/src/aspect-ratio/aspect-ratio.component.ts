import { Component, computed, input } from '@angular/core';
import { cn } from '../utils/cn';

/** Turns `16/9`, `'16:9'`, `'16/9'` or `1.5` into a number. Invalid values give 1. */
export function cyrParseAspectRatio(value: number | string): number {
  if (typeof value === 'number') {
    return value > 0 && Number.isFinite(value) ? value : 1;
  }
  const [width, height] = value.split(/[:/]/).map((part) => Number(part.trim()));
  const ratio = height === undefined ? width : width / height;
  return ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
}

/**
 * Keeps its content at a width-to-height ratio, for images, videos and maps. Its direct
 * children fill the box.
 */
@Component({
  selector: 'cyr-aspect-ratio',
  template: `<ng-content />`,
  host: {
    '[class]': 'classes()',
    '[style.aspect-ratio]': 'value()',
  },
})
export class CyrAspectRatioComponent {
  /** Width divided by height: `16 / 9`, `'16:9'` or `'4/3'`. */
  readonly ratio = input<number | string>(1);
  readonly class = input('');

  protected readonly value = computed(() => `${cyrParseAspectRatio(this.ratio())}`);
  protected readonly classes = computed(() =>
    cn('relative block w-full overflow-hidden [&>*]:absolute [&>*]:inset-0 [&>*]:size-full [&>img]:object-cover [&>video]:object-cover', this.class()),
  );
}
