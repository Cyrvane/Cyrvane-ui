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
  numberAttribute,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { type RatingIconTemplateContext, type RatingOrientation, type RatingRateEvent } from './rating.models';

/** Counter for the ids of each instance, unique within the page. */
let nextId = 0;

@Component({
  selector: 'cyr-rating',
  exportAs: 'cyrRating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: { class: 'inline-flex flex-col gap-ui-2 cyr-chrome' },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    <div
      [class]="groupClass()"
      role="radiogroup"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="resolvedAriaLabelledBy()"
      [attr.aria-describedby]="resolvedAriaDescribedBy()"
      [attr.aria-invalid]="ariaInvalid()"
      [attr.aria-required]="ariaRequiredAttr()"
      [attr.aria-readonly]="readonly() || null"
      (focusout)="handleFocusOut($event)"
    >
      @for (star of starsList(); track star) {
        <label [class]="starClass(star)">
          <input
            #radio
            class="sr-only"
            type="radio"
            [name]="groupName()"
            [value]="star"
            [checked]="value() === star"
            [disabled]="isDisabled()"
            [required]="isRequired()"
            [attr.aria-label]="starLabel(star)"
            (change)="select(star, $event)"
            (focus)="onFocus.emit($event)"
            (keydown)="onKeyDown($event, star)"
          />
          <span [class]="iconBoxClass(star)" aria-hidden="true">
            @if (isActive(star) && onIconTemplate(); as onTpl) {
              <ng-container *ngTemplateOutlet="onTpl; context: iconContext(star, true)" />
            } @else if (!isActive(star) && offIconTemplate(); as offTpl) {
              <ng-container *ngTemplateOutlet="offTpl; context: iconContext(star, false)" />
            } @else if (isActive(star)) {
              <cyr-builtin-icon [icon]="onIcon()" fallback="star" filled sizeClass="size-5 shrink-0" />
            } @else {
              <cyr-builtin-icon [icon]="offIcon()" fallback="star-off" sizeClass="size-5 shrink-0" />
            }
          </span>
        </label>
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
      useExisting: forwardRef(() => CyrRatingComponent),
      multi: true,
    },
  ],
})
export class CyrRatingComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model<number | null>(null);
  readonly stars = input(5, { transform: numberAttribute });
  readonly allowHalf = input(false, { transform: booleanAttribute });
  readonly orientation = input<RatingOrientation>('horizontal');
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly name = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly iconOnClass = input<string | undefined>(undefined);
  readonly iconOffClass = input<string | undefined>(undefined);
  readonly onIcon = input<string | undefined>(undefined);
  readonly offIcon = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });

  readonly onRate = output<RatingRateEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly onIconTemplate = contentChild<TemplateRef<RatingIconTemplateContext>>('onicon');
  readonly offIconTemplate = contentChild<TemplateRef<RatingIconTemplateContext>>('officon');

  private readonly texts = inject(CyrI18n).texts;
  private readonly radios = viewChildren<ElementRef<HTMLInputElement>>('radio');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);
  private readonly generatedName = `cyr-rating-${nextId++}`;
  private cvaChange: (value: number | null) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly labelId = nextCyrFieldId('cyr-rating-label');
  readonly helpTextId = nextCyrFieldId('cyr-rating-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  readonly labelClass = computed(() =>
    resolveFieldLabelClass({
      labelType: 'static',
      floated: true,
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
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
  readonly starsList = computed(() => {
    const count = this.stars();
    const values: number[] = [];
    let step = 1;
    if (this.allowHalf()) {
      step = 0.5;
    }
    for (let current = step; current <= count; current += step) {
      values.push(current);
    }
    return values;
  });
  readonly groupName = computed(() => {
    const name = this.name();
    if (name !== undefined && name.length > 0) {
      return name;
    }
    return this.generatedName;
  });

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.autofocus()) {
      return;
    }
    const first = this.radios()[0];
    if (first !== undefined) {
      first.nativeElement.focus();
    }
  }

  isActive(star: number): boolean {
    const current = this.value();
    if (current === null) {
      return false;
    }
    return star <= current;
  }

  groupClass(): string {
    let gap = 'gap-ui-1';
    if (this.allowHalf()) {
      gap = 'gap-0';
    }
    let direction = '';
    if (this.orientation() === 'vertical') {
      direction = 'flex-col';
    }
    return cn('inline-flex', gap, direction);
  }

  starClass(star: number): string {
    let iconClass = this.iconOffClass();
    if (this.isActive(star)) {
      iconClass = this.iconOnClass();
    }
    let cursor = 'cursor-pointer';
    if (this.isDisabled()) {
      cursor = 'cursor-not-allowed opacity-50';
    } else if (this.readonly()) {
      cursor = 'cursor-default';
    }
    // In half mode, each star is two halves: separate only after the right half.
    let spacing = '';
    if (this.allowHalf() && Number.isInteger(star) && star < this.stars()) {
      spacing = this.orientation() === 'vertical' ? 'mb-ui-1' : 'me-ui-1';
    }
    return cn(
      'inline-flex rounded-sm text-amber-600 outline-none dark:text-amber-400 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/25',
      cursor,
      spacing,
      iconClass,
    );
  }

  /** In half mode, clips the star to its left half (x.5) or right half (whole). */
  iconBoxClass(star: number): string {
    if (!this.allowHalf()) {
      return 'inline-flex';
    }
    if (Number.isInteger(star)) {
      return 'inline-flex w-2.5 justify-end overflow-hidden';
    }
    return 'inline-flex w-2.5 justify-start overflow-hidden';
  }

  starLabel(star: number): string {
    const texts = this.texts().rating;
    if (star === 1) {
      return cyrFormat(texts.star, star);
    }
    return cyrFormat(texts.stars, star);
  }

  handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    const host = event.currentTarget;
    if (host instanceof HTMLElement && next instanceof Node && host.contains(next)) {
      return;
    }
    this.cvaTouched();
    this.onBlur.emit(event);
  }

  iconContext(star: number, active: boolean): RatingIconTemplateContext {
    let current = 0;
    const selected = this.value();
    if (selected !== null) {
      current = selected;
    }
    return { value: current, index: star, active };
  }

  ariaInvalid(): boolean | null {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  }

  select(star: number, event: Event): void {
    if (this.isDisabled() || this.readonly()) {
      // The native radio already changed: the state is restored from the value.
      const target = event.target;
      if (target instanceof HTMLInputElement) {
        target.checked = this.value() === star;
      }
      return;
    }
    this.commit(star, event);
  }

  onKeyDown(event: KeyboardEvent, star: number): void {
    const list = this.starsList();
    const index = list.indexOf(star);
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.focusAt(index + 1, event);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.focusAt(index - 1, event);
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      if (!this.readonly()) {
        this.commit(star, event);
      }
    }
  }

  writeValue(value: number | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private commit(star: number, event: Event): void {
    this.value.set(star);
    this.cvaChange(star);
    this.cvaTouched();
    this.onRate.emit({ originalEvent: event, value: star });
  }

  private focusAt(index: number, event: Event): void {
    const list = this.starsList();
    let next = index;
    if (next < 0) {
      next = list.length - 1;
    }
    if (next >= list.length) {
      next = 0;
    }
    const star = list[next];
    const radio = this.radios()[next];
    if (star === undefined || radio === undefined) {
      return;
    }
    radio.nativeElement.focus();
    if (!this.readonly() && !this.isDisabled()) {
      this.commit(star, event);
    }
  }
}
