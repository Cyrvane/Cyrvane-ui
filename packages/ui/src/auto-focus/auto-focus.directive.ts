import { DOCUMENT } from '@angular/common';
import { Directive, ElementRef, afterRenderEffect, booleanAttribute, inject, input } from '@angular/core';
import { cyrTabbableElements } from '../focus-trap/focus-trap.directive';

/**
 * Moves the focus to the element when it appears, or when the binding turns true.
 * When the element cannot receive the focus (a wrapper component), the first tabbable element inside gets it.
 */
@Directive({
  selector: '[cyrAutoFocus]',
  exportAs: 'cyrAutoFocus',
})
export class CyrAutoFocusDirective {
  /** Focuses when true. An empty attribute counts as true. */
  readonly cyrAutoFocus = input(true, { transform: (value: unknown) => value === '' || booleanAttribute(value) });
  /** Selects the text of an input or textarea after focusing it. */
  readonly autoFocusSelect = input(false, { transform: booleanAttribute });
  /** Focuses without scrolling the page to the element. */
  readonly autoFocusPreventScroll = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);

  constructor() {
    afterRenderEffect(() => {
      if (this.cyrAutoFocus()) {
        this.focus();
      }
    });
  }

  /** Moves the focus now. */
  focus(): void {
    const target = this.target();
    if (!target || target === this.document.activeElement) {
      return;
    }
    target.focus({ preventScroll: this.autoFocusPreventScroll() });
    if (this.autoFocusSelect() && (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) {
      target.select();
    }
  }

  private target(): HTMLElement | undefined {
    if (this.host.tabIndex >= 0 || this.host.matches('input, select, textarea, button, a[href], [contenteditable]')) {
      return this.host;
    }
    return cyrTabbableElements(this.host)[0];
  }
}
