import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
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
  viewChild,
  TemplateRef,
  contentChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds } from '../utils/form-field';
import {
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputVariantClass,
  cyrTextareaClass,
  cyrTextareaSizeClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrFieldIconComponent } from '../icon/field-icon.component';
import {
  isLabelFloated,
  resolveFieldLabelClass,
  resolveFieldLabelControlExtras,
  resolveFieldLabelShellClass,
  resolveFieldLabelSize,
  resolveVisiblePlaceholder,
  resolveFieldIconClass,
} from '../utils/field-label';
import { type InputSize, type InputVariant, type LabelType, type FieldIconPosition } from '../utils/models';
import { type TextareaResizeEvent } from './textarea.models';

let textareaSequence = 0;

@Component({
  selector: 'cyr-textarea',
  imports: [CyrFieldIconComponent],
  exportAs: 'cyrTextarea',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cyr-chrome',
    '[class.block]': '!resolvedFluid()',
    '[class.w-full]': 'resolvedFluid()',
  },
  template: `
    <div [class]="shellClass()" (click)="focus()">
      @if (label().length > 0) {
        <label [class]="computedLabelClass()" [attr.for]="resolvedId()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</label>
      }
      <div class="relative w-full">
        @if (hasIconLeft()) {
          <cyr-field-icon [class]="iconClass()" [icon]="icon()" [template]="iconTemplate()" />
        }
        <textarea
          #textareaEl
          [id]="resolvedId()"
          [attr.name]="resolvedName()"
          [placeholder]="visiblePlaceholder()"
          [disabled]="isDisabled()"
          [readOnly]="isReadonly()"
          [required]="isRequired()"
          [rows]="rows()"
          [attr.cols]="colsAttr()"
          [attr.tabindex]="tabindexAttr()"
          [attr.minlength]="minlengthAttr()"
          [attr.maxlength]="maxlengthAttr()"
          [attr.autofocus]="autofocusAttr()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-invalid]="ariaInvalidAttr()"
          [attr.aria-required]="ariaRequiredAttr()"
          [value]="value()"
          [class]="computedTextareaClass()"
          (input)="handleInput($event)"
          (focus)="handleFocus($event)"
          (blur)="handleBlur($event)"
        ></textarea>
        @if (hasIconRight()) {
          <cyr-field-icon [class]="iconClass()" [icon]="icon()" [template]="iconTemplate()" />
        }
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
      useExisting: forwardRef(() => CyrTextareaComponent),
      multi: true,
    },
  ],
})
export class CyrTextareaComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model('');
  readonly label = input('');
  /** Decorative field icon: a builtin icon or a CSS class. */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<FieldIconPosition>('left');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly hasIcon = computed(() => this.iconTemplate() !== undefined || (this.icon() ?? '').length > 0);
  readonly hasIconLeft = computed(() => this.hasIcon() && this.iconPos() === 'left');
  readonly hasIconRight = computed(() => this.hasIcon() && this.iconPos() === 'right');
  readonly iconClass = computed(() => resolveFieldIconClass(this.iconPos(), true));
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly name = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly id = input<string | undefined>(undefined);
  readonly rows = input(4, { transform: numberAttribute });
  readonly cols = input<number | undefined>(undefined);
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly autoResize = input(false, { transform: booleanAttribute });
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly unstyled = input<boolean | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly minlength = input<number | null | undefined>(undefined);
  readonly maxlength = input<number | null | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly textareaClass = input('');

  readonly onResize = output<TextareaResizeEvent>();
  readonly onInput = output<Event>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  private readonly textareaElement = viewChild<ElementRef<HTMLTextAreaElement>>('textareaEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly generatedId = `cyr-textarea-${++textareaSequence}`;

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly fieldClass = cyrTextareaClass;
  readonly helpTextId = `cyr-textarea-help-${++textareaSequence}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );

  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.invalidTextVisible()) {
      ids.push(this.invalidTextId);
    }
    if (this.helpText().length > 0) {
      ids.push(this.helpTextId);
    }
    const external = this.ariaDescribedBy();
    if (external !== undefined && external.length > 0) {
      ids.push(external);
    }
    if (ids.length === 0) {
      return null;
    }
    return ids.join(' ');
  });

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly isReadonly = computed(() => this.readOnly() || this.readonly());

  readonly labelSize = computed(() => resolveFieldLabelSize(this.rawSize()));

  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused(), this.value().length > 0),
  );

  readonly visiblePlaceholder = computed(() =>
    resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder()),
  );

  readonly shellClass = computed(() =>
    resolveFieldLabelShellClass({
      labelType: this.labelType(),
      size: this.labelSize(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
    }),
  );

  readonly computedLabelClass = computed(() =>
    resolveFieldLabelClass({
      labelType: this.labelType(),
      floated: this.floated(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
      hasIconLeft: this.hasIconLeft(),
    }),
  );

  readonly resolvedFluid = computed(() => {
    const fl = this.fluid();
    if (fl !== undefined) {
      return fl;
    }
    return false;
  });

  readonly resolvedUnstyled = computed(() => this.unstyled() ?? false);

  readonly resolvedId = computed(() => {
    const fromInputId = this.inputId();
    if (fromInputId !== undefined && fromInputId.length > 0) {
      return fromInputId;
    }
    const fromId = this.id();
    if (fromId !== undefined && fromId.length > 0) {
      return fromId;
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

  readonly colsAttr = computed<number | null>(() => {
    const c = this.cols();
    if (c !== undefined) {
      return c;
    }
    return null;
  });

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined) {
      return tab;
    }
    return null;
  });

  readonly minlengthAttr = computed<number | null>(() => {
    const len = this.minlength();
    if (len !== undefined && len !== null) {
      return len;
    }
    return null;
  });

  readonly maxlengthAttr = computed<number | null>(() => {
    const len = this.maxlength();
    if (len !== undefined && len !== null) {
      return len;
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

  readonly ariaRequiredAttr = computed<boolean | null>(() => {
    if (this.isRequired()) {
      return true;
    }
    return null;
  });

  readonly computedTextareaClass = computed(() => {
    if (this.resolvedUnstyled()) {
      return this.textareaClass();
    }
    const variantKey = this.resolvedVariant();
    const sizeKey = this.labelSize();
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    let resizeClass = '';
    if (this.autoResize()) {
      resizeClass = 'resize-none overflow-hidden';
    }
    let fluidClass = '';
    if (this.resolvedFluid()) {
      fluidClass = 'w-full';
    }
    const labelExtras = resolveFieldLabelControlExtras({
      labelType: this.labelType(),
      size: sizeKey,
      hasIconLeft: this.hasIconLeft(),
      hasIconRight: this.hasIconRight(),
    });
    return cn(
      cyrTextareaClass,
      cyrInputVariantClass[variantKey],
      cyrTextareaSizeClass[sizeKey],
      invalidClass,
      resizeClass,
      fluidClass,
      labelExtras,
      this.textareaClass(),
    );
  });

  constructor() {
    effect(() => {
      const currentValue = this.value();
      const shouldResize = this.autoResize();
      void currentValue;
      if (!shouldResize || !isPlatformBrowser(this.platformId)) {
        return;
      }
      queueMicrotask(() => {
        this.resizeNativeElement(undefined);
      });
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autoResize()) {
      this.resizeNativeElement(undefined);
    }
    if (this.autofocus()) {
      this.focus();
    }
  }

  focus(): void {
    const ref = this.textareaElement();
    if (ref === undefined) {
      return;
    }
    ref.nativeElement.focus();
  }

  handleInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement)) {
      throw new Error('cyr-textarea esperaba un HTMLTextAreaElement.');
    }
    this.value.set(target.value);
    this.onChange(target.value);
    if (this.autoResize()) {
      this.resizeNativeElement(event);
    }
    this.onInput.emit(event);
  }

  handleFocus(event: FocusEvent): void {
    this.focused.set(true);
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.focused.set(false);
    this.onTouched();
    this.onBlur.emit(event);
  }

  markTouched(): void {
    this.onTouched();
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
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private resizeNativeElement(triggerEvent: Event | undefined): void {
    const ref = this.textareaElement();
    if (ref === undefined) {
      return;
    }
    const element = ref.nativeElement;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
    if (triggerEvent !== undefined) {
      this.onResize.emit(triggerEvent);
      return;
    }
    this.onResize.emit({});
  }

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }

  private rawSize(): InputSize | undefined {
    return this.controlSize();
  }
}
