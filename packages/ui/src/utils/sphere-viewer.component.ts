import { Component, DestroyRef, ElementRef, afterRenderEffect, booleanAttribute, inject, input, model, output, viewChild } from '@angular/core';
import { CYR_SPHERE_START, CyrSphereRenderer, cyrSphereDrag, type CyrSphereView } from './sphere';

/**
 * Canvas that shows a 360° (equirectangular) image or video frame and turns with the pointer.
 * The host decides focus and keys; `cyrSphereKey` gives the view for a key.
 */
@Component({
  selector: 'cyr-sphere-viewer',
  template: `
    <canvas
      #canvas
      [class]="interactive() ? 'block size-full touch-none cursor-grab active:cursor-grabbing' : 'block size-full touch-none'"
      aria-hidden="true"
      (pointerdown)="onPointerDown($event)"
    ></canvas>
  `,
  host: { class: 'block' },
})
export class CyrSphereViewerComponent {
  /** The image or video to draw. It must be loaded from the same origin, or with CORS. */
  readonly source = input<HTMLImageElement | HTMLVideoElement | null>(null);
  /** Draw again when this changes, for example when the image finishes loading. */
  readonly ready = input(false, { transform: booleanAttribute });
  readonly interactive = input(true, { transform: booleanAttribute });
  readonly view = model<CyrSphereView>(CYR_SPHERE_START);
  /** A press without dragging. */
  readonly tap = output<void>();
  /** WebGL is not available or cannot read the source; the host should show it flat. */
  readonly unsupported = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private renderer: CyrSphereRenderer | null = null;
  private frame = 0;
  private failed = false;

  constructor() {
    afterRenderEffect(() => {
      this.view();
      this.ready();
      const source = this.source();
      if (!source || this.failed) return;
      if (!this.renderer) {
        this.renderer = CyrSphereRenderer.create(this.canvas().nativeElement);
        if (!this.renderer) {
          this.fail();
          return;
        }
      }
      this.draw(source);
    });
    // Only the browser ever draws, so only the browser has anything to clean up.
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
      this.renderer?.destroy();
    });
  }

  private draw(source: HTMLImageElement | HTMLVideoElement): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      try {
        this.renderer?.draw(source, this.view());
      } catch {
        this.fail();
      }
    });
  }

  private fail(): void {
    this.failed = true;
    this.unsupported.emit();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !this.interactive()) return;
    event.preventDefault();
    const canvas = event.currentTarget as HTMLCanvasElement;
    canvas.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY, view: this.view() };
    let moved = false;
    const move = (e: PointerEvent): void => {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      this.view.set(cyrSphereDrag(start.view, dx, dy, canvas.clientHeight));
    };
    const up = (): void => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      if (!moved) this.tap.emit();
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }
}
