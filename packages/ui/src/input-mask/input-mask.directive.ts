import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  Renderer2,
  afterEveryRender,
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
  AbstractControl,
  COMPOSITION_BUFFER_MODE,
  NG_VALIDATORS,
  NgControl,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { CYR_FIELD_PLACEHOLDER, type CyrFieldPlaceholderSource } from '../utils/form-field';
import { type InputMaskCompleteEvent, type InputMaskToken } from './input-mask.models';

/** Content of the editable positions after a change, and the one where the caret goes. */
interface MaskChange {
  readonly slots: string[];
  readonly slot: number;
}

/**
 * Applies a format mask to an input: `9` is a digit, `a` a letter, `*` a letter or
 * a digit, and any other character is a literal. Whatever follows `?` is optional.
 *
 * Works on a native `<input>` or on a field that contains one (cyr-input-text), so
 * the field keeps its label, icons, sizes and states. The field's value is the text with
 * the literals, up to the last typed character; `unmaskedValue` gives only the typed characters. The
 * empty positions are only shown.
 */
@Directive({
  selector: '[cyrInputMask]',
  exportAs: 'cyrInputMask',
  host: {
    '(keydown)': 'handleKeyDown($event)',
    '(input)': 'handleRepeatedInput($event)',
    '(paste)': 'handlePaste($event)',
    '(focusin)': 'handleFocus($event)',
    '(focusout)': 'handleBlur($event)',
    '(click)': 'handleClick($event)',
  },
  providers: [
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CyrInputMaskDirective), multi: true },
    { provide: CYR_FIELD_PLACEHOLDER, useExisting: forwardRef(() => CyrInputMaskDirective) },
    // The directive writes the text of a composition clean as it goes. A native input would wait for its end,
    // and take the text with the empty positions.
    { provide: COMPOSITION_BUFFER_MODE, useValue: false },
  ],
})
export class CyrInputMaskDirective implements Validator, CyrFieldPlaceholderSource {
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
  private readonly injector = inject(Injector);
  private readonly slots = signal<readonly string[]>([]);
  private dispatching = false;
  /** Last value the field received, so it is not marked as dirty if it does not change. `null` sends it again. */
  private committedValue: string | null = '';
  private focused = false;
  /** Editable position of the caret after the last change, to put it back when the field is written again. */
  private caretSlot = 0;
  private control: unknown = null;
  private subscription: { unsubscribe(): void } | undefined;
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
    // The field writes its value on its own when it renders: the first one, a new one from the form, or the
    // one just typed, which goes without the empty positions.
    const rendering = afterEveryRender({
      write: () => {
        this.followControl();
        this.sync();
      },
    });
    // Before the field and the form, which would read the text with the empty positions.
    const stopListening = inject(Renderer2).listen(
      this.host.nativeElement,
      'input',
      (event: Event) => this.handleInput(event),
      { capture: true },
    );
    inject(DestroyRef).onDestroy(() => {
      stopListening();
      rendering.destroy();
      this.subscription?.unsubscribe();
    });
  }

  /** A native input takes the value of its control without a render: the control tells about it. */
  private followControl(): void {
    // NgControl cannot be injected in the constructor: it needs NG_VALIDATORS, which is this directive.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control ?? null;
    if (control === this.control) {
      return;
    }
    this.control = control;
    this.subscription?.unsubscribe();
    this.subscription = control instanceof AbstractControl ? control.valueChanges.subscribe(() => this.sync()) : undefined;
  }

  /**
   * Shows the text of the field with the mask when something else wrote it, and reads the typed characters
   * from it. The value is not touched, so the field is not marked as dirty.
   */
  private sync(): void {
    const field = this.field();
    if (field === null || this.dispatching || this.tokens().length === 0 || field.value === this.shownText(this.slots())) {
      return;
    }
    const current = this.slots();
    const next = this.absorb(field.value);
    const same = next.length === current.length && next.every((char, index) => char === current[index]);
    if (!same) {
      this.slots.set(next);
    }
    this.committedValue = this.render(next, true);
    field.value = this.shownText(next);
    if (this.focused) {
      this.placeCaret(field, same ? this.caretSlot : this.firstEmptySlot(next));
    }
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
    const next = this.absorb(field.value);
    this.committedValue = this.render(next, true);
    this.slots.set(next);
    // Shows the full template while typing; the model changes only when editing.
    field.value = this.shownText(next);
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
    if (field.readOnly || field.disabled) {
      field.value = this.shownText(current);
      return;
    }
    let next = current;
    if (this.autoClear() && !this.isComplete(current)) {
      next = this.emptySlots();
    }
    this.slots.set(next);
    this.write(field, next);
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
    const slots = this.absorb(field.value);
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      const erased = this.erase(slots, start, end, event.key === 'Backspace');
      if (erased !== null) {
        this.commit(field, erased.slots, erased.slot);
      }
      return;
    }
    // Virtual keyboards do not tell the character, and autofill sends an event without a key.
    if (typeof event.key !== 'string' || event.key.length !== 1) {
      return;
    }
    event.preventDefault();
    const typed = this.type(slots, start, end, event.key);
    if (typed === null) {
      // Typing the next literal (for example ")" or "-") only moves the caret forward.
      const literal = this.tokens()[start];
      if (end === start && literal !== undefined && literal.kind === 'literal' && literal.literal === event.key) {
        field.setSelectionRange(start + 1, start + 1);
      }
      return;
    }
    this.commit(field, typed.slots, typed.slot);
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

  /**
   * What the browser wrote in the field: virtual keyboards, autofill, cut, undo, drag, IME. The text carries the
   * empty positions, so it stops here: the field and the form only get the value that `write` sends.
   */
  handleInput(event: Event): void {
    const field = this.eventField(event);
    if (this.dispatching || field === null || !this.accepts(field)) {
      return;
    }
    event.stopImmediatePropagation();
    const change = this.readChange(field, event);
    this.commit(field, change.slots, change.slot);
  }

  /**
   * An input event that the field read before the directive: the browser repeats it when the page made on the
   * server comes alive. The value is sent again, clean.
   */
  handleRepeatedInput(event: Event): void {
    const field = this.eventField(event);
    if (this.dispatching || field === null || !this.accepts(field)) {
      return;
    }
    const next = this.absorb(field.value);
    this.committedValue = null;
    this.commit(field, next, this.firstEmptySlot(next));
    // On a native input the form can read the text after this handler.
    field.value = this.render(next, true);
    queueMicrotask(() => this.sync());
  }

  private accepts(field: HTMLInputElement): boolean {
    return this.tokens().length > 0 && !field.readOnly && !field.disabled;
  }

  /** The change made in the text that was shown. One character typed or deleted does the same as its key. */
  private readChange(field: HTMLInputElement, event: Event): MaskChange {
    const text = field.value;
    // Dropped text stays selected: the change ends where the selection does.
    const caret = field.selectionEnd ?? text.length;
    const shown = this.shownText(this.slots());
    const slots = this.absorb(shown);
    // The caret ends the change: `shown` lost what goes from `start` to `end`.
    const end = shown.length - (text.length - caret);
    if (end >= 0 && shown.slice(end) === text.slice(caret)) {
      let start = 0;
      while (start < Math.min(caret, end) && text[start] === shown[start]) {
        start += 1;
      }
      const back = (event as Partial<InputEvent>).inputType === 'deleteContentBackward';
      if (caret - start === 1) {
        return this.type(slots, start, end, text[start]) ?? { slots, slot: this.slotAtOrAfter(start) };
      }
      if (caret === start && end - start === 1 && back) {
        return this.erase(slots, end, end, true) ?? { slots, slot: 0 };
      }
    }
    // Any other change is read from the whole text; the caret stays after what comes before it.
    const before = this.absorb(text.slice(0, caret));
    return { slots: this.absorb(text), slot: before.reduce((slot, char, index) => (char.length > 0 ? index + 1 : slot), 0) };
  }

  /** Deletes the selection, or the character at one side of the caret. `null` when there is nothing there. */
  private erase(slots: string[], start: number, end: number, back: boolean): MaskChange | null {
    if (end > start) {
      return { slots: this.clearRange(slots, start, end), slot: this.slotAtOrAfter(start) };
    }
    const slot = back ? this.slotBefore(start) : this.slotAtOrAfter(start);
    if (slot < 0 || slot >= slots.length) {
      return null;
    }
    return { slots: this.removeSlot(slots, slot), slot };
  }

  /** Writes a character over the selection or at the caret. `null` when it does not fit. */
  private type(slots: string[], start: number, end: number, char: string): MaskChange | null {
    const next = end > start ? this.clearRange(slots, start, end) : slots;
    const inserted = this.insert(next, this.targetSlot(next, start, end), char);
    return inserted === null ? null : { slots: inserted.slots, slot: inserted.slot + 1 };
  }

  private commit(field: HTMLInputElement, next: readonly string[], caretSlot: number): void {
    const wasComplete = this.isComplete(this.slots());
    this.slots.set(next);
    this.caretSlot = caretSlot;
    this.write(field, next);
    this.placeCaret(field, caretSlot);
    if (!wasComplete && this.isComplete(next)) {
      this.onComplete.emit({ value: this.render(next, true), unmaskedValue: this.unmaskedValue() });
    }
  }

  /**
   * Gives the field its value (without the empty positions) with an input event, as if the user had typed
   * it, and then shows the text with the mask.
   */
  private write(field: HTMLInputElement, slots: readonly string[]): void {
    const value = this.render(slots, true);
    if (value !== this.committedValue) {
      field.value = value;
      this.committedValue = value;
      this.dispatching = true;
      try {
        field.dispatchEvent(new Event('input', { bubbles: true }));
      } finally {
        this.dispatching = false;
      }
      if (field.value !== value) {
        // The form answered with another value.
        this.sync();
        return;
      }
    }
    field.value = this.shownText(slots);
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

  /** What the field shows: the full template while it is being edited. */
  private shownText(slots: readonly string[]): string {
    return this.focused ? this.render(slots, false) : this.blurredText(slots);
  }

  /** Text when not focused: without trailing empty positions, unless `showMask` is set. */
  private blurredText(slots: readonly string[]): string {
    const typed = slots.some((char) => char.length > 0);
    return this.render(slots, !(this.showMask() && typed));
  }

  /** `trim` removes what follows the last typed position (for the value, and for display when not focused). */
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
    if (slots.length < required) {
      return false;
    }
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
