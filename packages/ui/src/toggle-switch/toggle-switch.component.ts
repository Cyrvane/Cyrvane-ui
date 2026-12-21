import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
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
  effect,
  untracked,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR, type AbstractControl, NG_VALIDATORS, type ValidationErrors, type Validator } from '@angular/forms';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId, cyrRequiredError } from '../utils/form-field';
import { cn } from '../utils/cn';
import { type InputSize } from '../utils/models';
import {
  type ToggleSwitchChangeEvent,
  type ToggleSwitchHandleTemplateContext,
} from './toggle-switch.models';

let toggleSwitchSequence = 0;

@Component({
  selector: 'cyr-toggle-switch',
  exportAs: 'cyrToggleSwitch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { class: 'inline-flex flex-col cyr-chrome' },
  template: `
    <label [class]="rootLabelClasses()" [attr.for]="resolvedId()">
      <span class="relative inline-flex shrink-0 items-center">
        <input
          #inputEl
          type="checkbox"
          role="switch"
          class="peer sr-only"
          [id]="resolvedId()"
          [attr.name]="resolvedName()"
          [checked]="isChecked()"
          [disabled]="isDisabled()"
          [required]="isRequired()"
          [attr.tabindex]="tabindexAttr()"
          [attr.aria-checked]="isChecked()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-invalid]="ariaInvalidAttr()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-required]="ariaRequiredAttr()"
          [attr.aria-readonly]="readonly() || null"
          [attr.autofocus]="autofocusAttr()"
          (change)="onInputToggle($event)"
          (blur)="markTouched()"
        />
        <span [class]="trackClass()">
          <span [class]="thumbClass()">
            @if (handleTemplate(); as hdlTpl) {
              <ng-container *ngTemplateOutlet="hdlTpl; context: handleContext()" />
            }
          </span>
        </span>
      </span>

      @if (label().length > 0) {
        <span>{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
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
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrToggleSwitchComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => CyrToggleSwitchComponent),
      multi: true,
    },
  ],
})
export class CyrToggleSwitchComponent<TValue = boolean>
  implements ControlValueAccessor, Validator, AfterViewInit
{
  readonly value = model<TValue>(false as unknown as TValue);
  readonly label = input('');
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Controlled mode: a toggle only emits onChange with the next value; value changes when the consumer passes it in. */
  readonly controlled = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  private validatorChange: () => void = () => undefined;
  private readonly requiredSync = effect(() => {
    this.required();
    untracked(() => this.validatorChange());
  });
  readonly helpTextId = nextCyrFieldId('cyr-toggle-switch-help');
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
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly tabindex = input<number | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly trueValue = input<unknown>(true);
  readonly falseValue = input<unknown>(false);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly autofocus = input(false, { transform: booleanAttribute });

  readonly onChange = output<ToggleSwitchChangeEvent<TValue>>();

  readonly handleTemplate =
    contentChild<TemplateRef<ToggleSwitchHandleTemplateContext>>('handle');

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly formDisabled = signal(false);
  private readonly generatedId = `cyr-toggle-switch-${++toggleSwitchSequence}`;

  private cvaChange: (value: TValue) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly isChecked = computed<boolean>(() => Object.is(this.value(), this.trueValue()));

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

  readonly handleContext = computed<ToggleSwitchHandleTemplateContext>(() => ({
    checked: this.isChecked(),
  }));

  readonly rootLabelClasses = computed(() => {
    let cursorClass = 'cursor-pointer';
    if (this.isDisabled()) {
      cursorClass = 'cursor-not-allowed opacity-50';
    } else if (this.readonly()) {
      cursorClass = 'cursor-default';
    }
    return cn('group inline-flex select-none items-center gap-ui-3 text-ui text-foreground', cursorClass);
  });

  readonly trackClass = computed(() => {
    const rawSize = this.controlSize();
    let trackDimensions = 'h-6 w-11';
    if (rawSize === 'small' || rawSize === 'sm') {
      trackDimensions = 'h-5 w-9';
    } else if (rawSize === 'large' || rawSize === 'lg') {
      trackDimensions = 'h-7 w-13';
    }
    const interactive = !this.isDisabled() && !this.readonly();
    let bgClass = interactive ? 'bg-input group-hover:bg-muted-foreground/40' : 'bg-input';
    if (this.isChecked()) {
      bgClass = interactive ? 'bg-primary group-hover:bg-primary/85' : 'bg-primary';
    }
    let invalidRing = '';
    if (this.isInvalid()) {
      invalidRing = 'ring-1 ring-destructive peer-focus-visible:ring-destructive/25';
    }
    return cn(
      'relative inline-flex items-center rounded-full transition-colors peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/25',
      trackDimensions,
      bgClass,
      invalidRing,
    );
  });

  readonly thumbClass = computed(() => {
    const rawSize = this.controlSize();
    const checked = this.isChecked();
    // The thumb stays 2px from the edge in both states: track width - thumb - 2px.
    let sizeAndOffset = checked ? 'size-5 translate-x-[22px]' : 'size-5 translate-x-0.5';
    if (rawSize === 'small' || rawSize === 'sm') {
      sizeAndOffset = checked ? 'size-4 translate-x-[18px]' : 'size-4 translate-x-0.5';
    } else if (rawSize === 'large' || rawSize === 'lg') {
      sizeAndOffset = checked ? 'size-6 translate-x-[26px]' : 'size-6 translate-x-0.5';
    }
    return cn(
      'inline-flex items-center justify-center rounded-full bg-background shadow-sm ring-1 ring-black/5 transition-transform',
      sizeAndOffset,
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

  toggle(): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const next = this.nextValue();
    if (this.controlled()) {
      this.onChange.emit({ originalEvent: new Event('change'), checked: next });
      return;
    }
    this.value.set(next);
    this.cvaChange(next);
    this.onChange.emit({ originalEvent: new Event('change'), checked: next });
  }

  onInputToggle(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    if (this.isDisabled() || this.readonly()) {
      target.checked = this.isChecked();
      return;
    }
    const next = this.nextValue();
    if (this.controlled()) {
      // The browser has already flipped the input: it follows the value again once the view has rendered.
      afterNextRender(() => (target.checked = this.isChecked()), { injector: this.injector });
      this.onChange.emit({ originalEvent: event, checked: next });
      return;
    }
    this.value.set(next);
    this.cvaChange(next);
    this.onChange.emit({ originalEvent: event, checked: next });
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
    return cyrRequiredError(this.required(), !Object.is(value, this.trueValue()));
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

  private nextValue(): TValue {
    if (this.isChecked()) {
      return this.falseValue() as TValue;
    }
    return this.trueValue() as TValue;
  }
}
