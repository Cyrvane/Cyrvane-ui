import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  DestroyRef,
  booleanAttribute,
  computed,
  forwardRef,
  numberAttribute,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  TemplateRef,
  contentChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, CYR_FIELD_PLACEHOLDER, joinCyrIds } from '../utils/form-field';
import {
  cyrFieldClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputSizeClass,
  cyrInputVariantClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrFieldIconComponent } from '../icon/field-icon.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrI18n } from '../utils/i18n';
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
import { type InputTextType } from './input-text.models';

let inputTextSequence = 0;

@Component({
  selector: 'cyr-input-text',
  imports: [NgTemplateOutlet, CyrFieldIconComponent, CyrBuiltinIconComponent],
  exportAs: 'cyrInputText',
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
          <cyr-field-icon [class]="iconClass()" [icon]="resolvedIcon()" [template]="iconTemplate()" />
        }
        <input
          #inputEl
          [id]="resolvedId()"
          [attr.name]="resolvedName()"
          [attr.type]="type()"
          [placeholder]="visiblePlaceholder()"
          [disabled]="isDisabled()"
          [readOnly]="isReadonly()"
          [required]="isRequired()"
          [attr.tabindex]="tabindexAttr()"
          [attr.autocomplete]="autocompleteAttr()"
          [attr.minlength]="minlengthAttr()"
          [attr.maxlength]="maxlengthAttr()"
          [attr.pattern]="patternAttr()"
          [attr.size]="inputSizeAttr()"
          [attr.autofocus]="autofocusAttr()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-invalid]="ariaInvalidAttr()"
          [attr.aria-required]="ariaRequiredAttr()"
          [value]="value()"
          [class]="computedInputClass()"
          (input)="handleInput($event)"
          (focus)="handleFocus($event)"
          (blur)="handleBlur($event)"
          (keydown.escape)="handleEscape($event)"
          (keydown.enter)="handleEnter()"
        />
        @if (clearVisible()) {
          <button
            type="button"
            [class]="clearButtonClass()"
            [attr.aria-label]="clearAriaLabel() ?? texts().common.clear"
            (click)="clear($event)"
          >
            @if (clearIconTemplate(); as clearTpl) {
              <ng-container *ngTemplateOutlet="clearTpl" />
            } @else {
              <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
            }
          </button>
        }
        @if (hasIconRight()) {
          <cyr-field-icon [class]="iconClass()" [icon]="resolvedIcon()" [template]="iconTemplate()" />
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
      useExisting: forwardRef(() => CyrInputTextComponent),
      multi: true,
    },
  ],
})
export class CyrInputTextComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model('');
  readonly label = input('');
  /** Decorative field icon: a builtin icon or a CSS class. */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<FieldIconPosition>('left');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  /** The icon shown: the given one, or a magnifying glass when the type is search. */
  readonly resolvedIcon = computed(() => this.icon() ?? (this.isSearch() ? 'search' : undefined));
  readonly hasIcon = computed(() => this.iconTemplate() !== undefined || (this.resolvedIcon() ?? '').length > 0);
  readonly hasIconLeft = computed(() => this.hasIcon() && this.iconPos() === 'left');
  readonly hasIconRight = computed(() => this.hasIcon() && this.iconPos() === 'right');
  readonly iconClass = computed(() => resolveFieldIconClass(this.iconPos()));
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
  readonly type = input<InputTextType>('text');
  readonly isSearch = computed(() => this.type() === 'search');
  /**
   * Milliseconds without typing before `onSearch` emits the term, when the type is search.
   * Enter and the clear button emit it at once.
   */
  readonly debounce = input(300, { transform: numberAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly unstyled = input<boolean | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly autocomplete = input<string | undefined>(undefined);
  readonly minlength = input<number | null | undefined>(undefined);
  readonly maxlength = input<number | null | undefined>(undefined);
  /** Native `pattern` attribute. Signal Forms passes its patterns as `RegExp[]`, which it validates itself. */
  readonly pattern = input<string | readonly RegExp[] | null | undefined>(undefined);
  readonly inputSize = input<number | null | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly inputClass = input('');

  /**
   * Shows a button that empties the field while it has a value. Escape also empties it.
   * On by default when the type is search.
   */
  readonly showClear = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly resolvedShowClear = computed(() => this.showClear() ?? this.isSearch());
  readonly clearIcon = input<string | undefined>(undefined);
  /** Accessible name of the clear button. Clear by default, translated. */
  readonly clearAriaLabel = input<string | undefined>(undefined);
  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');
  readonly cleared = output<void>();
  protected readonly texts = inject(CyrI18n).texts;
  readonly clearVisible = computed(
    () => this.resolvedShowClear() && this.value().length > 0 && !this.isDisabled() && !this.isReadonly(),
  );
  protected readonly clearButtonClass = computed(() =>
    cn(
      'absolute top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
      this.hasIconRight() ? 'end-9' : 'end-2',
    ),
  );
  readonly onInput = output<Event>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();
  /** Search term, emitted when the type is search: after `debounce` while typing, at once on Enter or clear. */
  readonly onSearch = output<string>();

  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private lastSearch: string | undefined;

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly generatedId = `cyr-input-text-${++inputTextSequence}`;

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly fieldClass = cyrFieldClass;
  readonly helpTextId = `cyr-input-text-help-${++inputTextSequence}`;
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

  /** Placeholder imposed by a field directive, such as `cyrInputMask` with `showMask`. */
  private readonly placeholderSource = inject(CYR_FIELD_PLACEHOLDER, { self: true, optional: true });

  readonly visiblePlaceholder = computed(() =>
    resolveVisiblePlaceholder(
      this.labelType(),
      this.floated(),
      this.placeholderSource?.fieldPlaceholder() ?? this.placeholder(),
    ),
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

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined) {
      return tab;
    }
    return null;
  });

  readonly autocompleteAttr = computed<string | null>(() => {
    const auto = this.autocomplete();
    if (auto !== undefined && auto.length > 0) {
      return auto;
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

  readonly patternAttr = computed<string | null>(() => {
    const pat = this.pattern();
    if (typeof pat === 'string' && pat.length > 0) {
      return pat;
    }
    return null;
  });

  readonly inputSizeAttr = computed<number | null>(() => {
    const sz = this.inputSize();
    if (sz !== undefined && sz !== null) {
      return sz;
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

  readonly computedInputClass = computed(() => {
    if (this.resolvedUnstyled()) {
      return this.inputClass();
    }
    const variantKey = this.resolvedVariant();
    const sizeKey = this.labelSize();
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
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
      cyrFieldClass,
      cyrInputVariantClass[variantKey],
      cyrInputSizeClass[sizeKey],
      invalidClass,
      fluidClass,
      labelExtras,
      this.resolvedShowClear() && (this.hasIconRight() ? 'pr-16' : 'pr-9'),
      '[&::-webkit-search-cancel-button]:appearance-none',
      this.inputClass(),
    );
  });

  /** Empties the field, notifies the form and keeps the focus in the input. */
  clear(event?: Event): void {
    event?.stopPropagation();
    this.value.set('');
    this.onChange('');
    this.cleared.emit();
    this.emitSearch(true);
    this.inputElement()?.nativeElement.focus();
  }

  protected handleEscape(event: Event): void {
    if (this.clearVisible()) {
      event.preventDefault();
      event.stopPropagation();
      this.clear();
    }
  }

  protected handleEnter(): void {
    this.emitSearch(true);
  }

  /** Emits the current term now, or after `debounce` when typing. Repeated terms only emit on Enter. */
  private emitSearch(now: boolean): void {
    if (!this.isSearch()) {
      return;
    }
    clearTimeout(this.searchTimer);
    const run = (): void => {
      const term = this.value();
      if (!now && term === this.lastSearch) {
        return;
      }
      this.lastSearch = term;
      this.onSearch.emit(term);
    };
    const delay = this.debounce();
    if (now || !(delay > 0)) {
      run();
      return;
    }
    this.searchTimer = setTimeout(run, delay);
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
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

  handleInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-input-text esperaba un HTMLInputElement.');
    }
    this.value.set(target.value);
    this.onChange(target.value);
    this.onInput.emit(event);
    this.emitSearch(false);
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
