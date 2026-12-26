import {
  Component,
  DOCUMENT,
  PLATFORM_ID,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

/** Rectangle as fractions (0 to 1) of the rotated image. */
export interface CyrImageEditorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CyrImageEditorState {
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
  /** Percent; 100 is unchanged. */
  brightness: number;
  contrast: number;
  saturation: number;
  /** Percent; 0 is unchanged. */
  grayscale: number;
  crop: CyrImageEditorRect | null;
}

export type CyrImageEditorAdjustment = 'brightness' | 'contrast' | 'saturation' | 'grayscale';

export const CYR_IMAGE_EDITOR_INITIAL: CyrImageEditorState = {
  rotation: 0,
  flipX: false,
  flipY: false,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  crop: null,
};

const FULL: CyrImageEditorRect = { x: 0, y: 0, width: 1, height: 1 };
const ICONS = {
  rotateLeft: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  rotateRight: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  flipHorizontal: 'M12 3v18M16 7l4 5-4 5zM8 7l-4 5 4 5z',
  flipVertical: 'M3 12h18M7 8l5-4 5 4zM7 16l5 4 5-4z',
  crop: 'M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  redo: 'm15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',
} as const;

/** Smallest side of the crop, as a fraction of the image. */
const MIN_CROP = 0.05;

type Handle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

/**
 * Edits an image in the browser: rotate, flip, crop and adjust its colors, with undo and redo.
 * The result is read with toBlob or toDataURL, or downloaded.
 */
@Component({
  selector: 'cyr-image-editor',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div role="toolbar" [attr.aria-label]="ariaLabel() ?? texts().imageEditor.editor" class="flex flex-wrap items-center gap-1 border-b border-border p-2" (keydown)="onToolbarKeydown($event)">
      @if (!cropping()) {
        @for (tool of tools; track tool.key) {
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().imageEditor[tool.key]" [disabled]="!ready() || disabled()" (click)="tool.run()">
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="icons[tool.key]" /></svg>
          </button>
        }
        <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
        <button type="button" [class]="toolClasses" [attr.aria-label]="texts().imageEditor.undo" [disabled]="past().length === 0 || disabled()" (click)="undo()">
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="icons.undo" /></svg>
        </button>
        <button type="button" [class]="toolClasses" [attr.aria-label]="texts().imageEditor.redo" [disabled]="future().length === 0 || disabled()" (click)="redo()">
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="icons.redo" /></svg>
        </button>
        <button type="button" [class]="toolClasses" [attr.aria-label]="texts().imageEditor.reset" [disabled]="isInitial() || disabled()" (click)="reset()">
          <cyr-builtin-icon icon="refresh" sizeClass="size-4" aria-hidden="true" />
        </button>
        @if (downloadable()) {
          <button type="button" [class]="toolClasses" class="ms-auto" [attr.aria-label]="texts().imageEditor.download" [disabled]="!ready()" (click)="download()">
            <cyr-builtin-icon icon="download" sizeClass="size-4" aria-hidden="true" />
          </button>
        }
      } @else {
        <button type="button" [class]="textButtonClasses" (click)="cancelCrop()">{{ texts().imageEditor.cancelCrop }}</button>
        <button type="button" [class]="textButtonClasses" class="bg-primary text-primary-foreground hover:bg-primary/90" (click)="applyCrop()">
          {{ texts().imageEditor.applyCrop }}
        </button>
      }
    </div>

    <div class="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[repeating-conic-gradient(var(--color-muted)_0_25%,transparent_0_50%)] bg-[length:16px_16px] p-4">
      <div class="relative max-h-full max-w-full">
        <canvas
          #canvas
          role="img"
          [attr.aria-label]="alt() ?? ''"
          class="block max-h-[inherit] max-w-full object-contain shadow-sm"
          [style.max-height]="canvasMaxHeight()"
        ></canvas>
        @if (cropping(); as rect) {
          <div class="pointer-events-none absolute inset-0 bg-black/50" [style.clip-path]="cropHole()" aria-hidden="true"></div>
          <div
            #frame
            role="slider"
            tabindex="0"
            [attr.aria-label]="texts().imageEditor.cropArea"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="percent(rect.width * rect.height)"
            [attr.aria-valuetext]="cropText()"
            class="absolute cursor-move touch-none border-2 border-white outline-none shadow-[0_0_0_1px_rgb(0_0_0/0.4)] focus-visible:ring-4 focus-visible:ring-ring"
            [style.left.%]="rect.x * 100"
            [style.top.%]="rect.y * 100"
            [style.width.%]="rect.width * 100"
            [style.height.%]="rect.height * 100"
            (pointerdown)="startDrag($event, 'move')"
            (keydown)="onCropKeydown($event)"
          >
            <div class="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden="true">
              @for (cell of [1, 2, 3, 4, 5, 6, 7, 8, 9]; track cell) {
                <div class="border border-white/30"></div>
              }
            </div>
            @for (handle of handles; track handle) {
              <span
                aria-hidden="true"
                [class]="handleClasses(handle)"
                (pointerdown)="startDrag($event, handle)"
              ></span>
            }
          </div>
        }
      </div>
      @if (error()) {
        <p class="absolute text-sm text-destructive" role="alert">{{ error() }}</p>
      }
    </div>

    @if (showAdjustments() && !cropping()) {
      <div class="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-border p-3 sm:grid-cols-2">
        @for (adjustment of adjustments; track adjustment.key) {
          <label class="flex flex-col gap-1 text-xs font-medium">
            <span class="flex justify-between">
              <span>{{ texts().imageEditor[adjustment.key] }}</span>
              <span class="tabular-nums text-muted-foreground">{{ state()[adjustment.key] }}%</span>
            </span>
            <input
              type="range"
              class="w-full accent-primary"
              [min]="adjustment.min"
              [max]="adjustment.max"
              [value]="state()[adjustment.key]"
              [disabled]="!ready() || disabled()"
              (input)="preview(adjustment.key, $any($event.target).valueAsNumber)"
              (change)="commitPreview()"
            />
          </label>
        }
      </div>
    }
  `,
  host: {
    class: 'cyr-chrome flex h-[30rem] flex-col overflow-hidden rounded-lg border border-border bg-background',
    '(document:pointermove)': 'onDrag($event)',
    '(document:pointerup)': 'endDrag($event)',
    '(document:pointercancel)': 'endDrag($event)',
  },
})
export class CyrImageEditorComponent {
  /** Image to edit. It must be on the same origin or allow cross origin use, so it can be read back. */
  readonly src = input.required<string>();
  /** Text alternative of the image. */
  readonly alt = input<string | undefined>(undefined);
  readonly showAdjustments = input(true, { transform: booleanAttribute });
  readonly downloadable = input(true, { transform: booleanAttribute });
  /** Name of the downloaded file. */
  readonly fileName = input('image.png');
  /** Format of downloads and of toBlob by default, such as image/png or image/jpeg. */
  readonly type = input('image/png');
  /** Cropping keeps this width / height ratio, such as 1 or 16 / 9. */
  readonly aspectRatio = input<number | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Emits the edits after each change. */
  readonly edit = output<CyrImageEditorState>();
  /** Emits when the image cannot be loaded. */
  readonly loadError = output<string>();
  /**
   * Emits the crop frame while it is on screen, each time it moves or changes size, as fractions of
   * the image, and null when it goes (applied or cancelled). To show what is inside it elsewhere.
   */
  readonly cropChange = output<CyrImageEditorRect | null>();

  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly frame = viewChild<ElementRef<HTMLElement>>('frame');

  protected readonly icons = ICONS;
  protected readonly handles: readonly Handle[] = ['nw', 'ne', 'sw', 'se'];
  protected readonly toolClasses =
    'inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';
  protected readonly textButtonClasses =
    'inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring';
  protected readonly tools = [
    { key: 'rotateLeft', run: () => this.rotate(-90) },
    { key: 'rotateRight', run: () => this.rotate(90) },
    { key: 'flipHorizontal', run: () => this.flip('x') },
    { key: 'flipVertical', run: () => this.flip('y') },
    { key: 'crop', run: () => this.startCrop() },
  ] as const;
  protected readonly adjustments = [
    { key: 'brightness', min: 0, max: 200 },
    { key: 'contrast', min: 0, max: 200 },
    { key: 'saturation', min: 0, max: 200 },
    { key: 'grayscale', min: 0, max: 100 },
  ] as const;

  readonly state = signal<CyrImageEditorState>(CYR_IMAGE_EDITOR_INITIAL);
  protected readonly past = signal<readonly CyrImageEditorState[]>([]);
  protected readonly future = signal<readonly CyrImageEditorState[]>([]);
  protected readonly cropping = signal<CyrImageEditorRect | null>(null);
  protected readonly ready = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly image = signal<HTMLImageElement | null>(null);
  private previewBase: CyrImageEditorState | null = null;
  private drag: { pointer: number; handle: Handle; x: number; y: number; start: CyrImageEditorRect } | null = null;

  protected readonly isInitial = computed(() => JSON.stringify(this.state()) === JSON.stringify(CYR_IMAGE_EDITOR_INITIAL));
  protected readonly canvasMaxHeight = computed(() => (this.showAdjustments() ? 'calc(30rem - 12rem)' : 'calc(30rem - 5.5rem)'));
  protected readonly cropText = computed(() => {
    const rect = this.cropping();
    return rect ? `${this.percent(rect.x)}%, ${this.percent(rect.y)}%, ${this.percent(rect.width)}% × ${this.percent(rect.height)}%` : '';
  });
  protected readonly cropHole = computed(() => {
    const r = this.cropping();
    if (!r) {
      return null;
    }
    const [l, t, rr, b] = [r.x * 100, r.y * 100, (r.x + r.width) * 100, (r.y + r.height) * 100];
    return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}% ${t}%, ${rr}% ${t}%, ${rr}% ${b}%, ${l}% ${b}%, ${l}% ${t}%)`;
  });

  constructor() {
    let framed = false;
    effect(() => {
      const rect = this.cropping();
      // Nothing to tell before the first frame.
      if (rect !== null || framed) {
        framed = rect !== null;
        this.cropChange.emit(rect);
      }
    });
    effect(() => {
      const src = this.src();
      untracked(() => this.load(src));
    });
    effect(() => {
      const image = this.image();
      const state = this.state();
      const cropping = this.cropping() !== null;
      if (image) {
        this.render(image, state, cropping);
      }
    });
  }

  private load(src: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.ready.set(false);
    this.error.set(null);
    // The edits belong to the previous image: the new one starts without them.
    this.image.set(null);
    this.state.set(CYR_IMAGE_EDITOR_INITIAL);
    this.past.set([]);
    this.future.set([]);
    this.cropping.set(null);
    this.previewBase = null;
    this.drag = null;
    // Only the last image asked for counts: a slow one that arrives late does not replace it.
    const request = ++this.loadRequest;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (request !== this.loadRequest) {
        return;
      }
      this.image.set(image);
      this.ready.set(true);
    };
    image.onerror = () => {
      if (request !== this.loadRequest) {
        return;
      }
      this.clearCanvas();
      this.error.set(src);
      this.loadError.emit(src);
    };
    image.src = src;
  }

  private loadRequest = 0;

  /** Draws the image with the edits into a canvas; without the crop while cropping. */
  private draw(target: HTMLCanvasElement, image: HTMLImageElement, state: CyrImageEditorState, ignoreCrop: boolean): void {
    const turned = state.rotation % 180 !== 0;
    const width = turned ? image.naturalHeight : image.naturalWidth;
    const height = turned ? image.naturalWidth : image.naturalHeight;
    const crop = ignoreCrop || !state.crop ? FULL : state.crop;
    target.width = Math.max(1, Math.round(width * crop.width));
    target.height = Math.max(1, Math.round(height * crop.height));
    const context = target.getContext('2d');
    if (!context) {
      return;
    }
    context.filter = `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturation}%) grayscale(${state.grayscale}%)`;
    context.translate(-width * crop.x, -height * crop.y);
    context.translate(width / 2, height / 2);
    context.rotate((state.rotation * Math.PI) / 180);
    context.scale(state.flipX ? -1 : 1, state.flipY ? -1 : 1);
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  }

  /** Takes away the previous image, as before the first one: it is not what would be saved. */
  private clearCanvas(): void {
    const canvas = this.canvas().nativeElement;
    canvas.width = 300;
    canvas.height = 150;
  }

  private render(image: HTMLImageElement, state: CyrImageEditorState, cropping: boolean): void {
    this.draw(this.canvas().nativeElement, image, state, cropping);
  }

  private commit(next: CyrImageEditorState): void {
    const current = this.state();
    if (JSON.stringify(current) === JSON.stringify(next)) {
      return;
    }
    this.past.update((past) => [...past.slice(-49), current]);
    this.future.set([]);
    this.state.set(next);
    this.edit.emit(next);
  }

  /** Turns the image by 90 degree steps; the crop turns with it. */
  rotate(degrees: 90 | -90): void {
    const state = this.state();
    const rotation = (((state.rotation + degrees) % 360) + 360) % 360 as CyrImageEditorState['rotation'];
    const crop = state.crop && (degrees === 90
      ? { x: 1 - state.crop.y - state.crop.height, y: state.crop.x, width: state.crop.height, height: state.crop.width }
      : { x: state.crop.y, y: 1 - state.crop.x - state.crop.width, width: state.crop.height, height: state.crop.width });
    this.commit({ ...state, rotation, crop });
  }

  flip(axis: 'x' | 'y'): void {
    const state = this.state();
    const turned = state.rotation % 180 !== 0;
    const imageAxis = turned ? (axis === 'x' ? 'y' : 'x') : axis;
    const crop = state.crop && (axis === 'x' ? { ...state.crop, x: 1 - state.crop.x - state.crop.width } : { ...state.crop, y: 1 - state.crop.y - state.crop.height });
    this.commit({ ...state, flipX: imageAxis === 'x' ? !state.flipX : state.flipX, flipY: imageAxis === 'y' ? !state.flipY : state.flipY, crop });
  }

  /** Sets a color adjustment. */
  adjust(key: CyrImageEditorAdjustment, value: number): void {
    this.commit({ ...this.state(), [key]: value });
  }

  protected preview(key: CyrImageEditorAdjustment, value: number): void {
    this.previewBase ??= this.state();
    this.state.update((state) => ({ ...state, [key]: value }));
  }

  protected commitPreview(): void {
    const base = this.previewBase;
    this.previewBase = null;
    if (base) {
      const next = this.state();
      this.state.set(base);
      this.commit(next);
    }
  }

  undo(): void {
    const past = this.past();
    if (past.length === 0) {
      return;
    }
    this.future.update((future) => [this.state(), ...future]);
    this.state.set(past[past.length - 1]);
    this.past.set(past.slice(0, -1));
    this.edit.emit(this.state());
  }

  redo(): void {
    const [next, ...rest] = this.future();
    if (!next) {
      return;
    }
    this.past.update((past) => [...past, this.state()]);
    this.state.set(next);
    this.future.set(rest);
    this.edit.emit(next);
  }

  /** Back to the original image; it can be undone. */
  reset(): void {
    this.commit(CYR_IMAGE_EDITOR_INITIAL);
  }

  startCrop(): void {
    const ratio = this.aspectRatio();
    let rect = this.state().crop ?? { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
    if (ratio && !this.state().crop) {
      rect = this.fitRatio(rect, ratio);
    }
    this.cropping.set(rect);
    afterNextRender(() => this.frame()?.nativeElement.focus(), { injector: this.injector });
  }

  applyCrop(): void {
    const rect = this.cropping();
    this.cropping.set(null);
    if (rect) {
      const full = rect.width > 0.999 && rect.height > 0.999;
      this.commit({ ...this.state(), crop: full ? null : rect });
    }
  }

  cancelCrop(): void {
    this.cropping.set(null);
  }

  /** Resulting image as a file. */
  toBlob(type = this.type(), quality?: number): Promise<Blob | null> {
    const canvas = this.exportCanvas();
    return new Promise((resolve) => (canvas ? canvas.toBlob(resolve, type, quality) : resolve(null)));
  }

  /** Resulting image as a data URL. */
  toDataURL(type = this.type(), quality?: number): string | null {
    return this.exportCanvas()?.toDataURL(type, quality) ?? null;
  }

  async download(): Promise<void> {
    const blob = await this.toBlob();
    if (!blob) {
      return;
    }
    const link = this.document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = this.fileName();
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  private exportCanvas(): HTMLCanvasElement | null {
    const image = this.image();
    if (!image) {
      return null;
    }
    const canvas = this.document.createElement('canvas');
    this.draw(canvas, image, this.state(), false);
    return canvas;
  }

  protected percent(value: number): number {
    return Math.round(value * 100);
  }

  protected handleClasses(handle: Handle): string {
    return cn(
      'absolute size-3.5 rounded-sm border-2 border-white bg-primary',
      handle === 'nw' && '-top-2 -left-2 cursor-nwse-resize',
      handle === 'ne' && '-top-2 -right-2 cursor-nesw-resize',
      handle === 'sw' && '-bottom-2 -left-2 cursor-nesw-resize',
      handle === 'se' && '-right-2 -bottom-2 cursor-nwse-resize',
    );
  }

  private ratioInFractions(ratio: number): number {
    // A width / height ratio in pixels, turned into fractions of the shown image.
    const canvas = this.canvas().nativeElement;
    return ratio * (canvas.height / canvas.width);
  }

  private fitRatio(rect: CyrImageEditorRect, ratio: number): CyrImageEditorRect {
    const r = this.ratioInFractions(ratio);
    let width = rect.width;
    let height = width / r;
    if (height > rect.height) {
      height = rect.height;
      width = height * r;
    }
    return { x: rect.x + (rect.width - width) / 2, y: rect.y + (rect.height - height) / 2, width, height };
  }

  /** Nearest width that keeps a ratio (in fractions) with both sides between the minimum and the room. */
  private widthWithin(width: number, ratio: number, roomX: number, roomY: number): number {
    return Math.min(roomX, roomY * ratio, Math.max(MIN_CROP, MIN_CROP * ratio, width));
  }

  private clampRect(rect: CyrImageEditorRect): CyrImageEditorRect {
    const width = Math.min(1, Math.max(MIN_CROP, rect.width));
    const height = Math.min(1, Math.max(MIN_CROP, rect.height));
    return { width, height, x: Math.min(1 - width, Math.max(0, rect.x)), y: Math.min(1 - height, Math.max(0, rect.y)) };
  }

  protected startDrag(event: PointerEvent, handle: Handle): void {
    const rect = this.cropping();
    if (!rect || event.button !== 0 || (this.drag !== null && this.drag.pointer !== event.pointerId)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.frame()?.nativeElement.focus();
    this.drag = { pointer: event.pointerId, handle, x: event.clientX, y: event.clientY, start: rect };
  }

  protected endDrag(event: PointerEvent): void {
    if (event.pointerId === this.drag?.pointer) {
      this.drag = null;
    }
  }

  protected onDrag(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) {
      return;
    }
    const box = this.canvas().nativeElement.getBoundingClientRect();
    const dx = (event.clientX - drag.x) / box.width;
    const dy = (event.clientY - drag.y) / box.height;
    const s = drag.start;
    let next: CyrImageEditorRect;
    if (drag.handle === 'move') {
      next = { ...s, x: s.x + dx, y: s.y + dy };
      this.cropping.set(this.clampRect(next));
      return;
    }
    const west = drag.handle.endsWith('w');
    const north = drag.handle.startsWith('n');
    // The opposite corner stays: the frame grows up to the edges of the image from there.
    const roomX = west ? s.x + s.width : 1 - s.x;
    const roomY = north ? s.y + s.height : 1 - s.y;
    let width = Math.min(roomX, Math.max(MIN_CROP, s.width + (west ? -dx : dx)));
    let height = Math.min(roomY, Math.max(MIN_CROP, s.height + (north ? -dy : dy)));
    const ratio = this.aspectRatio();
    if (ratio) {
      const r = this.ratioInFractions(ratio);
      width = this.widthWithin(width, r, roomX, roomY);
      height = width / r;
    }
    this.cropping.set({ x: west ? roomX - width : s.x, y: north ? roomY - height : s.y, width, height });
  }

  protected onCropKeydown(event: KeyboardEvent): void {
    const rect = this.cropping();
    if (!rect) {
      return;
    }
    const step = event.altKey ? 0.002 : 0.02;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (event.key === 'Enter') {
      event.preventDefault();
      this.applyCrop();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancelCrop();
      return;
    }
    const move = moves[event.key];
    if (!move) {
      return;
    }
    event.preventDefault();
    if (event.shiftKey) {
      let width = rect.width + move[0];
      let height = rect.height + move[1];
      const ratio = this.aspectRatio();
      if (ratio) {
        // When one side reaches the edge, the other stops with it.
        const r = this.ratioInFractions(ratio);
        width = this.widthWithin(move[0] !== 0 ? width : height * r, r, 1, 1);
        height = width / r;
      }
      this.cropping.set(this.clampRect({ ...rect, width, height }));
    } else {
      this.cropping.set(this.clampRect({ ...rect, x: rect.x + move[0], y: rect.y + move[1] }));
    }
  }

  protected onToolbarKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    const buttons = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) {
      return;
    }
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    event.preventDefault();
    buttons[(index + (forward ? 1 : -1) + buttons.length) % buttons.length].focus();
  }
}
