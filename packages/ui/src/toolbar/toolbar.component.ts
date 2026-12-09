import { Component, ElementRef, computed, inject, input } from '@angular/core';
import { cn } from '../utils/cn';

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Groups controls in a bar with start, center and end areas. Arrow keys move between its controls. */
@Component({
  selector: 'cyr-toolbar',
  template: `
    <div class="flex flex-1 flex-wrap items-center gap-ui-2">
      <ng-content select="[cyrToolbarStart]" />
    </div>
    <div class="flex flex-wrap items-center justify-center gap-ui-2">
      <ng-content select="[cyrToolbarCenter]" />
    </div>
    <div class="flex flex-1 flex-wrap items-center justify-end gap-ui-2">
      <ng-content select="[cyrToolbarEnd]" />
    </div>
    <ng-content />
  `,
  host: {
    role: 'toolbar',
    '[class]': 'classes()',
    '[attr.aria-label]': 'ariaLabel() ?? null',
    '[attr.aria-labelledby]': 'ariaLabelledBy() ?? null',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CyrToolbarComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly variant = input<'bordered' | 'plain'>('bordered');

  protected readonly classes = computed(() =>
    cn(
      'cyr-chrome flex flex-wrap items-center gap-ui-2',
      this.variant() === 'bordered' && 'rounded-lg border border-border bg-background px-ui-3 py-ui-2',
    ),
  );

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const typing = target.matches('input, textarea, select, [contenteditable="true"]');
    if (typing || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }
    const items = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (item) => item.offsetParent !== null,
    );
    const index = items.findIndex((item) => item === target || item.contains(target));
    if (index < 0) {
      return;
    }
    const last = items.length - 1;
    const next =
      event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowRight' ? (index === last ? 0 : index + 1) : index === 0 ? last : index - 1;
    event.preventDefault();
    items[next]?.focus();
  }
}
