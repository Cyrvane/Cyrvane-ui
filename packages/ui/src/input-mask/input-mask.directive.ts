import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Directive,
  ElementRef,
  PLATFORM_ID,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  type AbstractControl,
  NG_VALIDATORS,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { CYR_FIELD_PLACEHOLDER, type CyrFieldPlaceholderSource } from '../utils/form-field';
import { type InputMaskCompleteEvent, type InputMaskToken } from './input-mask.models';

/**
 * Applies a format mask to an input: `9` is a digit, `a` a letter, `*` a letter or
 * a digit, and any other character is a literal. Whatever follows `?` is optional.
 *
 * Works on a native `<input>` or on a field that contains one (cyr-input-text), so
 * the field keeps its label, icons, sizes and states. The field's value is the text with
 * the literals; `unmaskedValue` gives only the typed characters.
 */
@Directive({
  selector: '[cyrInputMask]',
  exportAs: 'cyrInputMask',
  host: {
    '(keydown)': 'handleKeyDown($event)',
    '(input)': 'handleInput($event)',
    '(paste)': 'handlePaste($event)',
    '(focusin)': 'handleFocus($event)',
    '(focusout)': 'handleBlur($event)',
    '(click)': 'handleClick($event)',
  },
  providers: [
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CyrInputMaskDirective), multi: true },
    { provide: CYR_FIELD_PLACEHOLDER, useExisting: forwardRef(() => CyrInputMaskDirective) },
  ],
})
export class CyrInputMaskDirective implements AfterViewInit, Validator, CyrFieldPlaceholderSource {
  /** Mask: `9` digit, `a` letter, `*` letter or digit, `?` start of the optional part. */
  readonly cyrInputMask = input<string | null | undefined>(undefined);
  /** Character shown in empty positions. */
  readonly slotChar = input('_');
  /**
   * Shows the mask also when not focused: with an empty field it replaces the placeholder, and
   * with an incomplete value the empty positions are kept.
   */
  readonly showMask = input(false, { transform: booleanAttribute });
  /** Requires a complete value: on leaving the field, clears it if it is incomplete. */
  readonly autoClear = input(false, { transform: booleanAttribute });
  /** On delete, leaves the slot empty instead of shifting the following characters. */
  readonly keepCharPositions = input(false, { transform: booleanAttribute });
  /** Regular expression of the characters accepted by `a`. */
  readonly characterPattern = input('[A-Za-z]');

  readonly onComplete = output<InputMaskCompleteEvent>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly slots = signal<readonly string[]>([]);
  private dispatching = false;
  /** Last value the field received, so it is not marked as dirty if it does not change. */
  private committedValue = '';
  private focused = false;
  private onValidatorChange: () => void = () => undefined;

  readonly tokens = computed(() => parseMask(this.cyrInputMask()));
  private readonly editable = computed(() => this.tokens().filter((token) => token.kind !== 'literal'));

  /** Typed characters, without literals or empty positions. */
  readonly unmaskedValue = computed(() => this.slots().filter((char) => char.length > 0).join(''));
  /** All required positions are filled. */
  readonly complete = computed(() => this.isComplete(this.slots()));
  /** With `showMask`, the empty template the field shows as placeholder. */
  readonly fieldPlaceholder = computed<string | null>(() => {
    if (!this.showMask() || this.tokens().length === 0) {
      return null;
    }
    return this.render(this.emptySlots(), false);
  });

