import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CyrI18n } from '../utils/i18n';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { type SliderChangeEvent, type SliderOrientation, type SliderSlideEndEvent, type SliderValue } from './slider.models';

/** Decimal places of a number, also in exponent notation. */
function decimalsOf(value: number): number {
  const [digits, exponent] = String(value).split('e');
  return Math.min(100, Math.max(0, (digits.split('.')[1] ?? '').length - Number(exponent ?? 0)));
}

@Component({
  selector: 'cyr-slider',
  exportAs: 'cyrSlider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block cyr-chrome' },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    <div
      #track
      [class]="trackClass()"
      (pointerdown)="onTrackDown($event)"
    >
      <div class="absolute rounded-full bg-primary" [class]="rangeClass()" [attr.style]="rangeStyle()"></div>
      <button
        type="button"
        role="slider"
        [id]="startId"
        [class]="handleClass()"
        [attr.style]="startStyle()"
        [disabled]="isDisabled() || disabledMinHandle()"
        [attr.aria-orientation]="orientation()"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="range() ? endValue() : max()"
        [attr.aria-valuenow]="startValue()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="handleLabelledBy('start')"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="ariaInvalidAttr()"
        [attr.aria-required]="ariaRequiredAttr()"
        [attr.tabindex]="tabindex()"
        (keydown)="onKeyDown($event, 'start')"
        (pointerdown)="drag($event, 'start')"
        (blur)="markTouched()"
      ></button>
      @if (range()) {
        <button
          type="button"
          role="slider"
          [id]="endId"
          [class]="handleClass()"
          [attr.style]="endStyle()"
          [disabled]="isDisabled() || disabledMaxHandle()"
          [attr.aria-orientation]="orientation()"
          [attr.aria-valuemin]="startValue()"
          [attr.aria-valuemax]="max()"
          [attr.aria-valuenow]="endValue()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="handleLabelledBy('end')"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-invalid]="ariaInvalidAttr()"
          [attr.aria-required]="ariaRequiredAttr()"
          [attr.tabindex]="tabindex()"
          (keydown)="onKeyDown($event, 'end')"
          (pointerdown)="drag($event, 'end')"
          (blur)="markTouched()"
        ></button>
      }
    </div>
    @if (range()) {
      <span hidden [id]="startLabelId">{{ texts().slider.minimum }}</span>
      <span hidden [id]="endLabelId">{{ texts().slider.maximum }}</span>
    }
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrSliderComponent),
      multi: true,
    },
  ],
})
export class CyrSliderComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model<SliderValue>(0);
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  readonly orientation = input<SliderOrientation>('horizontal');
  readonly range = input(false, { transform: booleanAttribute });
  readonly minStepsBetweenHandles = input(0, { transform: numberAttribute });
  readonly disabledMinHandle = input(false, { transform: booleanAttribute });
  readonly disabledMaxHandle = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly name = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly tabindex = input(0, { transform: numberAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });

  readonly onChange = output<SliderChangeEvent>();
  readonly onSlideEnd = output<SliderSlideEndEvent>();

  private readonly trackElement = viewChild<ElementRef<HTMLElement>>('track');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);
  private cvaChange: (value: SliderValue) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly texts = inject(CyrI18n).texts;
  readonly labelId = nextCyrFieldId('cyr-slider-label');
  readonly startId = nextCyrFieldId('cyr-slider-start');
  readonly endId = nextCyrFieldId('cyr-slider-end');
  readonly startLabelId = nextCyrFieldId('cyr-slider-start-label');
  readonly endLabelId = nextCyrFieldId('cyr-slider-end-label');
  readonly helpTextId = nextCyrFieldId('cyr-slider-help');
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
      'mb-ui-3 block',
    ),
  );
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
  readonly ariaRequiredAttr = computed<boolean | null>(() => {
    if (this.isRequired()) {
      return true;
    }
    return null;
  });

  /**
   * In range mode each handle adds its own name ("Minimum"/"Maximum") to the slider's.
   * If the name comes from ariaLabel, the handle references itself to keep it.
   */
  handleLabelledBy(handle: 'start' | 'end'): string | null {
    const base = this.resolvedAriaLabelledBy();
    if (!this.range()) {
      return base;
    }
    let own = this.endLabelId;
    let self = this.endId;
    if (handle === 'start') {
      own = this.startLabelId;
      self = this.startId;
    }
    if (base !== null) {
      return joinCyrIds(base, own);
    }
    if (this.ariaLabel() !== undefined) {
      return joinCyrIds(self, own);
    }
    return own;
  }

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });
  readonly handleClass = computed(() => {
    let borderClass = 'border-primary';
    if (this.isInvalid()) {
      borderClass = 'border-destructive';
    }
    let ringClass = 'focus-visible:ring-ring/25';
    if (this.isInvalid()) {
      ringClass = 'focus-visible:ring-destructive/25';
    }
    // before: extends the touch area to 24px without changing the visible size.
    return cn(
      "absolute size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border bg-background shadow-thumb outline-none transition-shadow before:absolute before:-inset-1 before:rounded-full before:content-[''] focus-visible:ring-[3px] active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50",
      borderClass,
      ringClass,
    );
  });
  readonly startValue = computed(() => {
    const current = this.value();
    if (Array.isArray(current)) {
      return current[0];
    }
    return current;
  });
  readonly endValue = computed(() => {
    const current = this.value();
    if (Array.isArray(current)) {
      return current[1];
    }
    return this.max();
  });

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.autofocus()) {
      return;
    }
    const track = this.trackElement();
    if (track !== undefined) {
      const button = track.nativeElement.querySelector('button');
      if (button instanceof HTMLButtonElement) {
        button.focus();
      }
    }
  }

  trackClass(): string {
    if (this.orientation() === 'vertical') {
      return 'relative h-48 w-2 rounded-full bg-muted';
    }
    return 'relative h-2 w-full rounded-full bg-muted';
  }

  rangeClass(): string {
    if (this.orientation() === 'vertical') {
      return 'bottom-0 w-full';
    }
    return 'left-0 h-full';
  }

  rangeStyle(): string {
    if (!this.range()) {
      const end = this.percent(this.startValue());
      if (this.orientation() === 'vertical') {
        return `bottom:0%;height:${end}%`;
      }
      return `left:0%;width:${end}%`;
    }
    const start = this.percent(this.startValue());
    const end = this.percent(this.endValue());
    if (this.orientation() === 'vertical') {
      return `bottom:${start}%;height:${end - start}%`;
    }
    return `left:${start}%;width:${end - start}%`;
  }

  startStyle(): string {
    return this.handleStyle(this.startValue());
  }

  endStyle(): string {
    return this.handleStyle(this.endValue());
  }

  onTrackDown(event: PointerEvent): void {
    if (this.isDisabled() || !(event.target instanceof HTMLElement) || event.target.closest('button') !== null) {
      return;
    }
    const next = this.valueFromEvent(event);
    if (this.range()) {
      const startDistance = Math.abs(next - this.startValue());
      const endDistance = Math.abs(next - this.endValue());
      if (startDistance <= endDistance) {
        this.updateHandle('start', next, event);
      } else {
        this.updateHandle('end', next, event);
      }
      return;
    }
    this.updateHandle('start', next, event);
  }

  drag(event: PointerEvent, handle: 'start' | 'end'): void {
    if (this.isDisabled()) {
      return;
    }
    event.stopPropagation();
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    target.setPointerCapture(event.pointerId);
    const move = (next: PointerEvent) => {
      this.updateHandle(handle, this.valueFromEvent(next), next);
    };
    const up = (next: PointerEvent) => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      this.onSlideEnd.emit({ originalEvent: next, value: this.value() });
      this.cvaTouched();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    // The browser takes the gesture (a scroll, a call coming in): the drag ends there.
    target.addEventListener('pointercancel', up);
  }

  onKeyDown(event: KeyboardEvent, handle: 'start' | 'end'): void {
    let current = this.endValue();
    if (handle === 'start') {
      current = this.startValue();
    }
    let delta = 0;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      delta = this.step();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      delta = -this.step();
    } else if (event.key === 'PageUp') {
      delta = this.step() * 10;
    } else if (event.key === 'PageDown') {
      delta = this.step() * -10;
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.updateHandle(handle, this.min(), event);
      return;
    } else if (event.key === 'End') {
      event.preventDefault();
      this.updateHandle(handle, this.max(), event);
      return;
    } else {
      return;
    }
    event.preventDefault();
    this.updateHandle(handle, current + delta, event);
  }

  writeValue(value: SliderValue | null | undefined): void {
    // A form control without a value, or a model not set yet, writes undefined.
    if (value === null || value === undefined) {
      this.value.set(this.min());
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: SliderValue) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  markTouched(): void {
    this.cvaTouched();
  }

  private updateHandle(handle: 'start' | 'end', raw: number, event: Event): void {
    if (handle === 'start' && this.disabledMinHandle()) {
      return;
    }
    if (handle === 'end' && this.disabledMaxHandle()) {
      return;
    }
    const gap = this.minStepsBetweenHandles() * this.step();
    let next = this.snap(raw);
    if (this.range()) {
      let start = this.startValue();
      let end = this.endValue();
      if (handle === 'start') {
        if (next > end - gap) {
          next = this.clean(end - gap, end);
        }
        start = next;
      } else {
        if (next < start + gap) {
          next = this.clean(start + gap, start);
        }
        end = next;
      }
      this.commit([start, end], event);
      return;
    }
    this.commit(next, event);
  }

  private commit(next: SliderValue, event: Event): void {
    this.value.set(next);
    this.cvaChange(next);
    this.onChange.emit({ originalEvent: event, value: next });
  }

  private valueFromEvent(event: PointerEvent): number {
    const track = this.trackElement();
    if (track === undefined) {
      return this.min();
    }
    const rect = track.nativeElement.getBoundingClientRect();
    let ratio = 0;
    if (this.orientation() === 'vertical') {
      ratio = 1 - (event.clientY - rect.top) / rect.height;
    } else if (rect.width > 0) {
      ratio = (event.clientX - rect.left) / rect.width;
    }
    if (ratio < 0) {
      ratio = 0;
    }
    if (ratio > 1) {
      ratio = 1;
    }
    return this.min() + ratio * (this.max() - this.min());
  }

  private snap(value: number): number {
    const step = this.step();
    const steps = Math.round((value - this.min()) / step);
    let next = this.clean(this.min() + steps * step, this.min());
    if (next < this.min()) {
      next = this.min();
    }
    if (next > this.max()) {
      next = this.max();
    }
    return next;
  }

  /** Without the binary remainder of adding decimal steps: 0.2 + 0.1 is 0.3. */
  private clean(value: number, from: number): number {
    return Number(value.toFixed(Math.max(decimalsOf(from), decimalsOf(this.step()))));
  }

  private percent(value: number): number {
    const span = this.max() - this.min();
    if (span === 0) {
      return 0;
    }
    return ((value - this.min()) / span) * 100;
  }

  private handleStyle(value: number): string {
    const position = this.percent(value);
    if (this.orientation() === 'vertical') {
      return `left:50%;top:${100 - position}%`;
    }
    return `top:50%;left:${position}%`;
  }
}
