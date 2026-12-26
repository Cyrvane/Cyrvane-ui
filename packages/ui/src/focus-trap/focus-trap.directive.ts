import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, afterRenderEffect, booleanAttribute, inject, input } from '@angular/core';
import { cyrModalOf, cyrOverlayContains } from '../overlay/overlay';

const TABBABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',');

/** Tabbable elements inside a container, in tab order. */
export function cyrTabbableElements(container: HTMLElement): HTMLElement[] {
  const elements = Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.closest('[inert]') &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden',
  );
  const positive = elements.filter((element) => element.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...elements.filter((element) => element.tabIndex === 0)];
}

/** Active traps, in the order they turned on: only the last one brings the focus back. */
const activeTraps: CyrFocusTrapDirective[] = [];

/**
 * Keeps the keyboard focus inside the element while it is active: Tab and Shift + Tab wrap around,
 * and focus that escapes (for example with a click outside) is brought back. With several active,
 * the last one that turned on holds the focus. The panels opened from inside it count as inside.
 */
@Directive({
  selector: '[cyrFocusTrap]',
  exportAs: 'cyrFocusTrap',
  host: { '(keydown)': 'onKeydown($event)' },
})
export class CyrFocusTrapDirective {
  /** Turns the trap on or off. An empty attribute turns it on. */
  readonly cyrFocusTrap = input(true, { transform: (value: unknown) => value === '' || booleanAttribute(value) });
  /** Moves the focus to the first tabbable element, or to the one with autofocus, when the trap turns on. */
  readonly focusTrapAutoFocus = input(true, { transform: booleanAttribute });
  /** Returns the focus to the element that had it before, when the trap turns off or is destroyed. */
  readonly focusTrapRestoreFocus = input(true, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private previous: HTMLElement | null = null;
  private active = false;

  private readonly onFocusIn = (event: FocusEvent) => {
    const target = event.target;
    if (activeTraps[activeTraps.length - 1] !== this || !(target instanceof Node) || cyrOverlayContains([this.host], target)) {
      return;
    }
    // A modal dialog over it holds the focus itself, and this element cannot take it.
    const modal = target instanceof Element ? cyrModalOf(target) : null;
    if (modal !== null && !modal.contains(this.host)) {
      return;
    }
    this.focusFirst();
  };

  constructor() {
    afterRenderEffect(() => {
      const enabled = this.cyrFocusTrap();
      if (enabled && !this.active) {
        this.activate();
      } else if (!enabled && this.active) {
        this.deactivate();
      }
    });
    inject(DestroyRef).onDestroy(() => this.deactivate());
  }

  /** Moves the focus to the first tabbable element, or to the container when there is none. */
  focusFirst(): void {
    const first = this.host.querySelector<HTMLElement>('[autofocus]') ?? cyrTabbableElements(this.host)[0];
    if (first) {
      first.focus();
      return;
    }
    if (!this.host.hasAttribute('tabindex')) {
      this.host.setAttribute('tabindex', '-1');
    }
    this.host.focus();
  }

  focusLast(): void {
    const elements = cyrTabbableElements(this.host);
    (elements[elements.length - 1] ?? this.host).focus();
  }

  private activate(): void {
    this.active = true;
    activeTraps.push(this);
    const current = this.document.activeElement;
    this.previous = current instanceof HTMLElement ? current : null;
    this.document.addEventListener('focusin', this.onFocusIn);
    if (this.focusTrapAutoFocus() && !this.host.contains(this.document.activeElement)) {
      this.focusFirst();
    }
  }

  private deactivate(): void {
    if (!this.active) {
      return;
    }
    this.active = false;
    activeTraps.splice(activeTraps.indexOf(this), 1);
    this.document.removeEventListener('focusin', this.onFocusIn);
    if (this.focusTrapRestoreFocus() && this.previous?.isConnected) {
      this.previous.focus();
    }
    this.previous = null;
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.active || event.key !== 'Tab' || event.defaultPrevented) {
      return;
    }
    const elements = cyrTabbableElements(this.host);
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }
    const first = elements[0];
    const last = elements[elements.length - 1];
    const current = this.document.activeElement;
    if (event.shiftKey && (current === first || current === this.host)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
