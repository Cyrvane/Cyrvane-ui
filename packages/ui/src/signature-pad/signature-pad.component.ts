import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  type AbstractControl,
  type ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId, cyrRequiredError } from '../utils/form-field';
import { CyrI18n } from '../utils/i18n';
import { type SignaturePadFormat, type SignaturePadPoint, type SignaturePadStroke } from './signature-pad.models';

const iconButtonClass =
  'inline-flex size-7 cursor-pointer items-center justify-center rounded-md bg-background/80 text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:pointer-events-none disabled:opacity-40';

/**
 * Area to sign with the mouse, a finger or a pen. The value is the signature as an image (PNG or SVG data URL),
 * and it works with Angular forms like the other fields.
 */
@Component({
  selector: 'cyr-signature-pad',
  exportAs: 'cyrSignaturePad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyrBuiltinIconComponent],
  host: { class: 'cyr-chrome flex flex-col gap-ui-2' },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    <div #box [class]="boxClass()" [style.height]="height()">
      <canvas
        #canvas
        role="img"
        class="absolute inset-0 block size-full touch-none text-foreground"
        [class.cursor-crosshair]="interactive()"
        [attr.aria-label]="label().length > 0 || ariaLabelledBy() ? null : (ariaLabel() ?? texts().signaturePad.signature)"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="isInvalid() || null"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerUp($event)"
      ></canvas>
      @if (empty()) {
        <!-- Line to sign on: decoration only, the drawing area keeps its accessible name. -->
        <div aria-hidden="true" class="pointer-events-none absolute inset-x-ui-4 bottom-ui-6 border-b border-dashed border-border">
          <span class="absolute bottom-ui-1 start-0 text-ui-sm text-muted-foreground">{{ placeholder() ?? texts().signaturePad.placeholder }}</span>
        </div>
      }
      @if (interactive() && showToolbar()) {
        <div class="absolute end-ui-2 top-ui-2 flex gap-ui-1">
          <button type="button" [class]="iconButtonClass" [attr.aria-label]="texts().signaturePad.undo" [disabled]="strokes().length === 0" (click)="undo()">
            <cyr-builtin-icon icon="undo" sizeClass="size-4" aria-hidden="true" />
          </button>
          <button type="button" [class]="iconButtonClass" [attr.aria-label]="texts().signaturePad.clear" [disabled]="empty()" (click)="clear()">
            <cyr-builtin-icon icon="trash" sizeClass="size-4" aria-hidden="true" />
          </button>
        </div>
      }
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CyrSignaturePadComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CyrSignaturePadComponent), multi: true },
  ],
})
export class CyrSignaturePadComponent implements ControlValueAccessor, Validator {
  protected readonly texts = inject(CyrI18n).texts;
  protected readonly iconButtonClass = iconButtonClass;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  /** The signature as a data URL, or '' when there is none. Supports two-way binding. */
  readonly value = model('');
  /** png: an image with transparent background. svg: a drawing that scales without losing quality. */
  readonly format = input<SignaturePadFormat>('png');
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  /** Text over the line to sign on. Defaults to the translated "Sign here". */
  readonly placeholder = input<string | undefined>(undefined);
  /** CSS height of the drawing area. */
  readonly height = input('10rem');
  /** Width of the line in pixels; a pen draws thinner or thicker with its pressure. */
  readonly penWidth = input(2.5, { transform: numberAttribute });
  /** Color of the line on screen. Defaults to the text color of the theme. */
  readonly penColor = input<string | undefined>(undefined);
  /** Color of the line in the value, so the signature reads well on paper and in light and dark themes. */
  readonly exportColor = input('#000000');
  /** Shows the undo and clear buttons over the drawing area. */
  readonly showToolbar = input(true, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);

  /** Emits the new value when a stroke ends. */
  readonly strokeEnd = output<string>();
  readonly cleared = output<void>();

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  /** Whether the view exists, so drawing waits for the canvas. */
  private rendered = false;
  private readonly boxRef = viewChild.required<ElementRef<HTMLElement>>('box');

