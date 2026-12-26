import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  untracked,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, type FormControl, NG_VALUE_ACCESSOR, type AbstractControl, NG_VALIDATORS, NgControl, type ValidationErrors, type Validator } from '@angular/forms';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId, cyrRequiredError } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrHelpTextClass, cyrInvalidTextClass, cyrLabelClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { type InputSize, type InputVariant } from '../utils/models';
import { CyrCheckboxGroupComponent } from './checkbox-group.component';
import {
  type CheckboxChangeEvent,
  type CheckboxIconTemplateContext,
} from './checkbox.models';

let checkboxSequence = 0;

/** One per checkbox outside a group: takes the value another checkbox gave to the control they share. */
const checkboxFollowers = new Set<(control: AbstractControl, value: unknown) => void>();

@Component({
  selector: 'cyr-checkbox',
  exportAs: 'cyrCheckbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: { class: 'inline-flex flex-col cyr-chrome' },
  template: `
    <label
      [class]="rootLabelClasses()"
      [attr.for]="resolvedId()"
    >
      <span class="relative inline-flex shrink-0 items-center justify-center">
        <input
          #inputEl
          type="checkbox"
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
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-required]="ariaRequiredAttr()"
          [attr.aria-checked]="ariaCheckedAttr()"
          [attr.autofocus]="autofocusAttr()"
          (change)="onToggle($event)"
          (focus)="handleFocus($event)"
          (blur)="handleBlur($event)"
        />
        <span [class]="boxClasses()">
          @if (iconTemplate(); as icnTpl) {
            <ng-container *ngTemplateOutlet="icnTpl; context: iconContext()" />
          } @else if (indeterminate()) {
            <svg class="cyr-checkbox-mark size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          } @else if (isChecked()) {
            <cyr-builtin-icon class="cyr-checkbox-mark" [icon]="checkboxIcon()" fallback="check" sizeClass="size-3" />
          }
        </span>
      </span>

      @if (label().length > 0) {
        <span [class]="labelClass">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
      }
      <ng-content />
    </label>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
  `,
  styles: `
    @keyframes cyr-checkbox-mark-enter {
      from {
        opacity: 0;
        scale: 0.4;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    .cyr-checkbox-mark {
      display: inline-flex;
      animation: cyr-checkbox-mark-enter 160ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-checkbox-mark {
        animation: none;
      }
    }
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrCheckboxComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => CyrCheckboxComponent),
      multi: true,
    },
  ],
})
export class CyrCheckboxComponent<TValue = boolean>
  implements ControlValueAccessor, Validator, AfterViewInit
{
  readonly value = model<TValue>(false as unknown as TValue);
  readonly inputValue = input<unknown>(undefined);
  readonly binary = input(true, { transform: booleanAttribute });
  readonly indeterminate = model(false);
  readonly trueValue = input<unknown>(true);
  readonly falseValue = input<unknown>(false);
  readonly label = input('');
  readonly name = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly inputClass = input<string | undefined>(undefined);
  readonly checkboxIcon = input<string | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  /**
   * Controlled mode: a click only emits onChange with the next value; value and indeterminate
   * change when the consumer passes them in. Ignored inside a group, which holds the value.
   */
  readonly controlled = input(false, { transform: booleanAttribute });
  /** Group around the checkbox: it holds the value, the name, the state and the required check. */
  private readonly group = inject<CyrCheckboxGroupComponent<unknown>>(CyrCheckboxGroupComponent, { optional: true });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => (this.group ? this.group.isInvalid() : this.formField.isInvalid(this.invalid())));
  /** Inside a group the group is the one required, not each checkbox. */
  readonly isRequired = computed(() => !this.group && (this.required() || this.formField.required()));
  private validatorChange: () => void = () => undefined;
  private readonly requiredSync = effect(() => {
    this.required();
    untracked(() => this.validatorChange());
  });
  readonly helpTextId = nextCyrFieldId('cyr-checkbox-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => !this.group && this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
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
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly formControl = input<FormControl<TValue> | undefined>(undefined);
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);

  readonly onChange = output<CheckboxChangeEvent<TValue>>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly iconTemplate = contentChild<TemplateRef<CheckboxIconTemplateContext>>('icon');

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly formDisabled = signal(false);
  private readonly generatedId = `cyr-checkbox-${++checkboxSequence}`;

  private cvaChange: (value: TValue) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly labelClass = cyrLabelClass;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled() || (this.group?.isDisabled() ?? false));
  private readonly cyrConfig = inject(CyrConfig);
  private readonly resolvedSize = computed(() => this.size() ?? this.group?.size() ?? this.cyrConfig.size());
  private readonly resolvedVariant = computed(() => this.variant() ?? this.group?.variant());

  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedId;
  });

  readonly resolvedName = computed<string | null>(() => {
    const raw = this.name() ?? this.group?.name();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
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

  readonly isChecked = computed<boolean>(() => {
    if (this.group) {
      return this.group.has(this.inputValue());
    }
    const cur = this.value();
    if (!this.binary()) {
      const itemVal = this.inputValue();
      if (Array.isArray(cur) && itemVal !== undefined) {
        return cur.includes(itemVal);
      }
    }
    return Object.is(cur, this.trueValue());
  });

  /**
   * Whether the native input has been brought in step with the state in the browser. HTML has no
   * attribute for the indeterminate state, so before that (in the page rendered on the server, until
   * it hydrates) aria-checked would announce a state the input does not have.
   */
  private readonly nativeSynced = signal(false);

  readonly ariaCheckedAttr = computed<'true' | 'false' | 'mixed' | null>(() => {
    if (!this.nativeSynced()) {
      return null;
    }
    if (this.indeterminate()) {
      return 'mixed';
    }
    if (this.isChecked()) {
      return 'true';
    }
    return 'false';
  });

  readonly iconContext = computed<CheckboxIconTemplateContext>(() => ({
    checked: this.isChecked(),
    indeterminate: this.indeterminate(),
    class: 'size-3 shrink-0',
  }));

  readonly rootLabelClasses = computed(() => {
    let stateClass = 'group cursor-default';
    if (this.isDisabled()) {
      stateClass = 'cursor-not-allowed opacity-50';
    } else if (this.readonly()) {
      stateClass = 'cursor-default';
    }
    return cn('inline-flex select-none items-center gap-ui-2 text-ui text-foreground', stateClass);
  });

  readonly boxClasses = computed(() => {
    const rawSize = this.resolvedSize();
    let dimension = 'size-4';
    if (rawSize === 'small' || rawSize === 'sm') {
      dimension = 'size-3.5';
    } else if (rawSize === 'large' || rawSize === 'lg') {
      dimension = 'size-5';
    }
    const active = this.isChecked() || this.indeterminate();
    let stateClass = 'border-input bg-background text-transparent shadow-field';
    if (this.resolvedVariant() === 'filled' && !active) {
      stateClass = 'border-transparent bg-muted text-transparent';
    }
    if (active) {
      stateClass = 'border-primary bg-primary text-primary-foreground shadow-field';
    }
    // Hover over the whole control (box or text): primary color border.
    let interactiveClass = '';
    if (!this.isDisabled() && !this.readonly()) {
      interactiveClass = this.isInvalid() ? 'cursor-pointer' : 'cursor-pointer group-hover:border-primary';
    }
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = 'border-destructive peer-focus-visible:border-destructive peer-focus-visible:ring-destructive/25';
    }
    return cn(
      'inline-flex items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/25',
      dimension,
      stateClass,
      interactiveClass,
      invalidClass,
      this.inputClass(),
    );
  });

  constructor() {
    if (this.group === null) {
      const follow = (control: AbstractControl, value: unknown) => {
        if (control === (this.ngControl()?.control ?? this.formControl())) {
          this.writeValue(value as TValue);
        }
      };
      checkboxFollowers.add(follow);
      inject(DestroyRef).onDestroy(() => checkboxFollowers.delete(follow));
    }

    // Keeps the native input's checked and indeterminate properties in step with the state.
    afterRenderEffect(() => this.syncNativeInput());
    afterNextRender(() => this.nativeSynced.set(true));
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autofocus()) {
      this.inputElement()?.nativeElement.focus();
    }
  }

  focus(): void {
    const ref = this.inputElement();
    if (ref === undefined) {
      return;
    }
    ref.nativeElement.focus();
  }

  onToggle(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-checkbox esperaba un HTMLInputElement.');
    }
    // The browser has already flipped the input. The state may end up the same as before (the
    // consumer can keep or reset the value), and then no binding writes the input back, so it is
    // synced again once the view has rendered.
    afterNextRender(() => this.syncNativeInput(), { injector: this.injector });
    if (this.isDisabled() || this.readonly()) {
      this.syncNativeInput();
      return;
    }

    if (this.group) {
      this.indeterminate.set(false);
      this.group.toggle(this.inputValue());
      this.onChange.emit({ checked: this.isChecked() as TValue, originalEvent: event });
      return;
    }

    const nextModel = this.computeNextValue();
    if (this.controlled()) {
      this.onChange.emit({ checked: nextModel, originalEvent: event });
      return;
    }
    this.indeterminate.set(false);
    this.value.set(nextModel);
    const directive = this.ngControl();
    const ctrl = this.formControl();
    // Angular does not write the new value back to the other checkboxes of the same control.
    const shared = directive?.control ?? ctrl;
    if (shared !== undefined) {
      checkboxFollowers.forEach((follow) => follow(shared, nextModel));
    }
    this.cvaChange(nextModel);
    // Without the forms directive nothing else passes the value on; with it, it decides when.
    if (directive === null && ctrl !== undefined && !Object.is(ctrl.value, nextModel)) {
      ctrl.setValue(nextModel);
    }
    this.onChange.emit({ checked: nextModel, originalEvent: event });
  }

  handleFocus(event: FocusEvent): void {
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.cvaTouched();
    this.group?.markTouched();
    this.onBlur.emit(event);
  }

  markTouched(): void {
    this.cvaTouched();
  }

  writeValue(value: TValue | null): void {
    if (value === null) {
      this.value.set(this.falseValue() as TValue);
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: TValue) => void): void {
    this.cvaChange = fn;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    return cyrRequiredError(this.required(), (this.binary() ? !Object.is(value, this.trueValue()) : !Array.isArray(value) || value.length === 0));
  }

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  /** Forms directive of the checkbox. Its control is read when needed: the form can replace it. */
  private ngControl(): NgControl | null {
    return this.injector.get(NgControl, null, { self: true, optional: true });
  }

  private syncNativeInput(): void {
    const input = this.inputElement()?.nativeElement;
    if (input === undefined) {
      return;
    }
    const checked = this.isChecked();
    const indeterminate = this.indeterminate();
    if (input.checked !== checked) {
      input.checked = checked;
    }
    if (input.indeterminate !== indeterminate) {
      input.indeterminate = indeterminate;
    }
  }

  private computeNextValue(): TValue {
    if (!this.binary()) {
      const itemVal = this.inputValue();
      const cur = this.value();
      if (Array.isArray(cur) && itemVal !== undefined) {
        if (cur.includes(itemVal)) {
          return cur.filter((entry) => !Object.is(entry, itemVal)) as unknown as TValue;
        }
        return [...cur, itemVal] as unknown as TValue;
      }
      if (itemVal !== undefined) {
        return [itemVal] as unknown as TValue;
      }
    }
    if (this.isChecked()) {
      return this.falseValue() as TValue;
    }
    return this.trueValue() as TValue;
  }
}
