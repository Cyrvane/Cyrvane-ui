import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import {
  type AbstractControl,
  type ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId, cyrRequiredError } from '../utils/form-field';
import { type InputSize, type InputVariant } from '../utils/models';
import { type CheckboxGroupOrientation } from './checkbox.models';

/**
 * Group of checkboxes that share one value: the list of the `inputValue` of the checked ones.
 * It gives them a label, help and error texts, and a required check of at least one item.
 */
@Component({
  selector: 'cyr-checkbox-group',
  exportAs: 'cyrCheckboxGroup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome block' },
  template: `
    <div
      class="flex flex-col gap-ui-2"
      role="group"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="resolvedAriaLabelledBy()"
      [attr.aria-describedby]="resolvedAriaDescribedBy()"
      [attr.aria-invalid]="isInvalid() || null"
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
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CyrCheckboxGroupComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CyrCheckboxGroupComponent), multi: true },
  ],
})
export class CyrCheckboxGroupComponent<TItem = unknown> implements ControlValueAccessor, Validator {
  /** Values of the checked items. Supports two-way binding. */
  readonly value = model<readonly TItem[]>([]);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the group while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the group while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  /** Name of the native checkboxes of the group. */
  readonly name = input<string | undefined>(undefined);
  /** vertical: one item per line. horizontal: items side by side, wrapping when they do not fit. */
  readonly orientation = input<CheckboxGroupOrientation>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** At least one item has to be checked. */
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);

  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly labelId = nextCyrFieldId('cyr-checkbox-group-label');
  readonly helpTextId = nextCyrFieldId('cyr-checkbox-group-help');
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  protected readonly helpTextClass = cyrHelpTextClass;
  protected readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(() => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0);

  private readonly formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: readonly TItem[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private validatorChange: () => void = () => undefined;

  constructor() {
    effect(() => {
      this.required();
      untracked(() => this.validatorChange());
    });
  }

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

  protected readonly groupLabelClass = computed(() => cn('text-ui font-ui', this.isInvalid() ? 'text-destructive' : 'text-foreground'));

  protected readonly itemsClass = computed(() =>
    this.orientation() === 'horizontal' ? 'flex flex-wrap items-center gap-x-ui-4 gap-y-ui-2' : 'flex flex-col gap-ui-2',
  );

  /** Whether an item is checked. */
  has(item: TItem): boolean {
    return this.value().some((entry) => Object.is(entry, item));
  }

  /** Checks or unchecks an item. */
  toggle(item: TItem): void {
    const next = this.has(item) ? this.value().filter((entry) => !Object.is(entry, item)) : [...this.value(), item];
    this.value.set(next);
    this.onChange(next);
    this.onTouched();
  }

  markTouched(): void {
    this.onTouched();
  }

  writeValue(value: readonly TItem[] | null): void {
    this.value.set(Array.isArray(value) ? value : []);
  }

  registerOnChange(fn: (value: readonly TItem[]) => void): void {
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
    return cyrRequiredError(this.required(), !Array.isArray(value) || value.length === 0);
  }

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }
}
