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
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import {
  type AbstractControl,
  type ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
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
import { CyrI18n, cyrFormat } from '../utils/i18n';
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
  type PasswordRequirement,
  type PasswordRequirementState,
  type PasswordRequirementsError,
  type PasswordStrength,
} from './input-password.models';

function requirementsAttribute(
  value: readonly PasswordRequirement[] | boolean | '' | null | undefined,
): readonly PasswordRequirement[] | boolean {
  if (value === '') {
    return true;
  }
  return value ?? false;
}

function meetsRequirement(requirement: PasswordRequirement, value: string): boolean {
  const test = requirement.test;
  if (test instanceof RegExp) {
    test.lastIndex = 0;
    return test.test(value);
  }
  return test(value);
}

let inputPasswordSequence = 0;

@Component({
  selector: 'cyr-input-password',
  exportAs: 'cyrInputPassword',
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
      <div class="relative flex w-full items-center">
        @if (hasIconLeft()) {
          <cyr-field-icon [class]="iconClass()" [icon]="icon()" [template]="iconTemplate()" />
        }
        <input
          #inputEl
          [id]="resolvedId()"
          [attr.name]="resolvedName()"
          [type]="fieldType()"
          [placeholder]="visiblePlaceholder()"
          [disabled]="isDisabled()"
          [readOnly]="isReadonly()"
          [required]="isRequired()"
          [attr.tabindex]="tabindexAttr()"
          [attr.autocomplete]="autocompleteAttr()"
          [attr.minlength]="minlengthAttr()"
          [attr.maxlength]="maxlengthAttr()"
          [attr.autofocus]="autofocusAttr()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-invalid]="ariaInvalidAttr()"
          [attr.aria-required]="ariaRequiredAttr()"
          [value]="value()"
          [class]="computedInputClass()"
          (input)="onInput($event)"
          (focus)="handleFocus($event)"
          (blur)="handleBlur($event)"
          (keydown.escape)="handleEscape($event)"
        />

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
              (click)="clearValue($event)"
            >
              @if (clearIconTemplate(); as clrTpl) {
                <ng-container *ngTemplateOutlet="clrTpl" />
              } @else {
                <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
              }
            </button>
          }

          @if (toggleMask()) {
            <button
              type="button"
              class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:pointer-events-none disabled:opacity-50"
              [disabled]="isDisabled()"
              [attr.aria-label]="visibilityLabel()"
              (click)="toggleVisibility()"
            >
              @if (isUnmasked()) {
                @if (hideIconTemplate(); as hideTpl) {
                  <ng-container *ngTemplateOutlet="hideTpl" />
                } @else {
                  <cyr-builtin-icon [icon]="hideIcon()" fallback="eye-off" />
                }
              } @else {
                @if (showIconTemplate(); as showTpl) {
                  <ng-container *ngTemplateOutlet="showTpl" />
                } @else {
                  <cyr-builtin-icon [icon]="showIcon()" fallback="eye" />
                }
              }
            </button>
          }
        </div>
      </div>

      @if (feedback() && meterVisible()) {
        <div
          class="rounded-md border border-border bg-popover p-ui-3 text-ui-xs text-popover-foreground shadow-sm"
          aria-live="polite"
        >
          @if (headerTemplate(); as hdrTpl) {
            <div class="mb-ui-2">
              <ng-container *ngTemplateOutlet="hdrTpl" />
            </div>
          }

          @if (contentTemplate(); as cntTpl) {
            <ng-container *ngTemplateOutlet="cntTpl" />
          } @else {
            <div class="flex flex-col gap-ui-1.5">
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div [class]="meterFillClass()"></div>
              </div>
              <span class="text-muted-foreground">{{ strengthLabel() }}</span>
            </div>
          }

          @if (footerTemplate(); as ftrTpl) {
            <div class="mt-ui-2">
              <ng-container *ngTemplateOutlet="ftrTpl" />
            </div>
          }
        </div>
      }
    </div>
    @if (requirementStates().length > 0) {
      <ul
        [id]="requirementsId"
        class="mt-ui-2 flex flex-col gap-ui-1 text-ui-xs"
        [attr.aria-label]="texts().password.requirements"
      >
        @for (requirement of requirementStates(); track requirement.id) {
          <li [class]="requirementClass(requirement.met)">
            @if (requirement.met) {
              <cyr-builtin-icon icon="check" sizeClass="size-3.5 shrink-0" />
            } @else {
              <span class="inline-flex size-3.5 shrink-0 items-center justify-center" aria-hidden="true">
                <span class="size-1.5 rounded-full bg-current"></span>
              </span>
            }
            <span>{{ requirement.label }}</span>
            <span class="sr-only">, {{ requirement.met ? texts().password.met : texts().password.unmet }}</span>
          </li>
        }
      </ul>
      <span class="sr-only" aria-live="polite">{{ requirementsAnnouncement() }}</span>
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
      useExisting: forwardRef(() => CyrInputPasswordComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => CyrInputPasswordComponent),
      multi: true,
    },
  ],
})
export class CyrInputPasswordComponent implements ControlValueAccessor, Validator, AfterViewInit {
  readonly value = model('');
  readonly mask = model(true);
  readonly toggleMask = input(true, { transform: booleanAttribute });
  readonly feedback = input(false, { transform: booleanAttribute });
  readonly promptLabel = input<string | undefined>(undefined);
  readonly weakLabel = input<string | undefined>(undefined);
  readonly mediumLabel = input<string | undefined>(undefined);
  readonly strongLabel = input<string | undefined>(undefined);
  readonly mediumRegex = input(
    '^(((?=.*[a-z])(?=.*[A-Z]))|((?=.*[a-z])(?=.*[0-9]))|((?=.*[A-Z])(?=.*[0-9])))(?=.{6,})',
  );
  readonly strongRegex = input('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.{8,})');
  /**
   * List of requirements shown below the field and checked off as they are met.
   * `true` (or the attribute without a value) uses the default requirements: minimum length
   * (`minlength`, 8 if not set), a lowercase letter, an uppercase letter and a number.
   */
  readonly requirements = input<
    readonly PasswordRequirement[] | boolean,
    readonly PasswordRequirement[] | boolean | '' | null | undefined
  >(false, { transform: requirementsAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly clearIcon = input<string | undefined>(undefined);
  readonly showIcon = input<string | undefined>(undefined);
  readonly hideIcon = input<string | undefined>(undefined);
  readonly label = input('');
  /** Decorative field icon: a builtin icon or a CSS class. */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<FieldIconPosition>('left');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly hasIcon = computed(() => this.iconTemplate() !== undefined || (this.icon() ?? '').length > 0);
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
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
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
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly autocomplete = input<string | undefined>(undefined);
  readonly minlength = input<number | null | undefined>(undefined);
  readonly maxlength = input<number | null | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly inputClass = input('');

  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();
  readonly onClear = output<void>();

  readonly headerTemplate = contentChild<TemplateRef<void>>('header');
  readonly contentTemplate = contentChild<TemplateRef<void>>('content');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly showIconTemplate = contentChild<TemplateRef<void>>('showicon');
  readonly hideIconTemplate = contentChild<TemplateRef<void>>('hideicon');
  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly texts = inject(CyrI18n).texts;
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly generatedId = `cyr-input-password-${++inputPasswordSequence}`;

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private validatorChange: () => void = () => undefined;

  readonly requirementsId = `cyr-input-password-requirements-${++inputPasswordSequence}`;

  readonly resolvedRequirements = computed<readonly PasswordRequirement[]>(() => {
    const configured = this.requirements();
    if (configured === false) {
      return [];
    }
    if (configured !== true) {
      return configured;
    }
    const t = this.texts().password;
    const min = this.minlength() ?? 8;
    return [
      { id: 'minLength', label: cyrFormat(t.minLength, min), test: (value: string) => value.length >= min },
      { id: 'lowercase', label: t.lowercase, test: /\p{Ll}/u },
      { id: 'uppercase', label: t.uppercase, test: /\p{Lu}/u },
      { id: 'number', label: t.number, test: /\d/ },
    ];
  });

  readonly requirementStates = computed<PasswordRequirementState[]>(() =>
    this.evaluateRequirements(this.value()),
  );

  readonly requirementsAnnouncement = computed(() => {
    const states = this.requirementStates();
    if (!this.focused() || this.value().length === 0) {
      return '';
    }
    const met = states.filter((state) => state.met).length;
    return cyrFormat(this.texts().password.requirementsMet, met, states.length);
  });

  constructor() {
    let first = true;
    effect(() => {
      this.resolvedRequirements();
      if (first) {
        first = false;
        return;
      }
      untracked(() => this.validatorChange());
    });
  }

  readonly fieldClass = cyrFieldClass;
  readonly helpTextId = `cyr-input-password-help-${++inputPasswordSequence}`;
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
    if (this.resolvedRequirements().length > 0) {
      ids.push(this.requirementsId);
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

  readonly visible = computed(() => !this.mask());
  readonly isUnmasked = computed(() => !this.mask());
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly isReadonly = computed(() => this.readOnly() || this.readonly());
  private readonly meterDismissed = signal(false);
  readonly meterVisible = computed(() => this.focused() && !this.meterDismissed());

  /** Escape closes the strength panel until the field gets focus again. */
  protected handleEscape(event: Event): void {
    if (this.feedback() && this.meterVisible()) {
      // Used to close the panel: a dialog that holds the field does not close too.
      event.preventDefault();
      this.dismissMeter();
    }
  }

  dismissMeter(): void {
    this.meterDismissed.set(true);
  }

  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));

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

  readonly shouldShowClear = computed(
    () => this.showClear() && !this.isDisabled() && !this.isReadonly() && this.value().length > 0,
  );

  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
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

  readonly strength = computed<PasswordStrength>(() => {
    const current = this.value();
    if (current.length === 0) {
      return 'empty';
    }
    if (new RegExp(this.strongRegex()).test(current)) {
      return 'strong';
    }
    if (new RegExp(this.mediumRegex()).test(current)) {
      return 'medium';
    }
    return 'weak';
  });

  readonly strengthLabel = computed(() => {
    const level = this.strength();
    if (level === 'strong') {
      return this.strongLabel() ?? this.texts().password.strong;
    }
    if (level === 'medium') {
      return this.mediumLabel() ?? this.texts().password.medium;
    }
    if (level === 'weak') {
      return this.weakLabel() ?? this.texts().password.weak;
    }
    return this.promptLabel() ?? this.texts().password.prompt;
  });

  readonly meterFillClass = computed(() => {
    const level = this.strength();
    if (level === 'strong') {
      return 'h-full w-full rounded-full bg-green-500 transition-all';
    }
    if (level === 'medium') {
      return 'h-full w-2/3 rounded-full bg-amber-500 transition-all';
    }
    if (level === 'weak') {
      return 'h-full w-1/3 rounded-full bg-destructive transition-all';
    }
    return 'h-full w-0 rounded-full transition-all';
  });

  readonly computedInputClass = computed(() => {
    const variantKey = this.resolvedVariant();
    const sizeKey = this.labelSize();
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    const labelExtras = resolveFieldLabelControlExtras({
      labelType: this.labelType(),
      size: sizeKey,
      hasIconLeft: this.hasIconLeft(),
      hasIconRight: false,
      endSlots: Number(this.hasIconRight()) + Number(this.toggleMask()) + Number(this.shouldShowClear()),
    });
    return cn(
      cyrFieldClass,
      cyrInputVariantClass[variantKey],
      cyrInputSizeClass[sizeKey],
      invalidClass,
      labelExtras,
      this.inputClass(),
    );
  });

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

  fieldType(): 'password' | 'text' {
    if (!this.mask()) {
      return 'text';
    }
    return 'password';
  }

  visibilityLabel(): string {
    if (!this.mask()) {
      return this.texts().password.hide;
    }
    return this.texts().password.show;
  }

  toggleVisibility(): void {
    if (this.isDisabled()) {
      return;
    }
    this.mask.set(!this.mask());
  }

  clearValue(event: MouseEvent): void {
    event.preventDefault();
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    this.value.set('');
    this.onChange('');
    this.onClear.emit();
    this.focus();
  }

  onInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-input-password esperaba un HTMLInputElement.');
    }
    this.value.set(target.value);
    this.onChange(target.value);
  }

  handleFocus(event: FocusEvent): void {
    this.meterDismissed.set(false);
    this.focused.set(true);
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.focused.set(false);
    this.onTouched();
    this.onBlur.emit(event);
  }

  markTouched(): void {
    this.focused.set(false);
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

  /** With `requirements`, a password that does not meet every requirement gives the `passwordRequirements` error. */
  validate(control: AbstractControl): ValidationErrors | null {
    const raw: unknown = control.value;
    if (typeof raw !== 'string' || raw.length === 0) {
      return null;
    }
    const unmet = this.evaluateRequirements(raw)
      .filter((state) => !state.met)
      .map((state) => state.id);
    if (unmet.length === 0) {
      return null;
    }
    const error: PasswordRequirementsError = { unmet };
    return { passwordRequirements: error };
  }

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }

  requirementClass(met: boolean): string {
    let tone = 'text-muted-foreground';
    if (met) {
      tone = 'text-green-700 dark:text-green-300';
    } else if (this.isInvalid()) {
      tone = 'text-destructive';
    }
    return cn('flex items-center gap-ui-1.5 transition-colors', tone);
  }

  private evaluateRequirements(value: string): PasswordRequirementState[] {
    return this.resolvedRequirements().map((requirement) => ({
      ...requirement,
      met: meetsRequirement(requirement, value),
    }));
  }

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }
}
