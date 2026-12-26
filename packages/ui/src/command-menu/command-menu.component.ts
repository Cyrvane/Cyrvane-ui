import {
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  Injector,
  PLATFORM_ID,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrMatchesHotkey } from '../hotkeys/hotkeys';
import { cyrIsComposing, cyrTrackModal } from '../overlay/modal-stack';
import { cyrLinkOverlay, cyrReturnFocus } from '../overlay/overlay';
import { cyrIsOnBackdrop } from '../utils/backdrop';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import type { CyrMenuItem } from '../utils/models';
import { cyrIsSafeUrl } from '../utils/url';

export interface CyrCommandMenuSelectEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

export interface CyrCommandMenuItemContext {
  $implicit: CyrMenuItem;
  active: boolean;
}

/** Replaces the content of each command: `<ng-template cyrCommandMenuItem let-item let-active="active">`. */
@Directive({ selector: 'ng-template[cyrCommandMenuItem]' })
export class CyrCommandMenuItemDirective {
  readonly template = inject<TemplateRef<CyrCommandMenuItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrCommandMenuItemDirective, context: unknown): context is CyrCommandMenuItemContext {
    return true;
  }
}

interface Group {
  label?: string;
  items: { item: CyrMenuItem; index: number }[];
}

let nextId = 0;

/**
 * Searchable list of commands. As a dialog it opens with a keyboard shortcut (Ctrl+K or ⌘K by
 * default); inline it is part of the page. Items with `items` are groups.
 */
