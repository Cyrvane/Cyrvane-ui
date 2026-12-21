import { DOCUMENT } from '@angular/common';
import { Directive, Injectable, booleanAttribute, computed, effect, inject, input, output, signal } from '@angular/core';

/** Options of a shortcut. */
export interface CyrHotkeyOptions {
  /** What the shortcut does, for a list of shortcuts or a help dialog. */
  description?: string;
  /** Also runs while the focus is in a field. By default, only shortcuts with Ctrl, Alt or Meta do. */
  allowInInputs?: boolean;
  /** Stops the browser action of the keys, such as saving the page with Ctrl+S. Default true. */
  preventDefault?: boolean;
}

/** A registered shortcut, as `CyrHotkeys.registered()` lists it. */
export interface CyrHotkeyEntry {
  keys: string;
  description?: string;
}

interface ParsedHotkey {
  key: string;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
}

interface Registration {
  keys: string;
  parsed: ParsedHotkey;
  handler: (event: KeyboardEvent) => void;
  options: CyrHotkeyOptions;
}

const ALIASES: Record<string, string> = {
  esc: 'escape',
  return: 'enter',
  space: ' ',
  plus: '+',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  del: 'delete',
};

function isApple(document: Document): boolean {
  const view = document.defaultView;
  return /Mac|iPhone|iPad/.test(view?.navigator.platform ?? '');
}

/**
 * Reads a combination such as `'mod+k'`, `'ctrl+shift+p'` or `'?'`. `mod` is Cmd on Apple
 * systems and Ctrl elsewhere.
 */
export function cyrParseHotkey(keys: string, apple = false): ParsedHotkey {
  const parts = keys.toLowerCase().split(/\+(?!$)/).map((part) => part.trim());
  const parsed: ParsedHotkey = { key: '', ctrl: false, alt: false, shift: false, meta: false };
  for (const part of parts) {
    if (part === 'mod') {
      parsed[apple ? 'meta' : 'ctrl'] = true;
    } else if (part === 'ctrl' || part === 'control') {
      parsed.ctrl = true;
    } else if (part === 'alt' || part === 'option') {
      parsed.alt = true;
    } else if (part === 'shift') {
      parsed.shift = true;
    } else if (part === 'meta' || part === 'cmd' || part === 'command') {
      parsed.meta = true;
    } else {
      parsed.key = ALIASES[part] ?? part;
    }
  }
  return parsed;
}

/** Whether a key event matches a parsed combination. */
export function cyrMatchesHotkey(event: KeyboardEvent, hotkey: ParsedHotkey): boolean {
  const key = event.key.toLowerCase();
  // A printable symbol, such as ?, already says whether Shift was used.
  const symbol = hotkey.key.length === 1 && !/[a-z0-9]/.test(hotkey.key);
  // With Alt (on a Mac) or Shift (on a digit) the key types another character, such as ˚ or !:
  // the letter or digit is then read from the physical key.
  const typed = /^[a-z0-9]$/.test(hotkey.key) && (event.altKey || event.shiftKey)
    ? event.code === (/[a-z]/.test(hotkey.key) ? `Key${hotkey.key.toUpperCase()}` : `Digit${hotkey.key}`)
    : false;
  return (
    (key === hotkey.key || typed) &&
    event.ctrlKey === hotkey.ctrl &&
    event.altKey === hotkey.alt &&
    event.metaKey === hotkey.meta &&
    (symbol || event.shiftKey === hotkey.shift)
  );
}

/** Keys to show to the user, such as `['Ctrl', 'K']` or `['⌘', 'K']`, for `cyr-kbd`. */
export function cyrHotkeyLabel(keys: string, apple = false): string[] {
  const names: Record<string, string> = {
    mod: apple ? '⌘' : 'Ctrl',
    ctrl: 'Ctrl',
    alt: apple ? '⌥' : 'Alt',
    shift: apple ? '⇧' : 'Shift',
    meta: apple ? '⌘' : 'Meta',
    cmd: '⌘',
    escape: 'Esc',
    esc: 'Esc',
    enter: 'Enter',
    space: 'Space',
  };
  return keys
    .split(/\+(?!$)/)
    .map((part) => part.trim())
    .map((part) => names[part.toLowerCase()] ?? (part.length === 1 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1)));
}

function inField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

/**
 * Keyboard shortcuts of the whole page. `register` returns a function that removes the
 * shortcut; in a component, `cyrHotkey` removes it on destroy.
 */
@Injectable({ providedIn: 'root' })
export class CyrHotkeys {
  private readonly document = inject(DOCUMENT);
  private readonly entries = signal<readonly Registration[]>([]);
  private listening = false;

  /** Shortcuts registered now, with their description. */
  readonly registered = computed<readonly CyrHotkeyEntry[]>(() =>
    this.entries().map(({ keys, options }) => ({ keys, description: options.description })),
  );

  /** Whether `mod` means Cmd here. */
  readonly apple = isApple(this.document);

  register(keys: string, handler: (event: KeyboardEvent) => void, options: CyrHotkeyOptions = {}): () => void {
    const registration: Registration = { keys, parsed: cyrParseHotkey(keys, this.apple), handler, options };
    this.entries.update((list) => [...list, registration]);
    this.listen();
    return () => this.entries.update((list) => list.filter((entry) => entry !== registration));
  }

  private listen(): void {
    const view = this.document.defaultView;
    if (this.listening || view === null) {
      return;
    }
    this.listening = true;
    this.document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.isComposing) {
        return;
      }
      // The last one registered wins, so a dialog can take over the keys of the page.
      const list = this.entries();
      for (let i = list.length - 1; i >= 0; i--) {
        const entry = list[i];
        if (!cyrMatchesHotkey(event, entry.parsed)) {
          continue;
        }
        const modified = entry.parsed.ctrl || entry.parsed.alt || entry.parsed.meta;
        if (inField(event.target) && !(entry.options.allowInInputs ?? modified)) {
          continue;
        }
        if (entry.options.preventDefault ?? true) {
          event.preventDefault();
        }
        entry.handler(event);
        return;
      }
    });
  }
}

/** Runs `hotkey` when the keys are pressed anywhere on the page, while the element exists. */
@Directive({
  selector: '[cyrHotkey]',
})
export class CyrHotkeyDirective {
  private readonly hotkeys = inject(CyrHotkeys);

  /** Combination such as `'mod+k'`. */
  readonly cyrHotkey = input.required<string>();
  readonly hotkeyDescription = input<string | undefined>(undefined);
  readonly hotkeyAllowInInputs = input<boolean | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
  });
  readonly hotkeyDisabled = input(false, { transform: booleanAttribute });
  readonly hotkey = output<KeyboardEvent>();

  constructor() {
    effect((onCleanup) => {
      if (this.hotkeyDisabled()) {
        return;
      }
      const remove = this.hotkeys.register(this.cyrHotkey(), (event) => this.hotkey.emit(event), {
        description: this.hotkeyDescription(),
        allowInInputs: this.hotkeyAllowInInputs(),
      });
      onCleanup(remove);
    });
  }
}
