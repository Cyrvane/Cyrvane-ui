import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { type InputSize, type InputVariant } from '../utils/models';
import { type RadioButtonClickEvent, type RadioGroupChangeEvent, type RadioGroupOrientation } from './radio-button.models';

let radioGroupSequence = 0;
let radioButtonSequence = 0;

/** One per radio outside a group: takes the value another radio gave to the control they share. */
const radioFollowers = new Set<(control: NgControl['control'], value: unknown) => void>();

@Component({
  selector: 'cyr-radio-group',
  exportAs: 'cyrRadioGroup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome' },
  template: `
    <div
      class="flex flex-col gap-ui-2"
      role="radiogroup"
      [attr.aria-label]="ariaLabelComputed()"
      [attr.aria-labelledby]="resolvedAriaLabelledBy()"
      [attr.aria-describedby]="resolvedAriaDescribedBy()"
      [attr.aria-invalid]="ariaInvalidAttr()"
      [attr.aria-required]="ariaRequiredAttr()"
    >
      @if (label().length > 0) {
        <span [id]="labelId" [class]="groupLabelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
      }
      <div [class]="itemsClass()">
        <ng-content />
      </div>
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
      useExisting: forwardRef(() => CyrRadioGroupComponent),
      multi: true,
    },
  ],
})
export class CyrRadioGroupComponent<TValue = string> implements ControlValueAccessor {
  readonly value = model<TValue>('' as unknown as TValue);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  /** vertical: one option per line. horizontal: options side by side, wrapping when they do not fit. */
  readonly orientation = input<RadioGroupOrientation>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Controlled mode: picking an option only emits onChange; value changes when the consumer passes it in. */
  readonly controlled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);

  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly labelId = nextCyrFieldId('cyr-radio-group-label');
  readonly helpTextId = nextCyrFieldId('cyr-radio-group-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );

  private readonly formDisabled = signal(false);
  private readonly generatedName = `cyr-radio-group-${++radioGroupSequence}`;

  /** Emitted when the user picks an option, with its value. */
  readonly onChange = output<RadioGroupChangeEvent<TValue>>();
  /**
   * Bumped when a pick leaves the value as it was: the browser has already moved the check to the
   * picked radio, so every radio of the group writes its input back.
   */
  readonly nativeSync = signal(0);

  private cvaChange: (value: TValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly groupName = computed(() => {
    const provided = this.name();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedName;
  });

  readonly ariaLabelComputed = computed<string | null>(() => {
    const explicit = this.ariaLabel();
    if (explicit !== undefined) {
      return explicit;
    }
    return null;
  });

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

  protected readonly itemsClass = computed(() =>
    this.orientation() === 'horizontal' ? 'flex flex-wrap items-center gap-x-ui-4 gap-y-ui-2' : 'flex flex-col gap-ui-2',
  );

  readonly groupLabelClass = computed(() => {
    if (this.isInvalid()) {
      return 'text-ui font-ui text-destructive';
    }
    return 'text-ui font-ui text-foreground';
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

  select(nextValue: TValue, event?: Event): void {
    this.onTouched();
    if (this.controlled()) {
      this.nativeSync.update((count) => count + 1);
      this.onChange.emit({ value: nextValue, originalEvent: event });
      return;
    }
    this.value.set(nextValue);
    this.cvaChange(nextValue);
    this.onChange.emit({ value: nextValue, originalEvent: event });
  }

  markTouched(): void {
    this.onTouched();
  }

  writeValue(value: TValue | null): void {
    if (value === null) {
      this.value.set('' as unknown as TValue);
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: TValue) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}

@Component({
  selector: 'cyr-radio-button',
  exportAs: 'cyrRadioButton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex cyr-chrome' },
  template: `
    <label [class]="rootLabelClasses()" [attr.for]="resolvedId()">
      <span class="relative inline-flex shrink-0 items-center justify-center">
        <input
          #inputEl
          type="radio"
          class="peer sr-only"
          [id]="resolvedId()"
          [attr.name]="resolvedName()"
          [checked]="isChecked()"
          [disabled]="isDisabled()"
          [required]="isRequired()"
          [attr.tabindex]="tabindexAttr()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-invalid]="ariaInvalidAttr()"
          [attr.autofocus]="autofocusAttr()"
          (change)="handleSelect($event)"
          (click)="handleClick($event)"
          (focus)="handleFocus($event)"
          (blur)="handleBlur($event)"
        />
        <span [class]="circleClasses()">
          @if (isChecked()) {
            <span [class]="dotClasses()"></span>
          }
        </span>
      </span>

      @if (label().length > 0) {
        <span>{{ label() }}</span>
      }
      <ng-content />
    </label>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrRadioButtonComponent),
      multi: true,
    },
  ],
})
export class CyrRadioButtonComponent<TValue = string>
  implements ControlValueAccessor, AfterViewInit
{
  readonly option = input<TValue | undefined>(undefined);
  readonly value = input<TValue | undefined>(undefined);
  readonly modelValue = model<TValue | boolean | undefined>(undefined);
  readonly binary = input(false, { transform: booleanAttribute });
  readonly label = input('');
  readonly name = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);

  readonly onClick = output<RadioButtonClickEvent<TValue>>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly group = inject<CyrRadioGroupComponent<TValue>>(CyrRadioGroupComponent, {
    optional: true,
  });

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly formDisabled = signal(false);
  private readonly generatedId = `cyr-radio-button-${++radioButtonSequence}`;

  private cvaChange: (value: TValue | boolean | undefined) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly resolvedOptionValue = computed<TValue | undefined>(() => {
    const opt = this.option();
    if (opt !== undefined) {
      return opt;
    }
    return this.value();
  });

  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedId;
  });

  readonly resolvedName = computed<string | null>(() => {
    const explicit = this.name();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    if (this.group !== null) {
      return this.group.groupName();
    }
    return null;
  });

  readonly isDisabled = computed(() => {
    if (this.disabled() || this.formDisabled()) {
      return true;
    }
    if (this.group !== null) {
      return this.group.isDisabled();
    }
    return false;
  });

  private readonly formField = injectCyrFormField();

  readonly isRequired = computed(() => {
    if (this.required() || this.formField.required()) {
      return true;
    }
    if (this.group !== null) {
      return this.group.isRequired();
    }
    return false;
  });

  readonly isInvalid = computed(() => {
    if (this.formField.isInvalid(this.invalid())) {
      return true;
    }
    if (this.group !== null) {
      return this.group.isInvalid();
    }
    return false;
  });

  readonly isChecked = computed<boolean>(() => {
    if (this.group !== null) {
      const optVal = this.resolvedOptionValue();
      if (optVal === undefined) {
        return false;
      }
      return Object.is(this.group.value(), optVal);
    }
    if (this.binary()) {
      return this.modelValue() === true;
    }
    const optVal = this.resolvedOptionValue();
    if (optVal === undefined) {
      return false;
    }
    return Object.is(this.modelValue(), optVal);
  });

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined) {
      return tab;
    }
    return null;
  });

  readonly autofocusAttr = computed<string | null>(() => {
    if (this.autofocus()) {
      return '';
    }
    return null;
  });

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });

  readonly rootLabelClasses = computed(() => {
    let cursorClass = 'cursor-pointer';
    if (this.isDisabled()) {
      cursorClass = 'cursor-not-allowed opacity-50';
    }
    return cn('inline-flex select-none items-center gap-ui-2 text-ui text-foreground', cursorClass);
  });

  readonly circleClasses = computed(() => {
    const sz = this.effectiveSize();
    let dimension = 'size-4';
    if (sz === 'small' || sz === 'sm') {
      dimension = 'size-3.5';
    } else if (sz === 'large' || sz === 'lg') {
      dimension = 'size-5';
    }
    const checked = this.isChecked();
    let stateClass = 'border-input bg-background shadow-field';
    if (this.effectiveVariant() === 'filled' && !checked) {
      stateClass = 'border-transparent bg-muted';
    }
    if (checked) {
      stateClass = 'border-primary bg-background shadow-field';
    }
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = 'border-destructive peer-focus-visible:border-destructive peer-focus-visible:ring-destructive/25';
    }
    return cn(
      'inline-flex items-center justify-center rounded-full border transition-colors peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/25',
      dimension,
      stateClass,
      invalidClass,
    );
  });

  readonly dotClasses = computed(() => {
    const sz = this.effectiveSize();
    if (sz === 'small' || sz === 'sm') {
      return 'size-1.5 rounded-full bg-primary';
    }
    if (sz === 'large' || sz === 'lg') {
      return 'size-2.5 rounded-full bg-primary';
    }
    return 'size-2 rounded-full bg-primary';
  });

  constructor() {
    if (this.group === null) {
      const follow = (control: NgControl['control'], value: unknown) => {
        if (control === this.control()) {
          this.writeValue(value as TValue | boolean);
        }
      };
      radioFollowers.add(follow);
      inject(DestroyRef).onDestroy(() => radioFollowers.delete(follow));
    }

    // Keeps the native input in step with the state, also after a pick the group's consumer declined.
    afterRenderEffect(() => {
      this.group?.nativeSync();
      const input = this.inputElement()?.nativeElement;
      const checked = this.isChecked();
      if (input !== undefined && input.checked !== checked) {
        input.checked = checked;
      }
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autofocus()) {
      this.focus();
    }
  }

  focus(): void {
    const ref = this.inputElement();
    if (ref === undefined) {
      return;
    }
    ref.nativeElement.focus();
  }

  handleSelect(event: Event): void {
    if (this.isDisabled()) {
      return;
    }
    const optVal = this.resolvedOptionValue();
    if (this.group !== null) {
      if (optVal !== undefined) {
        this.group.select(optVal, event);
      }
      return;
    }
    const next = this.binary() ? true : optVal;
    this.modelValue.set(next);
    // Angular does not write a picked value back to the other radios of the same control.
    const control = this.control();
    if (control !== null) {
      radioFollowers.forEach((follow) => follow(control, next));
    }
    this.cvaChange(next);
  }

  /** Form control of the radio. Read when needed: the form can replace it. */
  private control(): NgControl['control'] {
    return this.injector.get(NgControl, null, { self: true, optional: true })?.control ?? null;
  }

  handleClick(event: MouseEvent): void {
    if (this.isDisabled()) {
      return;
    }
    let payload: TValue | boolean | undefined = this.resolvedOptionValue();
    if (this.binary()) {
      payload = true;
    }
    this.onClick.emit({ originalEvent: event, value: payload });
  }

  handleFocus(event: FocusEvent): void {
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.cvaTouched();
    if (this.group !== null) {
      this.group.markTouched();
    }
    this.onBlur.emit(event);
  }

  writeValue(value: TValue | boolean | null): void {
    if (value === null) {
      this.modelValue.set(undefined);
      return;
    }
    this.modelValue.set(value);
  }

  registerOnChange(fn: (value: TValue | boolean | undefined) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private effectiveSize(): InputSize | undefined {
    const direct = this.size();
    if (direct !== undefined) {
      return direct;
    }
    if (this.group !== null && this.group.size() !== undefined) {
      return this.group.size();
    }
    return this.cyrConfig.size();
  }

  private effectiveVariant(): InputVariant | undefined {
    const direct = this.variant();
    if (direct !== undefined) {
      return direct;
    }
    if (this.group !== null) {
      return this.group.variant();
    }
    return undefined;
  }
}
