import { Component, booleanAttribute, computed, input } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { type CyrStatusSeverity, cyrSoftSeverityClass } from '../utils/classes';

export type CyrTagSeverity = CyrStatusSeverity;

/** Short label that classifies or highlights content. */
@Component({
  selector: 'cyr-tag',
  imports: [CyrBuiltinIconComponent],
  template: `
    <span [class]="classes()">
      @if (icon(); as name) {
        <cyr-builtin-icon [icon]="name" sizeClass="size-3.5" aria-hidden="true" />
      }
      @if (label(); as text) {
        <span>{{ text }}</span>
      }
      <ng-content />
    </span>
  `,
  host: { class: 'inline-flex cyr-chrome' },
})
export class CyrTagComponent {
  readonly label = input<string | undefined>(undefined);
  readonly severity = input<CyrTagSeverity>('primary');
  readonly icon = input<string | undefined>(undefined);
  readonly rounded = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    cn(
      'inline-flex items-center gap-ui-1 px-ui-2 py-0.5 font-theme text-ui-xs font-semibold tracking-ui',
      this.rounded() ? 'rounded-full px-ui-3' : 'rounded-md',
      cyrSoftSeverityClass[this.severity()],
    ),
  );
}
