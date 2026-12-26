import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type EmbeddedViewRef,
  PLATFORM_ID,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CyrColor } from '../color/cyr-color';
import { CyrSelectComponent } from '../select/select.component';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside, cyrNextLayer } from '../overlay/overlay';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type MotionOptions, type OverlayOptions, type CyrAppendToTarget } from '../utils/models';
import { removeWithLeaveAnimation, cyrOverlayPanelClass } from '../utils/overlay-motion';
import { type ColorInstance, type ColorValueChangeEvent, type InputColorFormat, type InputColorMode } from './input-color.models';

let inputColorSequence = 0;
/** Hue cap: 360 equals 0 and the marker would jump to the start of the bar. */
const MAX_HUE = 359.99;

/**
 * Color picker: saturation/brightness area and hue slider.
 * Shown inline or, with `mode="popover"`, inside a panel opened by a button with the color swatch.
 */
@Component({
  selector: 'cyr-input-color',
  exportAs: 'cyrInputColor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrSelectComponent],
  host: {
    class: 'cyr-chrome',
    '[class.block]': '!popover()',
    '[class.w-64]': '!popover() && !hasExtras()',
    '[class.w-80]': '!popover() && hasExtras()',
    '[class.relative]': 'popover()',
    '[class.inline-flex]': 'popover()',
    '[class.flex-col]': 'popover()',
    '[class.items-start]': 'popover()',
  },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    @if (popover()) {
      <button
        #trigger
        type="button"
        [id]="resolvedId()"
        [class]="triggerClass()"
        [style.background]="swatchBackground()"
        [disabled]="isDisabled()"
        [attr.name]="resolvedName()"
        [attr.tabindex]="tabindex() ?? null"
        aria-haspopup="dialog"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? panelId : null"
        [attr.aria-label]="triggerAriaLabel()"
        [attr.aria-labelledby]="triggerLabelledBy()"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="ariaInvalidAttr()"
        [attr.aria-required]="ariaRequiredAttr()"
        (click)="toggle()"
        (keydown)="onTriggerKeydown($event)"
      >
      </button>
    } @else {
      <ng-container *ngTemplateOutlet="picker" />
    }
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }

    <ng-template #panelPortal>
      <div
        [id]="panelId"
        role="dialog"
        [attr.aria-label]="dialogAriaLabel()"
        [attr.aria-labelledby]="dialogLabelledBy()"
        [class]="portalClass()"
        [style.z-index]="zIndex()"
        [attr.data-motion-disabled]="motionDisabled()"
        (keydown)="onPanelKeydown($event)"
        (focusout)="onPanelFocusOut($event)"
      >
        <div [class]="panelCardClass()">
          <ng-container *ngTemplateOutlet="picker" />
        </div>
      </div>
    </ng-template>

    <ng-template #picker>
      <div
        class="flex flex-col gap-ui-3"
        role="group"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        [attr.aria-describedby]="popover() ? null : resolvedAriaDescribedBy()"
        [attr.aria-invalid]="popover() ? null : ariaInvalidAttr()"
        [attr.aria-required]="popover() ? null : ariaRequiredAttr()"
        [attr.aria-disabled]="ariaDisabledAttr()"
      >
        <div
          [class]="areaClass()"
          role="slider"
          [attr.id]="popover() ? null : resolvedId()"
          [attr.tabindex]="sliderTabindex()"
          [attr.aria-disabled]="ariaDisabledAttr()"
          [attr.aria-label]="texts().color.saturation"
          [attr.aria-roledescription]="texts().color.area"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="MathRound(color().s)"
          [attr.aria-valuetext]="valueText()"
          [style.background]="areaBackground()"
          (pointerdown)="dragArea($event)"
          (keydown)="nudgeArea($event)"
        >
          <span
            class="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow transition-shadow group-focus-visible:ring-[3px] group-focus-visible:ring-ring/60"
            [style.left.%]="color().s"
            [style.top.%]="brightnessTop()"
          ></span>
        </div>
        <div class="flex items-center gap-ui-2">
          <!-- mr-2: the marker (size-4) sticks out by half at the end of the bar. -->
          <div class="flex min-w-0 flex-1 flex-col gap-ui-2" [class.mr-2]="showPreview() || showEyeDropperButton()">
        <div
          class="relative h-3 w-full cursor-pointer rounded-full group outline-none"
          [class.touch-none]="!isDisabled()"
          role="slider"
          [attr.tabindex]="sliderTabindex()"
          [attr.aria-disabled]="ariaDisabledAttr()"
          [attr.aria-label]="texts().color.hue"
          aria-valuemin="0"
          aria-valuemax="360"
          [attr.aria-valuenow]="MathRound(color().h)"
          [attr.aria-valuetext]="hueText()"
          style="background: linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
          (pointerdown)="dragHue($event)"
          (keydown)="nudgeHue($event)"
        >
          <span
            class="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-background shadow transition-shadow group-focus-visible:ring-[3px] group-focus-visible:ring-ring/60"
            [style.left.%]="hueLeft()"
          ></span>
        </div>
        @for (channel of channelSliders(); track channel) {
          <div
            class="relative h-3 w-full cursor-pointer rounded-full group outline-none"
            [class.touch-none]="!isDisabled()"
            role="slider"
            [attr.tabindex]="sliderTabindex()"
            [attr.aria-disabled]="ariaDisabledAttr()"
            [attr.aria-label]="channel === 's' ? texts().color.saturationSlider : texts().color.brightness"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="channelValue(channel)"
            [attr.aria-valuetext]="channelText(channel)"
            [style.background]="channel === 's' ? saturationBackground() : brightnessBackground()"
            (pointerdown)="dragChannel($event, channel)"
            (keydown)="nudgeChannel($event, channel)"
          >
            <span
              class="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow transition-shadow group-focus-visible:ring-[3px] group-focus-visible:ring-ring/60"
              [style.left.%]="channelValue(channel)"
              [style.background]="opaquePreview()"
            ></span>
          </div>
        }
        @if (showAlpha()) {
          <div
            class="relative h-3 w-full cursor-pointer rounded-full group outline-none"
            [class.touch-none]="!isDisabled()"
            role="slider"
            [attr.tabindex]="sliderTabindex()"
            [attr.aria-disabled]="ariaDisabledAttr()"
            [attr.aria-label]="texts().color.alpha"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="alphaPercent()"
            [attr.aria-valuetext]="alphaText()"
            [style.background]="alphaBackground()"
            (pointerdown)="dragAlpha($event)"
            (keydown)="nudgeAlpha($event)"
          >
            <span
              class="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow transition-shadow group-focus-visible:ring-[3px] group-focus-visible:ring-ring/60"
              [style.left.%]="alphaPercent()"
              [style.background]="preview()"
            ></span>
          </div>
        }
          </div>
          @if (showPreview()) {
            <span
              class="size-10 shrink-0 rounded-md border border-border"
              aria-hidden="true"
              [style.background]="swatchBackground()"
            ></span>
          }
          @if (showEyeDropperButton()) {
            <button
              type="button"
              [class]="eyeDropperClass"
              [disabled]="isDisabled()"
              [attr.aria-label]="texts().color.eyeDropper"
              [attr.title]="texts().color.eyeDropper"
              (click)="pickFromScreen()"
            >
              <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m2 22 1-1h3l9-9" />
                <path d="M3 21v-3l9-9" />
                <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
              </svg>
            </button>
          }
        </div>
        @if (showInput()) {
          <div class="flex gap-ui-2">
            <cyr-select
              class="w-28 shrink-0"
              [options]="formatOptions"
              optionLabel="label"
              optionValue="value"
              [value]="activeFormat()"
              [disabled]="isDisabled()"
              [ariaLabel]="texts().color.format"
              (valueChange)="setFormat($event)"
            />
            <input
              type="text"
              [class]="valueInputClass"
              [disabled]="isDisabled()"
              [attr.aria-label]="texts().color.value"
              [attr.aria-invalid]="textInvalid() ? true : null"
              spellcheck="false"
              autocomplete="off"
              [value]="displayValue()"
              (input)="textInvalid.set(false)"
              (change)="onTextCommit($event)"
              (keydown.enter)="onTextCommit($event)"
            />
          </div>
        } @else {
          <output class="text-ui">{{ displayValue() }}</output>
        }
      </div>
    </ng-template>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrInputColorComponent),
      multi: true,
    },
  ],
})
export class CyrInputColorComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model('');
  readonly format = input<InputColorFormat>('hexa');
  /**
   * `inline` shows the picker on the page; `popover` opens it in a floating panel from a button
   * with the color swatch. (A `popover` input is not used: it is a native HTML attribute.)
   */
  readonly mode = input<InputColorMode>('inline');
  readonly popover = computed(() => this.mode() === 'popover');
  /** Color shown while `value` is empty or cannot be parsed. */
  readonly defaultColor = input('#3b82f6');
  /** Shows the transparency (alpha channel) slider. */
  readonly showAlpha = input(false, { transform: booleanAttribute });
  /** Shows the saturation slider. */
  readonly showSaturation = input(false, { transform: booleanAttribute });
  /** Shows the brightness slider. */
  readonly showBrightness = input(false, { transform: booleanAttribute });
  readonly channelSliders = computed(() => [
    ...(this.showSaturation() ? (['s'] as const) : []),
    ...(this.showBrightness() ? (['b'] as const) : []),
  ]);
  /** Shows a square with the chosen color next to the sliders. */
  readonly showPreview = input(false, { transform: booleanAttribute });
  /** Shows the format selector and the editable text field (instead of the value as text). */
  readonly showInput = input(false, { transform: booleanAttribute });
  /** Shows the eyedropper button (only in browsers with the EyeDropper API). */
  readonly showEyeDropper = input(false, { transform: booleanAttribute });
  readonly showEyeDropperButton = computed(() => this.showEyeDropper() && this.eyeDropperSupported());
  /** With extra controls the picker is wider so they fit in one row. */
  readonly hasExtras = computed(() => this.showAlpha() || this.showSaturation() || this.showBrightness() || this.showPreview() || this.showInput() || this.showEyeDropper());
  readonly panelCardClass = computed(() =>
    cn(
      'rounded-lg border border-border bg-popover p-ui-4 text-popover-foreground shadow-lg',
      this.hasExtras() ? 'w-80' : 'w-64',
    ),
  );
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly tabindex = input<number | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly overlayOptions = input<OverlayOptions | undefined>(undefined);
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());

  readonly onValueChange = output<ColorValueChangeEvent>();
  readonly onValueChangeEnd = output<ColorValueChangeEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly texts = inject(CyrI18n).texts;
  private readonly triggerElement = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panelPortalTemplate = viewChild<TemplateRef<void>>('panelPortal');
  private readonly formDisabled = signal(false);
  private readonly layer = signal(1050);
  readonly open = signal(false);
  private cvaChange: (value: string) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;
  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.panelPortalTemplate(),
    anchor: () => this.triggerElement()?.nativeElement,
    container: () => this.resolveAppendContainer(),
    placement: () => ({ gap: 8 }),
    place: (panel, anchor, container) => this.placeInside(panel, anchor, container),
    inside: () => [this.hostRef.nativeElement],
    outside: (event) => this.handleOutside(event),
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private portalGeneration = 0;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly panelId = `cyr-input-color-panel-${++inputColorSequence}`;
  private readonly generatedId = nextCyrFieldId('cyr-input-color');
  readonly labelId = nextCyrFieldId('cyr-input-color-label');
  readonly helpTextId = nextCyrFieldId('cyr-input-color-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  readonly labelClass = computed(() =>
    cn(
      resolveFieldLabelClass({
        labelType: 'static',
        floated: true,
        invalid: this.isInvalid(),
        disabled: this.isDisabled(),
        hasIconLeft: false,
      }),
      'mb-ui-2 block',
    ),
  );
  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedId;
  });
  readonly resolvedName = computed<string | null>(() => {
    const raw = this.name();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
  });
  readonly areaClass = computed(() => {
    let stateClass = '';
    if (this.isInvalid()) {
      stateClass = 'ring-2 ring-destructive';
    }
    if (this.isDisabled()) {
      stateClass = cn(stateClass, 'cursor-not-allowed opacity-50');
    }
    return cn(
      'group relative aspect-[4/3] w-full cursor-crosshair rounded-sm outline-none',
      // The finger picks a color instead of scrolling the page.
      !this.isDisabled() && 'touch-none',
      stateClass,
    );
  });
  readonly triggerClass = computed(() => {
    let borderClass = 'border-border';
    if (this.isInvalid()) {
      borderClass = 'border-destructive ring-2 ring-destructive/25';
    }
    let stateClass = 'cursor-pointer hover:ring-[3px] hover:ring-ring/25';
    if (this.isDisabled()) {
      stateClass = 'cursor-not-allowed opacity-50';
    }
    return cn(
      'inline-flex size-10 rounded-md border shadow-xs transition-shadow focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
      borderClass,
      stateClass,
    );
  });
  /** Name of the inline group: external `ariaLabelledBy`, the visible label or `ariaLabel`. */
  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const external = this.ariaLabelledBy();
    if (external !== undefined && external.length > 0) {
      return external;
    }
    if (this.label().length > 0) {
      return this.labelId;
    }
    return null;
  });
  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    let help: string | null = null;
    if (this.helpText().length > 0) {
      help = this.helpTextId;
    }
    return joinCyrIds(this.invalidTextVisible() ? this.invalidTextId : null, help, this.ariaDescribedBy());
  });
  /** Popover button: "Choose color #ff0000"; with a label, the name is "label + button". */
  readonly triggerAriaLabel = computed(() => {
    const base = cyrFormat(this.texts().color.choose, this.displayValue());
    const own = this.ariaLabel();
    if (own !== undefined && own.length > 0) {
      return `${own}, ${base}`;
    }
    return base;
  });
  readonly triggerLabelledBy = computed<string | null>(() => {
    const external = this.ariaLabelledBy();
    if (external !== undefined && external.length > 0) {
      return joinCyrIds(external, this.resolvedId());
    }
    if (this.label().length > 0) {
      return joinCyrIds(this.labelId, this.resolvedId());
    }
    return null;
  });
  readonly dialogLabelledBy = computed<string | null>(() => this.resolvedAriaLabelledBy());
  readonly dialogAriaLabel = computed<string | null>(() => {
    if (this.dialogLabelledBy() !== null) {
      return null;
    }
    const own = this.ariaLabel();
    if (own !== undefined && own.length > 0) {
      return own;
    }
    return cyrFormat(this.texts().color.choose, '').trim();
  });
  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });
  readonly ariaRequiredAttr = computed<boolean | null>(() => {
    if (this.isRequired()) {
      return true;
    }
    return null;
  });
  readonly ariaDisabledAttr = computed<boolean | null>(() => {
    if (this.isDisabled()) {
      return true;
    }
    return null;
  });
  readonly sliderTabindex = computed(() => {
    if (this.isDisabled()) {
      return -1;
    }
    if (!this.popover()) {
      const tab = this.tabindex();
      if (tab !== undefined) {
        return tab;
      }
    }
    return 0;
  });
  /** Last color chosen in the picker itself, with its exact HSB (without going through the text). */
  private readonly picked = signal<{ value: string; color: CyrColor } | null>(null);
  /**
   * Current color. If `value` is the one the picker wrote, the stored HSB is used: re-reading
   * the text loses the hue (in grays/black) and precision due to rounding, and the hue would jump.
   */
  readonly color = linkedSignal<{ value: string; picked: { value: string; color: CyrColor } | null; fallback: string }, CyrColor>({
    source: () => ({ value: this.value(), picked: this.picked(), fallback: this.defaultColor() }),
    computation: ({ value, picked, fallback }, previous) => {
      if (picked !== null && picked.value === value) {
        return picked.color;
      }
      const next = new CyrColor();
      if (value.length === 0 || !next.applyFormatted(value)) {
        next.applyFormatted(fallback);
      }
      // The same color written another way (without the alpha, in upper case, in another
      // format): the app kept what the picker gave it in its own form. The picked HSB stays, or
      // the hue would be read again from the rounded RGB and jump while dragging dark colors.
      if (picked !== null && CyrInputColorComponent.sameColor(next, picked.color)) {
        return picked.color;
      }
      // White, black and grays have no hue: the previous one is kept so the marker does not jump to 0.
      if (previous !== undefined && (next.s === 0 || next.b === 0)) {
        next.applyHsb(previous.value.h, next.s, next.b, next.a);
      }
      return next;
    },
  }).asReadonly();
  /** Active format: starts at `format` and changes with the format selector. */
  readonly activeFormat = linkedSignal(() => this.format());
  readonly textInvalid = signal(false);
  readonly eyeDropperSupported = signal(false);
  readonly formatOptions: readonly { value: InputColorFormat; label: string }[] = [
    { value: 'hexa', label: 'HEX' },
    { value: 'rgba', label: 'RGB' },
    { value: 'hsla', label: 'HSL' },
    { value: 'hsba', label: 'HSB' },
    { value: 'oklch', label: 'OKLCH' },
  ];
  readonly eyeDropperClass =
    'inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background shadow-field text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50';
  readonly valueInputClass =
    'h-10 min-w-0 flex-1 rounded-md border border-input bg-background shadow-field px-ui-3 text-ui text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50';
  readonly alphaPercent = computed(() => Math.round(this.color().a * 100));
  readonly alphaText = computed(() => cyrFormat(this.texts().color.alphaValue, this.alphaPercent()));
  private readonly checker =
    'repeating-conic-gradient(#d4d4d8 0% 25%, #ffffff 0% 50%) 50% / 8px 8px';
  readonly alphaBackground = computed(() => {
    const opaque = this.color().format('hex');
    return `linear-gradient(90deg, transparent, ${opaque}), ${this.checker}`;
  });
  readonly opaquePreview = computed(() => this.color().format('hex'));
  readonly saturationBackground = computed(() => {
    const { h, b } = this.color();
    return `linear-gradient(90deg, ${this.hsbHex(h, 0, b)}, ${this.hsbHex(h, 100, b)})`;
  });
  readonly brightnessBackground = computed(() => {
    const { h, s } = this.color();
    return `linear-gradient(90deg, #000, ${this.hsbHex(h, s, 100)})`;
  });
  readonly swatchBackground = computed(() => `linear-gradient(${this.preview()}, ${this.preview()}), ${this.checker}`);
  readonly displayValue = computed(() => {
    const current = this.value();
    if (current.length > 0) {
      return current;
    }
    return this.color().format(this.activeFormat());
  });
  readonly preview = computed(() => this.color().format('rgba'));
  readonly areaBackground = computed(
    () => `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${this.color().h} 100% 50%))`,
  );
  readonly brightnessTop = computed(() => 100 - this.color().b);
  readonly hueLeft = computed(() => (this.color().h / 360) * 100);
  readonly valueText = computed(() => cyrFormat(this.texts().color.saturationValue, Math.round(this.color().s)));
  readonly hueText = computed(() => cyrFormat(this.texts().color.hueValue, Math.round(this.color().h)));
  readonly zIndex = computed(() => {
    const overlay = this.overlayOptions();
    let auto = this.autoZIndex();
    let base = this.baseZIndex();
    if (overlay !== undefined && overlay.autoZIndex !== undefined) {
      auto = overlay.autoZIndex;
    }
    if (overlay !== undefined && overlay.baseZIndex !== undefined) {
      base = overlay.baseZIndex;
    }
    if (!auto) {
      return base;
    }
    return base + this.layer();
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.unmountPortal(true);
    });
    effect(() => {
      const opened = this.open();
      const popover = this.popover();
      this.resolvedAppendTo();
      if (!popover || !opened) {
        this.unmountPortal(false);
        return;
      }
      const generation = this.portalGeneration + 1;
      this.portalGeneration = generation;
      this.unmountPortal(true);
      queueMicrotask(() => {
        if (this.portalGeneration !== generation || !this.open() || !this.popover()) {
          return;
        }
        this.mountPortal();
      });
    });
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.eyeDropperSupported.set('EyeDropper' in window);
    }
    if (!isPlatformBrowser(this.platformId) || !this.autofocus()) {
      return;
    }
    if (this.popover()) {
      this.triggerElement()?.nativeElement.focus();
      return;
    }
    const area = this.hostRef.nativeElement.querySelector<HTMLElement>('[role="slider"]');
    area?.focus();
  }

  MathRound(value: number): number {
    return Math.round(value);
  }

  motionDisabled(): string | null {
    const motion = this.resolvedMotion();
    if (motion !== undefined && motion.disabled === true) {
      return 'true';
    }
    return null;
  }

  portalClass(): string {
    let position = 'absolute';
    if (this.usesBodyAppend()) {
      position = 'fixed';
    }
    const classes = ['cyr-chrome', cyrOverlayPanelClass, position];
    const overlay = this.overlayOptions();
    if (overlay !== undefined && overlay.overlayClass !== undefined) {
      classes.push(overlay.overlayClass);
    }
    const motion = this.resolvedMotion();
    if (motion !== undefined && motion.enterClass !== undefined) {
      classes.push(motion.enterClass);
    }
    return classes.join(' ');
  }

  /** Opens or closes the popover mode panel. */
  toggle(): void {
    if (this.open()) {
      this.close(true);
      return;
    }
    this.show();
  }

  show(): void {
    if (this.isDisabled() || !this.popover() || this.open()) {
      return;
    }
    this.layer.set(cyrNextLayer());
    this.open.set(true);
    this.onShow.emit();
  }

  /** Closes the panel; with `restoreFocus` focus returns to the button. */
  close(restoreFocus = true): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.cvaTouched();
    this.onHide.emit();
    if (restoreFocus) {
      this.triggerElement()?.nativeElement.focus();
    }
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || (event.key === 'ArrowUp' && event.altKey)) {
      event.preventDefault();
      this.show();
    } else if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  onPanelKeydown(event: KeyboardEvent): void {
    // The format select already handled the key (open, choose or close its list).
    if (event.defaultPrevented) {
      return;
    }
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
      return;
    }
    if (event.key === 'Tab') {
      this.trapTab(event);
    }
  }

  /** If focus leaves the panel and the button (for example by clicking another field), the panel closes. */
  onPanelFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node)) {
      return;
    }
    if (this.portalRootEl?.contains(next) === true || this.hostRef.nativeElement.contains(next)) {
      return;
    }
    this.close(false);
  }

  dragArea(event: PointerEvent): void {
    this.track(event, (move, target) => this.paintArea(move, target));
  }

  dragHue(event: PointerEvent): void {
    this.track(event, (move, target) => this.paintHue(move, target));
  }

  nudgeArea(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    const current = this.color();
    let saturation = current.s;
    let brightness = current.b;
    const step = event.shiftKey ? 10 : 2;
    if (event.key === 'ArrowRight') {
      saturation += step;
    } else if (event.key === 'ArrowLeft') {
      saturation -= step;
    } else if (event.key === 'ArrowUp') {
      brightness += step;
    } else if (event.key === 'ArrowDown') {
      brightness -= step;
    } else {
      return;
    }
    event.preventDefault();
    const next = new CyrColor();
    next.applyHsb(current.h, this.clamp(saturation, 100), this.clamp(brightness, 100), current.a);
    this.commit(next, event, true);
  }

  dragAlpha(event: PointerEvent): void {
    this.track(event, (move, target) => this.paintAlpha(move, target));
  }

  nudgeAlpha(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    const current = this.color();
    let alpha = current.a * 100;
    const step = event.shiftKey ? 10 : 1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      alpha += step;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      alpha -= step;
    } else if (event.key === 'Home') {
      alpha = 0;
    } else if (event.key === 'End') {
      alpha = 100;
    } else {
      return;
    }
    event.preventDefault();
    this.commit(this.withAlpha(this.clamp(alpha, 100) / 100), event, true);
  }

  channelValue(channel: 's' | 'b'): number {
    return Math.round(this.color()[channel]);
  }

  channelText(channel: 's' | 'b'): string {
    const color = this.texts().color;
    return cyrFormat(channel === 's' ? color.saturationValue : color.brightnessValue, this.channelValue(channel));
  }

  dragChannel(event: PointerEvent, channel: 's' | 'b'): void {
    this.track(event, (move, target) => {
      const rect = target.getBoundingClientRect();
      this.commit(this.withChannel(channel, this.ratio(move.clientX - rect.left, rect.width) * 100), move, false);
    });
  }

  nudgeChannel(event: KeyboardEvent, channel: 's' | 'b'): void {
    if (this.isDisabled()) {
      return;
    }
    let value = this.color()[channel];
    const step = event.shiftKey ? 10 : 1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      value += step;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      value -= step;
    } else if (event.key === 'Home') {
      value = 0;
    } else if (event.key === 'End') {
      value = 100;
    } else {
      return;
    }
    event.preventDefault();
    this.commit(this.withChannel(channel, this.clamp(value, 100)), event, true);
  }

  /** Changes the text format and rewrites the value in that format. */
  setFormat(format: InputColorFormat): void {
    if (format === this.activeFormat()) {
      return;
    }
    this.activeFormat.set(format);
    this.textInvalid.set(false);
    this.commit(this.color(), new Event('change'), true);
  }

  /** Applies the color typed in the text field; if it cannot be parsed, marks it as invalid. */
  onTextCommit(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const text = target.value.trim();
    const next = new CyrColor();
    if (text.length === 0 || !next.applyFormatted(text)) {
      this.textInvalid.set(true);
      return;
    }
    this.textInvalid.set(false);
    this.commit(next, event, true);
    target.value = this.displayValue();
  }

  /** Picks a color from any point of the screen with the EyeDropper API. */
  async pickFromScreen(): Promise<void> {
    if (this.isDisabled() || !this.eyeDropperSupported()) {
      return;
    }
    const ctor = (window as unknown as { EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper;
    try {
      const result = await new ctor().open();
      const next = new CyrColor();
      if (next.applyFormatted(result.sRGBHex)) {
        next.a = this.color().a;
        this.commit(next, new Event('change'), true);
      }
    } catch {
      // The user cancelled with Escape: nothing to do.
    }
  }

  nudgeHue(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    const current = this.color();
    let hue = current.h;
    const step = event.shiftKey ? 20 : 4;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      hue += step;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      hue -= step;
    } else if (event.key === 'Home') {
      hue = 0;
    } else if (event.key === 'End') {
      hue = MAX_HUE;
    } else {
      return;
    }
    event.preventDefault();
    const next = new CyrColor();
    next.applyHsb(this.clamp(hue, MAX_HUE), current.s, current.b, current.a);
    this.commit(next, event, true);
  }

  writeValue(value: string | null | undefined): void {
    // A form control without a value, or a model not set yet, writes undefined.
    if (value === null || value === undefined) {
      this.value.set('');
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
    if (isDisabled) {
      this.close(false);
    }
  }

  private track(event: PointerEvent, paint: (move: PointerEvent, target: HTMLElement) => void): void {
    if (this.isDisabled()) {
      return;
    }
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    target.focus();
    target.setPointerCapture(event.pointerId);
    paint(event, target);
    const move = (next: PointerEvent) => {
      if (next.pointerId === event.pointerId) {
        paint(next, target);
      }
    };
    // A drag the system takes over ends with pointercancel: the color picked so far stays.
    const end = (next: PointerEvent) => {
      if (next.pointerId !== event.pointerId) {
        return;
      }
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', end);
      this.onValueChangeEnd.emit(this.eventFor(next));
      this.cvaTouched();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  }

  private paintArea(event: PointerEvent, target: HTMLElement): void {
    const rect = target.getBoundingClientRect();
    const x = this.ratio(event.clientX - rect.left, rect.width);
    const y = this.ratio(event.clientY - rect.top, rect.height);
    const current = this.color();
    const next = new CyrColor();
    next.applyHsb(current.h, x * 100, (1 - y) * 100, current.a);
    this.commit(next, event, false);
  }

  private paintHue(event: PointerEvent, target: HTMLElement): void {
    const rect = target.getBoundingClientRect();
    const x = this.ratio(event.clientX - rect.left, rect.width);
    const current = this.color();
    const next = new CyrColor();
    next.applyHsb(x * MAX_HUE, current.s, current.b, current.a);
    this.commit(next, event, false);
  }

  private paintAlpha(event: PointerEvent, target: HTMLElement): void {
    const rect = target.getBoundingClientRect();
    this.commit(this.withAlpha(this.ratio(event.clientX - rect.left, rect.width)), event, false);
  }

  private withChannel(channel: 's' | 'b', value: number): CyrColor {
    const current = this.color();
    const next = new CyrColor();
    next.applyHsb(current.h, channel === 's' ? value : current.s, channel === 'b' ? value : current.b, current.a);
    return next;
  }

  /** Same color on screen: equal RGB once rounded, and equal alpha. */
  private static sameColor(left: CyrColor, right: CyrColor): boolean {
    const a = left.rgb();
    const b = right.rgb();
    return a.r === b.r && a.g === b.g && a.b === b.b && Math.abs(a.a - b.a) < 0.005;
  }

  private hsbHex(h: number, s: number, b: number): string {
    const color = new CyrColor();
    color.applyHsb(h, s, b, 1);
    return color.format('hex');
  }

  private withAlpha(alpha: number): CyrColor {
    const current = this.color();
    const next = new CyrColor();
    next.applyHsb(current.h, current.s, current.b, alpha);
    return next;
  }

  private commit(color: CyrColor, event: Event, ended: boolean): void {
    const formatted = color.format(this.activeFormat());
    this.picked.set({ value: formatted, color });
    this.value.set(formatted);
    this.cvaChange(formatted);
    const payload = this.eventFor(event, color, formatted);
    this.onValueChange.emit(payload);
    if (ended) {
      this.onValueChangeEnd.emit(payload);
    }
  }

  private eventFor(event: Event, color = this.color(), formatted = this.value()): ColorValueChangeEvent {
    const instance: ColorInstance = { channels: color.channels(), formatted };
    return { color: instance, originalEvent: event };
  }

  /** Tab and Shift+Tab move between the two sliders without leaving the panel. */
  private trapTab(event: KeyboardEvent): void {
    const panel = this.portalRootEl;
    if (panel === undefined) {
      return;
    }
    const sliders = Array.from(
      panel.querySelectorAll<HTMLElement>('[role="slider"], button:not([disabled]), select:not([disabled]), input:not([disabled])'),
    );
    if (sliders.length === 0) {
      return;
    }
    const index = sliders.indexOf(this.document.activeElement as HTMLElement);
    event.preventDefault();
    const step = event.shiftKey ? -1 : 1;
    const nextIndex = (index + step + sliders.length) % sliders.length;
    sliders[nextIndex].focus();
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.overlay.attached) {
      this.overlay.update();
      return;
    }
    const rootNode = this.overlay.attach();
    if (rootNode === undefined) {
      return;
    }
    rootNode.querySelector<HTMLElement>('[role="slider"]')?.focus();
  }

  private unmountPortal(immediate: boolean): void {
    this.overlay.detach(!immediate);
  }

  /**
   * With appendTo self the panel goes below the button, not the host (it also holds the label),
   * shifted left when it would overflow the screen.
   */
  private placeInside(panel: HTMLElement, anchor: HTMLElement, container: HTMLElement): boolean {
    if (container !== this.hostRef.nativeElement) {
      return false;
    }
    const triggerRect = anchor.getBoundingClientRect();
    const hostRect = this.hostRef.nativeElement.getBoundingClientRect();
    panel.style.top = `${triggerRect.bottom - hostRect.top + 8}px`;
    const overflow = triggerRect.left + panel.offsetWidth - (this.document.documentElement.clientWidth - 8);
    const shift = Math.min(Math.max(overflow, 0), Math.max(triggerRect.left - 8, 0));
    panel.style.left = `${triggerRect.left - hostRect.left - shift}px`;
    cyrFlipInside(panel, anchor, container, 8);
    return true;
  }

  private resolveAppendContainer(): HTMLElement {
    const target = this.resolvedAppendTo();
    if (target === 'self' || target === null || target === undefined) {
      return this.hostRef.nativeElement;
    }
    if (target instanceof HTMLElement) {
      return target;
    }
    if (typeof target === 'object' && 'nativeElement' in target && target.nativeElement instanceof HTMLElement) {
      return target.nativeElement;
    }
    return this.document.body;
  }

  private resolvedAppendTo(): CyrAppendToTarget {
    const overlay = this.overlayOptions();
    if (overlay !== undefined && overlay.appendTo !== undefined) {
      return overlay.appendTo;
    }
    return this.appendTo();
  }

  private resolvedMotion(): MotionOptions | undefined {
    const direct = this.motionOptions();
    if (direct !== undefined) {
      return direct;
    }
    return this.overlayOptions()?.motionOptions;
  }

  private usesBodyAppend(): boolean {
    return this.resolveAppendContainer() === this.document.body;
  }

  private handleOutside(event: PointerEvent): void {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    if (this.hostRef.nativeElement.contains(target)) {
      return;
    }
    if (this.portalRootEl !== undefined && this.portalRootEl.contains(target)) {
      return;
    }
    this.close(false);
  }

  private clamp(value: number, max: number): number {
    return Math.min(max, Math.max(0, value));
  }

  private ratio(offset: number, size: number): number {
    if (size <= 0 || offset < 0) {
      return 0;
    }
    if (offset > size) {
      return 1;
    }
    return offset / size;
  }
}
