import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { resolveFieldLabelClass } from '../utils/field-label';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { type CyrButtonVariant } from '../button/button.component';
import { cn } from '../utils/cn';
import { type InputSize, type CyrOption } from '../utils/models';
import {
  type SelectButtonChangeEvent,
  type SelectButtonItemTemplateContext,
  type SelectButtonOptionClickEvent,
  type SelectButtonOptionDisabled,
} from './select-button.models';

@Component({
  selector: 'cyr-select-button',
  exportAs: 'cyrSelectButton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    class: 'select-none cyr-chrome flex-col gap-ui-2',
    '[class.inline-flex]': '!resolvedFluid()',
    '[class.items-start]': '!resolvedFluid()',
    '[class.flex]': 'resolvedFluid()',
    '[class.w-full]': 'resolvedFluid()',
  },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    <div
      [class]="groupClasses()"
      role="group"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="resolvedAriaLabelledBy()"
      [attr.aria-invalid]="ariaInvalidAttr()"
      [attr.aria-describedby]="resolvedAriaDescribedBy()"
      [attr.aria-required]="ariaRequiredAttr()"
    >
      @for (option of resolvedOptions(); track trackOption($index, option)) {
        <button
          data-cyr-ripple="button"
          #optionBtn
          type="button"
          [disabled]="isOptionDisabled(option)"
          [attr.tabindex]="tabindexAttr()"
          [attr.aria-pressed]="isOptionSelected(option)"
          [attr.aria-label]="optionLabelText(option)"
          [class]="optionButtonClasses(option, $first, $last)"
          (click)="handleOptionClick($event, option, $index)"
          (blur)="markTouched()"
        >
          @if (itemTemplate(); as itemTpl) {
            <ng-container
              *ngTemplateOutlet="itemTpl; context: itemContext(option, $index)"
            />
          } @else {
            {{ optionLabelText(option) }}
          }
        </button>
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
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrSelectButtonComponent),
      multi: true,
    },
  ],
})
export class CyrSelectButtonComponent<TValue = string, TOption = CyrOption>
  implements ControlValueAccessor, AfterViewInit
{
  readonly value = model<TValue>('' as unknown as TValue);
  readonly options = input<readonly TOption[] | undefined>(undefined);
  readonly optionLabel = input<string | undefined>(undefined);
  readonly optionValue = input<string | undefined>(undefined);
  readonly optionDisabled = input<SelectButtonOptionDisabled<TOption> | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly helpTextId = nextCyrFieldId('cyr-select-button-help');
  readonly labelId = nextCyrFieldId('cyr-select-button-label');
  readonly labelClass = computed(() =>
    resolveFieldLabelClass({
      labelType: 'static',
      floated: true,
      invalid: this.isInvalid(),
      disabled: this.isComponentDisabled(),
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
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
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
  readonly name = input<string | undefined>(undefined);
  readonly unselectable = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly allowEmpty = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly dataKey = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });

  readonly onOptionClick = output<SelectButtonOptionClickEvent<TOption>>();
  readonly onChange = output<SelectButtonChangeEvent<TValue>>();

  readonly itemTemplate =
    contentChild<TemplateRef<SelectButtonItemTemplateContext<TOption>>>('item');

  private readonly optionButtons = viewChildren<ElementRef<HTMLButtonElement>>('optionBtn');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);

  private cvaChange: (value: TValue) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly isComponentDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly resolvedOptions = computed<readonly TOption[]>(() => {
    const list = this.options();
    if (list !== undefined) {
      return list;
    }
    return [];
  });

  readonly resolvedFluid = computed(() => {
    const fl = this.fluid();
    if (fl !== undefined) {
      return fl;
    }
    return false;
  });

  readonly canClearSelection = computed(() => {
    const allow = this.allowEmpty();
    if (allow !== undefined) {
      return allow;
    }
    const unsel = this.unselectable();
    if (unsel !== undefined) {
      return unsel;
    }
    return false;
  });

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined) {
      return tab;
    }
    return null;
  });

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });

  readonly groupClasses = computed(() => {
    let borderClass = 'border-border';
    if (this.isInvalid()) {
      borderClass = 'border-destructive';
    }
    let widthClass = 'inline-flex';
    if (this.resolvedFluid()) {
      widthClass = 'flex w-full';
    }
    return cn('overflow-hidden rounded-md border shadow-field', borderClass, widthClass);
  });

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autofocus()) {
      const first = this.optionButtons()[0];
      if (first !== undefined) {
        first.nativeElement.focus();
      }
    }
  }

  variantFor(optionValue: unknown): CyrButtonVariant {
    if (this.matchesCurrentSelection(optionValue)) {
      return 'primary';
    }
    return 'ghost';
  }

  select(option: TOption): void {
    this.handleOptionClick(new MouseEvent('click'), option, 0);
  }

  handleOptionClick(event: MouseEvent, option: TOption, index: number): void {
    if (this.isOptionDisabled(option)) {
      return;
    }
    this.onOptionClick.emit({ originalEvent: event, option, index });

    const extracted = this.extractOptionValue(option);
    if (this.multiple()) {
      const cur = this.value();
      let currentList: unknown[] = [];
      if (Array.isArray(cur)) {
        currentList = [...cur];
      }
      const existingIdx = currentList.findIndex((entry) => this.valuesEqual(entry, extracted));
      if (existingIdx !== -1) {
        if (!this.canClearSelection() && currentList.length <= 1) {
          return;
        }
        currentList.splice(existingIdx, 1);
      } else {
        currentList.push(extracted);
      }
      const nextArray = currentList as unknown as TValue;
      this.value.set(nextArray);
      this.cvaChange(nextArray);
      this.cvaTouched();
      this.onChange.emit({ originalEvent: event, value: nextArray });
      return;
    }

    const alreadySelected = this.matchesCurrentSelection(extracted);
    if (alreadySelected) {
      if (!this.canClearSelection()) {
        return;
      }
      const cleared = null as unknown as TValue;
      this.value.set(cleared);
      this.cvaChange(cleared);
      this.cvaTouched();
      this.onChange.emit({ originalEvent: event, value: cleared });
      return;
    }

    const nextSingle = extracted as unknown as TValue;
    this.value.set(nextSingle);
    this.cvaChange(nextSingle);
    this.cvaTouched();
    this.onChange.emit({ originalEvent: event, value: nextSingle });
  }

  isOptionSelected(option: TOption): boolean {
    const extracted = this.extractOptionValue(option);
    return this.matchesCurrentSelection(extracted);
  }

  isOptionDisabled(option: TOption): boolean {
    if (this.isComponentDisabled()) {
      return true;
    }
    const disSpec = this.optionDisabled();
    if (typeof disSpec === 'function') {
      return disSpec(option);
    }
    if (typeof disSpec === 'string' && disSpec.length > 0) {
      return this.readObjectField(option, disSpec) === true;
    }
    return this.readObjectField(option, 'disabled') === true;
  }

  optionLabelText(option: TOption): string {
    if (typeof option === 'string' || typeof option === 'number') {
      return String(option);
    }
    const labelProp = this.optionLabel();
    if (labelProp !== undefined && labelProp.length > 0) {
      const custom = this.readObjectField(option, labelProp);
      if (custom !== undefined && custom !== null) {
        return String(custom);
      }
    }
    const fallbackLabel = this.readObjectField(option, 'label');
    if (fallbackLabel !== undefined && fallbackLabel !== null) {
      return String(fallbackLabel);
    }
    return String(option);
  }

  trackOption(index: number, option: TOption): unknown {
    const keyField = this.dataKey();
    const extracted = this.extractOptionValue(option);
    if (keyField !== undefined && keyField.length > 0) {
      const k = this.readObjectField(extracted, keyField);
      if (k !== undefined) {
        return k;
      }
    }
    if (typeof extracted === 'string' || typeof extracted === 'number') {
      return extracted;
    }
    return index;
  }

  itemContext(option: TOption, index: number): SelectButtonItemTemplateContext<TOption> {
    return { $implicit: option, index };
  }

  optionButtonClasses(option: TOption, isFirst: boolean, isLast: boolean): string {
    const rawSize = this.controlSize();
    let sizeClass = 'h-ui-control-md px-ui-4 text-ui';
    if (rawSize === 'small' || rawSize === 'sm') {
      sizeClass = 'h-ui-control-sm px-ui-3 text-ui-xs';
    } else if (rawSize === 'large' || rawSize === 'lg') {
      sizeClass = 'h-ui-control-lg px-ui-6 text-ui';
    }
    let stateClass = 'bg-background text-foreground hover:bg-accent hover:text-accent-foreground active:bg-foreground/10';
    if (this.isOptionSelected(option)) {
      stateClass = 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80';
    }
    let dividerClass = 'border-r border-border';
    if (isLast) {
      dividerClass = '';
    }
    let fluidItem = '';
    if (this.resolvedFluid()) {
      fluidItem = 'flex-1';
    }
    void isFirst;
    return cn(
      'cursor-pointer inline-flex items-center justify-center gap-ui-2 whitespace-nowrap font-theme font-ui tracking-ui transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
      sizeClass,
      stateClass,
      dividerClass,
      fluidItem,
    );
  }

  markTouched(): void {
    this.cvaTouched();
  }

  writeValue(value: TValue | null): void {
    if (value === null) {
      if (this.multiple()) {
        this.value.set([] as unknown as TValue);
        return;
      }
      this.value.set('' as unknown as TValue);
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: TValue) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private extractOptionValue(option: TOption): unknown {
    if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
      return option;
    }
    const valProp = this.optionValue();
    if (valProp !== undefined && valProp.length > 0) {
      return this.readObjectField(option, valProp);
    }
    if (this.hasObjectKey(option, 'value') && this.optionLabel() === undefined) {
      return this.readObjectField(option, 'value');
    }
    return option;
  }

  private matchesCurrentSelection(candidate: unknown): boolean {
    const cur = this.value();
    if (this.multiple() && Array.isArray(cur)) {
      return cur.some((entry) => this.valuesEqual(entry, candidate));
    }
    return this.valuesEqual(cur, candidate);
  }

  private valuesEqual(left: unknown, right: unknown): boolean {
    if (Object.is(left, right)) {
      return true;
    }
    const keyField = this.dataKey();
    if (keyField !== undefined && keyField.length > 0) {
      const leftKey = this.readObjectField(left, keyField);
      const rightKey = this.readObjectField(right, keyField);
      if (leftKey !== undefined && rightKey !== undefined) {
        return Object.is(leftKey, rightKey);
      }
    }
    return false;
  }

  private hasObjectKey(target: unknown, key: string): boolean {
    if (target === null || target === undefined || typeof target !== 'object') {
      return false;
    }
    return key in target;
  }

  private readObjectField(target: unknown, path: string): unknown {
    if (target === null || target === undefined || typeof target !== 'object') {
      return undefined;
    }
    const parts = path.split('.');
    let cursor: unknown = target;
    for (const part of parts) {
      if (cursor === null || cursor === undefined || typeof cursor !== 'object') {
        return undefined;
      }
      cursor = (cursor as Record<string, unknown>)[part];
    }
    return cursor;
  }
}
