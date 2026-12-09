import { Component, ElementRef, afterNextRender, booleanAttribute, inject, input, model, numberAttribute, signal, viewChild } from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrCompareOrientation = 'horizontal' | 'vertical';

/**
 * Two layers on top of each other, split by a handle the user drags to compare them: a photo
 * before and after an edit, two versions of a design. Pass images, or project content with
 * cyrCompareBefore and cyrCompareAfter.
 */
@Component({
  selector: 'cyr-compare',
  template: `
    <div
      #frame
      class="relative size-full touch-none overflow-hidden select-none"
      [style.aspect-ratio]="aspectRatio() ?? null"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="dragging.set(false)"
      (pointercancel)="dragging.set(false)"
    >
      <div class="absolute inset-0" [attr.aria-hidden]="value() <= 0 || null">
        @if (beforeSrc()) {
          <img [src]="beforeSrc()" [alt]="beforeAlt() ?? ''" class="size-full object-cover" draggable="false" />
        }
        <ng-content select="[cyrCompareBefore]" />
      </div>
      <!-- Two opposite translations reveal part of the after layer: compositor only, no repaint. -->
      <div class="absolute inset-0 overflow-hidden will-change-transform" [style.transform]="shift(1)" [attr.aria-hidden]="value() >= 100 || null">
        <div class="absolute inset-0 will-change-transform" [style.transform]="shift(-1)">
          @if (afterSrc()) {
            <img [src]="afterSrc()" [alt]="afterAlt() ?? ''" class="size-full object-cover" draggable="false" />
          }
          <ng-content select="[cyrCompareAfter]" />
        </div>
      </div>
      @if (showLabels()) {
        <span [class]="labelClasses('before')" aria-hidden="true">{{ beforeLabel() ?? texts().compare.before }}</span>
        <span [class]="labelClasses('after')" aria-hidden="true">{{ afterLabel() ?? texts().compare.after }}</span>
      }
      <div class="pointer-events-none absolute inset-0 z-10 will-change-transform" [style.transform]="shift(1)">
      <div [class]="dividerClasses()">
        <div
          role="slider"
          [tabindex]="disabled() ? -1 : 0"
          [attr.aria-label]="ariaLabel() ?? texts().compare.position"
          [attr.aria-orientation]="orientation()"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="round(value())"
          [attr.aria-valuetext]="round(value()) + '%'"
          [attr.aria-disabled]="disabled() || null"
          class="pointer-events-auto flex size-9 cursor-grab items-center justify-center rounded-full border-2 border-white bg-black/50 text-white shadow-lg outline-none focus-visible:ring-4 focus-visible:ring-ring"
          [class.rotate-90]="orientation() === 'vertical'"
          (keydown)="onKeydown($event)"
        >
          <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="m9 7-5 5 5 5M15 7l5 5-5 5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>
      </div>
    </div>
  `,
  host: { class: 'cyr-chrome relative block overflow-hidden rounded-lg', '[class.opacity-60]': 'disabled()' },
})
export class CyrCompareComponent {
  /** Share of the frame given to the after layer's side, from 0 to 100. Supports two-way binding. */
  readonly value = model(50);
  readonly orientation = input<CyrCompareOrientation>('horizontal');
  readonly beforeSrc = input<string | undefined>(undefined);
  readonly beforeAlt = input<string | undefined>(undefined);
  readonly afterSrc = input<string | undefined>(undefined);
  readonly afterAlt = input<string | undefined>(undefined);
  /** Shows the before and after labels in the corners. */
  readonly showLabels = input(false, { transform: booleanAttribute });
  readonly beforeLabel = input<string | undefined>(undefined);
  readonly afterLabel = input<string | undefined>(undefined);
  /** Moves the handle with the pointer, without pressing. */
  readonly hover = input(false, { transform: booleanAttribute });
  /** Percent moved by each arrow key press. */
  readonly step = input(5, { transform: numberAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shape of the frame, as a CSS aspect-ratio; empty to size it with CSS. */
  readonly aspectRatio = input<string | undefined>('16 / 9');
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly texts = inject(CyrI18n).texts;
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly dragging = signal(false);
  private pending: number | null = null;

  private readonly rtl = signal(false);

  constructor() {
    afterNextRender(() => this.rtl.set(getComputedStyle(this.element.nativeElement).direction === 'rtl'));
  }

  /** Translation of a layer by the position; mirrored in right to left text. */
  protected shift(sign: 1 | -1): string {
    const amount = sign * this.value();
    if (this.orientation() === 'vertical') {
      return `translate3d(0, ${amount}%, 0)`;
    }
    return `translate3d(${this.rtl() ? -amount : amount}%, 0, 0)`;
  }

  protected round(value: number): number {
    return Math.round(value);
  }

  protected dividerClasses(): string {
    return cn(
      'pointer-events-none absolute z-10 flex items-center justify-center bg-white shadow',
      this.orientation() === 'vertical' ? 'inset-x-0 top-0 h-0.5 -translate-y-1/2' : 'inset-y-0 start-0 w-0.5 -translate-x-1/2 rtl:translate-x-1/2',
    );
  }

  protected labelClasses(side: 'before' | 'after'): string {
    const vertical = this.orientation() === 'vertical';
    return cn(
      'pointer-events-none absolute rounded-md bg-black/55 px-2 py-1 text-xs font-medium text-white',
      side === 'before' ? 'start-3 top-3' : vertical ? 'start-3 bottom-3' : 'end-3 top-3',
    );
  }

  private fromPointer(event: PointerEvent): void {
    const rect = this.frame().nativeElement.getBoundingClientRect();
    this.rtl.set(getComputedStyle(this.element.nativeElement).direction === 'rtl');
    let ratio: number;
    if (this.orientation() === 'vertical') {
      ratio = (event.clientY - rect.top) / rect.height;
    } else {
      ratio = (event.clientX - rect.left) / rect.width;
      if (this.rtl()) {
        ratio = 1 - ratio;
      }
    }
    // One update per frame, however often the pointer reports.
    const first = this.pending === null;
    this.pending = Math.min(100, Math.max(0, ratio * 100));
    if (first) {
      requestAnimationFrame(() => {
        if (this.pending !== null) {
          this.value.set(this.pending);
          this.pending = null;
        }
      });
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.disabled() || event.button !== 0) {
      return;
    }
    this.dragging.set(true);
    this.frame().nativeElement.setPointerCapture(event.pointerId);
    this.fromPointer(event);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.disabled() || (!this.dragging() && !(this.hover() && event.pointerType === 'mouse'))) {
      return;
    }
    this.fromPointer(event);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }
    this.rtl.set(getComputedStyle(this.element.nativeElement).direction === 'rtl');
    const step = this.step();
    const forward = this.orientation() === 'vertical' ? ['ArrowDown', 'ArrowRight'] : this.rtl() ? ['ArrowLeft', 'ArrowUp'] : ['ArrowRight', 'ArrowUp'];
    const back = this.orientation() === 'vertical' ? ['ArrowUp', 'ArrowLeft'] : this.rtl() ? ['ArrowRight', 'ArrowDown'] : ['ArrowLeft', 'ArrowDown'];
    let next = this.value();
    if (forward.includes(event.key)) {
      next += step;
    } else if (back.includes(event.key)) {
      next -= step;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = 100;
    } else if (event.key === 'PageUp') {
      next += step * 4;
    } else if (event.key === 'PageDown') {
      next -= step * 4;
    } else {
      return;
    }
    event.preventDefault();
    this.value.set(Math.min(100, Math.max(0, next)));
  }
}
