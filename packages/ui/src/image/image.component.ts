import {
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import { CYR_SPHERE_START, cyrSphereCanZoom, cyrSphereKey, cyrSphereZoom, cyrSphereZoomLevel, type CyrSphereView } from '../utils/sphere';
import { CyrSphereViewerComponent } from '../utils/sphere-viewer.component';

let nextId = 0;

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

/**
 * Image with a loading state, a fallback for errors and, with `preview`, a full-screen view
 * with zoom and pan. The view is a native modal dialog, so the focus stays inside and Escape closes it.
 * With `projection="equirectangular"`, a 360° image that the user looks around by dragging or with the arrow keys.
 */
@Component({
  selector: 'cyr-image',
  imports: [CyrBuiltinIconComponent, CyrSphereViewerComponent],
  template: `
    <span
      [class]="frameClasses()"
      [style.width]="width()"
      [style.height]="height()"
      [style.aspect-ratio]="sphere() && !height() ? '16 / 9' : null"
      [attr.tabindex]="sphere() ? 0 : null"
      [attr.role]="sphere() ? 'group' : null"
      [attr.aria-roledescription]="sphere() ? texts().image.panorama : null"
      [attr.aria-label]="sphere() ? alt() : null"
      [attr.aria-describedby]="sphere() ? hintId : null"
      (keydown)="onFrameKeydown($event)"
    >
      @if (failed()) {
        <span class="flex size-full min-h-24 flex-col items-center justify-center gap-ui-1 p-ui-3 text-center text-ui-xs text-muted-foreground" role="img" [attr.aria-label]="alt()">
          <cyr-builtin-icon icon="file" sizeClass="size-5" aria-hidden="true" />
          {{ texts().image.error }}
        </span>
      } @else {
        @if (!loaded()) {
          <span class="absolute inset-0 animate-pulse bg-muted motion-reduce:animate-none" aria-hidden="true"></span>
        }
        <img
          #image
          [src]="src()"
          [alt]="alt()"
          [attr.srcset]="srcset() ?? null"
          [attr.sizes]="sizes() ?? null"
          [attr.width]="naturalWidth() ?? null"
          [attr.height]="naturalHeight() ?? null"
          [attr.loading]="lazy() ? 'lazy' : 'eager'"
          [attr.crossorigin]="crossorigin() ?? null"
          [attr.aria-hidden]="sphere() ? 'true' : null"
          decoding="async"
          [class]="imageClasses()"
          (load)="loaded.set(true)"
          (error)="failed.set(true)"
        />
        @if (sphere()) {
          <cyr-sphere-viewer [class]="loaded() ? 'absolute inset-0' : 'absolute inset-0 opacity-0'" [source]="image" [ready]="loaded()" [(view)]="inlineView" (unsupported)="sphereFailed.set(true)" />
          <span class="sr-only" [id]="hintId">{{ texts().image.view360 }}</span>
          @if (preview()) {
            <button
              type="button"
              class="absolute end-ui-2 bottom-ui-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-md bg-background/90 text-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              [attr.aria-label]="texts().image.preview + ': ' + alt()"
              (click)="open()"
            >
              <cyr-builtin-icon icon="maximize" sizeClass="size-4" />
            </button>
          }
        } @else if (preview()) {
          <button
            type="button"
            class="absolute inset-0 flex cursor-zoom-in items-end justify-end p-ui-2 opacity-0 outline-none transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            [attr.aria-label]="texts().image.preview + ': ' + alt()"
            (click)="open()"
          >
            <span class="inline-flex size-8 items-center justify-center rounded-md bg-background/90 text-foreground shadow-sm" aria-hidden="true">
              <cyr-builtin-icon icon="maximize" sizeClass="size-4" />
            </span>
          </button>
        }
      }
    </span>
    @if (preview()) {
      <dialog
        #dialog
        class="m-0 size-full max-h-none max-w-none border-0 bg-transparent p-0 text-white backdrop:bg-black/85"
        [attr.aria-label]="alt()"
        (close)="onClosed()"
        (cancel)="onClosed()"
        (keydown)="onKeydown($event)"
      >
        @if (isOpen()) {
          <div class="flex size-full flex-col">
            <div class="flex items-center justify-end gap-ui-1 p-ui-3">
              <span class="me-auto truncate px-ui-2 text-ui-sm opacity-80">{{ alt() }}</span>
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts().image.zoomOut" [disabled]="sphere() ? !canZoom(1) : zoom() <= minZoom" (click)="zoomBy(-0.5)">
                <cyr-builtin-icon icon="minus" sizeClass="size-4" />
              </button>
              <span class="w-12 text-center text-ui-xs tabular-nums" aria-live="polite">{{ percent() }}%</span>
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts().image.zoomIn" [disabled]="sphere() ? !canZoom(-1) : zoom() >= maxZoom" (click)="zoomBy(0.5)">
                <cyr-builtin-icon icon="plus" sizeClass="size-4" />
              </button>
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts().image.reset" [disabled]="sphere() ? atStart() : zoom() === 1" (click)="reset()">
                <cyr-builtin-icon icon="refresh" sizeClass="size-4" />
              </button>
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts().common.close" (click)="close()">
                <cyr-builtin-icon icon="times" sizeClass="size-4" />
              </button>
            </div>
            @if (sphere()) {
              <img #previewImage [src]="previewSrc() ?? src()" [attr.crossorigin]="crossorigin() ?? null" alt="" class="hidden" (load)="previewReady.set(true)" />
              <cyr-sphere-viewer class="min-h-0 flex-1" [source]="previewImage" [ready]="previewReady()" [(view)]="dialogView" />
            } @else {
            <div
              class="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden"
              [class.cursor-grab]="zoom() > 1"
              (wheel)="onWheel($event)"
              (pointerdown)="onPointerDown($event)"
              (dblclick)="zoom() > 1 ? reset() : zoomBy(1)"
            >
              <img
                [src]="previewSrc() ?? src()"
                [alt]="alt()"
                draggable="false"
                class="max-h-full max-w-full select-none object-contain transition-transform duration-150 motion-reduce:transition-none"
                [style.transform]="transform()"
              />
            </div>
            }
          </div>
        }
      </dialog>
    }
  `,
  host: { class: 'inline-block align-middle' },
})
export class CyrImageComponent {
  protected readonly texts = inject(CyrI18n).texts;

  readonly src = input.required<string>();
  /** Text that describes the image. Use an empty string only for decoration. */
  readonly alt = input.required<string>();
  readonly srcset = input<string | undefined>(undefined);
  readonly sizes = input<string | undefined>(undefined);
  /** Larger file for the preview. By default, `src`. */
  readonly previewSrc = input<string | undefined>(undefined);
  /** Width and height as CSS lengths; with both, the frame keeps its place while loading. */
  readonly width = input<string | undefined>(undefined);
  readonly height = input<string | undefined>(undefined);
  /** Intrinsic size in pixels, to reserve the space before the file arrives. */
  readonly naturalWidth = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined ? undefined : numberAttribute(value)),
  });
  readonly naturalHeight = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined ? undefined : numberAttribute(value)),
  });
  readonly fit = input<'cover' | 'contain'>('cover');
  readonly lazy = input(true, { transform: booleanAttribute });
  /** Adds a button that opens the full-screen view with zoom. */
  readonly preview = input(false, { transform: booleanAttribute });
  /**
   * `equirectangular` shows a 360° image (a 2:1 picture of the whole sphere) that the user looks around by
   * dragging or with the arrow keys. It needs WebGL, and an image from another origin needs CORS (`crossorigin`).
   */
  readonly projection = input<'flat' | 'equirectangular'>('flat');
  /** Needed for a 360° image from another origin. */
  readonly crossorigin = input<'anonymous' | 'use-credentials' | undefined>(undefined);
  readonly class = input('');
  readonly imageClass = input('');
  readonly opened = output<void>();
  readonly closed = output<void>();

  protected readonly minZoom = MIN_ZOOM;
  protected readonly maxZoom = MAX_ZOOM;
  // A new src starts loading again.
  protected readonly loaded = linkedSignal({ source: this.src, computation: () => false });
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly isOpen = signal(false);
  protected readonly zoom = signal(1);
  private readonly pan = signal({ x: 0, y: 0 });
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly image = viewChild<ElementRef<HTMLImageElement>>('image');
  protected readonly hintId = `cyr-image-hint-${nextId++}`;
  /** WebGL is missing or cannot read the image: it shows flat. */
  protected readonly sphereFailed = signal(false);
  protected readonly sphere = computed(() => this.projection() === 'equirectangular' && !this.sphereFailed());
  protected readonly inlineView = signal<CyrSphereView>(CYR_SPHERE_START);
  protected readonly dialogView = signal<CyrSphereView>(CYR_SPHERE_START);
  protected readonly previewReady = signal(false);
  protected readonly atStart = computed(() => {
    const view = this.dialogView();
    return view.yaw === 0 && view.pitch === 0 && view.fov === CYR_SPHERE_START.fov;
  });
  private returnFocus: HTMLElement | null = null;

  constructor() {
    // An image that finished before the app started (server rendering, cache) fires no load event.
    afterNextRender(() => {
      const image = this.image()?.nativeElement;
      if (image?.complete) {
        if (image.naturalWidth > 0) {
          this.loaded.set(true);
        } else {
          this.failed.set(true);
        }
      }
    });
  }

  protected readonly percent = computed(() =>
    Math.round((this.sphere() ? cyrSphereZoomLevel(this.dialogView()) : this.zoom()) * 100),
  );
  protected readonly transform = computed(() => {
    const { x, y } = this.pan();
    return `translate(${x}px, ${y}px) scale(${this.zoom()})`;
  });
  protected readonly toolClasses =
    'inline-flex size-9 cursor-pointer items-center justify-center rounded-md bg-white/10 text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40';
  protected readonly frameClasses = computed(() =>
    cn(
      'relative block overflow-hidden rounded-md bg-muted',
      this.sphere() && 'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
      this.class(),
    ),
  );
  protected readonly imageClasses = computed(() =>
    cn(
      'block size-full transition-opacity duration-300 motion-reduce:transition-none',
      this.fit() === 'cover' ? 'object-cover' : 'object-contain',
      this.loaded() && !this.sphere() ? 'opacity-100' : 'opacity-0',
      this.sphere() && 'pointer-events-none absolute inset-0',
      this.imageClass(),
    ),
  );

  /** Opens the full-screen view. */
  open(): void {
    const dialog = this.dialog()?.nativeElement;
    if (dialog === undefined || dialog.open) {
      return;
    }
    const active = dialog.ownerDocument.activeElement;
    this.returnFocus = active instanceof HTMLElement ? active : null;
    this.reset();
    this.previewReady.set(false);
    this.isOpen.set(true);
    dialog.showModal();
    this.opened.emit();
  }

  close(): void {
    this.dialog()?.nativeElement.close();
  }

  protected onClosed(): void {
    if (!this.isOpen()) {
      return;
    }
    this.isOpen.set(false);
    this.returnFocus?.focus();
    this.closed.emit();
  }

  protected reset(): void {
    this.dialogView.set(CYR_SPHERE_START);
    this.zoom.set(1);
    this.pan.set({ x: 0, y: 0 });
  }

  protected canZoom(direction: -1 | 1): boolean {
    return cyrSphereCanZoom(this.dialogView(), direction);
  }

  protected zoomBy(step: number): void {
    if (this.sphere()) {
      this.dialogView.update((view) => cyrSphereZoom(view, step > 0 ? -1 : 1));
      return;
    }
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom() + step));
    this.zoom.set(next);
    if (next === 1) {
      this.pan.set({ x: 0, y: 0 });
    }
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoomBy(event.deltaY < 0 ? 0.25 : -0.25);
  }

  /** Keys on the inline 360° image. */
  protected onFrameKeydown(event: KeyboardEvent): void {
    if (!this.sphere() || event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = cyrSphereKey(this.inlineView(), event.key);
    if (next) {
      event.preventDefault();
      this.inlineView.set(next);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      // The key is for the preview: a dialog that holds the image does not close too.
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    const target = event.target as HTMLElement;
    if (this.sphere()) {
      // In a 360° view the arrows always turn it; Tab and Enter stay with the buttons.
      const next = event.altKey || event.ctrlKey || event.metaKey ? null : cyrSphereKey(this.dialogView(), event.key);
      if (next) {
        event.preventDefault();
        this.dialogView.set(next);
      }
      return;
    }
    const step = 40;
    const actions: Record<string, () => void> = {
      '+': () => this.zoomBy(0.5),
      '=': () => this.zoomBy(0.5),
      '-': () => this.zoomBy(-0.5),
      '0': () => this.reset(),
      ArrowLeft: () => this.moveBy(step, 0),
      ArrowRight: () => this.moveBy(-step, 0),
      ArrowUp: () => this.moveBy(0, step),
      ArrowDown: () => this.moveBy(0, -step),
    };
    const action = actions[event.key];
    // Arrows stay with the buttons when one has the focus and the image is not zoomed.
    if (action === undefined || (event.key.startsWith('Arrow') && (this.zoom() === 1 || target.tagName === 'BUTTON'))) {
      return;
    }
    event.preventDefault();
    action();
  }

  private moveBy(x: number, y: number): void {
    if (this.zoom() > 1) {
      this.pan.update((pan) => ({ x: pan.x + x, y: pan.y + y }));
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.zoom() <= 1 || event.button !== 0) {
      return;
    }
    event.preventDefault();
    const view = (event.currentTarget as HTMLElement).ownerDocument.defaultView;
    if (view === null) {
      return;
    }
    let last = { x: event.clientX, y: event.clientY };
    const move = (e: PointerEvent): void => {
      this.pan.update((pan) => ({ x: pan.x + e.clientX - last.x, y: pan.y + e.clientY - last.y }));
      last = { x: e.clientX, y: e.clientY };
    };
    const up = (): void => {
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', up);
    };
    view.addEventListener('pointermove', move);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
  }
}
