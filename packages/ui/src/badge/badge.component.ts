import { Component, booleanAttribute, computed, input } from '@angular/core';
import { cn } from '../utils/cn';
import { type CyrStatusSeverity, cyrSolidSeverityClass } from '../utils/classes';

export type CyrBadgeSeverity = CyrStatusSeverity;
export type CyrBadgeSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeClass: Record<CyrBadgeSize, string> = {
  sm: 'min-w-4 h-4 px-1 text-[0.625rem]',
  md: 'min-w-5 h-5 px-1.5 text-ui-xs',
  lg: 'min-w-6 h-6 px-2 text-ui-sm',
  xl: 'min-w-8 h-8 px-2.5 text-ui-base',
};

const dotClass: Record<CyrBadgeSize, string> = {
  sm: 'size-1.5',
  md: 'size-2',
  lg: 'size-2.5',
  xl: 'size-3',
};

export function cyrBadgeClass(severity: CyrBadgeSeverity, size: CyrBadgeSize, dot: boolean): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-full font-theme font-semibold leading-none tracking-ui tabular-nums',
    dot ? dotClass[size] : sizeClass[size],
    cyrSolidSeverityClass[severity],
  );
}

/** Small status indicator: a number, a short text or a dot when it has no value. */
@Component({
  selector: 'cyr-badge',
  template: `<span [class]="classes()">{{ value() }}<ng-content /></span>`,
  host: { class: 'inline-flex cyr-chrome' },
})
export class CyrBadgeComponent {
  readonly value = input<string | number | undefined>(undefined);
  readonly severity = input<CyrBadgeSeverity>('primary');
  readonly size = input<CyrBadgeSize>('md');
  /** Shows a dot without text. */
  readonly dot = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() => cyrBadgeClass(this.severity(), this.size(), this.dot()));
}

/** Places a badge on the top end corner of its content, such as an icon or an avatar. */
@Component({
  selector: 'cyr-overlay-badge',
  template: `
    <ng-content />
    <span [class]="classes()">{{ dot() ? '' : value() }}</span>
  `,
  host: { class: 'relative inline-flex cyr-chrome' },
})
export class CyrOverlayBadgeComponent {
  readonly value = input<string | number | undefined>(undefined);
  readonly severity = input<CyrBadgeSeverity>('danger');
  readonly size = input<CyrBadgeSize>('md');
  readonly dot = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    cn(
      cyrBadgeClass(this.severity(), this.size(), this.dot()),
      'pointer-events-none absolute end-0 top-0 translate-x-1/2 -translate-y-1/2 ring-2 ring-background rtl:-translate-x-1/2',
    ),
  );
}
