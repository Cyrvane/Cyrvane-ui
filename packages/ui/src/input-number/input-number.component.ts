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
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import {
  cyrFieldClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputSizeClass,
  cyrInputVariantClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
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
import {
  type InputNumberButtonLayout,
  type InputNumberCurrencyDisplay,
  type InputNumberInputEvent,
  type InputNumberLocaleMatcher,
  type InputNumberMode,
} from './input-number.models';

let inputNumberSequence = 0;

@Component({
  selector: 'cyr-input-number',
  exportAs: 'cyrInputNumber',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrFieldIconComponent],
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

      <div [class]="wrapperClasses()">
        @if (showButtons() && buttonLayout() === 'vertical') {
          <button
            type="button"
            tabindex="-1"
            [disabled]="isDisabled() || isReadonly() || isAtMax()"
            [class]="verticalIncrementClasses()"
            [attr.aria-label]="texts().number.increment"
            (click)="stepBy(1, $event)"
          >
            @if (incrementButtonIconTemplate(); as incTpl) {
              <ng-container *ngTemplateOutlet="incTpl" />
            } @else {
              <cyr-builtin-icon [icon]="incrementButtonIcon()" fallback="plus" />
            }
          </button>
        }

        @if (showButtons() && buttonLayout() === 'horizontal') {
          <button
            type="button"
            tabindex="-1"
            [disabled]="isDisabled() || isReadonly() || isAtMin()"
            [class]="horizontalDecrementClasses()"
            [attr.aria-label]="texts().number.decrement"
            (click)="stepBy(-1, $event)"
          >
            @if (decrementButtonIconTemplate(); as decTplH) {
              <ng-container *ngTemplateOutlet="decTplH" />
            } @else {
              <cyr-builtin-icon [icon]="decrementButtonIcon()" fallback="minus" />
            }
          </button>
        }

        <div class="relative flex min-w-0 flex-1 items-center">
          @if (hasIconLeft()) {
            <cyr-field-icon [class]="iconClass()" [icon]="icon()" [template]="iconTemplate()" />
          }
          <input
            #inputEl
            type="text"
            inputmode="decimal"
            role="spinbutton"
            [id]="resolvedId()"
            [attr.name]="resolvedName()"
            [placeholder]="visiblePlaceholder()"
            [disabled]="isDisabled()"
            [readOnly]="isReadonly()"
            [required]="isRequired()"
            [attr.tabindex]="tabindexAttr()"
            [attr.title]="titleAttr()"
            [attr.autocomplete]="autocompleteAttr()"
            [attr.size]="inputSizeAttr()"
            [attr.minlength]="minlengthAttr()"
            [attr.maxlength]="maxlengthAttr()"
            [attr.pattern]="patternAttr()"
            [attr.autofocus]="autofocusAttr()"
            [attr.aria-valuemin]="ariaMinAttr()"
            [attr.aria-valuemax]="ariaMaxAttr()"
            [attr.aria-valuenow]="ariaNowAttr()"
            [attr.aria-label]="ariaLabel()"
            [attr.aria-labelledby]="ariaLabelledBy()"
            [attr.aria-describedby]="resolvedAriaDescribedBy()"
            [attr.aria-required]="ariaRequiredComputed()"
            [attr.aria-invalid]="ariaInvalidAttr()"
            [value]="renderedText()"
            [class]="computedInputClass()"
            (input)="handleInput($event)"
            (keydown)="handleKeyDown($event)"
            (focus)="handleFocus($event)"
            (blur)="handleBlur($event)"
          />

          @if (endSlots() > 0) {
            <div class="absolute top-1/2 end-2 flex -translate-y-1/2 items-center gap-ui-1">
              @if (hasIconRight()) {
                <cyr-field-icon class="size-6" [icon]="icon()" [template]="iconTemplate()" />
              }
              @if (shouldShowClear()) {
                <button
                  type="button"
                  tabindex="-1"
                  class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                  [attr.aria-label]="texts().common.clear"
                  (click)="clear($event)"
                >
                  @if (clearIconTemplate(); as clrTpl) {
                    <ng-container *ngTemplateOutlet="clrTpl" />
                  } @else {
                    <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
                  }
                </button>
              }
            </div>
          }
        </div>

        @if (showButtons() && buttonLayout() === 'horizontal') {
          <button
            type="button"
            tabindex="-1"
            [disabled]="isDisabled() || isReadonly() || isAtMax()"
            [class]="horizontalIncrementClasses()"
            [attr.aria-label]="texts().number.increment"
            (click)="stepBy(1, $event)"
          >
            @if (incrementButtonIconTemplate(); as incTplH) {
              <ng-container *ngTemplateOutlet="incTplH" />
            } @else {
              <cyr-builtin-icon [icon]="incrementButtonIcon()" fallback="plus" />
            }
          </button>
        }

        @if (showButtons() && buttonLayout() === 'stacked') {
          <div class="flex flex-col self-stretch overflow-hidden rounded-e-md border border-s-0 border-input bg-background shadow-field">
            <button
              type="button"
              tabindex="-1"
              [disabled]="isDisabled() || isReadonly() || isAtMax()"
              [class]="stackedIncrementClasses()"
              [attr.aria-label]="texts().number.increment"
              (click)="stepBy(1, $event)"
            >
              @if (incrementButtonIconTemplate(); as incTplS) {
                <ng-container *ngTemplateOutlet="incTplS" />
              } @else {
                <cyr-builtin-icon [icon]="incrementButtonIcon()" fallback="chevron-up" sizeClass="size-3" />
              }
            </button>
            <button
              type="button"
              tabindex="-1"
              [disabled]="isDisabled() || isReadonly() || isAtMin()"
              [class]="stackedDecrementClasses()"
              [attr.aria-label]="texts().number.decrement"
              (click)="stepBy(-1, $event)"
            >
              @if (decrementButtonIconTemplate(); as decTplS) {
                <ng-container *ngTemplateOutlet="decTplS" />
              } @else {
                <cyr-builtin-icon [icon]="decrementButtonIcon()" fallback="chevron-down" sizeClass="size-3" />
              }
            </button>
          </div>
        }

        @if (showButtons() && buttonLayout() === 'vertical') {
          <button
            type="button"
            tabindex="-1"
            [disabled]="isDisabled() || isReadonly() || isAtMin()"
            [class]="verticalDecrementClasses()"
            [attr.aria-label]="texts().number.decrement"
            (click)="stepBy(-1, $event)"
          >
            @if (decrementButtonIconTemplate(); as decTplV) {
              <ng-container *ngTemplateOutlet="decTplV" />
            } @else {
              <cyr-builtin-icon [icon]="decrementButtonIcon()" fallback="minus" />
            }
          </button>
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
      useExisting: forwardRef(() => CyrInputNumberComponent),
      multi: true,
    },
  ],
})
export class CyrInputNumberComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model<number | null>(null);
  readonly label = input('');
  /** Decorative field icon: a builtin icon or a CSS class. */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<FieldIconPosition>('left');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly hasIcon = computed(() => this.iconTemplate() !== undefined || (this.icon() ?? '').length > 0);
  readonly hasIconLeft = computed(() => this.hasIcon() && this.iconPos() === 'left');
  readonly hasIconRight = computed(() => this.hasIcon() && this.iconPos() === 'right');
  readonly iconClass = computed(() => resolveFieldIconClass(this.iconPos()));
  /** Elements to the right of the text: icon and clear button. */
  readonly endSlots = computed(() => Number(this.hasIconRight()) + Number(this.shouldShowClear()));
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly name = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly min = input<number | null | undefined>(undefined);
  readonly max = input<number | null | undefined>(undefined);
  readonly step = input<number | null | undefined>(1);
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
  readonly inputSize = input<number | null | undefined>(undefined);
  /** Native `pattern` attribute. Signal Forms passes its patterns as `RegExp[]`, which it validates itself. */
  readonly pattern = input<string | readonly RegExp[] | null | undefined>(undefined);
  readonly minlength = input<number | null | undefined>(undefined);
  readonly maxlength = input<number | null | undefined>(undefined);
  readonly showButtons = input(false, { transform: booleanAttribute });
  readonly format = input(true, { transform: booleanAttribute });
  readonly buttonLayout = input<InputNumberButtonLayout>('stacked');
  readonly tabindex = input<number | undefined>(undefined);
  readonly title = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaRequired = input<boolean | undefined>(undefined);
  readonly autocomplete = input<string | undefined>(undefined);
  readonly incrementButtonClass = input<string | undefined>(undefined);
  readonly decrementButtonClass = input<string | undefined>(undefined);
  readonly incrementButtonIcon = input<string | undefined>(undefined);
  readonly decrementButtonIcon = input<string | undefined>(undefined);
  readonly allowEmpty = input(true, { transform: booleanAttribute });
  readonly locale = input<string | undefined>(undefined);
  readonly localeMatcher = input<InputNumberLocaleMatcher | undefined>(undefined);
  readonly mode = input<InputNumberMode>('decimal');
  readonly currency = input<string | undefined>(undefined);
  readonly currencyDisplay = input<InputNumberCurrencyDisplay | undefined>(undefined);
  readonly unit = input<string | undefined>(undefined);
  readonly useGrouping = input(true, { transform: booleanAttribute });
  readonly minFractionDigits = input<number | undefined>(undefined);
  readonly maxFractionDigits = input<number | undefined>(undefined);
  readonly prefix = input<string | undefined>(undefined);
  readonly suffix = input<string | undefined>(undefined);
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly clearIcon = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });

  readonly onInput = output<InputNumberInputEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();
  readonly onKeyDown = output<KeyboardEvent>();
  readonly onClear = output<void>();

  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');
  readonly incrementButtonIconTemplate = contentChild<TemplateRef<void>>('incrementbuttonicon');
  readonly decrementButtonIconTemplate = contentChild<TemplateRef<void>>('decrementbuttonicon');

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly i18n = inject(CyrI18n);
  protected readonly texts = this.i18n.texts;
  /** Its own `locale`, or the one of the app. Without them, the browser's. */
  private readonly resolvedLocale = computed(() => this.locale() ?? this.i18n.locale());
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly draftText = signal('');
  private readonly generatedId = `cyr-input-number-${++inputNumberSequence}`;

  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly fieldClass = cyrFieldClass;
  readonly helpTextId = `cyr-input-number-help-${++inputNumberSequence}`;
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

  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));

  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused(), this.value() !== null),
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

  readonly resolvedStep = computed<number>(() => {
    const raw = this.step();
    if (raw === undefined || raw === null || raw <= 0) {
      return 1;
    }
    return raw;
  });

  readonly isAtMin = computed(() => {
    const minVal = this.min();
    const cur = this.value();
    if (minVal === undefined || minVal === null || cur === null) {
      return false;
    }
    return cur <= minVal;
  });

  readonly isAtMax = computed(() => {
    const maxVal = this.max();
    const cur = this.value();
    if (maxVal === undefined || maxVal === null || cur === null) {
      return false;
    }
    return cur >= maxVal;
  });

  readonly shouldShowClear = computed(
    () => this.showClear() && !this.isDisabled() && !this.isReadonly() && this.value() !== null,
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

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined) {
      return tab;
    }
    return null;
  });

  readonly titleAttr = computed<string | null>(() => {
    const t = this.title();
    if (t !== undefined && t.length > 0) {
      return t;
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

  readonly inputSizeAttr = computed<number | null>(() => {
    const sz = this.inputSize();
    if (sz !== undefined && sz !== null) {
      return sz;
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

  readonly autofocusAttr = computed<string | null>(() => {
    if (this.autofocus()) {
      return '';
    }
    return null;
  });

  readonly ariaMinAttr = computed<number | null>(() => {
    const minVal = this.min();
    if (minVal !== undefined && minVal !== null) {
      return minVal;
    }
    return null;
  });

  readonly ariaMaxAttr = computed<number | null>(() => {
    const maxVal = this.max();
    if (maxVal !== undefined && maxVal !== null) {
      return maxVal;
    }
    return null;
  });

  readonly ariaNowAttr = computed<number | null>(() => this.value());

  readonly ariaRequiredComputed = computed<boolean | null>(() => {
    const explicit = this.ariaRequired();
    if (explicit !== undefined) {
      return explicit;
    }
    if (this.isRequired()) {
      return true;
    }
    return null;
  });

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });

  readonly displayValue = computed(() => {
    const current = this.value();
    if (current === null) {
      return '';
    }
    return this.formatNumber(current);
  });

  readonly renderedText = computed(() => {
    if (this.focused()) {
      return this.draftText();
    }
    return this.displayValue();
  });

  readonly wrapperClasses = computed(() => {
    if (this.showButtons() && this.buttonLayout() === 'vertical') {
      return 'inline-flex w-full flex-col items-stretch';
    }
    return 'flex w-full items-stretch';
  });

  readonly computedInputClass = computed(() => {
    const variantKey = this.resolvedVariant();
    const sizeKey = this.labelSize();
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    let radiusAdjustment = '';
    if (this.showButtons()) {
      const layout = this.buttonLayout();
      if (layout === 'stacked') {
        radiusAdjustment = 'rounded-e-none';
      } else if (layout === 'horizontal') {
        radiusAdjustment = 'rounded-none text-center';
      } else {
        radiusAdjustment = 'rounded-none text-center';
      }
    }
    const labelExtras = resolveFieldLabelControlExtras({
      labelType: this.labelType(),
      size: sizeKey,
      hasIconLeft: this.hasIconLeft(),
      hasIconRight: false,
      endSlots: this.endSlots(),
    });
    return cn(
      cyrFieldClass,
      cyrInputVariantClass[variantKey],
      cyrInputSizeClass[sizeKey],
      radiusAdjustment,
      invalidClass,
      labelExtras,
    );
  });

  readonly stackedIncrementClasses = computed(() =>
    cn(
      'flex flex-1 cursor-pointer items-center justify-center border-b border-input px-ui-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50',
      this.incrementButtonClass(),
    ),
  );

  readonly stackedDecrementClasses = computed(() =>
    cn(
      'flex flex-1 cursor-pointer items-center justify-center px-ui-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50',
      this.decrementButtonClass(),
    ),
  );

  readonly horizontalIncrementClasses = computed(() =>
    cn(
      'inline-flex cursor-pointer items-center justify-center rounded-e-md border border-s-0 border-input bg-background shadow-field px-ui-3 text-ui text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-50',
      this.incrementButtonClass(),
    ),
  );

  readonly horizontalDecrementClasses = computed(() =>
    cn(
      'inline-flex cursor-pointer items-center justify-center rounded-s-md border border-e-0 border-input bg-background shadow-field px-ui-3 text-ui text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-50',
      this.decrementButtonClass(),
    ),
  );

  readonly verticalIncrementClasses = computed(() =>
    cn(
      'inline-flex h-7 cursor-pointer items-center justify-center rounded-t-md border border-b-0 border-input bg-background shadow-field text-ui text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-50',
      this.incrementButtonClass(),
    ),
  );

  readonly verticalDecrementClasses = computed(() =>
    cn(
      'inline-flex h-7 cursor-pointer items-center justify-center rounded-b-md border border-t-0 border-input bg-background shadow-field text-ui text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-50',
      this.decrementButtonClass(),
    ),
  );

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

  stepBy(direction: 1 | -1, event: Event): void {
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    const base = this.value();
    let start = 0;
    if (base !== null) {
      start = base;
    } else {
      const minVal = this.min();
      if (minVal !== undefined && minVal !== null && minVal > 0) {
        start = minVal;
      }
    }
    const rawNext = Number((start + direction * this.resolvedStep()).toFixed(10));
    const clamped = this.clampValue(rawNext);
    this.commitValue(clamped, event);
    if (this.focused()) {
      this.draftText.set(this.draftOf(clamped));
    }
  }

  clear(event: Event): void {
    event.preventDefault();
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    this.draftText.set('');
    this.value.set(null);
    this.onChange(null);
    this.onClear.emit();
    this.onInput.emit({ originalEvent: event, value: null, formattedValue: '' });
  }

  handleInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-input-number esperaba un HTMLInputElement.');
    }
    const raw = target.value;
    this.draftText.set(raw);

    const trimmed = raw.trim();
    if (trimmed.length === 0 || /^[-+\u2212]$/.test(trimmed)) {
      if (this.allowEmpty()) {
        this.value.set(null);
        this.onChange(null);
        this.onInput.emit({ originalEvent: event, value: null, formattedValue: raw });
        return;
      }
      const fallback = this.clampValue(0);
      this.value.set(fallback);
      this.onChange(fallback);
      this.onInput.emit({
        originalEvent: event,
        value: fallback,
        formattedValue: this.formatNumber(fallback),
      });
      return;
    }

    const parsed = this.parseTextToNumber(trimmed);
    if (parsed === null) {
      return;
    }
    const clamped = this.clampValue(parsed);
    this.value.set(clamped);
    this.onChange(clamped);
    this.onInput.emit({
      originalEvent: event,
      value: clamped,
      formattedValue: this.formatNumber(clamped),
    });
  }

  handleKeyDown(event: KeyboardEvent): void {
    this.onKeyDown.emit(event);
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.stepBy(1, event);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.stepBy(-1, event);
      return;
    }
    if (event.key === 'Home') {
      const minVal = this.min();
      if (minVal !== undefined && minVal !== null) {
        event.preventDefault();
        this.commitValue(minVal, event);
        this.draftText.set(this.draftOf(minVal));
      }
      return;
    }
    if (event.key === 'End') {
      const maxVal = this.max();
      if (maxVal !== undefined && maxVal !== null) {
        event.preventDefault();
        this.commitValue(maxVal, event);
        this.draftText.set(this.draftOf(maxVal));
      }
    }
  }

  handleFocus(event: FocusEvent): void {
    this.draftText.set(this.draftOf(this.value()));
    this.focused.set(true);
    this.writeText(event.target);
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.focused.set(false);
    this.writeText(event.target);
    this.onTouched();
    this.onBlur.emit(event);
  }

  /**
   * The text with format and the one being edited are changed at once, and not when the view renders. So the
   * browser puts the caret where the field was pressed, and a field entered with Tab stays selected: what is
   * typed replaces the number.
   */
  private writeText(field: EventTarget | null): void {
    const text = this.renderedText();
    if (!(field instanceof HTMLInputElement) || field.value === text) {
      return;
    }
    const selected = field.value.length > 0 && field.selectionStart === 0 && field.selectionEnd === field.value.length;
    field.value = text;
    if (selected && this.focused()) {
      field.select();
    }
  }

  markTouched(): void {
    this.focused.set(false);
    this.onTouched();
  }

  writeValue(value: number | null | undefined): void {
    // A form control without a value, or a model not set yet, writes undefined.
    const next = value ?? null;
    this.value.set(next);
    // The form can write back the number just read from the field: the text being typed ("1,0") stays.
    if (next !== null && this.focused() && this.parseTextToNumber(this.draftText()) === next) {
      return;
    }
    this.draftText.set(this.draftOf(next));
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private commitValue(next: number, event: Event): void {
    this.value.set(next);
    this.onChange(next);
    this.onInput.emit({
      originalEvent: event,
      value: next,
      formattedValue: this.formatNumber(next),
    });
  }

  private clampValue(candidate: number): number {
    let result = candidate;
    const minVal = this.min();
    if (minVal !== undefined && minVal !== null && result < minVal) {
      result = minVal;
    }
    const maxVal = this.max();
    if (maxVal !== undefined && maxVal !== null && result > maxVal) {
      result = maxVal;
    }
    const maxDigits = this.maxFractionDigits();
    if (maxDigits !== undefined) {
      result = Number(result.toFixed(maxDigits));
    }
    return result;
  }

  /** Decimal sign of the locale: the text being edited is written and read with it. */
  private readonly decimalSign = computed<',' | '.'>(() => {
    const parts = new Intl.NumberFormat(this.resolvedLocale()).formatToParts(1.5);
    return parts.find((part) => part.type === 'decimal')?.value === ',' ? ',' : '.';
  });

  /** The number as it is edited: without groups, prefix or suffix, and with the decimal sign of the locale. */
  private draftOf(num: number | null): string {
    if (num === null) {
      return '';
    }
    let text = String(num);
    if (text.includes('e')) {
      // 1e-7 is written with its digits, unless it is too small for them.
      const plain = new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: 20 }).format(num);
      text = Number(plain) === num ? plain : text;
    }
    return text.replace('.', this.decimalSign());
  }

  private parseTextToNumber(raw: string): number | null {
    // Some languages write the minus with its own character, and right-to-left ones add direction marks.
    let cleaned = raw.replace(/[\u200e\u200f\u061c]/g, '').replace(/\u2212/g, '-').trim();
    const pre = this.prefix()?.trim() ?? '';
    if (pre.length > 0 && cleaned.startsWith(pre)) {
      cleaned = cleaned.slice(pre.length);
    }
    const suf = this.suffix()?.trim() ?? '';
    if (suf.length > 0 && cleaned.endsWith(suf)) {
      cleaned = cleaned.slice(0, cleaned.length - suf.length);
    }
    // Scientific notation: "1e5" or "2.5E-3".
    const exponent = /\de([+-]?\d+)\D*$/i.exec(cleaned);
    if (exponent !== null) {
      cleaned = cleaned.slice(0, exponent.index + 1);
    }
    // Amounts between brackets are negative in accounting.
    const bracketed = /^[^\d()]*\([^\d()]*\d[^()]*\)/.test(cleaned);
    // A sign without a digit after it is not part of the number: the dots of "Rs." or "kr.".
    let digits = cleaned.replace(/[.,](?!\d)/g, '').replace(/[^\d.,+-]/g, '');
    if (bracketed && !digits.startsWith('-')) {
      digits = `-${digits}`;
    }
    // Read with the separators of the locale: "1.234,56" in Spanish and "1,234.56" in English.
    let decimal = this.decimalSign();
    // With both signs, the last one is the decimal sign, whatever the locale: a number copied
    // from somewhere else ("1,234.56" in a Spanish page) is read as it was written.
    if (digits.includes('.') && digits.includes(',')) {
      decimal = digits.lastIndexOf(',') > digits.lastIndexOf('.') ? ',' : '.';
    }
    const other = decimal === '.' ? ',' : '.';
    // The other sign groups the thousands; alone and not before three digits (or after a zero, "0.125"), it was
    // meant as the decimal sign.
    const lonely = !digits.includes(decimal) && digits.split(other).length === 2 && !/^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(digits);
    if (lonely) {
      digits = digits.replace(other, '.');
    } else {
      digits = digits.split(other).join('');
      // Repeated, the decimal sign groups the thousands: "1.234.567" in an English page.
      digits = digits.split(decimal).length > 2 ? digits.split(decimal).join('') : digits.replace(decimal, '.');
    }
    if (digits.length === 0) {
      return null;
    }
    const parsed = Number(exponent === null ? digits : `${digits}e${exponent[1]}`);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private formatNumber(num: number): string {
    let body = this.draftOf(num);
    if (this.format()) {
      const options: Intl.NumberFormatOptions = {
        useGrouping: this.useGrouping(),
      };
      const matcher = this.localeMatcher();
      if (matcher !== undefined) {
        options.localeMatcher = matcher;
      }
      const modeVal = this.mode();
      const curCode = this.currency();
      if (modeVal === 'currency' && curCode !== undefined && curCode.length > 0) {
        options.style = 'currency';
        options.currency = curCode;
        const disp = this.currencyDisplay();
        if (disp !== undefined) {
          options.currencyDisplay = disp;
        }
      } else if (modeVal === 'percent') {
        options.style = 'percent';
      } else if (modeVal === 'unit' && this.unit() !== undefined) {
        options.style = 'unit';
        options.unit = this.unit();
      } else {
        options.style = 'decimal';
      }
      const minFrac = this.minFractionDigits();
      if (minFrac !== undefined) {
        options.minimumFractionDigits = minFrac;
      }
      const maxFrac = this.maxFractionDigits();
      if (maxFrac !== undefined) {
        options.maximumFractionDigits = maxFrac;
      }
      let formattedNumber = num;
      if (modeVal === 'percent') {
        formattedNumber = num / 100;
      }
      body = new Intl.NumberFormat(this.resolvedLocale(), options).format(formattedNumber);
    }
    const pre = this.prefix();
    const suf = this.suffix();
    let result = body;
    if (pre !== undefined) {
      result = `${pre}${result}`;
    }
    if (suf !== undefined) {
      result = `${result}${suf}`;
    }
    return result;
  }

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }
}
