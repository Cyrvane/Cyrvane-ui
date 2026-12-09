import { Component, booleanAttribute, computed, input, model } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

let fieldsetSequence = 0;

/**
 * Native fieldset with a styled legend, to group related fields. With `toggleable`, the
 * legend is a button that collapses the group; `disabled` disables every field inside.
 */
@Component({
  selector: 'cyr-fieldset',
  imports: [CyrBuiltinIconComponent],
  template: `
    <fieldset [class]="fieldsetClasses()" [disabled]="disabled()">
      <legend class="px-ui-2 font-theme text-ui font-semibold text-foreground">
        @if (toggleable()) {
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-ui-2 rounded-md px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            [attr.aria-expanded]="!collapsed()"
            [attr.aria-controls]="contentId"
            (click)="collapsed.set(!collapsed())"
          >
            <span class="inline-flex transition-transform duration-200 motion-reduce:transition-none" [class.-rotate-90]="collapsed()" aria-hidden="true">
              <cyr-builtin-icon icon="chevron-down" sizeClass="size-4" />
            </span>
            {{ legend() }}
          </button>
        } @else {
          {{ legend() }}
        }
      </legend>
      <div [id]="contentId" class="cyr-accordion-panel" [class.cyr-accordion-open]="!collapsed()" [attr.inert]="collapsed() ? '' : null">
        <div class="min-h-0 overflow-hidden">
          <div [class]="contentClasses()"><ng-content /></div>
        </div>
      </div>
    </fieldset>
  `,
  host: { class: 'block' },
})
export class CyrFieldsetComponent {
  readonly legend = input.required<string>();
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly class = input('');
  readonly contentClass = input('');

  protected readonly contentId = `cyr-fieldset-${++fieldsetSequence}-content`;

  protected readonly fieldsetClasses = computed(() =>
    cn('m-0 min-w-0 rounded-md border border-border px-ui-4 pb-ui-2 pt-ui-1 font-theme text-ui cyr-chrome disabled:opacity-60', this.class()),
  );
  protected readonly contentClasses = computed(() => cn('flex flex-col gap-ui-3 py-ui-2', this.contentClass()));
}
