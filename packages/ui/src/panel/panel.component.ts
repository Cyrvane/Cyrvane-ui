import { Component, booleanAttribute, computed, input, model, numberAttribute } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

let panelSequence = 0;

/**
 * Section with a header bar. With `toggleable`, the header has a button that collapses the
 * content. Elements with `cyrPanelActions` go to the end of the header, and `cyrPanelFooter` below.
 */
@Component({
  selector: 'cyr-panel',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div class="flex items-center gap-ui-2 border-b border-border bg-muted/50 px-ui-4 py-ui-2" [class.border-b-0]="collapsed()">
      <div role="heading" [attr.aria-level]="headingLevel()" class="min-w-0 flex-1 font-semibold text-foreground" [id]="titleId">
        {{ header() }}
      </div>
      <ng-content select="[cyrPanelActions]" />
      @if (toggleable()) {
        <button
          type="button"
          class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          [attr.aria-label]="toggleLabel()"
          [attr.aria-expanded]="!collapsed()"
          [attr.aria-controls]="contentId"
          (click)="collapsed.set(!collapsed())"
        >
          <span class="inline-flex transition-transform duration-200 motion-reduce:transition-none" [class.-rotate-90]="collapsed()" aria-hidden="true">
            <cyr-builtin-icon icon="chevron-down" sizeClass="size-4" />
          </span>
        </button>
      }
    </div>
    <div
      [id]="contentId"
      role="region"
      [attr.aria-labelledby]="titleId"
      class="cyr-accordion-panel"
      [class.cyr-accordion-open]="!collapsed()"
      [attr.inert]="collapsed() ? '' : null"
    >
      <div class="min-h-0 overflow-hidden">
        <div [class]="contentClasses()"><ng-content /></div>
        <ng-content select="[cyrPanelFooter]" />
      </div>
    </div>
  `,
  host: {
    '[class]': 'hostClasses()',
  },
})
export class CyrPanelComponent {
  readonly header = input.required<string>();
  readonly headingLevel = input(3, { transform: numberAttribute });
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  /** Accessible name of the collapse button. `{header}` is replaced by the title. */
  readonly toggleAriaLabel = input('Toggle {header}');
  readonly class = input('');
  readonly contentClass = input('');

  private readonly id = `cyr-panel-${++panelSequence}`;
  protected readonly titleId = `${this.id}-title`;
  protected readonly contentId = `${this.id}-content`;

  protected readonly toggleLabel = computed(() => this.toggleAriaLabel().replace('{header}', this.header()));
  protected readonly hostClasses = computed(() =>
    cn(
      'block overflow-hidden has-[.cyr-overlay-panel,[aria-haspopup][aria-expanded=true]]:overflow-visible rounded-md border border-border bg-card font-theme text-ui text-card-foreground cyr-chrome [&_[cyrPanelFooter]]:border-t [&_[cyrPanelFooter]]:border-border [&_[cyrPanelFooter]]:px-ui-4 [&_[cyrPanelFooter]]:py-ui-2',
      this.class(),
    ),
  );
  protected readonly contentClasses = computed(() => cn('p-ui-4 text-muted-foreground', this.contentClass()));
}