  /** Strokes in the order they were drawn. */
  readonly strokes = signal<readonly SignaturePadStroke[]>([]);
  /** Image given as value from outside: drawn under the strokes, which cannot undo it. */
  private readonly background = signal<HTMLImageElement | null>(null);
  /** Image of another site that can be shown, but that the browser does not let the value include. */
  private shownOnly: HTMLImageElement | null = null;
  /** Counts the values given: an image that loads late does not replace a newer value. */
  private loadRequest = 0;
  readonly empty = computed(() => this.strokes().length === 0 && this.background() === null);

  private readonly formField = injectCyrFormField();
  private readonly formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  protected readonly interactive = computed(() => !this.isDisabled() && !this.readonly());

  readonly labelId = nextCyrFieldId('cyr-signature-pad-label');
  readonly helpTextId = nextCyrFieldId('cyr-signature-pad-help');
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  protected readonly helpTextClass = cyrHelpTextClass;
  protected readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(() => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0);

  protected readonly labelClass = computed(() =>
    resolveFieldLabelClass({ labelType: 'static', floated: true, invalid: this.isInvalid(), disabled: this.isDisabled(), hasIconLeft: false }),
  );

  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const external = this.ariaLabelledBy();
    if (external !== undefined && external.length > 0) {
      return external;
    }
    return this.label().length > 0 ? this.labelId : null;
  });

  readonly resolvedAriaDescribedBy = computed<string | null>(() =>
    joinCyrIds(this.invalidTextVisible() ? this.invalidTextId : null, this.helpText().length > 0 ? this.helpTextId : null, this.ariaDescribedBy()),
  );

  protected readonly boxClass = computed(() =>
    cn(
      'relative w-full overflow-hidden rounded-md border bg-background transition-colors',
      this.isInvalid() ? 'border-destructive' : 'border-input shadow-field',
      this.isDisabled() && 'cursor-not-allowed opacity-50',
    ),
  );

  private current: SignaturePadPoint[] | null = null;
  private pointerId: number | null = null;
  /** Last value this component emitted, to tell it apart from a value set from outside. */
  private emitted = '';
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private validatorChange: () => void = () => undefined;

  constructor() {
    // A value set from outside replaces the drawing: '' clears it, an image is drawn as is.
    effect(() => {
      const value = this.value();
      untracked(() => {
        if (value !== this.emitted) {
          this.load(value);
        }
      });
    });

    effect(() => {
      this.required();
      untracked(() => this.validatorChange());
    });

    // Draw again when the area changes size or the theme changes the color of the line.
    afterNextRender(() => {
      const box = this.boxRef().nativeElement;
      const resize = new ResizeObserver(() => this.redraw());
      resize.observe(box);
      const theme = new MutationObserver(() => this.redraw());
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
      this.destroyRef.onDestroy(() => {
        resize.disconnect();
        theme.disconnect();
      });
      this.rendered = true;
      this.redraw();
    });

    effect(() => {
      this.penColor();
      this.penWidth();
      this.strokes();
      this.background();
      untracked(() => this.redraw());
    });
  }

  // Drawing

  protected onPointerDown(event: PointerEvent): void {
    if (!this.interactive() || (event.pointerType === 'mouse' && event.button !== 0) || this.pointerId !== null) {
      return;
    }
    event.preventDefault();
    const canvas = this.canvasRef().nativeElement;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // The pointer may no longer be active; drawing still works without capture.
    }
    this.pointerId = event.pointerId;
    this.current = [this.point(event)];
    this.drawDot(this.current[0]);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.current === null || event.pointerId !== this.pointerId) {
      return;
    }
    const events = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : [event];
    for (const item of events.length > 0 ? events : [event]) {
      this.current.push(this.point(item));
      this.drawLastSegment(this.current);
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.current === null || event.pointerId !== this.pointerId) {
      return;
    }
    const stroke: SignaturePadStroke = { points: this.current, baseWidth: this.width() };
    this.current = null;
    this.pointerId = null;
    this.strokes.update((strokes) => [...strokes, stroke]);
    this.commit();
    this.strokeEnd.emit(this.value());
    this.onTouched();
  }

  private width(): number {
    return this.canvasRef().nativeElement.clientWidth || 1;
  }

  private point(event: PointerEvent): SignaturePadPoint {
    const rect = this.canvasRef().nativeElement.getBoundingClientRect();
    const pressure = event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : 0.5;
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, pressure };
  }

  private lineWidth(pressure: number): number {
    return this.penWidth() * (0.5 + pressure);
  }

  private context(): CanvasRenderingContext2D | null {
    return this.browser ? this.canvasRef().nativeElement.getContext('2d') : null;
  }

  private screenColor(): string {
    return this.penColor() ?? getComputedStyle(this.canvasRef().nativeElement).color;
  }

  private drawDot(point: SignaturePadPoint, ctx = this.context(), color = this.screenColor(), scale = 1): void {
    if (!ctx) {
      return;
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(point.x * scale, point.y * scale, (this.lineWidth(point.pressure) * scale) / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Draws the segment that the last point adds, as a curve through the middle of the segments. */
  private drawLastSegment(points: readonly SignaturePadPoint[], ctx = this.context(), color = this.screenColor(), scale = 1): void {
    const count = points.length;
    if (!ctx || count < 2) {
      return;
    }
    const a = points[count - 3] ?? points[count - 2];
    const b = points[count - 2];
    const c = points[count - 1];
    const start = count === 2 ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const end = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.lineWidth((b.pressure + c.pressure) / 2) * scale;
    ctx.beginPath();
    ctx.moveTo(start.x * scale, start.y * scale);
    ctx.quadraticCurveTo(b.x * scale, b.y * scale, end.x * scale, end.y * scale);
    ctx.stroke();
  }

  private drawStroke(stroke: SignaturePadStroke, ctx: CanvasRenderingContext2D, color: string, scale: number): void {
    const points = stroke.points;
    if (points.length === 1) {
      this.drawDot(points[0], ctx, color, scale);
      return;
    }
    for (let index = 2; index <= points.length; index++) {
      this.drawLastSegment(points.slice(Math.max(0, index - 3), index), ctx, color, scale);
    }
  }

  /**
   * Draws the image given as value. With tint, its ink takes that color, so a saved signature
   * reads on screen in light and dark themes like the strokes drawn here.
   */
  private drawBackground(ctx: CanvasRenderingContext2D, width: number, height: number, tint?: string): void {
    const image = this.background();
    if (!image || !image.naturalWidth) {
      return;
    }
    const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * ratio;
    const drawHeight = image.naturalHeight * ratio;
    if (tint === undefined) {
      ctx.drawImage(image, 0, 0, drawWidth, drawHeight);
      return;
    }
    const scale = window.devicePixelRatio || 1;
    const layer = document.createElement('canvas');
    layer.width = Math.max(1, Math.round(drawWidth * scale));
    layer.height = Math.max(1, Math.round(drawHeight * scale));
    const layerCtx = layer.getContext('2d');
    if (!layerCtx) {
      return;
    }
    layerCtx.drawImage(image, 0, 0, layer.width, layer.height);
    layerCtx.globalCompositeOperation = 'source-in';
    layerCtx.fillStyle = tint;
    layerCtx.fillRect(0, 0, layer.width, layer.height);
    ctx.drawImage(layer, 0, 0, drawWidth, drawHeight);
  }

  /** Draws everything again at the current size and pixel density. */
  private redraw(): void {
    if (!this.browser || !this.rendered) {
      return;
    }
    const canvas = this.canvasRef().nativeElement;
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) {
      return;
    }
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const color = this.screenColor();
    this.drawBackground(ctx, width, height, color);
    for (const stroke of this.strokes()) {
      this.drawStroke(stroke, ctx, color, width / stroke.baseWidth);
    }
  }

  // Value

  private commit(): void {
    // What is drawn now is the value: neither an image still loading nor one it cannot include.
    this.loadRequest++;
    if (this.shownOnly !== null && this.background() === this.shownOnly) {
      this.background.set(null);
    }
    const value = this.empty() ? '' : this.format() === 'svg' ? this.toSvg() : this.toDataUrl();
    this.emitted = value;
    this.value.set(value);
    this.onChange(value);
  }

  private load(value: string): void {
    const request = ++this.loadRequest;
    this.emitted = value;
    this.strokes.set([]);
    if (!value || !this.browser) {
      this.background.set(null);
      return;
    }
    const show = (image: HTMLImageElement | null) => {
      if (request === this.loadRequest) {
        this.background.set(image);
      }
    };
    const image = new Image();
    image.onload = () => show(image);
    if (/^(data|blob):/i.test(value)) {
      image.onerror = () => show(null);
    } else {
      // Asked for with permission to read it, or the next stroke could not be saved over it.
      image.crossOrigin = 'anonymous';
      image.onerror = () => {
        const plain = new Image();
        plain.onload = () => {
          this.shownOnly = plain;
          show(plain);
        };
        plain.onerror = () => show(null);
        plain.src = value;
      };
    }
    image.src = value;
  }

  /** Whether there is nothing drawn. */
  isEmpty(): boolean {
    return this.empty();
  }

  /** Removes the drawing. */
  clear(): void {
    if (this.empty() && this.value() === '') {
      return;
    }
    this.strokes.set([]);
    this.background.set(null);
    this.commit();
    this.cleared.emit();
    this.onTouched();
  }

  /** Removes the last stroke. */
  undo(): void {
    if (this.strokes().length === 0) {
      return;
    }
    this.strokes.update((strokes) => strokes.slice(0, -1));
    this.commit();
    this.onTouched();
  }

  /** The drawing as a PNG data URL with transparent background, in exportColor. */
  toDataUrl(): string {
    if (!this.browser || this.empty()) {
      return '';
    }
    const source = this.canvasRef().nativeElement;
    const width = source.clientWidth;
    const height = source.clientHeight;
    const ratio = Math.max(2, window.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return '';
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.drawBackground(ctx, width, height);
    for (const stroke of this.strokes()) {
      this.drawStroke(stroke, ctx, this.exportColor(), width / stroke.baseWidth);
    }
    return canvas.toDataURL('image/png');
  }

  /** Address of the image that keeps working inside an SVG, which cannot load other files. */
  private embedded(image: HTMLImageElement): string {
    if (/^data:/i.test(image.src)) {
      return image.src;
    }
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d')?.drawImage(image, 0, 0);
    return canvas.toDataURL('image/png');
  }

  /** The drawing as an SVG data URL, in exportColor. */
  toSvg(): string {
    if (!this.browser || this.empty()) {
      return '';
    }
    const source = this.canvasRef().nativeElement;
    const width = source.clientWidth;
    const height = source.clientHeight;
    // The color and the address of the image go into attributes: escaped, so they cannot close them.
    const attr = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const color = attr(this.exportColor());
    const round = (value: number) => Math.round(value * 100) / 100;
    const parts: string[] = [];
    const image = this.background();
    if (image && image.naturalWidth) {
      const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      parts.push(`<image href="${attr(this.embedded(image))}" width="${round(image.naturalWidth * ratio)}" height="${round(image.naturalHeight * ratio)}"/>`);
    }
    for (const stroke of this.strokes()) {
      const scale = width / stroke.baseWidth;
      const points = stroke.points.map((point) => ({ x: round(point.x * scale), y: round(point.y * scale), pressure: point.pressure }));
      const average = points.reduce((sum, point) => sum + point.pressure, 0) / points.length;
      const strokeWidth = round(this.lineWidth(average) * scale);
      if (points.length === 1) {
        parts.push(`<circle cx="${points[0].x}" cy="${points[0].y}" r="${round(strokeWidth / 2)}" fill="${color}"/>`);
        continue;
      }
      let path = `M${points[0].x} ${points[0].y}`;
      for (let index = 1; index < points.length - 1; index++) {
        const mid = { x: round((points[index].x + points[index + 1].x) / 2), y: round((points[index].y + points[index + 1].y) / 2) };
        path += ` Q${points[index].x} ${points[index].y} ${mid.x} ${mid.y}`;
      }
      const last = points[points.length - 1];
      path += ` L${last.x} ${last.y}`;
      parts.push(`<path d="${path}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(width)} ${round(height)}" width="${round(width)}" height="${round(height)}">${parts.join('')}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  // Forms

  writeValue(value: string | null): void {
    const next = value ?? '';
    this.value.set(next);
    if (next !== this.emitted) {
      this.load(next);
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    return cyrRequiredError(this.required(), typeof value !== 'string' || value.length === 0);
  }

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }
}
