import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrNextLayer } from '../overlay/overlay';
import { cyrSolidSeverityClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/** A column of the board, with its cards. */
export interface CyrKanbanColumn<T> {
  id: string;
  title: string;
  items: readonly T[];
  /** Most cards the column should hold. Above it, the count of the column warns. */
  limit?: number;
  /** Shown as a narrow rail that only names the column and counts its cards. */
  collapsed?: boolean;
}

/** A place on the board: the id of a column and an index in it. */
export interface CyrKanbanPlace {
  column: string;
  index: number;
}

/** A finished move, as `moved` emits it. */
export interface CyrKanbanMoveEvent<T> {
  item: T;
  from: CyrKanbanPlace;
  to: CyrKanbanPlace;
}

/** A card opened with a click or Enter, as `itemOpen` emits it. */
export interface CyrKanbanOpenEvent<T> {
  item: T;
  column: CyrKanbanColumn<T>;
  index: number;
  originalEvent: Event;
}

export interface CyrKanbanItemContext<T> {
  $implicit: T;
  column: CyrKanbanColumn<T>;
  index: number;
  /** True while this card is being moved. */
  dragging: boolean;
}

export interface CyrKanbanColumnContext<T> {
  $implicit: CyrKanbanColumn<T>;
  count: number;
  /** True when the column holds more cards than its limit. */
  overLimit: boolean;
}

/** Draws each card: `<ng-template cyrKanbanItem let-item let-dragging="dragging">`. */
@Directive({ selector: 'ng-template[cyrKanbanItem]' })
// The card is whatever the app puts in the columns, so the template reads its fields freely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class CyrKanbanItemDirective<T = any> {
  readonly template = inject<TemplateRef<CyrKanbanItemContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: CyrKanbanItemDirective<T>,
    context: unknown,
  ): context is CyrKanbanItemContext<T> {
    return true;
  }
}

/** Replaces the title of each column: `<ng-template cyrKanbanColumnHeader let-column let-count="count">`. */
@Directive({ selector: 'ng-template[cyrKanbanColumnHeader]' })
// The card is whatever the app puts in the columns, so the template reads its fields freely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class CyrKanbanColumnHeaderDirective<T = any> {
  readonly template = inject<TemplateRef<CyrKanbanColumnContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: CyrKanbanColumnHeaderDirective<T>,
    context: unknown,
  ): context is CyrKanbanColumnContext<T> {
    return true;
  }
}

/** Content at the end of each open column, such as a button to add a card. */
@Directive({ selector: 'ng-template[cyrKanbanColumnFooter]' })
// The card is whatever the app puts in the columns, so the template reads its fields freely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class CyrKanbanColumnFooterDirective<T = any> {
  readonly template = inject<TemplateRef<CyrKanbanColumnContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: CyrKanbanColumnFooterDirective<T>,
    context: unknown,
  ): context is CyrKanbanColumnContext<T> {
    return true;
  }
}

/** Buttons at the end of the title of each open column, such as a menu: `<ng-template cyrKanbanColumnActions let-column>`. */
@Directive({ selector: 'ng-template[cyrKanbanColumnActions]' })
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class CyrKanbanColumnActionsDirective<T = any> {
  readonly template = inject<TemplateRef<CyrKanbanColumnContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: CyrKanbanColumnActionsDirective<T>,
    context: unknown,
  ): context is CyrKanbanColumnContext<T> {
    return true;
  }
}

/** Content after the last column, such as a form to add a column: `<ng-template cyrKanbanBoardEnd>`. */
@Directive({ selector: 'ng-template[cyrKanbanBoardEnd]' })
export class CyrKanbanBoardEndDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Returns a copy of the columns with one card moved from one place to another. */
export function cyrMoveKanbanItem<T>(
  columns: readonly CyrKanbanColumn<T>[],
  from: CyrKanbanPlace,
  to: CyrKanbanPlace,
): CyrKanbanColumn<T>[] {
  const source = columns.find((column) => column.id === from.column);
  const item = source?.items[from.index];
  if (source === undefined || item === undefined) {
    return [...columns];
  }
  const removed = columns.map((column) =>
    column.id === from.column
      ? { ...column, items: column.items.filter((_, index) => index !== from.index) }
      : column,
  );
  return removed.map((column) => {
    if (column.id !== to.column) {
      return column;
    }
    const items = [...column.items];
    items.splice(Math.max(0, Math.min(items.length, to.index)), 0, item);
    return { ...column, items };
  });
}

