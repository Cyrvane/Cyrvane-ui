import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, inject, input, output } from '@angular/core';

/**
 * Emits when a press starts outside the element, for example to close a panel. It listens in
 * the capture phase, so it also runs when the page stops the event.
 */
@Directive({
  selector: '[cyrClickOutside]',
})
export class CyrClickOutsideDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);

  /** Pauses the directive while false. */
  readonly clickOutsideEnabled = input(true, { transform: booleanAttribute });
  /** Elements that count as inside, such as the button that opens the panel. */
  readonly clickOutsideIgnore = input<readonly (Element | null | undefined)[]>([]);
  /** Press outside the element. */
  readonly cyrClickOutside = output<PointerEvent>();

  constructor() {
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.composedPath()[0] ?? event.target;
      if (!this.clickOutsideEnabled() || !(target instanceof Node) || !target.isConnected) {
        return;
      }
      const inside = [this.host.nativeElement, ...this.clickOutsideIgnore()];
      if (inside.some((element) => element?.contains(target))) {
        return;
      }
      this.cyrClickOutside.emit(event);
    };
    // Only in the browser: afterNextRender does not run on the server.
    afterNextRender(() => this.document.addEventListener('pointerdown', onPointerDown, true));
    inject(DestroyRef).onDestroy(() => this.document.removeEventListener('pointerdown', onPointerDown, true));
  }
}
