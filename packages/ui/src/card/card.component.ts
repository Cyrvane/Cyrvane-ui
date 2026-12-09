import { Component, computed, input, numberAttribute } from '@angular/core';
import { cn } from '../utils/cn';

export type CyrCardVariant = 'outline' | 'elevated' | 'filled';

let cardSequence = 0;

/**
 * Box that groups the content of one subject. `header` and `subheader` give it a title;
 * the elements with `cyrCardMedia`, `cyrCardHeader`, `cyrCardActions` and `cyrCardFooter` go to their slots.
 */
@Component({
  selector: 'cyr-card',
  template: `
    <ng-content select="[cyrCardMedia]" />
    @if (header() || subheader()) {
      <div class="flex items-start gap-ui-3 px-ui-4 pt-ui-4">
        <div class="min-w-0 flex-1">
          @if (header()) {
            <div role="heading" [attr.aria-level]="headingLevel()" [id]="titleId" class="font-theme text-ui-lg font-semibold tracking-ui text-foreground">
              {{ header() }}
            </div>
          }
          @if (subheader()) {
            <p class="m-0 mt-0.5 text-ui-sm text-muted-foreground">{{ subheader() }}</p>
          }
        </div>
        <ng-content select="[cyrCardActions]" />
      </div>
    }
    <ng-content select="[cyrCardHeader]" />
    <div [class]="bodyClasses()">
      <ng-content />
    </div>
    <ng-content select="[cyrCardFooter]" />
  `,
  host: {
    '[class]': 'hostClasses()',
    '[attr.role]': "header() ? 'region' : null",
    '[attr.aria-labelledby]': 'header() ? titleId : null',
  },
})
export class CyrCardComponent {
  readonly header = input<string | undefined>(undefined);
  readonly subheader = input<string | undefined>(undefined);
  /** aria-level of the title. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  readonly variant = input<CyrCardVariant>('outline');
  readonly class = input('');
  readonly bodyClass = input('');

  protected readonly titleId = `cyr-card-${++cardSequence}-title`;

  protected readonly hostClasses = computed(() =>
    cn(
      'flex flex-col overflow-hidden rounded-lg font-theme text-ui text-card-foreground cyr-chrome [&>[cyrCardFooter]]:border-t [&>[cyrCardFooter]]:border-border [&>[cyrCardFooter]]:px-ui-4 [&>[cyrCardFooter]]:py-ui-3',
      this.variant() === 'outline' && 'border border-border bg-card',
      this.variant() === 'elevated' && 'border border-border bg-card shadow-md',
      this.variant() === 'filled' && 'bg-muted',
      this.class(),
    ),
  );

  protected readonly bodyClasses = computed(() => cn('flex-1 p-ui-4 text-muted-foreground', this.bodyClass()));
}
