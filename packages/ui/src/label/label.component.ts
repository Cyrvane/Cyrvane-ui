import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { cyrLabelClass } from '../utils/classes';

@Component({
  selector: 'cyr-label',
  exportAs: 'cyrLabel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome' },
  template: `
    <label [class]="labelClass" [attr.for]="resolvedFor()">
      <ng-content />
    </label>
  `,
})
export class CyrLabelComponent {
  readonly for = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly labelClass = cyrLabelClass;

  readonly resolvedFor = computed<string | null>(() => {
    const explicit = this.for();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    const id = this.inputId();
    if (id !== undefined && id.length > 0) {
      return id;
    }
    return null;
  });
}