let kanbanSequence = 0;

/**
 * Board of columns whose cards move by dragging (mouse, pen or touch) or with the keyboard: Space picks a card up,
 * the up and down arrows move it in its column, the left and right arrows take it to the next column and Space drops
 * it. Each step is announced. A click or Enter on a card emits itemOpen. Columns can collapse to a rail and warn
 * when they hold more cards than their limit.
 */
@Component({
  selector: 'cyr-kanban',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <p [id]="instructionsId" class="sr-only">{{ texts().kanban.instructions }}</p>
    <div #board [class]="boardClasses()" role="group" [attr.aria-label]="ariaLabel()">
      @for (column of shown(); track column.id; let c = $index) {
        @let count = column.items.length;
        @let over = column.limit !== undefined && count > column.limit;
        @if (column.collapsed) {
          <section
            class="flex w-11 shrink-0 flex-col items-center gap-ui-2 rounded-lg bg-muted/60 py-ui-2"
            [attr.aria-labelledby]="titleId(c)"
            [attr.data-kanban-column]="c"
          >
            <button
              type="button"
              class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
              [attr.aria-label]="format(texts().kanban.expand, column.title)"
              [attr.aria-expanded]="false"
              (click)="toggleColumn(column.id)"
            >
              <cyr-builtin-icon
                icon="chevrons-right"
                sizeClass="size-4"
                class="rtl:rotate-180"
                aria-hidden="true"
              />
            </button>
            <h3 [id]="titleId(c)" class="m-0 text-sm font-medium [writing-mode:vertical-rl]">
              {{ column.title }}
            </h3>
            <span [class]="countClasses(over)">{{ count }}</span>
          </section>
        } @else {
          <section
            [class]="columnClasses()"
            [attr.aria-labelledby]="titleId(c)"
            [attr.data-kanban-column]="c"
          >
            <div class="flex min-h-8 items-center gap-ui-2 px-ui-1">
              <h3 [id]="titleId(c)" class="m-0 min-w-0 flex-1 truncate text-sm font-medium">
                @if (headerTemplate(); as header) {
                  <ng-container
                    *ngTemplateOutlet="
                      header.template;
                      context: { $implicit: column, count, overLimit: over }
                    "
                  />
                } @else {
                  {{ column.title }}
                }
              </h3>
              <span [class]="countClasses(over)">
                {{
                  column.limit === undefined
                    ? count
                    : format(texts().kanban.limit, count, column.limit)
                }}
                @if (over) {
                  <span class="sr-only">{{ texts().kanban.overLimit }}</span>
                }
              </span>
              @if (actionsTemplate(); as actions) {
                <ng-container
                  *ngTemplateOutlet="
                    actions.template;
                    context: { $implicit: column, count, overLimit: over }
                  "
                />
              }
              @if (collapsible()) {
                <button
                  type="button"
                  class="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  [attr.aria-label]="format(texts().kanban.collapse, column.title)"
                  [attr.aria-expanded]="true"
                  (click)="toggleColumn(column.id)"
                >
                  <cyr-builtin-icon
                    icon="chevrons-left"
                    sizeClass="size-4"
                    class="rtl:rotate-180"
                    aria-hidden="true"
                  />
                </button>
              }
            </div>
            <ul
              class="m-0 flex min-h-16 flex-1 list-none flex-col gap-ui-2 p-0"
              [attr.aria-labelledby]="titleId(c)"
            >
              @for (item of column.items; track trackBy()(item); let i = $index) {
                <li
                  [class]="itemClasses(c, i)"
                  [attr.tabindex]="disabled() ? null : 0"
                  [attr.aria-describedby]="instructionsId"
                  [attr.data-kanban-item]="c + ':' + i"
                  [attr.data-dragging]="isMoving(c, i) ? '' : null"
                  (pointerdown)="onPointerDown($event, c, i)"
                  (click)="onClick($event, c, i)"
                  (keydown)="onKeydown($event, c, i)"
                  (blur)="onBlur()"
                >
                  @if (itemTemplate(); as tpl) {
                    <ng-container
                      *ngTemplateOutlet="
                        tpl.template;
                        context: { $implicit: item, column, index: i, dragging: isMoving(c, i) }
                      "
                    />
                  } @else {
                    {{ itemLabel()(item) }}
                  }
                </li>
              } @empty {
                <li
                  class="flex min-h-16 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground"
                >
                  {{ texts().kanban.empty }}
                </li>
              }
            </ul>
            @if (footerTemplate(); as footer) {
              <ng-container
                *ngTemplateOutlet="
                  footer.template;
                  context: { $implicit: column, count, overLimit: over }
                "
              />
            }
          </section>
        }
      }
      @if (endTemplate(); as end) {
        <div class="w-72 shrink-0 self-start">
          <ng-container *ngTemplateOutlet="end.template" />
        </div>
      }
    </div>
    <div class="sr-only" aria-live="assertive" aria-atomic="true">{{ announcement() }}</div>
  `,
  host: { class: 'block font-theme text-ui cyr-chrome' },
})
export class CyrKanbanComponent<T = unknown> {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** The columns and their cards. Supports two-way binding: moves and collapses update it. */
  readonly columns = model.required<readonly CyrKanbanColumn<T>[]>();
  /** Shows a button on each column to collapse it to a rail. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Name of the board for screen readers. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Text that names a card in the announcements. By default, the card as text. */
  readonly itemLabel = input<(item: T) => string>((item) => String(item));
  /** Identity of each card for the loops. By default, the card itself. */
  readonly trackBy = input<(item: T) => unknown>((item) => item);
  readonly class = input('');
  /** Classes added to each open column. */
  readonly columnClass = input('');
  /** Classes added to each card. */
  readonly itemClass = input('');
  readonly moved = output<CyrKanbanMoveEvent<T>>();
  /** Emits when a card is clicked or Enter is pressed on it, for example to open its details. */
  readonly itemOpen = output<CyrKanbanOpenEvent<T>>();

  protected readonly itemTemplate = contentChild(CyrKanbanItemDirective);
  protected readonly headerTemplate = contentChild(CyrKanbanColumnHeaderDirective);
  protected readonly footerTemplate = contentChild(CyrKanbanColumnFooterDirective);
  protected readonly actionsTemplate = contentChild(CyrKanbanColumnActionsDirective);
  protected readonly endTemplate = contentChild(CyrKanbanBoardEndDirective);
  /** Set when a drag ends, so the click that the browser sends after it does not open the card. */
  private dragEnded = false;

  private readonly id = `cyr-kanban-${++kanbanSequence}`;
  protected readonly instructionsId = `${this.id}-help`;
  /** The moving card and the place it was taken from. The card is what counts: the columns can change while it moves. */
  private readonly grabbed = signal<{ item: T; from: CyrKanbanPlace } | null>(null);
  /** Place the moving card goes to; null until it leaves its place. */
  private readonly target = signal<CyrKanbanPlace | null>(null);
  /** Stops following the pointer. */
  private release: (() => void) | undefined;
  private pointer: {
    id: number;
    startX: number;
    startY: number;
    started: boolean;
    /** Where the pointer took the card, from its top left corner. */
    offsetX: number;
    offsetY: number;
    card: HTMLElement;
  } | null = null;
  /** True while a card follows the pointer: its place in the list shows as a gap. */
  private readonly dragging = signal(false);
  /** The copy of the card that follows the pointer. */
  private ghost: HTMLElement | null = null;
  protected readonly announcement = signal('');

  /** Where the moving card is in the columns now, as indexes; null when nothing moves or the card is gone. */
  private readonly from = computed<{ c: number; i: number } | null>(() => {
    const grabbed = this.grabbed();
    if (grabbed === null) {
      return null;
    }
    const columns = this.columns();
    const trackBy = this.trackBy();
    const key = trackBy(grabbed.item);
    // Its first place goes first, for a board with the same value twice.
    const { column, index } = grabbed.from;
    const first = columns.findIndex((item) => item.id === column);
    const items = columns[first]?.items ?? [];
    if (index < items.length && trackBy(items[index]) === key) {
      return { c: first, i: index };
    }
    for (const [c, { items }] of columns.entries()) {
      const i = items.findIndex((item) => trackBy(item) === key);
      if (i >= 0) {
        return { c, i };
      }
    }
    return null;
  });
  /** Where the moving card is shown, as indexes. */
  private readonly to = computed<{ c: number; i: number } | null>(() => {
    const from = this.from();
    const target = this.target();
    if (from === null || target === null) {
      return from;
    }
    const columns = this.columns();
    const c = columns.findIndex((column) => column.id === target.column);
    // The column it was over is gone: the card is back at its place.
    if (c < 0) {
      return from;
    }
    return { c, i: Math.min(target.index, columns[c].items.length - (c === from.c ? 1 : 0)) };
  });

  /** The board as it looks while moving: the card already at its new place. */
  protected readonly shown = computed(() => {
    const from = this.from();
    const to = this.to();
    const columns = this.columns();
    if (from === null || to === null || (from.c === to.c && from.i === to.i)) {
      return columns;
    }
    return cyrMoveKanbanItem(columns, this.place(from), this.place(to));
  });

  protected readonly boardClasses = computed(() =>
    cn('flex items-stretch gap-ui-3 overflow-x-auto pb-ui-2', this.class()),
  );
  protected readonly columnClasses = computed(() =>
    cn('flex w-72 shrink-0 flex-col gap-ui-2 rounded-lg bg-muted/60 p-ui-2', this.columnClass()),
  );

  protected format = cyrFormat;

  constructor() {
    // The moving card left the board: there is nothing to drop.
    effect(() => {
      if (this.grabbed() !== null && this.from() === null) {
        untracked(() => {
          this.release?.();
          this.grabbed.set(null);
          this.announcement.set('');
        });
      }
    });
    // Moving an element takes the focus from it, whether the keys or a change of the columns move it.
    afterRenderEffect(() => {
      this.shown();
      const to = this.to();
      if (to !== null && this.pointer === null) {
        this.cardElement(to.c, to.i)?.focus();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.release?.();
      this.grabbed.set(null);
    });
  }

  protected titleId(column: number): string {
    return `${this.id}-column-${column}`;
  }

  protected isMoving(column: number, index: number): boolean {
    const to = this.to();
    return this.from() !== null && to !== null && to.c === column && to.i === index;
  }

  protected countClasses(over: boolean): string {
    return cn(
      'shrink-0 rounded-full px-1.5 text-xs font-medium tabular-nums',
      over ? cyrSolidSeverityClass.danger : 'bg-background text-muted-foreground',
    );
  }

  protected itemClasses(column: number, index: number): string {
    const moving = this.isMoving(column, index);
    return cn(
      'relative select-none rounded-md border border-border bg-card p-ui-3 text-card-foreground shadow-xs outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring',
      !this.disabled() && 'cursor-grab touch-none',
      // Dragged with the pointer, the card leaves a dashed gap where it will land; picked with the keyboard, it stands out.
      moving &&
        this.dragging() &&
        'border-dashed border-primary/60 bg-primary/5 shadow-none [&>*]:invisible',
      moving &&
        !this.dragging() &&
        'z-10 cursor-grabbing border-primary shadow-lg ring-2 ring-primary/40',
      this.disabled() && 'opacity-60',
      this.itemClass(),
    );
  }

  protected toggleColumn(id: string): void {
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === id ? { ...column, collapsed: !column.collapsed } : column,
      ),
    );
  }

  private place(position: { c: number; i: number }): CyrKanbanPlace {
    return { column: this.columns()[position.c]?.id ?? '', index: position.i };
  }

  /** Indexes of the columns that take cards: the open ones. */
  private openColumns(): number[] {
    return this.columns()
      .map((column, index) => (column.collapsed ? -1 : index))
      .filter((index) => index >= 0);
  }

  // Keyboard ------------------------------------------------------------------

  protected onKeydown(event: KeyboardEvent, column: number, index: number): void {
    if (this.disabled() || event.target !== event.currentTarget) {
      return;
    }
    const picked = this.from() !== null;
    if (event.key === 'Enter' && !picked) {
      event.preventDefault();
      this.open(event, column, index);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (picked) {
        this.drop();
      } else {
        this.grab(this.columns()[column].items[index], column, index);
        this.announce('grabbed');
      }
      return;
    }
    if (event.key === 'Escape' && picked) {
      event.preventDefault();
      this.cancel();
      return;
    }
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const open = this.openColumns();
    const at = open.indexOf(column);
    const shown = this.shown();
    let next: { c: number; i: number } | null = null;
    const sizeOf = (c: number) => shown[c].items.length;
    switch (event.key) {
      case 'ArrowUp':
        next = { c: column, i: index - 1 };
        break;
      case 'ArrowDown':
        next = { c: column, i: index + 1 };
        break;
      case 'Home':
        next = { c: column, i: 0 };
        break;
      case 'End':
        next = { c: column, i: sizeOf(column) - 1 };
        break;
      case 'ArrowLeft':
      case 'ArrowRight': {
        const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
        const target = open[at + step];
        if (target === undefined) {
          event.preventDefault();
          return;
        }
        // Picked up, the card can go to the end of the next column; moving the focus, it needs a card there.
        const size = sizeOf(target) + (picked ? 1 : 0);
        if (size === 0) {
          event.preventDefault();
          return;
        }
        next = { c: target, i: Math.min(index, size - 1) };
        break;
      }
    }
    if (next === null) {
      return;
    }
    event.preventDefault();
    if (picked) {
      const max = next.c === column ? sizeOf(column) - 1 : sizeOf(next.c);
      next.i = Math.max(0, Math.min(max, next.i));
      this.target.set(this.place(next));
      this.announce('moved');
    } else {
      next.i = Math.max(0, Math.min(sizeOf(next.c) - 1, next.i));
      this.focusCard(next.c, next.i);
    }
  }

  protected onBlur(): void {
    // Leaving the board while moving with the keyboard cancels the move.
    queueMicrotask(() => {
      const root = this.host.nativeElement;
      if (
        this.grabbed() !== null &&
        this.pointer === null &&
        !root.contains(root.ownerDocument.activeElement)
      ) {
        this.cancel();
      }
    });
  }

  // Opening -------------------------------------------------------------------

  protected onClick(event: MouseEvent, column: number, index: number): void {
    if (this.dragEnded) {
      this.dragEnded = false;
      return;
    }
    // Controls inside the card do their own thing.
    if (
      (event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable]')
    ) {
      return;
    }
    this.open(event, column, index);
  }

  private open(event: Event, column: number, index: number): void {
    const current = this.columns()[column];
    const item = current?.items[index];
    if (item !== undefined) {
      this.itemOpen.emit({ item, column: current, index, originalEvent: event });
    }
  }

  // Pointer -------------------------------------------------------------------

  protected onPointerDown(event: PointerEvent, column: number, index: number): void {
    // Another finger does not take over the drag.
    if (this.disabled() || event.button !== 0 || (this.pointer !== null && !event.isPrimary)) {
      return;
    }
    const card = event.currentTarget as HTMLElement;
    const handle = card.querySelector('[cyrKanbanHandle]');
    if (handle !== null && !handle.contains(event.target as Node)) {
      return;
    }
    if (
      handle === null &&
      (event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable]')
    ) {
      return;
    }
    const view = card.ownerDocument.defaultView;
    if (view === null) {
      return;
    }
    if (this.pointer !== null) {
      // The end of the last drag never came, as when the browser opens a dialog over the page.
      this.release?.();
      this.grabbed.set(null);
    }
    const rect = card.getBoundingClientRect();
    this.pointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      started: false,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      card,
    };
    // The card under the pointer now: the columns may change before the drag starts.
    const item = this.shown()[column].items[index];
    const move = (e: PointerEvent): void => this.onPointerMove(e, item, column, index);
    this.release = () => {
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', cancel);
      view.removeEventListener('keydown', escape, true);
      this.pointer = null;
      this.release = undefined;
      this.endDrag();
    };
    const stop = (dropped: boolean): void => {
      const started = this.pointer?.started;
      this.release?.();
      if (started) {
        this.dragEnded = true;
        // The click after a drag, if any, comes right away.
        setTimeout(() => (this.dragEnded = false));
      }
      if (started && dropped) {
        this.drop();
      } else if (started) {
        this.cancel();
      }
    };
    const up = (e: PointerEvent): void => {
      if (e.pointerId === event.pointerId) {
        stop(true);
      }
    };
    const cancel = (e: PointerEvent): void => {
      if (e.pointerId === event.pointerId) {
        stop(false);
      }
    };
    // Escape while dragging puts the card back.
    const escape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && this.pointer?.started) {
        e.preventDefault();
        e.stopPropagation();
        stop(false);
      }
    };
    view.addEventListener('pointermove', move);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', cancel);
    view.addEventListener('keydown', escape, true);
  }

  private onPointerMove(event: PointerEvent, item: T, column: number, index: number): void {
    const pointer = this.pointer;
    if (pointer === null || event.pointerId !== pointer.id) {
      return;
    }
    if (!pointer.started) {
      // A few pixels of margin keep clicks and taps from starting a drag.
      if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) < 5) {
        return;
      }
      pointer.started = true;
      this.startDrag(pointer.card, event);
      this.grab(item, column, index);
    }
    event.preventDefault();
    this.placeGhost(event);
    const root = this.host.nativeElement;
    // The column under the pointer, or the nearest open one beside it.
    const sections = [...root.querySelectorAll<HTMLElement>('section[data-kanban-column]')].filter(
      (section) => !this.columns()[Number(section.dataset['kanbanColumn'])]?.collapsed,
    );
    let target: HTMLElement | null = null;
    let distance = Infinity;
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      const gap =
        event.clientX < rect.left
          ? rect.left - event.clientX
          : event.clientX > rect.right
            ? event.clientX - rect.right
            : 0;
      if (gap < distance) {
        distance = gap;
        target = section;
      }
    }
    if (target === null) {
      return;
    }
    const c = Number(target.dataset['kanbanColumn']);
    // The new place is the number of other cards of that column whose middle the pointer has passed.
    const cards = [...target.querySelectorAll<HTMLElement>('li[data-kanban-item]')].filter(
      (card) => !card.hasAttribute('data-dragging'),
    );
    const i = cards.filter((card) => {
      const rect = card.getBoundingClientRect();
      return event.clientY > rect.top + rect.height / 2;
    }).length;
    const current = this.to();
    if (current !== null && (current.c !== c || current.i !== i)) {
      this.target.set(this.place({ c, i }));
    }
    this.scrollNear(event.clientX);
  }

  /** Makes the copy of the card that follows the pointer, above everything else on the page. */
  private startDrag(card: HTMLElement, event: PointerEvent): void {
    const doc = card.ownerDocument;
    const rect = card.getBoundingClientRect();
    const ghost = card.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('tabindex');
    ghost.removeAttribute('data-kanban-item');
    ghost.setAttribute('aria-hidden', 'true');
    // The copy lives outside the board, so it takes the fonts and sizes of the board with it.
    ghost.className = cn(
      card.className,
      this.host.nativeElement.className,
      'pointer-events-none fixed m-0 cursor-grabbing shadow-xl',
    );
    Object.assign(ghost.style, {
      left: '0px',
      top: '0px',
      width: `${rect.width}px`,
      listStyle: 'none',
      zIndex: String(cyrNextLayer()),
      rotate: this.reducedMotion(doc) ? '0deg' : '2deg',
    });
    doc.body.appendChild(ghost);
    this.ghost = ghost;
    doc.body.style.setProperty('cursor', 'grabbing');
    doc.body.style.setProperty('user-select', 'none');
    this.dragging.set(true);
    this.placeGhost(event);
  }

  private placeGhost(event: PointerEvent): void {
    const pointer = this.pointer;
    if (this.ghost === null || pointer === null) {
      return;
    }
    this.ghost.style.translate = `${event.clientX - pointer.offsetX}px ${event.clientY - pointer.offsetY}px`;
  }

  private endDrag(): void {
    const ghost = this.ghost;
    if (ghost !== null) {
      ghost.ownerDocument.body.style.removeProperty('cursor');
      ghost.ownerDocument.body.style.removeProperty('user-select');
      ghost.remove();
      this.ghost = null;
    }
    this.dragging.set(false);
  }

  private reducedMotion(doc: Document): boolean {
    return doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  /** Scrolls the board sideways while a card is dragged near its edges. */
  private scrollNear(x: number): void {
    const board = this.host.nativeElement.querySelector<HTMLElement>('[role="group"]');
    if (board === null || board.scrollWidth <= board.clientWidth) {
      return;
    }
    const rect = board.getBoundingClientRect();
    const edge = 48;
    if (x < rect.left + edge) {
      board.scrollLeft -= 12;
    } else if (x > rect.right - edge) {
      board.scrollLeft += 12;
    }
  }

  // Shared --------------------------------------------------------------------

  /** Starts moving a card, at the place it is at. */
  private grab(item: T, column: number, index: number): void {
    this.target.set(null);
    this.grabbed.set({ item, from: this.place({ c: column, i: index }) });
  }

  private announce(kind: 'grabbed' | 'moved'): void {
    const to = this.to();
    if (to === null) {
      return;
    }
    const column = this.shown()[to.c];
    const total = column.items.length;
    const texts = this.texts().kanban;
    if (kind === 'grabbed') {
      this.announcement.set(
        cyrFormat(
          texts.grabbed,
          this.itemLabel()(column.items[to.i]),
          column.title,
          to.i + 1,
          total,
        ),
      );
    } else {
      this.announcement.set(cyrFormat(texts.moved, column.title, to.i + 1, total));
    }
  }

  private drop(): void {
    const from = this.from();
    const to = this.to();
    this.grabbed.set(null);
    if (from === null || to === null) {
      return;
    }
    const columns = this.columns();
    const item = columns[from.c].items[from.i];
    if (from.c !== to.c || from.i !== to.i) {
      const event = { item, from: this.place(from), to: this.place(to) };
      this.columns.set(cyrMoveKanbanItem(columns, event.from, event.to));
      this.moved.emit(event);
    }
    const column = this.columns()[to.c];
    this.announcement.set(
      cyrFormat(
        this.texts().kanban.dropped,
        this.itemLabel()(item),
        column.title,
        to.i + 1,
        column.items.length,
      ),
    );
    this.focusCard(to.c, to.i);
  }

  private cancel(): void {
    const from = this.from();
    this.grabbed.set(null);
    if (from === null) {
      return;
    }
    const column = this.columns()[from.c];
    this.announcement.set(
      cyrFormat(
        this.texts().kanban.cancelled,
        this.itemLabel()(column.items[from.i]),
        column.title,
        from.i + 1,
      ),
    );
    this.focusCard(from.c, from.i);
  }

  /** Focuses a card once the board shows it: a card that changes column is a new element. */
  private focusCard(column: number, index: number): void {
    afterNextRender(() => this.cardElement(column, index)?.focus(), { injector: this.injector });
  }

  private cardElement(column: number, index: number): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(
      `li[data-kanban-item="${column}:${index}"]`,
    );
  }
}
