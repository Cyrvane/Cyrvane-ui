import {
  ComponentRef,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  cyrFixedOrigin,
  cyrLinkOverlay,
  cyrListenOverlay,
  cyrModalOf,
  cyrNextLayer,
  cyrPlaceOverlay,
  type CyrOverlayRect,
} from '../overlay/overlay';
import { cyrPanelClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/** Someone or something that can be mentioned. */
export interface CyrMentionItem {
  /** Text inserted after the trigger, such as a user name. */
  value: string;
  /** Text shown in the list. By default, `value`. */
  label?: string;
  description?: string;
}

/** What the user is typing after a trigger, as `search` emits it. */
export interface CyrMentionSearchEvent {
  trigger: string;
  query: string;
}

/** A mention inserted in the text. */
export interface CyrMentionSelectEvent {
  trigger: string;
  item: CyrMentionItem;
}

type MentionField = HTMLInputElement | HTMLTextAreaElement;

/** Keys that move the caret without changing the text. */
const CARET_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];

let mentionSequence = 0;

// Styles copied to the mirror that measures where the caret is.
const MIRRORED = [
  'boxSizing', 'width', 'height', 'overflowX', 'overflowY', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth',
  'borderLeftWidth', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'fontStyle', 'fontVariant', 'fontWeight',
  'fontStretch', 'fontSize', 'lineHeight', 'fontFamily', 'textAlign', 'textTransform', 'textIndent', 'letterSpacing', 'wordSpacing', 'tabSize',
] as const;

/** Box of a position of the text of a field, in screen coordinates. */
function caretRect(field: MentionField, position: number): CyrOverlayRect {
  const document = field.ownerDocument;
  const style = getComputedStyle(field);
  const mirror = document.createElement('div');
  for (const name of MIRRORED) {
    mirror.style[name] = style[name];
  }
  const single = field instanceof HTMLInputElement;
  mirror.style.position = 'absolute';
  mirror.style.visibility = 'hidden';
  mirror.style.whiteSpace = single ? 'pre' : 'pre-wrap';
  mirror.style.overflowWrap = single ? 'normal' : 'break-word';
  mirror.style.top = '0';
  mirror.style.left = '-9999px';
  mirror.textContent = field.value.slice(0, position);
  const marker = document.createElement('span');
  marker.textContent = '​';
  mirror.append(marker);
  document.body.append(mirror);
  const box = field.getBoundingClientRect();
  const top = box.top + marker.offsetTop - field.scrollTop;
  const left = box.left + marker.offsetLeft - field.scrollLeft;
  const height = marker.offsetHeight || parseFloat(style.lineHeight) || 16;
  mirror.remove();
  return { top, left, width: 1, height, right: left + 1, bottom: top + height };
}

/** List of suggestions, rendered by `cyrMention` in the body or in the open modal dialog of its field. */
@Component({
  selector: 'cyr-mention-panel',
  template: `
    <ul [id]="listId()" role="listbox" [attr.aria-label]="trigger()" [class]="panelClasses" (mousedown)="$event.preventDefault()">
      @for (item of items(); track item.value; let index = $index) {
        <li
          [id]="optionId()(index)"
          role="option"
          [attr.aria-selected]="index === active()"
          [class]="optionClasses(index)"
          (mouseenter)="hover.emit(index)"
          (click)="choose.emit(item)"
        >
          <span class="block truncate text-ui-sm text-foreground">{{ item.label ?? item.value }}</span>
          @if (item.description) {
            <span class="block truncate text-ui-xs text-muted-foreground">{{ item.description }}</span>
          }
        </li>
      } @empty {
        <li role="presentation" class="px-ui-2 py-1.5 text-ui-sm text-muted-foreground">{{ texts().mention.empty }}</li>
      }
    </ul>
  `,
  host: { class: 'cyr-overlay-panel fixed block' },
})
export class CyrMentionPanelComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly items = input<readonly CyrMentionItem[]>([]);
  readonly active = input(0);
  readonly trigger = input('');
  readonly listId = input('');
  readonly optionId = input<(index: number) => string>(() => '');
  readonly hover = output<number>();
  readonly choose = output<CyrMentionItem>();
  protected readonly panelClasses = cn(cyrPanelClass, 'm-0 max-h-60 w-64 list-none overflow-y-auto');

  protected optionClasses(index: number): string {
    return cn('cursor-pointer rounded-sm px-ui-2 py-1.5', index === this.active() && 'bg-muted');
  }
}

