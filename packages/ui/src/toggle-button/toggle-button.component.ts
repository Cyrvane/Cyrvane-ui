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
  effect,
  untracked,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR, type AbstractControl, NG_VALIDATORS, type ValidationErrors, type Validator } from '@angular/forms';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds, nextCyrFieldId, cyrRequiredError } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { type InputSize } from '../utils/models';
import {
  type ToggleButtonChangeEvent,
  type ToggleButtonContentTemplateContext,
  type ToggleButtonIconPosition,
  type ToggleButtonIconTemplateContext,
} from './toggle-button.models';

@Component({
  selector: 'cyr-toggle-button',
  exportAs: 'cyrToggleButton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: {
    class: 'cyr-chrome flex-col',
    '[class.inline-flex]': '!resolvedFluid()',
    '[class.items-start]': '!resolvedFluid()',
    '[class.flex]': 'resolvedFluid()',
    '[class.w-full]': 'resolvedFluid()',
  },
  template: `
    <button
      data-cyr-ripple="button"
      #buttonEl
      type="button"
      [attr.id]="inputIdAttr()"
      [attr.name]="nameAttr()"
      [attr.tabindex]="tabindexAttr()"
      [attr.aria-pressed]="value()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-invalid]="ariaInvalidAttr()"
      [attr.aria-describedby]="resolvedAriaDescribedBy()"
      [attr.aria-required]="ariaRequiredAttr()"
      [attr.autofocus]="autofocusAttr()"
      [disabled]="isDisabled()"
      [class]="classes()"
      (click)="handleClick($event)"
      (blur)="markTouched()"
    >
      @if (contentTemplate(); as cntTpl) {
        <ng-container *ngTemplateOutlet="cntTpl; context: contentContext()" />
      } @else {
        @if (iconPos() === 'left') {
          @if (iconTemplate(); as icnTpl) {
            <ng-container *ngTemplateOutlet="icnTpl; context: iconContext()" />
          } @else if (activeIcon(); as icn) {
            <cyr-builtin-icon [icon]="icn" />
          }
        }

        @if (activeStateLabel(); as stateText) {
          <span>{{ stateText }}</span>
        } @else {
          <ng-content />
        }

        @if (iconPos() === 'right') {
          @if (iconTemplate(); as icnTplRight) {
            <ng-container *ngTemplateOutlet="icnTplRight; context: iconContext()" />
          } @else if (activeIcon(); as icnRight) {
            <cyr-builtin-icon [icon]="icnRight" />
          }
        }
      }
    </button>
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
      useExisting: forwardRef(() => CyrToggleButtonComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => CyrToggleButtonComponent),
      multi: true,
    },
  ],
})
export class CyrToggleButtonComponent implements ControlValueAccessor, Validator, AfterViewInit {
  readonly value = model(false);
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  private validatorChange: () => void = () => undefined;
  private readonly requiredSync = effect(() => {
    this.required();
    untracked(() => this.validatorChange());
  });
  readonly helpTextId = nextCyrFieldId('cyr-toggle-button-help');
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
  readonly onLabel = input<string | undefined>(undefined);
  readonly offLabel = input<string | undefined>(undefined);
  readonly onIcon = input<string | undefined>(undefined);
  readonly offIcon = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly tabindex = input<number | undefined>(undefined);
  readonly iconPos = input<ToggleButtonIconPosition>('left');
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly allowEmpty = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });

  readonly onChange = output<ToggleButtonChangeEvent>();

  readonly iconTemplate = contentChild<TemplateRef<ToggleButtonIconTemplateContext>>('icon');
  readonly contentTemplate =
    contentChild<TemplateRef<ToggleButtonContentTemplateContext>>('content');

  private readonly buttonElement = viewChild<ElementRef<HTMLButtonElement>>('buttonEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);

  private cvaChange: (value: boolean) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly resolvedFluid = computed(() => {
    const fl = this.fluid();
    if (fl !== undefined) {
      return fl;
    }
    return false;
  });

  readonly resolvedAllowEmpty = computed(() => {
    const allow = this.allowEmpty();
    if (allow !== undefined) {
      return allow;
    }
    return true;
  });

  readonly inputIdAttr = computed<string | null>(() => {
    const raw = this.inputId();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
  });

  readonly nameAttr = computed<string | null>(() => {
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

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });

  readonly autofocusAttr = computed<string | null>(() => {
    if (this.autofocus()) {
      return '';
    }
    return null;
  });

  readonly activeStateLabel = computed<string | undefined>(() => {
    if (this.value()) {
      return this.onLabel();
    }
    return this.offLabel();
  });

  readonly activeIcon = computed<string | undefined>(() => {
    if (this.value()) {
      return this.onIcon();
    }
    return this.offIcon();
  });

  readonly iconContext = computed<ToggleButtonIconTemplateContext>(() => ({
    $implicit: this.value(),
    class: 'size-4 shrink-0',
  }));

  readonly contentContext = computed<ToggleButtonContentTemplateContext>(() => ({
    $implicit: this.value(),
  }));

  readonly classes = computed(() => {
    const rawSize = this.controlSize();
    let sizeClass = 'h-ui-control-md px-ui-4 text-ui';
    if (rawSize === 'small' || rawSize === 'sm') {
      sizeClass = 'h-ui-control-sm px-ui-3 text-ui-xs';
    } else if (rawSize === 'large' || rawSize === 'lg') {
      sizeClass = 'h-ui-control-lg px-ui-6 text-ui';
    }
    let stateClass = 'border-border bg-background text-foreground hover:bg-accent active:bg-foreground/10';
    if (this.value()) {
      stateClass = 'border-primary bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80';
    }
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = 'border-destructive focus-visible:ring-destructive';
    }
    let fluidClass = '';
    if (this.resolvedFluid()) {
      fluidClass = 'w-full';
    }
    return cn(
      'cursor-pointer inline-flex items-center justify-center gap-ui-2 rounded-md border font-ui shadow-field transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
      sizeClass,
      stateClass,
      invalidClass,
      fluidClass,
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
    const ref = this.buttonElement();
    if (ref === undefined) {
      return;
    }
    ref.nativeElement.focus();
  }

  toggle(): void {
    this.handleClick(new MouseEvent('click'));
  }

  handleClick(event: MouseEvent): void {
    if (this.isDisabled()) {
      return;
    }
    if (this.value() && !this.resolvedAllowEmpty()) {
      return;
    }
    const next = !this.value();
    this.value.set(next);
    this.cvaChange(next);
    this.onChange.emit({ originalEvent: event, checked: next });
  }

  markTouched(): void {
    this.cvaTouched();
  }

  writeValue(value: boolean | null): void {
    if (value === null) {
      this.value.set(false);
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.cvaChange = fn;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    return cyrRequiredError(this.required(), value !== true);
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
}
