import { DOCUMENT, DestroyRef, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CyrConfig } from './config';

/** Attribute that marks an element for the ripple: `data-cyr-ripple="button"` or `data-cyr-ripple="item"`. */
export const CYR_RIPPLE_ATTRIBUTE = 'data-cyr-ripple';

/** Attribute set by the `cyrRipple` directive; those elements draw their own wave. */
export const CYR_RIPPLE_OWN_ATTRIBUTE = 'data-cyr-ripple-own';

const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"], [data-disabled="true"]';

/** Look of one wave. */
export interface CyrRippleWaveOptions {
  /** CSS color of the wave. By default, the text color (currentColor). */
  color?: string;
  /** Length of the animation, in milliseconds. By default, 600. */
  duration?: number;
  /** Starts the wave from the center instead of the point of contact. */
  centered?: boolean;
}

/**
 * Ripple effect on press. A single listener on the document handles every element with
 * `data-cyr-ripple`, so the components only declare the attribute. The waves are drawn in
 * a container that clips them, so the element itself keeps its overflow (badges, focus rings).
 */
@Injectable({ providedIn: 'root' })
export class CyrRipple {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(CyrConfig);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private connected = false;

  /** Starts listening to presses. Safe to call more than once and on the server. */
  connect(): void {
    if (!this.isBrowser || this.connected) {
      return;
    }
    this.connected = true;
    const listener = (event: PointerEvent): void => this.onPointerDown(event);
    this.document.addEventListener('pointerdown', listener, { passive: true });
    this.destroyRef.onDestroy(() => this.document.removeEventListener('pointerdown', listener));
  }

  /** Whether a wave may be drawn on the element: it is not disabled and the user does not ask for less motion. */
  canRipple(host: HTMLElement): boolean {
    if (!this.isBrowser || host.matches(DISABLED_SELECTOR)) {
      return false;
    }
    return this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true;
  }

  /** Draws one wave on the element, from a point in the viewport (by default, its center). */
  launch(host: HTMLElement, clientX?: number, clientY?: number, options: CyrRippleWaveOptions = {}): void {
    if (!this.isBrowser) {
      return;
    }
    const view = this.document.defaultView;
    if (view !== null && view.getComputedStyle(host).position === 'static') {
      host.style.position = 'relative';
    }
    let container = host.querySelector<HTMLElement>(':scope > .cyr-ripple-container');
    if (container === null) {
      container = this.document.createElement('span');
      container.className = 'cyr-ripple-container';
      container.setAttribute('aria-hidden', 'true');
      host.appendChild(container);
    }
    const rect = host.getBoundingClientRect();
    const x = options.centered || clientX === undefined ? rect.left + rect.width / 2 : clientX;
    const y = options.centered || clientY === undefined ? rect.top + rect.height / 2 : clientY;
    // The wave covers the farthest corner from the point of contact.
    const size = 2 * Math.hypot(Math.max(x - rect.left, rect.right - x), Math.max(y - rect.top, rect.bottom - y));
    const wave = this.document.createElement('span');
    wave.className = 'cyr-ripple';
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${x - rect.left - size / 2}px`;
    wave.style.top = `${y - rect.top - size / 2}px`;
    if (options.color) {
      wave.style.backgroundColor = options.color;
    }
    if (options.duration !== undefined && options.duration > 0) {
      wave.style.animationDuration = `${options.duration}ms`;
    }
    container.appendChild(wave);
    const parent = container;
    wave.addEventListener('animationend', () => {
      wave.remove();
      if (parent.childElementCount === 0) {
        parent.remove();
      }
    });
  }

  private onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !(event.target instanceof Element)) {
      return;
    }
    // The innermost marked element wins; the cyrRipple directive handles its own elements.
    const host = event.target.closest<HTMLElement>(`[${CYR_RIPPLE_ATTRIBUTE}], [${CYR_RIPPLE_OWN_ATTRIBUTE}]`);
    if (host === null || host.hasAttribute(CYR_RIPPLE_OWN_ATTRIBUTE) || !this.isEnabled(host) || !this.canRipple(host)) {
      return;
    }
    this.launch(host, event.clientX, event.clientY);
  }

  private isEnabled(host: HTMLElement): boolean {
    const ripple = this.config.ripple();
    return host.getAttribute(CYR_RIPPLE_ATTRIBUTE) === 'item' ? ripple.items : ripple.buttons;
  }
}
