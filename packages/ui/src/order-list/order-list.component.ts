import {
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export interface CyrOrderListItemContext<T> {
  $implicit: T;
  index: number;
  selected: boolean;
}

export interface CyrOrderListReorderEvent<T> {
  /** The list in its new order. */
  value: readonly T[];
  /** Items that moved. */
  items: readonly T[];
}

export type CyrOrderListControlsPosition = 'start' | 'end' | 'none';

/** Replaces the content of each item: `<ng-template cyrOrderListItem let-item let-selected="selected">`. */
@Directive({ selector: 'ng-template[cyrOrderListItem]' })
export class CyrOrderListItemDirective<T = any> {
  readonly template = inject<TemplateRef<CyrOrderListItemContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_d: CyrOrderListItemDirective<T>, context: unknown): context is CyrOrderListItemContext<T> {
    return true;
  }
}

let nextId = 0;

/**
 * List the user sorts: select items and move them with the buttons, the keyboard (Alt + arrows)
 * or by dragging them.
 */
@Component({
  selector: 'cyr-order-list',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div [class]="rootClasses()">
      @if (controls() !== 'none') {
        <div class="flex shrink-0 flex-col justify-center gap-1" role="group" [attr.aria-label]="header() ?? null">
          @for (action of actions; track action.key) {
            <button
              type="button"
              class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              [attr.aria-label]="texts().pickList[action.key]"
              [attr.aria-controls]="id + '-list'"
              [disabled]="disabled() || !canMove(action.direction)"
              (click)="move(action.key)"
            >
              <cyr-builtin-icon [icon]="action.icon" sizeClass="size-4" aria-hidden="true" />
            </button>
          }
        </div>
      }
      <div class="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-background">
        @if (header()) {
          <div [id]="id + '-header'" class="border-b border-border px-3 py-2 text-sm font-semibold">{{ header() }}</div>
        }
        @if (filter()) {
          <div class="border-b border-border p-2">
            <input
              type="search"
              class="h-8 w-full rounded-md border border-input bg-transparent shadow-field px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              [placeholder]="filterPlaceholder() ?? texts().pickList.filter"
              [attr.aria-label]="filterPlaceholder() ?? texts().pickList.filter"
              [attr.aria-controls]="id + '-list'"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
            />
          </div>
        }
        <ul
          [id]="id + '-list'"
          role="listbox"
          aria-multiselectable="true"
          [attr.aria-label]="ariaLabel() ?? (header() ? null : texts().pickList.source)"
          [attr.aria-labelledby]="!ariaLabel() && header() ? id + '-header' : null"
          [attr.aria-disabled]="disabled() || null"
          [attr.aria-activedescendant]="activeIndex() !== null ? id + '-option-' + activeIndex() : null"
          [tabindex]="disabled() ? -1 : 0"
          [class]="listClasses()"
          [style.max-height]="scrollHeight()"
          (keydown)="onKeydown($event)"
          (focus)="onFocus()"
        >
          @for (entry of shown(); track entry.index) {
            <li
              #option
              role="option"
              [id]="id + '-option-' + entry.index"
              [attr.aria-selected]="isSelected(entry.item)"
              [draggable]="dragDrop() && !disabled() && !query()"
              [class]="optionClasses(entry.item, entry.index)"
              (click)="onOptionClick($event, entry.index)"
              (dragstart)="onDragStart($event, entry.index)"
              (dragover)="onDragOver($event, entry.index)"
              (drop)="onDrop($event, entry.index)"
              (dragend)="dragged.set(null); dropAt.set(null)"
            >
              @if (itemTemplate(); as custom) {
                <ng-container
                  [ngTemplateOutlet]="custom.template"
                  [ngTemplateOutletContext]="{ $implicit: entry.item, index: entry.index, selected: isSelected(entry.item) }"
                />
              } @else {
                {{ labelOf(entry.item) }}
              }
            </li>
          } @empty {
            <li role="presentation" class="px-3 py-6 text-center text-sm text-muted-foreground">
              {{ query() ? texts().pickList.emptyFilter : (emptyMessage() ?? texts().pickList.empty) }}
            </li>
          }
        </ul>
      </div>
    </div>
    <span class="sr-only" aria-live="polite">{{ announcement() }}</span>
  `,
  host: { class: 'cyr-chrome block' },
})
export class CyrOrderListComponent<T = unknown> {
  /** Items, in order. Supports two-way binding. */
  readonly value = model<readonly T[]>([]);
  /** Selected items. Supports two-way binding. */
  readonly selection = model<readonly T[]>([]);
  /** Property shown as the text of an item, when items are objects. */
  readonly optionLabel = input('label');
  /** Property that identifies an item; compares by reference when empty. */
  readonly dataKey = input<string | undefined>(undefined);
  readonly header = input<string | undefined>(undefined);
  /** Shows a search box. Moving is off while it filters. */
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterPlaceholder = input<string | undefined>(undefined);
  /** Lets the items be dragged to a new place. */
  readonly dragDrop = input(false, { transform: booleanAttribute });
  /** Side of the move buttons. */
  readonly controls = input<CyrOrderListControlsPosition>('start');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Maximum height of the list, as a CSS length. */
  readonly scrollHeight = input<string>('16rem');
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Extra classes for the list. */
  readonly listClass = input<string | undefined>(undefined);

  readonly reorder = output<CyrOrderListReorderEvent<T>>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly itemTemplate = contentChild(CyrOrderListItemDirective);
  private readonly options = viewChildren<ElementRef<HTMLElement>>('option');

  protected readonly id = `cyr-order-list-${nextId++}`;
  protected readonly query = signal('');
  protected readonly activeIndex = signal<number | null>(null);
  /** Item being dragged and the index it was taken from. The item is what counts: the list can change meanwhile. */
  protected readonly dragged = signal<{ item: T; index: number } | null>(null);
  private readonly dragFrom = computed(() => {
    const dragged = this.dragged();
    if (dragged === null) {
      return null;
    }
    const value = this.value();
    // Its first place goes first, for a list with the same value twice.
    if (dragged.index < value.length && this.same(value[dragged.index], dragged.item)) {
      return dragged.index;
    }
    const index = value.findIndex((item) => this.same(item, dragged.item));
    return index < 0 ? null : index;
  });
  protected readonly dropAt = signal<number | null>(null);
  protected readonly announcement = signal('');
  /** Item a Shift click selects from. Kept as the item, not its place: moving or filtering changes it. */
  private anchor: { item: T } | null = null;

  protected readonly actions = [
    { key: 'moveTop', icon: 'chevrons-up', direction: -1 },
    { key: 'moveUp', icon: 'chevron-up', direction: -1 },
    { key: 'moveDown', icon: 'chevron-down', direction: 1 },
    { key: 'moveBottom', icon: 'chevrons-down', direction: 1 },
  ] as const;

  protected readonly shown = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.value()
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !query || this.labelOf(item).toLowerCase().includes(query));
  });

  protected rootClasses(): string {
    return cn('flex gap-2', this.controls() === 'end' && 'flex-row-reverse');
  }

  protected listClasses(): string {
    return cn('flex flex-col gap-0.5 overflow-y-auto p-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', this.listClass());
  }

  protected optionClasses(item: T, index: number): string {
    return cn(
      'flex cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent',
      this.isSelected(item) && 'bg-primary/10 text-foreground hover:bg-primary/15',
      this.activeIndex() === index && 'ring-2 ring-inset ring-ring',
      this.dragFrom() === index && 'opacity-50',
      this.dropAt() === index && this.dragFrom() !== index && 'shadow-[inset_0_2px_0_var(--color-primary)]',
      this.disabled() && 'pointer-events-none opacity-60',
    );
  }

  protected labelOf(item: T): string {
    if (item !== null && typeof item === 'object') {
      return String((item as Record<string, unknown>)[this.optionLabel()] ?? '');
    }
    return String(item ?? '');
  }

  /** What identifies an item: its dataKey, or the item itself. */
  private keyOf(item: T): unknown {
    const key = this.dataKey();
    return key && item !== null && typeof item === 'object' ? (item as Record<string, unknown>)[key] : item;
  }

  private same(a: T, b: T): boolean {
    return this.keyOf(a) === this.keyOf(b);
  }

  private readonly selectedKeys = computed(() => new Set(this.selection().map((item) => this.keyOf(item))));

  protected isSelected(item: T): boolean {
    return this.selectedKeys().has(this.keyOf(item));
  }

  private readonly selectedIndexes = computed(() =>
    this.value()
      .map((item, index) => (this.isSelected(item) ? index : -1))
      .filter((index) => index >= 0),
  );

  protected canMove(direction: number): boolean {
    if (this.query()) {
      return false;
    }
    const chosen = new Set(this.selectedIndexes());
    const last = this.value().length - 1;
    // Something can move when a selected item has an unselected neighbor on that side.
    return [...chosen].some((index) => {
      const neighbor = index + direction;
      return neighbor >= 0 && neighbor <= last && !chosen.has(neighbor);
    });
  }

  /** Moves the selected items. */
  move(action: 'moveTop' | 'moveUp' | 'moveDown' | 'moveBottom'): void {
    const list = [...this.value()];
    const chosen = new Set(this.selectedIndexes());
    if (chosen.size === 0 || this.query()) {
      return;
    }
    const picked = list.filter((_, index) => chosen.has(index));
    const rest = list.filter((_, index) => !chosen.has(index));
    let next: T[];
    switch (action) {
      case 'moveTop':
        next = [...picked, ...rest];
        break;
      case 'moveBottom':
        next = [...rest, ...picked];
        break;
      case 'moveUp':
      case 'moveDown': {
        // A selected item swaps with an unselected neighbor; blocks of selected items move together.
        const entries = list.map((item, index) => ({ item, selected: chosen.has(index) }));
        if (action === 'moveUp') {
          for (let i = 1; i < entries.length; i++) {
            if (entries[i].selected && !entries[i - 1].selected) {
              [entries[i - 1], entries[i]] = [entries[i], entries[i - 1]];
            }
          }
        } else {
          for (let i = entries.length - 2; i >= 0; i--) {
            if (entries[i].selected && !entries[i + 1].selected) {
              [entries[i], entries[i + 1]] = [entries[i + 1], entries[i]];
            }
          }
        }
        next = entries.map((entry) => entry.item);
        break;
      }
    }
    this.commit(next, picked);
  }

  private commit(next: T[], moved: readonly T[]): void {
    if (next.every((item, index) => item === this.value()[index])) {
      return;
    }
    const active = this.activeIndex();
    const activeItem = active !== null ? this.value()[active] : undefined;
    this.value.set(next);
    if (activeItem !== undefined) {
      this.activeIndex.set(next.indexOf(activeItem));
    }
    this.reorder.emit({ value: next, items: moved });
    this.announcement.set(this.texts().pickList.reordered);
  }

  protected onFocus(): void {
    if (this.activeIndex() === null && this.shown().length > 0) {
      this.activeIndex.set(this.selectedIndexes()[0] ?? this.shown()[0].index);
    }
  }

  protected onOptionClick(event: MouseEvent, index: number): void {
    const item = this.value()[index];
    this.activeIndex.set(index);
    const shown = this.shown();
    const anchor = this.anchor;
    const from = anchor === null ? -1 : shown.findIndex((entry) => this.same(entry.item, anchor.item));
    if (event.shiftKey && from >= 0) {
      const to = shown.findIndex((entry) => entry.index === index);
      this.selection.set(shown.slice(Math.min(from, to), Math.max(from, to) + 1).map((entry) => entry.item));
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      this.toggle(item);
    } else {
      this.selection.set(this.isSelected(item) && this.selection().length === 1 ? [] : [item]);
    }
    this.anchor = { item };
  }

  private toggle(item: T): void {
    this.selection.update((chosen) => (this.isSelected(item) ? chosen.filter((entry) => !this.same(entry, item)) : [...chosen, item]));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const shown = this.shown();
    if (shown.length === 0 || this.disabled()) {
      return;
    }
    const position = shown.findIndex((entry) => entry.index === this.activeIndex());
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      if (position >= 0 && !this.isSelected(shown[position].item)) {
        this.selection.set([shown[position].item]);
      }
      this.move(event.key === 'ArrowUp' ? 'moveUp' : 'moveDown');
      this.scrollToActive();
      return;
    }
    let next = position;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(position + 1, shown.length - 1);
        break;
      case 'ArrowUp':
        next = Math.max(position - 1, 0);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = shown.length - 1;
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        if (position >= 0) {
          this.toggle(shown[position].item);
          this.anchor = { item: shown[position].item };
        }
        return;
      case 'a':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          this.selection.set(shown.map((entry) => entry.item));
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    this.activeIndex.set(shown[next].index);
    if (event.shiftKey) {
      this.toggle(shown[next].item);
    }
    this.scrollToActive();
  }

  private scrollToActive(): void {
    queueMicrotask(() => {
      const active = this.activeIndex();
      this.options()
        .find(({ nativeElement }) => nativeElement.id === `${this.id}-option-${active}`)
        ?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }

  protected onDragStart(event: DragEvent, index: number): void {
    this.dragged.set({ item: this.value()[index], index });
    event.dataTransfer?.setData('text/plain', String(index));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  protected onDragOver(event: DragEvent, index: number): void {
    if (this.dragFrom() === null) {
      return;
    }
    event.preventDefault();
    this.dropAt.set(index);
  }

  protected onDrop(event: DragEvent, index: number): void {
    const from = this.dragFrom();
    this.dragged.set(null);
    this.dropAt.set(null);
    if (from === null || from === index) {
      return;
    }
    event.preventDefault();
    const next = [...this.value()];
    const [item] = next.splice(from, 1);
    next.splice(index, 0, item);
    this.commit(next, [item]);
    this.activeIndex.set(index);
  }
}
