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
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { cyrFieldDisabledClass, cyrHelpTextClass, cyrInvalidTextClass, cyrInputInvalidClass, cyrInputVariantClass } from '../utils/classes';
import { resolveFieldLabelClass } from '../utils/field-label';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type InputSize, type InputVariant } from '../utils/models';
import {
  type InputOtpChangeEvent,
  type InputOtpInputTemplateContext,
  type InputOtpSeparatorTemplateContext,
} from './input-otp.models';

/** Character shown in each filled position when `mask` is active. */
const MASK_CHAR = '\u2022';
const MODIFIER_KEYS = new Set(['Control', 'Meta', 'Shift', 'Alt', 'AltGraph']);

@Component({
  selector: 'cyr-input-otp',
  exportAs: 'cyrInputOtp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { class: 'inline-block cyr-chrome' },
  template: `
    <div class="flex w-full flex-col gap-ui-2">
      @if (label().length > 0) {
        <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
      }
      <div
        class="flex items-center gap-ui-2"
        role="group"
        [attr.aria-label]="ariaLabelAttr()"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        (pointerdown)="clearSelection()"
      >
        @for (index of slots(); track index) {
          @if (inputTemplate(); as customInputTpl) {
            <ng-container
              *ngTemplateOutlet="customInputTpl; context: slotContext(index)"
            />
          } @else {
            <input
              #slot
              type="text"
              [attr.name]="slotNameAttr(index)"
              [attr.inputmode]="slotInputMode()"
              [attr.autocomplete]="slotAutocomplete(index)"
              autocapitalize="off"
              autocorrect="off"
              spellcheck="false"
              [attr.maxlength]="slotMaxLength(index)"
              [readOnly]="readonly()"
              [required]="isRequired()"
              [disabled]="isDisabled()"
              [attr.tabindex]="tabindexAttr()"
              [attr.aria-invalid]="ariaInvalidAttr()"
              [attr.aria-describedby]="resolvedAriaDescribedBy()"
              [attr.aria-required]="ariaRequiredAttr()"
              [attr.aria-label]="cyrFormat(texts().otp.character, index + 1)"
              [attr.data-selected]="selectedAttr()"
              [value]="displayChar(index)"
              [class]="slotClasses()"
              (input)="onSlot($event, index)"
              (keydown)="onKeyDown($event, index)"
              (focus)="handleFocus($event)"
              (blur)="handleBlur($event)"
              (paste)="onPaste($event, index)"
              (copy)="onCopy($event)"
              (cut)="onCut($event)"
            />
          }
          @if (hasSeparatorAfter(index)) {
            <span aria-hidden="true" class="inline-flex shrink-0 items-center justify-center text-muted-foreground">
              @if (separatorTemplate(); as separatorTpl) {
                <ng-container *ngTemplateOutlet="separatorTpl; context: { $implicit: index }" />
              } @else {
                {{ separator() }}
              }
            </span>
          }
        }
      </div>
      <span class="sr-only" aria-live="polite">{{ selectionAnnouncement() }}</span>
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
      useExisting: forwardRef(() => CyrInputOtpComponent),
      multi: true,
    },
  ],
})
export class CyrInputOtpComponent implements ControlValueAccessor, AfterViewInit {
  readonly value = model('');
  readonly label = input('');
  readonly length = input(6, { transform: numberAttribute });
  readonly mask = input(false, { transform: booleanAttribute });
  /** Number of boxes between separators; with 0 no separators are shown. */
  readonly separatorInterval = input(0, { transform: numberAttribute });
  /** Separator text; the `#separator` template replaces it. */
  readonly separator = input('-');
  readonly integerOnly = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly helpTextId = nextCyrFieldId('cyr-input-otp-help');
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
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly tabindex = input<number | null | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly ariaDescribedBy = input<string | undefined>(undefined);

  readonly onChange = output<InputOtpChangeEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly inputTemplate = contentChild<TemplateRef<InputOtpInputTemplateContext>>('input');
  readonly separatorTemplate = contentChild<TemplateRef<InputOtpSeparatorTemplateContext>>('separator');

  private readonly platformId = inject(PLATFORM_ID);
  protected readonly texts = inject(CyrI18n).texts;
  protected readonly cyrFormat = cyrFormat;
  private readonly formDisabled = signal(false);
  private readonly slotsRef = viewChildren<ElementRef<HTMLInputElement>>('slot');
  /** Ctrl/Cmd + A selects all boxes to delete, copy or replace them. */
  readonly allSelected = signal(false);
  readonly selectedAttr = computed<'' | null>(() => (this.allSelected() ? '' : null));
  readonly selectionAnnouncement = computed(() => (this.allSelected() ? this.texts().otp.allSelected : ''));

  private cvaChange: (value: string) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly labelId = nextCyrFieldId('cyr-input-otp-label');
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
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly slots = computed(() => {
    const count = this.length();
    if (count < 1) {
      throw new Error('cyr-input-otp length debe ser mayor a 0.');
    }
    return Array.from({ length: count }, (_, idx) => idx);
  });

  readonly slotInputMode = computed<'numeric' | 'text'>(() => {
    if (this.integerOnly()) {
      return 'numeric';
    }
    return 'text';
  });

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined && tab !== null) {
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

  readonly ariaLabelAttr = computed<string | null>(() => {
    const explicit = this.ariaLabel();
    if (explicit !== undefined) {
      return explicit;
    }
    return null;
  });

  readonly slotClasses = computed(() => {
    const variantKey = this.resolvedVariant();
    const rawSize = this.controlSize();
    let dimensionClass = 'h-ui-control-lg w-ui-control-md text-ui';
    if (rawSize === 'small' || rawSize === 'sm') {
      dimensionClass = 'h-ui-control-sm w-8 text-ui-xs';
    } else if (rawSize === 'large' || rawSize === 'lg') {
      dimensionClass = 'h-12 w-11 text-base';
    }
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    let selectedClass = '';
    if (this.allSelected()) {
      selectedClass = 'border-primary bg-primary/15';
    }
    return cn(
      'rounded-md border text-center outline-none transition-colors selection:bg-transparent focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25',
      cyrFieldDisabledClass,
      cyrInputVariantClass[variantKey],
      dimensionClass,
      invalidClass,
      selectedClass,
    );
  });

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autofocus()) {
      this.focusSlot(0);
    }
  }

  slotNameAttr(index: number): string | null {
    const baseName = this.name();
    if (baseName === undefined || baseName.length === 0) {
      return null;
    }
    return `${baseName}-${index}`;
  }

  /** The first box takes the whole code when the browser fills it in from a message. */
  slotMaxLength(index: number): number {
    return index === 0 && !this.mask() ? Math.max(1, this.length()) : 1;
  }

  slotAutocomplete(index: number): string {
    if (index === 0 && !this.mask()) {
      return 'one-time-code';
    }
    return 'off';
  }

  hasSeparatorAfter(index: number): boolean {
    const interval = this.separatorInterval();
    if (!Number.isFinite(interval) || interval < 1) {
      return false;
    }
    return (index + 1) % interval === 0 && index < this.length() - 1;
  }

  slotContext(index: number): InputOtpInputTemplateContext {
    return {
      $implicit: this.displayChar(index),
      index,
      selected: this.allSelected(),
      events: {
        input: (event: Event) => {
          this.onSlot(event, index);
        },
        keydown: (event: KeyboardEvent) => {
          this.onKeyDown(event, index);
        },
        focus: (event: FocusEvent) => {
          this.handleFocus(event);
        },
        blur: (event: FocusEvent) => {
          this.handleBlur(event);
        },
        paste: (event: ClipboardEvent) => {
          this.onPaste(event, index);
        },
        copy: (event: ClipboardEvent) => {
          this.onCopy(event);
        },
        cut: (event: ClipboardEvent) => {
          this.onCut(event);
        },
      },
    };
  }

  charAt(index: number): string {
    const char = this.value()[index];
    if (char === undefined || char === ' ') {
      return '';
    }
    return char;
  }

  /** What the box shows: with `mask`, a dot instead of the character. */
  displayChar(index: number): string {
    const char = this.charAt(index);
    if (char.length > 0 && this.mask()) {
      return MASK_CHAR;
    }
    return char;
  }

  clearSelection(): void {
    this.allSelected.set(false);
  }

  onSlot(event: Event, index: number): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-input-otp esperaba un HTMLInputElement.');
    }
    const typed = target.value.replace(MASK_CHAR, '');
    // Several characters at once that were not typed: the browser filled in the code of a message.
    if (typed.length > 1 && (event as InputEvent).inputType !== 'insertText') {
      this.fillFrom(typed, index, event);
      return;
    }
    const rawChar = typed.slice(-1);
    if (!this.accepts(rawChar)) {
      target.value = this.displayChar(index);
      return;
    }
    if (this.allSelected()) {
      this.replaceAll(rawChar, event);
      target.value = this.displayChar(index);
      return;
    }
    this.setCharAt(index, rawChar, event);
    target.value = this.displayChar(index);
    if (rawChar.length > 0) {
      this.focusSlot(index + 1);
    }
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    const key = event.key;
    const command = (event.ctrlKey || event.metaKey) && !event.altKey;
    const lowerKey = key.toLowerCase();
    if (command && lowerKey === 'a') {
      event.preventDefault();
      this.selectAll(event);
      return;
    }
    if (this.allSelected()) {
      if (MODIFIER_KEYS.has(key)) {
        return;
      }
      if (command && (lowerKey === 'c' || lowerKey === 'x')) {
        // The native copy and cut events complete the action with the whole code.
        if (this.mask()) {
          event.preventDefault();
        }
        return;
      }
      if (command && lowerKey === 'v') {
        return;
      }
      if (key === 'Backspace' || key === 'Delete') {
        event.preventDefault();
        if (this.isEditable()) {
          this.clearAll(event);
        }
        return;
      }
      if (key.length === 1 && !command) {
        event.preventDefault();
        if (this.isEditable() && this.accepts(key)) {
          this.replaceAll(key, event);
        }
        return;
      }
      this.allSelected.set(false);
    }
    if (key === 'Home') {
      event.preventDefault();
      this.focusSlot(0);
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this.focusSlot(this.length() - 1);
      return;
    }
    if (key === 'Delete') {
      event.preventDefault();
      if (this.isEditable() && this.charAt(index).length > 0) {
        this.setCharAt(index, '', event);
      }
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.focusSlot(index + 1);
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.focusSlot(index - 1);
      return;
    }
    if (event.key === 'Backspace') {
      if (!this.isEditable()) {
        return;
      }
      event.preventDefault();
      if (this.charAt(index).length > 0) {
        this.setCharAt(index, '', event);
        return;
      }
      if (index > 0) {
        this.setCharAt(index - 1, '', event);
        this.focusSlot(index - 1);
      }
    }
  }

  onPaste(event: ClipboardEvent, startIndex: number): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const clipboard = event.clipboardData;
    if (clipboard === null) {
      return;
    }
    const pastedText = clipboard.getData('text');
    if (pastedText.length === 0) {
      return;
    }
    event.preventDefault();
    this.fillFrom(pastedText, startIndex, event);
  }

  /** Writes a text over the boxes, from one of them on. */
  private fillFrom(text: string, startIndex: number, event: Event): void {
    let sanitized = text.replace(/\s+/g, '');
    if (this.integerOnly()) {
      sanitized = sanitized.replace(/\D+/g, '');
    }
    if (sanitized.length === 0) {
      return;
    }
    const total = this.length();
    const replacing = this.allSelected();
    this.allSelected.set(false);
    let buffer = this.toSlotArray();
    let cursor = startIndex;
    if (replacing) {
      buffer = buffer.map(() => '');
      cursor = 0;
    }
    for (const ch of sanitized) {
      if (cursor >= total) {
        break;
      }
      buffer[cursor] = ch;
      cursor += 1;
    }
    this.commit(this.compactBuffer(buffer), event);
    this.focusSlot(Math.min(cursor, total - 1));
  }

  /** Copies the whole code when all boxes are selected; with `mask` nothing is copied. */
  onCopy(event: ClipboardEvent): void {
    if (this.mask()) {
      event.preventDefault();
      return;
    }
    if (!this.allSelected() || event.clipboardData === null) {
      return;
    }
    event.preventDefault();
    event.clipboardData.setData('text/plain', this.plainValue());
  }

  onCut(event: ClipboardEvent): void {
    if (this.mask()) {
      event.preventDefault();
      return;
    }
    if (!this.allSelected() || event.clipboardData === null) {
      return;
    }
    event.preventDefault();
    event.clipboardData.setData('text/plain', this.plainValue());
    if (this.isEditable()) {
      this.clearAll(event);
    }
  }

  handleFocus(event: FocusEvent): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      // With the content selected, typing replaces the box's character.
      target.select();
    }
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.allSelected.set(false);
    this.cvaTouched();
    this.onBlur.emit(event);
  }

  markTouched(): void {
    this.cvaTouched();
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
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private isEditable(): boolean {
    return !this.isDisabled() && !this.readonly();
  }

  private accepts(ch: string): boolean {
    if (ch.length === 0) {
      return true;
    }
    if (/\s/.test(ch)) {
      return false;
    }
    return !this.integerOnly() || /^\d$/.test(ch);
  }

  private plainValue(): string {
    return this.value().replace(/ /g, '');
  }

  private commit(next: string, event: Event): void {
    this.value.set(next);
    this.syncSlots();
    this.cvaChange(next);
    this.onChange.emit({ originalEvent: event, value: next });
  }

  /**
   * Writes each box's value to the DOM. The [value] binding is not enough when the user
   * types and the code returns to the same value before the next change detection cycle.
   */
  private syncSlots(): void {
    this.slotsRef().forEach((slot, index) => {
      const shown = this.displayChar(index);
      if (slot.nativeElement.value !== shown) {
        slot.nativeElement.value = shown;
      }
    });
  }

  private clearAll(event: Event): void {
    this.allSelected.set(false);
    this.commit('', event);
    this.focusSlot(0);
  }

  private replaceAll(ch: string, event: Event): void {
    this.allSelected.set(false);
    this.commit(ch, event);
    this.focusSlot(ch.length > 0 ? 1 : 0);
  }

  /**
   * Marks all boxes as selected. Focus moves to the first box with content
   * and its text is selected, so Ctrl/Cmd + C and X fire the native copy and cut events.
   */
  private selectAll(event: KeyboardEvent): void {
    if (this.value().trim().length === 0) {
      this.allSelected.set(false);
      return;
    }
    const firstFilled = this.toSlotArray().findIndex((ch) => ch.length > 0);
    const slot = this.slotsRef()[firstFilled]?.nativeElement;
    if (slot !== undefined && slot.ownerDocument.activeElement !== slot) {
      slot.focus();
    }
    const focused = slot ?? event.target;
    if (focused instanceof HTMLInputElement) {
      focused.select();
    }
    // After moving focus: the previous box's blur clears the selection.
    this.allSelected.set(true);
  }

  private setCharAt(index: number, ch: string, event: Event): void {
    const buffer = this.toSlotArray();
    buffer[index] = ch;
    this.commit(this.compactBuffer(buffer), event);
  }

  private toSlotArray(): string[] {
    const total = this.length();
    const current = this.value();
    const arr: string[] = [];
    for (let i = 0; i < total; i += 1) {
      const ch = current[i];
      if (ch === undefined || ch === ' ') {
        arr.push('');
      } else {
        arr.push(ch);
      }
    }
    return arr;
  }

  private compactBuffer(buffer: readonly string[]): string {
    let lastFilled = -1;
    for (let i = 0; i < buffer.length; i += 1) {
      const entry = buffer[i];
      if (entry !== undefined && entry.length > 0) {
        lastFilled = i;
      }
    }
    if (lastFilled === -1) {
      return '';
    }
    let out = '';
    for (let i = 0; i <= lastFilled; i += 1) {
      const entry = buffer[i];
      if (entry === undefined || entry.length === 0) {
        out += ' ';
      } else {
        out += entry;
      }
    }
    return out;
  }

  private focusSlot(index: number): void {
    const slotsList = this.slotsRef();
    if (index < 0 || index >= slotsList.length) {
      return;
    }
    const target = slotsList[index];
    if (target !== undefined) {
      target.nativeElement.focus();
    }
  }

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }
}
