import { NgTemplateOutlet } from '@angular/common';
import { Component, TemplateRef, booleanAttribute, computed, contentChild, input } from '@angular/core';
import { cn } from '../utils/cn';
import { type CyrStatusSeverity } from '../utils/classes';

export type CyrProgressBarMode = 'determinate' | 'indeterminate';
export type CyrProgressBarSize = 'sm' | 'md' | 'lg';

export interface CyrProgressBarValueContext {
  $implicit: number;
}

const fillClass: Record<CyrStatusSeverity, string> = {
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-muted-foreground text-background',
  success: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950',
  info: 'bg-sky-600 text-white dark:bg-sky-500 dark:text-sky-950',
  warn: 'bg-amber-400 text-amber-950',
  danger: 'bg-destructive text-white',
  contrast: 'bg-foreground text-background',
};

const sizeClass: Record<CyrProgressBarSize, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-5',
};

/** Shows how much of a process is complete, or that it is running when the amount is unknown. */
@Component({
  selector: 'cyr-progress-bar',
  imports: [NgTemplateOutlet],
  template: `
    <div
      [class]="trackClass()"
      role="progressbar"
      [attr.aria-valuemin]="determinate() ? 0 : null"
      [attr.aria-valuemax]="determinate() ? 100 : null"
      [attr.aria-valuenow]="determinate() ? safeValue() : null"
      [attr.aria-valuetext]="determinate() ? (valueText() ?? safeValue() + unit()) : null"
      [attr.aria-label]="ariaLabelledBy() ? null : (ariaLabel() ?? null)"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
    >
      @if (determinate()) {
        <div [class]="fillClasses()" [style.width.%]="safeValue()">
          @if (showLabel()) {
            <span class="truncate px-ui-2 text-ui-xs font-semibold leading-none">
              @if (valueTemplate(); as tpl) {
                <ng-container *ngTemplateOutlet="tpl; context: { $implicit: safeValue() }" />
              } @else {
                {{ safeValue() }}{{ unit() }}
              }
            </span>
          }
        </div>
      } @else {
        <div [class]="fillClasses() + ' cyr-progress-indeterminate absolute inset-y-0 w-2/5'"></div>
      }
    </div>
  `,
  host: { class: 'block cyr-chrome' },
})
export class CyrProgressBarComponent {
  readonly value = input(0);
  readonly mode = input<CyrProgressBarMode>('determinate');
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly unit = input('%');
  readonly severity = input<CyrStatusSeverity>('primary');
  readonly size = input<CyrProgressBarSize>('lg');
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** Text read instead of the number, such as "3 of 10 files". */
  readonly valueText = input<string | undefined>(undefined);

  protected readonly valueTemplate = contentChild<TemplateRef<CyrProgressBarValueContext>>('value');
  protected readonly determinate = computed(() => this.mode() === 'determinate');
  readonly safeValue = computed(() => Math.round(Math.min(100, Math.max(0, Number(this.value()) || 0))));
  /** The text only fits in the large bar. */
  protected readonly showLabel = computed(() => this.showValue() && this.size() === 'lg');

  protected readonly trackClass = computed(() =>
    cn('relative w-full overflow-hidden rounded-full bg-muted', sizeClass[this.size()]),
  );
  protected readonly fillClasses = computed(() =>
    cn(
      'flex h-full items-center justify-end rounded-full transition-[width] duration-300 motion-reduce:transition-none',
      fillClass[this.severity()],
    ),
  );
}
