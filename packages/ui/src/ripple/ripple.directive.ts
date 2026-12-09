import { Directive, ElementRef, booleanAttribute, inject, input, numberAttribute } from '@angular/core';
import { CYR_RIPPLE_ATTRIBUTE, CYR_RIPPLE_OWN_ATTRIBUTE, CyrRipple } from '../utils/ripple';

/**
 * Ripple effect on press for any element, with its own color, duration and origin.
 * It works without `ripple` in provideCyrvaneUi and ignores that setting. Like the built-in ripple,
 * it is not shown on disabled elements or when the user asks for reduced motion.
 */
@Directive({
  selector: '[cyrRipple]',
  exportAs: 'cyrRipple',
  host: {
    'data-cyr-ripple-own': '',
    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class CyrRippleDirective {
  /** Shows the wave when true. An empty attribute counts as true. */
  readonly cyrRipple = input(true, { transform: (value: unknown) => value === '' || booleanAttribute(value) });
  /** CSS color of the wave. By default, the text color (currentColor). */
  readonly rippleColor = input<string | undefined>(undefined);
  /** Length of the animation, in milliseconds. */
  readonly rippleDuration = input(600, { transform: numberAttribute });
  /** Starts the wave from the center instead of the point of contact. */
  readonly rippleCentered = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly ripple = inject(CyrRipple);

  /** Draws a wave from the center, for example when the action runs from the keyboard. */
  trigger(): void {
    this.draw();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !(event.target instanceof Element)) {
      return;
    }
    // A marked element inside this one (a button, a menu item) draws its own wave.
    const inner = event.target.closest(`[${CYR_RIPPLE_ATTRIBUTE}], [${CYR_RIPPLE_OWN_ATTRIBUTE}]`);
    if (inner !== this.host) {
      return;
    }
    this.draw(event.clientX, event.clientY);
  }

  private draw(clientX?: number, clientY?: number): void {
    if (!this.cyrRipple() || !this.ripple.canRipple(this.host)) {
      return;
    }
    this.ripple.launch(this.host, clientX, clientY, {
      color: this.rippleColor(),
      duration: this.rippleDuration(),
      centered: this.rippleCentered(),
    });
  }
}