  constructor() {
    // If the mask changes, the validator runs again.
    effect(() => {
      this.tokens();
      untracked(() => this.onValidatorChange());
    });
    // On a native input, the directive writes the placeholder itself.
    effect(() => {
      const text = this.fieldPlaceholder();
      const element = this.host.nativeElement;
      if (text !== null && element instanceof HTMLInputElement) {
        element.placeholder = text;
      }
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const field = this.field();
    if (field === null || field.value.length === 0) {
      return;
    }
    // Initial value written without format: shown with the mask without marking the field as dirty.
    const next = this.absorb(field.value);
    this.slots.set(next);
    field.value = this.blurredText(next);
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value.length === 0 || this.tokens().length === 0) {
      return null;
    }
    if (this.isComplete(this.absorb(value))) {
      return null;
    }
    return { inputMask: { mask: this.cyrInputMask() } };
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  handleFocus(event: FocusEvent): void {
    const field = this.eventField(event);
    if (field === null || this.tokens().length === 0 || field.readOnly || this.focused) {
      return;
    }
    this.focused = true;
    this.committedValue = field.value;
    const next = this.absorb(field.value);
    this.slots.set(next);
    // Shows the full template while typing; the model changes only when editing.
    field.value = this.render(next, false);
    this.placeCaret(field, this.firstEmptySlot(next));
  }

  /**
   * The click that focuses the field places the caret where it landed, after focus. If it ended up
   * beyond the typed text, it goes back to the first empty position.
   */
  handleClick(event: MouseEvent): void {
    const field = this.eventField(event);
    if (field === null || this.tokens().length === 0 || field.readOnly || field.disabled) {
      return;
    }
    const start = field.selectionStart ?? 0;
    if (start !== field.selectionEnd) {
      return;
    }
    const slots = this.absorb(field.value);
    const firstEmpty = this.firstEmptySlot(slots);
    if (this.slotAtOrAfter(start) > firstEmpty) {
      this.placeCaret(field, firstEmpty);
    }
  }

  handleBlur(event: FocusEvent): void {
    const field = this.eventField(event);
    if (field === null || this.tokens().length === 0) {
      return;
    }
    this.focused = false;
    const current = this.absorb(field.value);
    let next = current;
    if (this.autoClear() && !this.isComplete(current)) {
      next = this.emptySlots();
    }
    this.slots.set(next);
    const final = this.blurredText(next);
    if (final === this.committedValue) {
      field.value = final;
      return;
    }
    this.write(field, final);
  }

  handleKeyDown(event: KeyboardEvent): void {
    const field = this.eventField(event);
    if (field === null || this.tokens().length === 0 || field.readOnly || field.disabled) {
      return;
    }
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      let next = [...this.absorb(field.value)];
      let caretSlot: number;
      if (end > start) {
        next = this.clearRange(next, start, end);
        caretSlot = this.slotAtOrAfter(start);
      } else if (event.key === 'Backspace') {
        caretSlot = this.slotBefore(start);
        if (caretSlot < 0) {
          return;
        }
        next = this.removeSlot(next, caretSlot);
      } else {
        caretSlot = this.slotAtOrAfter(start);
        if (caretSlot >= next.length) {
          return;
        }
        next = this.removeSlot(next, caretSlot);
      }
      this.commit(field, next, caretSlot);
      return;
    }
    if (event.key.length !== 1) {
      return;
    }
    event.preventDefault();
    let next = [...this.absorb(field.value)];
    if (end > start) {
      next = this.clearRange(next, start, end);
    }
    const inserted = this.insert(next, this.targetSlot(next, start, end), event.key);
    if (inserted === null) {
      // Typing the next literal (for example ")" or "-") only moves the caret forward.
      const literal = this.tokens()[start];
      if (end === start && literal !== undefined && literal.kind === 'literal' && literal.literal === event.key) {
        field.setSelectionRange(start + 1, start + 1);
      }
      return;
    }
    this.commit(field, inserted.slots, inserted.slot + 1);
  }

  handlePaste(event: ClipboardEvent): void {
    const field = this.eventField(event);
    if (field === null || this.tokens().length === 0 || field.readOnly || field.disabled) {
      return;
    }
    const text = event.clipboardData?.getData('text') ?? '';
    event.preventDefault();
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    let next = [...this.absorb(field.value)];
    if (end > start) {
      next = this.clearRange(next, start, end);
    }
    let slot = this.targetSlot(next, start, end);
    for (const char of this.pasteCharacters(text, slot)) {
      const inserted = this.insert(next, slot, char);
      if (inserted !== null) {
        next = inserted.slots;
        slot = inserted.slot + 1;
      }
    }
    this.commit(field, next, slot);
  }

  /** Changes that do not go through the keyboard (autofill, drag, IME): formatted again. */
  handleInput(event: Event): void {
    if (this.dispatching) {
      return;
    }
    const field = this.eventField(event);
    if (field === null || this.tokens().length === 0) {
      return;
    }
    const next = this.absorb(field.value);
    this.commit(field, next, this.firstEmptySlot(next));
  }

  private commit(field: HTMLInputElement, next: readonly string[], caretSlot: number): void {
    const wasComplete = this.isComplete(this.slots());
    this.slots.set(next);
    this.write(field, this.render(next, false));
    this.placeCaret(field, caretSlot);
    if (!wasComplete && this.isComplete(next)) {
      this.onComplete.emit({ value: this.render(next, true), unmaskedValue: this.unmaskedValue() });
    }
  }

  /** Writes the value and notifies the field with an input event, as if the user had typed it. */
  private write(field: HTMLInputElement, value: string): void {
    if (field.value === value && value === this.committedValue) {
      return;
    }
    field.value = value;
    this.committedValue = value;
    this.dispatching = true;
    try {
      field.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      this.dispatching = false;
    }
  }

  private field(): HTMLInputElement | null {
    const element = this.host.nativeElement;
    if (element instanceof HTMLInputElement) {
      return element;
    }
    return element.querySelector('input');
  }

  private eventField(event: Event): HTMLInputElement | null {
    const field = this.field();
    if (field === null || event.target !== field) {
      return null;
    }
    return field;
  }

  private emptySlots(): string[] {
    return this.editable().map(() => '');
  }

  private matches(char: string, token: InputMaskToken): boolean {
    if (token.kind === 'digit') {
      return /^\d$/.test(char);
    }
    const letter = new RegExp(`^${this.characterPattern()}$`).test(char);
    if (token.kind === 'letter') {
      return letter;
    }
    if (token.kind === 'alphanumeric') {
      return letter || /^\d$/.test(char);
    }
    return false;
  }

  /**
   * Reads a formatted or unformatted text and returns the content of each editable position.
   * Walks the mask and the text together: missing literals are skipped, positions
   * with slotChar stay empty and characters that do not fit are discarded.
   */
  private absorb(text: string): string[] {
    const tokens = this.tokens();
    const slots: string[] = [];
    let index = 0;
    for (const token of tokens) {
      if (token.kind === 'literal') {
        if (text[index] === token.literal) {
          index += 1;
        }
        continue;
      }
      let value = '';
      while (index < text.length) {
        const char = text[index];
        index += 1;
        if (char === this.slotChar()) {
          break;
        }
        if (this.matches(char, token)) {
          value = char;
          break;
        }
      }
      slots.push(value);
    }
    return slots;
  }

  /** Text when not focused: without trailing empty positions, unless `showMask` is set. */
  private blurredText(slots: readonly string[]): string {
    const typed = slots.some((char) => char.length > 0);
    return this.render(slots, !(this.showMask() && typed));
  }

  /** `trim` removes what follows the last typed position (for display when not focused). */
  private render(slots: readonly string[], trim: boolean): string {
    const tokens = this.tokens();
    if (slots.every((char) => char.length === 0) && trim) {
      return '';
    }
    let output = '';
    let lastFilled = 0;
    let slot = 0;
    for (const token of tokens) {
      if (token.kind === 'literal') {
        output += token.literal;
        continue;
      }
      const char = slots[slot] ?? '';
      slot += 1;
      if (char.length > 0) {
        output += char;
        lastFilled = output.length;
      } else {
        output += this.slotChar();
      }
    }
    if (!trim) {
      return output;
    }
    // Not focused: without the trailing empty positions or the literals that follow them.
    return output.slice(0, lastFilled);
  }

  private requiredCount(): number {
    return this.editable().filter((token) => !token.optional).length;
  }

  private isComplete(slots: readonly string[]): boolean {
    const required = this.requiredCount();
    if (required === 0) {
      return slots.some((char) => char.length > 0);
    }
    return slots.slice(0, required).every((char) => char.length > 0);
  }

  private insert(slots: string[], from: number, char: string): { slots: string[]; slot: number } | null {
    const editable = this.editable();
    if (from >= editable.length || !this.matches(char, editable[from])) {
      return null;
    }
    const next = [...slots];
    if (this.keepCharPositions() || next[from].length === 0) {
      next[from] = char;
      return { slots: next, slot: from };
    }
    // Inserts and shifts the following characters to the right, if each one still fits.
    const shifted = [...next.slice(0, from), char, ...next.slice(from, next.length - 1)];
    const fits = shifted.every((value, i) => value.length === 0 || this.matches(value, editable[i]));
    if (fits) {
      return { slots: shifted, slot: from };
    }
    next[from] = char;
    return { slots: next, slot: from };
  }

  private removeSlot(slots: string[], index: number): string[] {
    if (this.keepCharPositions()) {
      const next = [...slots];
      next[index] = '';
      return next;
    }
    const editable = this.editable();
    const shifted = [...slots.slice(0, index), ...slots.slice(index + 1), ''];
    const fits = shifted.every((value, i) => value.length === 0 || this.matches(value, editable[i]));
    if (fits) {
      return shifted;
    }
    const next = [...slots];
    next[index] = '';
    return next;
  }

  private clearRange(slots: string[], start: number, end: number): string[] {
    const next = [...slots];
    let slot = 0;
    this.tokens().forEach((token, i) => {
      if (token.kind === 'literal') {
        return;
      }
      if (i >= start && i < end) {
        next[slot] = '';
      }
      slot += 1;
    });
    if (this.keepCharPositions()) {
      return next;
    }
    // Joins what is left so there are no gaps in the middle.
    const kept = next.filter((char) => char.length > 0);
    const editable = this.editable();
    const packed = editable.map((_, i) => kept[i] ?? '');
    const fits = packed.every((value, i) => value.length === 0 || this.matches(value, editable[i]));
    return fits ? packed : next;
  }

  /** Visual position (in the text) of the editable position `slot`. */
  private visualIndexOfSlot(slot: number): number {
    let count = 0;
    const tokens = this.tokens();
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i].kind === 'literal') {
        continue;
      }
      if (count === slot) {
        return i;
      }
      count += 1;
    }
    return tokens.length;
  }

  private slotAtOrAfter(caret: number): number {
    let slot = 0;
    const tokens = this.tokens();
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i].kind === 'literal') {
        continue;
      }
      if (i >= caret) {
        return slot;
      }
      slot += 1;
    }
    return slot;
  }

  private slotBefore(caret: number): number {
    return this.slotAtOrAfter(caret) - 1;
  }

  /**
   * Editable position where typed or pasted text goes. With the caret after the typed text
   * (for example, at the end of the template) the first empty position is used.
   */
  private targetSlot(slots: readonly string[], start: number, end: number): number {
    const slot = this.slotAtOrAfter(start);
    if (end > start) {
      return slot;
    }
    const firstEmpty = this.firstEmptySlot(slots);
    if (slot > firstEmpty && (!this.keepCharPositions() || slot >= slots.length)) {
      return firstEmpty;
    }
    return slot;
  }

  /**
   * Pasted text ready to insert. If it contains the mask's literals from the start
   * (for example "(555) 123-4567" in an empty field), it is taken position by position; otherwise
   * its characters are inserted in order and those that do not fit are discarded.
   */
  private pasteCharacters(text: string, fromSlot: number): string[] {
    if (fromSlot === 0) {
      // absorb skips the literals in place, so a literal that also fits in an
      // editable position (for example the "1" in "1-999") is not taken as a typed character.
      return this.absorb(text).filter((char) => char.length > 0);
    }
    return Array.from(text);
  }

  private firstEmptySlot(slots: readonly string[]): number {
    const index = slots.findIndex((char) => char.length === 0);
    return index < 0 ? slots.length : index;
  }

  private placeCaret(field: HTMLInputElement, slot: number): void {
    if (field.ownerDocument.activeElement !== field) {
      return;
    }
    const position = this.visualIndexOfSlot(slot);
    field.setSelectionRange(position, position);
  }
}

function parseMask(mask: string | null | undefined): InputMaskToken[] {
  if (mask === undefined || mask === null) {
    return [];
  }
  const tokens: InputMaskToken[] = [];
  let optional = false;
  for (const char of mask) {
    if (char === '?') {
      optional = true;
      continue;
    }
    if (char === '9') {
      tokens.push({ kind: 'digit', literal: '', optional });
    } else if (char === 'a') {
      tokens.push({ kind: 'letter', literal: '', optional });
    } else if (char === '*') {
      tokens.push({ kind: 'alphanumeric', literal: '', optional });
    } else {
      tokens.push({ kind: 'literal', literal: char, optional });
    }
  }
  return tokens;
}
