import { Component, Directive, booleanAttribute, inject, input, model } from '@angular/core';

let collapsibleSequence = 0;

/**
 * Shows and hides a block of content. The element with `cyrCollapsibleTrigger` opens and
 * closes it; `cyr-collapsible-content` is the part that hides. It has no style of its own.
 */
@Component({
  selector: 'cyr-collapsible',
  template: `<ng-content />`,
  host: { class: 'block', '[attr.data-state]': "open() ? 'open' : 'closed'" },
})
export class CyrCollapsibleComponent {
  readonly open = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly contentId = `cyr-collapsible-${++collapsibleSequence}`;

  toggle(): void {
    if (!this.disabled()) {
      this.open.update((value) => !value);
    }
  }
}

/** Button that opens and closes the nearest `cyr-collapsible`. */
@Directive({
  selector: '[cyrCollapsibleTrigger]',
  host: {
    '[attr.aria-expanded]': 'collapsible.open()',
    '[attr.aria-controls]': 'collapsible.contentId',
    '[attr.aria-disabled]': 'collapsible.disabled() || null',
    '[attr.data-state]': "collapsible.open() ? 'open' : 'closed'",
    '(click)': 'collapsible.toggle()',
  },
})
export class CyrCollapsibleTriggerDirective {
  protected readonly collapsible = inject(CyrCollapsibleComponent);
}

/** Content of a `cyr-collapsible`. It animates its height, and it is inert while closed. */
@Component({
  selector: 'cyr-collapsible-content',
  template: `<div class="min-h-0 overflow-hidden"><ng-content /></div>`,
  host: {
    class: 'cyr-accordion-panel',
    '[class.cyr-accordion-open]': 'collapsible.open()',
    '[id]': 'collapsible.contentId',
    '[attr.inert]': "collapsible.open() ? null : ''",
    '[attr.data-state]': "collapsible.open() ? 'open' : 'closed'",
  },
})
export class CyrCollapsibleContentComponent {
  protected readonly collapsible = inject(CyrCollapsibleComponent);
}
