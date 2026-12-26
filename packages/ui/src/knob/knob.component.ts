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
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { cn } from '../utils/cn';

/** Decimal places of a number, also in exponent notation. */
function decimalsOf(value: number): number {
  const [digits, exponent] = String(value).split('e');
  return Math.min(100, Math.max(0, (digits.split('.')[1] ?? '').length - Number(exponent ?? 0)));
}

@Component({
  selector: 'cyr-knob',
  exportAs: 'cyrKnob',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex flex-col items-center gap-ui-2 cyr-chrome' },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    <div
      #root
      [class]="rootClass()"
      [style.width.px]="size()"
      [style.height.px]="size()"
      (pointerdown)="drag($event)"
    >
      <svg aria-hidden="true" [attr.width]="size()" [attr.height]="size()" [attr.viewBox]="'0 0 ' + size() + ' ' + size()">
        <circle
          [attr.cx]="center()"
          [attr.cy]="center()"
          [attr.r]="radius()"
          fill="none"
          [attr.stroke]="rangeColor()"
          [attr.stroke-width]="strokeWidth()"
        />
        <circle
          [attr.cx]="center()"
          [attr.cy]="center()"
          [attr.r]="radius()"
          fill="none"
          [attr.stroke]="resolvedValueColor()"
          [attr.stroke-width]="strokeWidth()"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circumference()"
          [attr.stroke-dashoffset]="dashOffset()"
          [attr.transform]="'rotate(-90 ' + center() + ' ' + center() + ')'"
        />
      </svg>
      @if (showValue()) {
        <span class="absolute text-ui font-ui" aria-hidden="true" [style.color]="textColor()">{{ displayValue() }}</span>
      }
      <button
        type="button"
        class="sr-only"
        role="slider"
        [disabled]="isDisabled()"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="value()"
        [attr.aria-valuetext]="valueText()"
        [attr.aria-readonly]="readonly() || null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="ariaInvalidAttr()"
        [attr.aria-required]="ariaRequiredAttr()"
        [attr.tabindex]="tabindex()"
        (keydown)="onKeyDown($event)"
        (blur)="markTouched()"
      ></button>
    </div>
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
      useExisting: forwardRef(() => CyrKnobComponent),
      multi: true,
    },
  ],
})
export class CyrKnobComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model(0);
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  readonly size = input(80, { transform: numberAttribute });
  readonly strokeWidth = input(8, { transform: numberAttribute });
  readonly valueColor = input('var(--primary)');
  readonly rangeColor = input('var(--muted)');
  readonly textColor = input('var(--foreground)');
  readonly valueTemplate = input('{value}');
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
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

  readonly onChange = output<number>();

  private readonly rootElement = viewChild<ElementRef<HTMLElement>>('root');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);
  private cvaChange: (value: number) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly labelId = nextCyrFieldId('cyr-knob-label');
  readonly helpTextId = nextCyrFieldId('cyr-knob-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  readonly labelClass = computed(() =>
    resolveFieldLabelClass({
      labelType: 'static',
      floated: true,
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
      hasIconLeft: false,
    }),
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
  readonly resolvedValueColor = computed(() => {
    if (this.isInvalid()) {
      return 'var(--destructive)';
    }
    return this.valueColor();
  });
  readonly center = computed(() => this.size() / 2);
  readonly radius = computed(() => this.center() - this.strokeWidth());
  readonly circumference = computed(() => 2 * Math.PI * this.radius());
  readonly dashOffset = computed(() => {
    const span = this.max() - this.min();
    let progress = 0;
    if (span !== 0) {
      progress = (this.value() - this.min()) / span;
    }
    return this.circumference() * (1 - progress);
  });
  readonly displayValue = computed(() => this.valueTemplate().replace('{value}', String(this.value())));
  /** Only announced as text when valueTemplate adds something to the number (for example "%"). */
  readonly valueText = computed<string | null>(() => {
    const text = this.displayValue();
    if (text === String(this.value())) {
      return null;
    }
    return text;
  });
  readonly rootClass = computed(() => {
    // The accessible slider is an invisible button: the focus ring is drawn on the container.
    let cursor = 'cursor-pointer';
    if (this.isDisabled()) {
      cursor = 'cursor-not-allowed opacity-50';
    } else if (this.readonly()) {
      cursor = 'cursor-default';
    }
    let ring = 'has-[:focus-visible]:ring-ring/25';
    if (this.isInvalid()) {
      ring = 'has-[:focus-visible]:ring-destructive/25';
    }
    return cn('relative inline-flex touch-none items-center justify-center rounded-full has-[:focus-visible]:ring-[3px]', cursor, ring);
  });

  ngAfterViewInit(): void {
    void isPlatformBrowser(this.platformId);
    void this.name();
  }

  drag(event: PointerEvent): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    target.setPointerCapture(event.pointerId);
    this.paint(event);
    const move = (next: PointerEvent) => {
      this.paint(next);
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      this.cvaTouched();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    // The browser takes the gesture (a scroll, a call coming in): the drag ends there.
    target.addEventListener('pointercancel', up);
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.readonly()) {
      return;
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
      this.commit(this.min());
      return;
    } else if (event.key === 'End') {
      event.preventDefault();
      this.commit(this.max());
      return;
    } else {
      return;
    }
    event.preventDefault();
    this.commit(this.value() + delta);
  }

  writeValue(value: number | null | undefined): void {
    // A form control without a value, or a model not set yet, writes undefined.
    if (value === null || value === undefined) {
      this.value.set(this.min());
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: number) => void): void {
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

  private paint(event: PointerEvent): void {
    const root = this.rootElement();
    if (root === undefined) {
      return;
    }
    const rect = root.nativeElement.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angle < 0) {
      angle += 360;
    }
    const ratio = angle / 360;
    this.commit(this.min() + ratio * (this.max() - this.min()));
  }

  private commit(raw: number): void {
    const step = this.step();
    // Rounded to the decimals of the step: 0.2 + 0.1 is 0.3, not 0.30000000000000004.
    const decimals = Math.max(decimalsOf(this.min()), decimalsOf(step));
    let next = Number((this.min() + Math.round((raw - this.min()) / step) * step).toFixed(decimals));
    if (next < this.min()) {
      next = this.min();
    }
    if (next > this.max()) {
      next = this.max();
    }
    this.value.set(next);
    this.cvaChange(next);
    this.onChange.emit(next);
  }
}
