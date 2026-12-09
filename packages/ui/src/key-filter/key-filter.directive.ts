import { Directive, booleanAttribute, input, output } from '@angular/core';
import { type KeyFilterPattern, type KeyFilterValue } from './key-filter.models';

interface KeyFilterRule {
  character: RegExp;
  value: RegExp;
}

@Directive({
  selector: '[cyrKeyFilter]',
  exportAs: 'cyrKeyFilter',
  host: {
    '(keydown)': 'onKeyDown($event)',
    '(input)': 'onInput($event)',
  },
})
export class CyrKeyFilterDirective {
  readonly cyrKeyFilter = input<KeyFilterValue>(null);
  readonly pattern = input<KeyFilterValue>(null);
  readonly validateOnly = input(false, { transform: booleanAttribute });
  readonly ngModelChange = output<string>();

  private readonly rules: Record<KeyFilterPattern, KeyFilterRule> = {
    pint: { character: /\d/, value: /^\d+$/ },
    int: { character: /[\d-]/, value: /^-?\d*$/ },
    num: { character: /[\d.-]/, value: /^-?\d*\.?\d*$/ },
    pnum: { character: /[\d.]/, value: /^\d*\.?\d*$/ },
    money: { character: /[\d.,\s]/, value: /^[\d\s]*[.,]?\d*$/ },
    hex: { character: /[0-9a-f]/i, value: /^[0-9a-f]*$/i },
    alpha: { character: /[a-z]/i, value: /^[a-z]*$/i },
    alphanum: { character: /[a-z0-9]/i, value: /^[a-z0-9]*$/i },
  };

  onKeyDown(event: KeyboardEvent): void {
    if (this.validateOnly() || this.isNavigationKey(event)) {
      return;
    }
    if (event.key.length !== 1) {
      return;
    }
    const rule = this.resolvedRule();
    if (rule === null) {
      return;
    }
    if (rule.character.test(event.key)) {
      return;
    }
    event.preventDefault();
  }

  onInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement)) {
      return;
    }
    const rule = this.resolvedRule();
    if (rule !== null && target.value.length > 0) {
      if (this.validateOnly()) {
        if (!rule.value.test(target.value)) {
          this.replaceValue(target, this.stripToPattern(target.value, rule.value));
          return;
        }
      } else {
        // Pasted or dropped text does not go through keydown: disallowed characters are removed.
        const filtered = [...target.value].filter((char) => rule.character.test(char)).join('');
        if (filtered !== target.value) {
          this.replaceValue(target, filtered);
          return;
        }
      }
    }
    this.ngModelChange.emit(target.value);
  }

  /**
   * Fixes the value and emits input again: the component wrapping the field
   * (for example cyr-input-text) already read the unfiltered value in this same event.
   */
  private replaceValue(target: HTMLInputElement | HTMLTextAreaElement, next: string): void {
    target.value = next;
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private resolvedRule(): KeyFilterRule | null {
    const direct = this.pattern();
    if (direct !== null && direct !== undefined) {
      return this.toRule(direct);
    }
    const alias = this.cyrKeyFilter();
    if (alias !== null && alias !== undefined) {
      return this.toRule(alias);
    }
    return null;
  }

  private toRule(value: KeyFilterValue): KeyFilterRule | null {
    if (value === null) {
      return null;
    }
    if (value instanceof RegExp) {
      return { character: value, value };
    }
    return this.rules[value];
  }

  private stripToPattern(text: string, expression: RegExp): string {
    let next = text;
    while (next.length > 0 && !expression.test(next)) {
      next = next.slice(0, -1);
    }
    return next;
  }

  private isNavigationKey(event: KeyboardEvent): boolean {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return true;
    }
    return (
      event.key === 'Backspace' ||
      event.key === 'Delete' ||
      event.key === 'Tab' ||
      event.key === 'Enter' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'Home' ||
      event.key === 'End'
    );
  }
}
