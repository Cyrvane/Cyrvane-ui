import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { CyrI18n } from '../utils/i18n';

export type CyrProgressSpinnerSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeClass: Record<CyrProgressSpinnerSize, string> = {
  sm: 'size-4',
  md: 'size-8',
  lg: 'size-12',
  xl: 'size-16',
};

/** Indicator for a process of unknown duration. */
@Component({
  selector: 'cyr-progress-spinner',
  template: `
    <svg
      [class]="svgClass()"
      viewBox="0 0 50 50"
      role="progressbar"
      [attr.aria-label]="ariaLabelledBy() ? null : (label() ?? texts().common.loading)"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
      [style.animation-duration]="animationDuration()"
    >
      <circle class="stroke-muted" cx="25" cy="25" r="20" [attr.fill]="fill()" [attr.stroke-width]="strokeWidth()" />
      <circle
        class="cyr-spinner-arc stroke-primary"
        cx="25"
        cy="25"
        r="20"
        fill="none"
        stroke-linecap="round"
        [attr.stroke-width]="strokeWidth()"
        [style.animation-duration]="animationDuration()"
      />
    </svg>
  `,
  host: { class: 'inline-flex cyr-chrome' },
})
export class CyrProgressSpinnerComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly label = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly size = input<CyrProgressSpinnerSize>('md');
  readonly strokeWidth = input(4, { transform: numberAttribute });
  readonly fill = input('none');
  readonly animationDuration = input('1.4s');

  protected readonly svgClass = computed(() => `cyr-spinner animate-spin ${sizeClass[this.size()]}`);
}
