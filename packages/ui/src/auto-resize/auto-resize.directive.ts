import { DestroyRef, Directive, ElementRef, afterNextRender, effect, inject, input } from '@angular/core';

/** Whether the browser grows fields by itself with `field-sizing: content`. */
function nativeSizing(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content');
}

/**
 * Makes a textarea grow with its text, up to its `max-height`. Browsers with `field-sizing: content`
 * do it in CSS; in the others the height is measured on every change. Pass the value, as in
 * `[cyrAutoResize]="draft()"`, so changes made from code also resize it.
 */
@Directive({
  selector: 'textarea[cyrAutoResize]',
  host: {
    class: 'field-sizing-content',
    '(input)': 'resize()',
  },
})
export class CyrAutoResizeDirective {
  private readonly element = inject<ElementRef<HTMLTextAreaElement>>(ElementRef).nativeElement;
  /** Current value of the field; any change measures it again. */
  readonly value = input<string | null | undefined>(undefined, { alias: 'cyrAutoResize' });
  private native = true;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.native = nativeSizing();
      this.resize();
      if (!this.native && typeof ResizeObserver !== 'undefined') {
        // Another width or another theme changes the lines and the padding.
        const observer = new ResizeObserver(() => this.resize());
        observer.observe(this.element);
        destroyRef.onDestroy(() => observer.disconnect());
      }
    });
    effect(() => {
      this.value();
      // Wait for the new value to reach the field.
      queueMicrotask(() => this.resize());
    });
  }

  /** Measures the text and sets the height. Does nothing where CSS already does it. */
  resize(): void {
    if (this.native || typeof getComputedStyle === 'undefined') {
      return;
    }
    const field = this.element;
    const style = getComputedStyle(field);
    const borders = style.boxSizing === 'border-box' ? parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth) : 0;
    const max = parseFloat(style.maxHeight);
    field.style.height = 'auto';
    const needed = field.scrollHeight + borders;
    field.style.height = `${needed}px`;
    field.style.overflowY = Number.isFinite(max) && needed > max ? 'auto' : 'hidden';
  }
}