@Component({
  selector: 'cyr-command-menu',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    @if (inline()) {
      <ng-container [ngTemplateOutlet]="body" />
    } @else {
      <dialog
        #dialog
        class="cyr-command-menu m-auto mt-[15vh] w-[min(36rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-xl border border-border bg-popover p-0 text-popover-foreground shadow-2xl backdrop:bg-black/50"
        [attr.aria-label]="ariaLabel() ?? texts().common.search"
        (cancel)="onCancel($event)"
        (keydown)="onDialogKeydown($event)"
        (close)="onNativeClose()"
        (pointerdown)="onDialogPointerDown($event)"
        (click)="onDialogClick($event)"
      >
        @if (visible()) {
          <ng-container [ngTemplateOutlet]="body" />
        }
      </dialog>
    }

    <ng-template #body>
      <div [class]="panelClasses()">
        <div class="flex items-center gap-2 border-b border-border px-3">
          <cyr-builtin-icon icon="search" sizeClass="size-4" class="shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            #search
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            class="h-11 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            [placeholder]="placeholder() ?? texts().common.search"
            [attr.aria-label]="ariaLabel() ?? texts().common.search"
            aria-expanded="true"
            aria-autocomplete="list"
            [attr.aria-controls]="id + '-list'"
            [attr.aria-activedescendant]="activeId()"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown)="onKeydown($event)"
          />
        </div>
        <div
          [id]="id + '-list'"
          role="listbox"
          [attr.aria-label]="ariaLabel() ?? texts().common.search"
          class="max-h-80 overflow-y-auto overscroll-contain p-1"
        >
          @for (group of groups(); track $index; let g = $index) {
            <div role="group" [attr.aria-labelledby]="group.label ? id + '-group-' + g : null">
              @if (group.label) {
                <div [id]="id + '-group-' + g" class="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground" aria-hidden="true">
                  {{ group.label }}
                </div>
              }
              @for (entry of group.items; track entry.index) {
                <div
                  role="option"
                  [id]="id + '-option-' + entry.index"
                  [attr.aria-selected]="entry.index === active()"
                  [attr.aria-disabled]="entry.item.disabled || null"
                  [class]="optionClasses(entry.item, entry.index === active())"
                  (pointermove)="!entry.item.disabled && active.set(entry.index)"
                  (click)="run(entry.item, $event)"
                >
                  @if (itemTemplate(); as custom) {
                    <ng-container
                      [ngTemplateOutlet]="custom.template"
                      [ngTemplateOutletContext]="{ $implicit: entry.item, active: entry.index === active() }"
                    />
                  } @else {
                    @if (entry.item.icon) {
                      <cyr-builtin-icon [icon]="entry.item.icon" sizeClass="size-4" class="shrink-0 text-muted-foreground" aria-hidden="true" />
                    }
                    <span class="min-w-0 flex-1 truncate">{{ entry.item.label }}</span>
                    @if (entry.item.badge) {
                      <kbd class="ms-auto rounded border border-border bg-muted px-1.5 font-mono text-[0.7rem] text-muted-foreground">{{
                        entry.item.badge
                      }}</kbd>
                    }
                  }
                </div>
              }
            </div>
          } @empty {
            <p class="px-2 py-6 text-center text-sm text-muted-foreground" role="status">
              {{ emptyMessage() ?? texts().common.noResults }}
            </p>
          }
        </div>
      </div>
    </ng-template>
  `,
  host: {
    class: 'cyr-chrome',
    '[class.block]': 'inline()',
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class CyrCommandMenuComponent {
  /** Commands. An item with `items` is a group whose label heads its commands. */
  readonly items = input.required<readonly CyrMenuItem[]>();
  /** Open state of the dialog. */
  readonly visible = model(false);
  /** Shows the list in the page instead of in a dialog. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Key that opens the dialog together with Ctrl or ⌘. Empty to turn it off. */
  readonly shortcut = input<string>('k');
  readonly placeholder = input<string | undefined>(undefined);
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Keeps the dialog open after running a command. */
  readonly keepOpen = input(false, { transform: booleanAttribute });
  /** Custom filter; by default the label and the keywords in `title` are searched. */
  readonly filter = input<((item: CyrMenuItem, query: string) => boolean) | undefined>(undefined);
  /** Extra classes for the panel. */
  readonly panelClass = input<string | undefined>(undefined);

  readonly select = output<CyrCommandMenuSelectEvent>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly itemTemplate = contentChild(CyrCommandMenuItemDirective);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly id = `cyr-command-menu-${nextId++}`;
  readonly query = signal('');
  private returnFocus: HTMLElement | null = null;
  /** Takes the open dialog out of the open modals; undefined while it is closed for the page. */
  private untrackModal: (() => void) | undefined;

  protected readonly groups = computed<Group[]>(() => {
    const query = this.query().trim().toLowerCase();
    const matches = this.filter() ?? defaultFilter;
    const groups: Group[] = [];
    let index = 0;
    let loose: Group | null = null;
    for (const item of this.items()) {
      if (item.visible === false) {
        continue;
      }
      if (item.items) {
        loose = null;
        const found = item.items
          .filter((child) => child.visible !== false && !child.separator && (!query || matches(child, query)))
          .map((child) => ({ item: child, index: index++ }));
        if (found.length > 0) {
          groups.push({ label: item.label, items: found });
        }
      } else if (!item.separator && (!query || matches(item, query))) {
        if (!loose) {
          loose = { items: [] };
          groups.push(loose);
        }
        loose.items.push({ item, index: index++ });
      }
    }
    return groups;
  });

  private readonly flat = computed(() => this.groups().flatMap((group) => group.items));

  /** Index of the highlighted command; back to the first enabled one when the results change. */
  protected readonly active = linkedSignal(() => this.flat().find((entry) => !entry.item.disabled)?.index ?? -1);
  protected readonly activeId = computed(() => (this.active() >= 0 ? `${this.id}-option-${this.active()}` : null));

  constructor() {
    effect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (!dialog || !this.browser) {
        return;
      }
      if (this.visible() && !dialog.open) {
        const focused = this.document.activeElement;
        this.returnFocus = focused instanceof HTMLElement ? focused : null;
        this.query.set('');
        dialog.showModal();
        cyrLinkOverlay(dialog, this.returnFocus ?? this.element.nativeElement);
        this.untrackModal ??= cyrTrackModal(dialog, (event) => this.onDialogKeydown(event));
        afterNextRender(() => this.search()?.nativeElement.focus(), { injector: this.injector });
      } else if (!this.visible()) {
        if (dialog.open) {
          dialog.close();
        }
        this.release();
      }
    });
    // Removed while open: the page gets the focus back as when it closes.
    inject(DestroyRef).onDestroy(() => this.release());
  }

  private release(): void {
    this.untrackModal?.();
    this.untrackModal = undefined;
    const target = this.returnFocus;
    this.returnFocus = null;
    cyrReturnFocus(target);
  }

  show(): void {
    this.visible.set(true);
  }

  hide(): void {
    this.visible.set(false);
  }

  toggle(): void {
    this.visible.update((open) => !open);
  }

  protected panelClasses(): string {
    return cn(
      'flex flex-col overflow-hidden bg-popover text-popover-foreground',
      this.inline() && 'rounded-xl border border-border shadow-sm',
      this.panelClass(),
    );
  }

  protected optionClasses(item: CyrMenuItem, active: boolean): string {
    return cn(
      'flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm select-none',
      active && 'bg-accent text-accent-foreground',
      item.disabled && 'cursor-default opacity-50',
      item.itemClass,
    );
  }

  protected run(item: CyrMenuItem, event: Event): void {
    if (item.disabled) {
      return;
    }
    item.command?.({ originalEvent: event, item });
    this.select.emit({ originalEvent: event, item });
    // The address is opened from code, so it does not go through the check of `href`: one that
    // would run a script is ignored.
    if (item.url && cyrIsSafeUrl(item.url)) {
      if (item.target) {
        this.document.defaultView?.open(item.url, item.target, 'noopener');
      } else {
        this.document.location.assign(item.url);
      }
    }
    if (!this.inline() && !this.keepOpen()) {
      this.hide();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Enter and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    const entries = this.flat().filter((entry) => !entry.item.disabled);
    if (entries.length === 0) {
      return;
    }
    const position = entries.findIndex((entry) => entry.index === this.active());
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = (position + 1) % entries.length;
        break;
      case 'ArrowUp':
        next = (position - 1 + entries.length) % entries.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = entries.length - 1;
        break;
      case 'Enter': {
        event.preventDefault();
        const current = entries[position];
        if (current) {
          this.run(current.item, event);
        }
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    this.active.set(entries[next].index);
    afterNextRender(
      () => this.element.nativeElement.querySelector(`#${this.id}-option-${entries[next].index}`)?.scrollIntoView({ block: 'nearest' }),
      { injector: this.injector },
    );
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    const key = this.shortcut().toLowerCase();
    // Alt with Control is AltGr on some keyboards, which types a character; Shift makes another shortcut.
    if (this.inline() || !key || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.isComposing) {
      return;
    }
    if (!cyrMatchesHotkey(event, { key, ctrl: event.ctrlKey, meta: event.metaKey, alt: false, shift: false })) {
      return;
    }
    event.preventDefault();
    this.toggle();
  }

  protected onDialogKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || cyrIsComposing(event)) {
      return;
    }
    // What has the focus used the key already: it closed its list, or cancelled an edit.
    if (event.defaultPrevented) {
      return;
    }
    // The key is for this dialog: one that holds it does not close too.
    event.preventDefault();
    event.stopPropagation();
    this.hide();
  }

  protected onCancel(event: Event): void {
    // A file field in a template has a `cancel` of its own, which bubbles up to here.
    if (event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    this.hide();
  }

  protected onNativeClose(): void {
    // The browser tells it late: after a close from here, when it may be about to open again or open already.
    if (this.untrackModal !== undefined && this.dialog()?.nativeElement.open !== true) {
      this.visible.set(false);
    }
  }

  /** Whether the press of the current click started on the dimmed area. */
  private backdropPressed = false;

  protected onDialogPointerDown(event: PointerEvent): void {
    const dialog = this.dialog()?.nativeElement;
    this.backdropPressed = dialog !== undefined && cyrIsOnBackdrop(event, dialog);
  }

  protected onDialogClick(event: MouseEvent): void {
    const dialog = this.dialog()?.nativeElement;
    // A drag that starts inside (selecting the text of the search) and ends outside is not a click outside.
    const pressed = this.backdropPressed;
    this.backdropPressed = false;
    if (dialog && pressed && cyrIsOnBackdrop(event, dialog)) {
      this.hide();
    }
  }
}

function defaultFilter(item: CyrMenuItem, query: string): boolean {
  return `${item.label ?? ''} ${item.title ?? ''}`.toLowerCase().includes(query);
}
