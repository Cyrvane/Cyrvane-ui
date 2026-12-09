import { DOCUMENT, DestroyRef, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CYR_SCROLL_TO_INVALID_DEFAULTS, type CyrScrollToInvalidOptions, CyrConfig } from './config';

/** Invalid controls: Angular Forms marks them with `ng-invalid`; the fields also set `aria-invalid`. */
const INVALID_SELECTOR = '[aria-invalid="true"], .ng-invalid';

const FOCUSABLE_SELECTOR = [
  'input:not([type="hidden"]):not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  'button:not([disabled])',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Scrolls to the first invalid field. With `scrollToInvalid` in `provideCyrvaneUi` it runs on
 * every form submit; it can also be called by hand, for example from a button without a form:
 * `inject(CyrInvalidScroller).scrollToFirstInvalid(formElement)`.
 */
@Injectable({ providedIn: 'root' })
export class CyrInvalidScroller {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(CyrConfig);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private connected = false;

  /** Starts listening to form submits. Safe to call more than once and on the server. */
  connect(): void {
    if (!this.isBrowser || this.connected) {
      return;
    }
    this.connected = true;
    const listener = (event: SubmitEvent): void => {
      const options = this.config.scrollToInvalid();
      if (options === null || !(event.target instanceof HTMLFormElement)) {
        return;
      }
      const form = event.target;
      // After the submit handlers (for example one that marks every control as touched) and
      // the rendering they cause, so the fields already show their invalid state.
      setTimeout(() => {
        this.document.defaultView?.requestAnimationFrame(() => this.scrollToFirstInvalid(form, options));
      });
    };
    this.document.addEventListener('submit', listener, true);
    this.destroyRef.onDestroy(() => this.document.removeEventListener('submit', listener, true));
  }

  /**
   * Scrolls to the first invalid field inside `root` (the whole page by default) and focuses it.
   * Returns `false` when there is no invalid field.
   */
  scrollToFirstInvalid(root: ParentNode = this.document, options: CyrScrollToInvalidOptions = {}): boolean {
    if (!this.isBrowser) {
      return false;
    }
    const settings = { ...CYR_SCROLL_TO_INVALID_DEFAULTS, ...(this.config.scrollToInvalid() ?? {}), ...options };
    const field = this.findFirstInvalid(root);
    if (field === null) {
      return false;
    }
    const target = this.fieldHost(field);
    const reduceMotion = this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const previousMargin = target.style.scrollMarginTop;
    target.style.scrollMarginTop = `${settings.offset}px`;
    target.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : settings.behavior, block: settings.block });
    target.style.scrollMarginTop = previousMargin;
    if (settings.focus) {
      const focusable = field.matches(FOCUSABLE_SELECTOR) ? field : field.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      focusable?.focus({ preventScroll: true });
    }
    return true;
  }

  /** First invalid element in document order that does not contain another one (a group contains its fields). */
  private findFirstInvalid(root: ParentNode): HTMLElement | null {
    const candidates = Array.from(root.querySelectorAll<HTMLElement>(INVALID_SELECTOR)).filter(
      (el) => !(el instanceof HTMLFormElement) && (el.checkVisibility?.() ?? true),
    );
    return candidates.find((el) => !candidates.some((other) => other !== el && el.contains(other))) ?? null;
  }

  /** The component that wraps the control (with its label), or the control itself. */
  private fieldHost(field: HTMLElement): HTMLElement {
    let host: HTMLElement | null = field;
    while (host !== null) {
      if (host.tagName.startsWith('CYR-')) {
        return host;
      }
      host = host.parentElement;
    }
    return field;
  }
}