/**
 * Suggests people or things after a trigger character, such as `@` or `#`, in any `<input>` or
 * `<textarea>`. It filters the items by itself; for remote data, listen to `search` and update them.
 * Inserting a mention fires an `input` event, so forms bound to the field see the new value.
 */
@Directive({
  selector: 'input[cyrMention], textarea[cyrMention]',
  host: {
    role: 'combobox',
    'aria-autocomplete': 'list',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.aria-controls]': 'isOpen() ? listId : null',
    '[attr.aria-activedescendant]': 'isOpen() && matches().length > 0 ? optionId(active()) : null',
    '(input)': 'detect()',
    '(click)': 'detect()',
    '(keydown)': 'onKeydown($event)',
    '(keyup)': 'onKeyup($event)',
    '(blur)': 'close()',
  },
  exportAs: 'cyrMention',
})
export class CyrMentionDirective {
  private readonly texts = inject(CyrI18n).texts;
  private readonly host = inject<ElementRef<MentionField>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);

  /** Items that can be mentioned. */
  readonly suggestions = input<readonly CyrMentionItem[]>([], { alias: 'cyrMention' });
  /** Characters that open the suggestions. */
  readonly triggers = input<readonly string[]>(['@'], { alias: 'mentionTriggers' });
  /** Filters the items by the text typed. Turn it off when `search` brings filtered results. */
  readonly filter = input(true, { alias: 'mentionFilter', transform: booleanAttribute });
  /** Most suggestions shown. */
  readonly limit = input(8, { alias: 'mentionLimit', transform: numberAttribute });
  readonly disabled = input(false, { alias: 'mentionDisabled', transform: booleanAttribute });
  readonly search = output<CyrMentionSearchEvent>();
  readonly mentioned = output<CyrMentionSelectEvent>();

  private readonly id = `cyr-mention-${++mentionSequence}`;
  protected readonly listId = `${this.id}-list`;
  private readonly query = signal<{ trigger: string; text: string; start: number } | null>(null);
  private readonly highlighted = signal(0);
  protected readonly isOpen = computed(() => this.query() !== null && !this.disabled());
  protected readonly matches = computed(() => {
    const query = this.query();
    if (query === null) {
      return [];
    }
    const text = query.text.toLowerCase();
    const list = this.filter()
      ? this.suggestions().filter((item) => `${item.value} ${item.label ?? ''}`.toLowerCase().includes(text))
      : this.suggestions();
    return list.slice(0, this.limit());
  });
  /** Suggestion that Enter inserts; the first one when the list gets shorter than the highlighted one. */
  protected readonly active = computed(() => (this.highlighted() < this.matches().length ? this.highlighted() : 0));
  private panel: ComponentRef<CyrMentionPanelComponent> | undefined;
  private live: HTMLElement | undefined;
  private stopListening: (() => void) | undefined;

  constructor() {
    // Suggestions that arrive later, such as after search, update the open list.
    effect(() => {
      this.matches();
      this.active();
      untracked(() => this.render());
    });
    inject(DestroyRef).onDestroy(() => {
      this.close();
      this.live?.remove();
    });
  }

  protected optionId(index: number): string {
    return `${this.id}-option-${index}`;
  }

  /** Looks for a trigger right before the caret, with no space after it. */
  protected detect(): void {
    if (this.disabled()) {
      return;
    }
    const field = this.host.nativeElement;
    const caret = field.selectionStart ?? 0;
    const before = field.value.slice(0, caret);
    let found: { trigger: string; text: string; start: number } | null = null;
    for (const trigger of this.triggers()) {
      const start = before.lastIndexOf(trigger);
      if (start < 0) continue;
      const text = before.slice(start + trigger.length);
      const boundary = start === 0 || /\s/.test(before[start - 1]);
      if (boundary && !/\s/.test(text) && (found === null || start > found.start)) {
        found = { trigger, text, start };
      }
    }
    if (found === null) {
      this.close();
      return;
    }
    const previous = this.query();
    this.query.set(found);
    if (previous === null || previous.text !== found.text || previous.trigger !== found.trigger) {
      this.highlighted.set(0);
      this.search.emit({ trigger: found.trigger, query: found.text });
    }
    this.open();
  }

  private open(): void {
    const field = this.host.nativeElement;
    if (this.panel === undefined) {
      this.panel = this.viewContainer.createComponent(CyrMentionPanelComponent);
      this.panel.instance.hover.subscribe((index) => this.highlighted.set(index));
      this.panel.instance.choose.subscribe((item) => this.choose(item));
      const element: HTMLElement = this.panel.location.nativeElement;
      element.style.zIndex = String(cyrNextLayer());
      cyrLinkOverlay(element, field);
      this.container().append(element);
    }
    if (this.stopListening === undefined) {
      this.stopListening = cyrListenOverlay(field.ownerDocument, {
        inside: () => [field, this.panel?.location.nativeElement],
        outside: () => this.close(),
        viewportChange: () => this.render(),
      });
    }
    this.render();
  }

  /** While a modal dialog is open the rest of the page is inert and drawn under it: the list goes inside. */
  private container(): HTMLElement {
    const field = this.host.nativeElement;
    return cyrModalOf(field) ?? field.ownerDocument.body;
  }

  private render(): void {
    const panel = this.panel;
    const query = this.query();
    if (panel === undefined || query === null) {
      return;
    }
    panel.setInput('items', this.matches());
    panel.setInput('active', this.active());
    panel.setInput('trigger', query.trigger);
    panel.setInput('listId', this.listId);
    panel.setInput('optionId', (index: number) => this.optionId(index));
    panel.changeDetectorRef.detectChanges();
    const field = this.host.nativeElement;
    const rtl = getComputedStyle(field).direction === 'rtl';
    const element: HTMLElement = panel.location.nativeElement;
    const { top, left } = cyrPlaceOverlay(element, caretRect(field, query.start), { side: 'bottom', align: 'start', gap: 4, rtl });
    // A dialog moved with a transform holds fixed boxes: from its corner.
    const origin = cyrFixedOrigin(element);
    if (origin.x !== 0 || origin.y !== 0) {
      element.style.top = `${top - origin.y}px`;
      element.style.left = `${left - origin.x}px`;
    }
    this.announce();
  }

  private announce(): void {
    const document = this.host.nativeElement.ownerDocument;
    if (this.live === undefined) {
      this.live = document.createElement('div');
      this.live.className = 'sr-only';
      this.live.setAttribute('aria-live', 'polite');
    }
    const container = this.container();
    if (this.live.parentElement !== container) {
      container.append(this.live);
    }
    const count = this.matches().length;
    this.live.textContent = count === 0 ? this.texts().mention.empty : cyrFormat(this.texts().mention.results, count);
  }

  protected onKeydown(event: Event): void {
    if (!(event instanceof KeyboardEvent)) return;
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (!this.isOpen() || event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      // The caret can have moved since the last look, with keys that do not change the text.
      this.detect();
    }
    const count = this.matches().length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (count === 0) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.highlighted.set((this.active() + step + count) % count);
      this.render();
      this.panel?.location.nativeElement.querySelector(`#${this.optionId(this.active())}`)?.scrollIntoView({ block: 'nearest' });
    } else if ((event.key === 'Enter' || event.key === 'Tab') && count > 0) {
      event.preventDefault();
      this.choose(this.matches()[this.active()]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  /** The caret moved: the open list follows the text that is before it now, or closes. */
  protected onKeyup(event: Event): void {
    if (event instanceof KeyboardEvent && this.isOpen() && !event.isComposing && CARET_KEYS.includes(event.key)) {
      this.detect();
    }
  }

  /** Replaces the trigger and the typed text with the mention and a space. */
  private choose(item: CyrMentionItem): void {
    const query = this.query();
    if (query === null) {
      return;
    }
    const field = this.host.nativeElement;
    const end = query.start + query.trigger.length + query.text.length;
    const inserted = `${query.trigger}${item.value} `;
    field.value = field.value.slice(0, query.start) + inserted + field.value.slice(end);
    const position = query.start + inserted.length;
    field.setSelectionRange(position, position);
    field.focus();
    this.close();
    field.dispatchEvent(new Event('input', { bubbles: true }));
    this.mentioned.emit({ trigger: query.trigger, item });
  }

  /** Closes the suggestions. */
  close(): void {
    this.query.set(null);
    this.stopListening?.();
    this.stopListening = undefined;
    this.panel?.destroy();
    this.panel = undefined;
    if (this.live) {
      this.live.textContent = '';
    }
  }
}
