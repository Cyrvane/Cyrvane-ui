import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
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
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export type CyrSortableOrientation = 'vertical' | 'horizontal';

export interface CyrSortableItemContext<T> {
  $implicit: T;
  index: number;
  /** True while this item is being moved. */
  dragging: boolean;
}

/** A finished move, as `moved` emits it. */
export interface CyrSortableMoveEvent<T> {
  item: T;
  from: number;
  to: number;
}

let sortableSequence = 0;

/** Returns a copy of the list with one item moved. */
export function cyrMoveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

/**
 * List that the user can reorder by dragging (mouse, pen or touch) or with the keyboard:
 * Space picks an item up, the arrows move it and Space drops it. Each step is announced.
 * The `#item` template renders each item; an element with `cyrSortableHandle` limits the drag to it.
 */
@Component({
  selector: 'cyr-sortable-list',
  imports: [NgTemplateOutlet],
  template: `
    <p [id]="instructionsId" class="sr-only">{{ texts().sortableList.instructions }}</p>
    <ul [class]="listClasses()" [attr.aria-label]="ariaLabel()">
      @for (item of shown(); track trackBy()(item); let index = $index) {
        <li
          #row
          [class]="itemClasses(index)"
          [attr.tabindex]="disabled() ? null : 0"
          [attr.aria-describedby]="instructionsId"
          [attr.data-dragging]="moving() === index ? '' : null"
          (pointerdown)="onPointerDown($event, index)"
          (keydown)="onKeydown($event, index)"
          (blur)="onBlur()"
        >
          @if (itemTemplate(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item, index, dragging: moving() === index }" />
          } @else {
            {{ item }}
          }
        </li>
      }
    </ul>
    <div class="sr-only" aria-live="assertive" aria-atomic="true">{{ announcement() }}</div>
  `,
  host: { class: 'block font-theme text-ui cyr-chrome' },
})
export class CyrSortableListComponent<T = unknown> {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly items = model.required<readonly T[]>();
  readonly orientation = input<CyrSortableOrientation>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Name of the list for screen readers. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Text that names an item in the announcements. By default, the item as text. */
  readonly itemLabel = input<(item: T) => string>((item) => String(item));
  /** Identity of each item for the loop. By default, the item itself. */
  readonly trackBy = input<(item: T) => unknown>((item) => item);
  readonly class = input('');
  readonly itemClass = input('');
  readonly moved = output<CyrSortableMoveEvent<T>>();

  protected readonly itemTemplate = contentChild<TemplateRef<CyrSortableItemContext<T>>>('item');
  private readonly rows = viewChildren<ElementRef<HTMLLIElement>>('row');

  protected readonly instructionsId = `cyr-sortable-${++sortableSequence}-help`;
  /** Index the moving item started at, and the index it is over now. */
  private readonly from = signal<number | null>(null);
  private readonly to = signal<number | null>(null);
  private pointer: { id: number; startX: number; startY: number; started: boolean } | null = null;
  protected readonly announcement = signal('');

  /** The list as it looks while moving: the item already at its new place. */
  protected readonly shown = computed(() => {
    const from = this.from();
    const to = this.to();
    return from === null || to === null || from === to ? this.items() : cyrMoveItem(this.items(), from, to);
  });
  protected readonly moving = computed(() => (this.from() === null ? null : this.to()));

  protected readonly listClasses = computed(() =>
    cn('m-0 flex list-none gap-ui-2 p-0', this.orientation() === 'vertical' ? 'flex-col' : 'flex-row flex-wrap', this.class()),
  );

  protected itemClasses(index: number): string {
    const moving = this.moving() === index;
    return cn(
      'relative select-none rounded-md border border-border bg-card px-ui-3 py-ui-2 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring',
      !this.disabled() && 'cursor-grab touch-none',
      moving && 'z-10 cursor-grabbing border-primary shadow-lg ring-2 ring-primary/40',
      this.disabled() && 'opacity-60',
      this.itemClass(),
    );
  }

  private label(index: number): string {
    return this.itemLabel()(this.shown()[index]);
  }

  // Keyboard ------------------------------------------------------------------

  protected onKeydown(event: KeyboardEvent, index: number): void {
    if (this.disabled() || event.target !== event.currentTarget) {
      return;
    }
    const vertical = this.orientation() === 'vertical';
    const back = vertical ? 'ArrowUp' : 'ArrowLeft';
    const forward = vertical ? 'ArrowDown' : 'ArrowRight';
    const total = this.items().length;
    const picked = this.from() !== null;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (picked) {
        this.drop();
      } else {
        this.from.set(index);
        this.to.set(index);
        this.announcement.set(cyrFormat(this.texts().sortableList.grabbed, this.label(index), index + 1, total));
      }
      return;
    }
    if (event.key === 'Escape' && picked) {
      event.preventDefault();
      this.cancel();
      return;
    }
    let next: number | null = null;
    if (event.key === back) next = index - 1;
    else if (event.key === forward) next = index + 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = total - 1;
    if (next === null) {
      return;
    }
    event.preventDefault();
    next = Math.max(0, Math.min(total - 1, next));
    if (picked) {
      this.to.set(next);
      this.announcement.set(cyrFormat(this.texts().sortableList.moved, next + 1, total));
    }
    this.focusRow(next);
  }

  protected onBlur(): void {
    // Leaving the list while moving with the keyboard cancels the move.
    queueMicrotask(() => {
      if (this.from() !== null && this.pointer === null && !this.host.nativeElement.contains(this.host.nativeElement.ownerDocument.activeElement)) {
        this.cancel();
      }
    });
  }

  // Pointer -------------------------------------------------------------------

  protected onPointerDown(event: PointerEvent, index: number): void {
    if (this.disabled() || event.button !== 0) {
      return;
    }
    const row = event.currentTarget as HTMLElement;
    const handle = row.querySelector('[cyrSortableHandle]');
    if (handle !== null && !handle.contains(event.target as Node)) {
      return;
    }
    if ((event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable]') && handle === null) {
      return;
    }
    this.pointer = { id: event.pointerId, startX: event.clientX, startY: event.clientY, started: false };
    const view = row.ownerDocument.defaultView;
    if (view === null) {
      return;
    }
    const move = (e: PointerEvent): void => this.onPointerMove(e, index);
    const up = (): void => {
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', cancel);
      const started = this.pointer?.started;
      this.pointer = null;
      if (started) {
        this.drop();
      }
    };
    const cancel = (): void => {
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', cancel);
      this.pointer = null;
      this.cancel();
    };
    view.addEventListener('pointermove', move);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', cancel);
  }

  private onPointerMove(event: PointerEvent, index: number): void {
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
      this.from.set(index);
      this.to.set(index);
    }
    event.preventDefault();
    const vertical = this.orientation() === 'vertical';
    const position = vertical ? event.clientY : event.clientX;
    const rows = this.rows().map((row) => row.nativeElement.getBoundingClientRect());
    // The new place is the number of other items whose middle the pointer has passed.
    const current = this.to() ?? index;
    let target = 0;
    rows.forEach((rect, i) => {
      const middle = vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
      if (i !== current && position > middle) {
        target++;
      }
    });
    this.to.set(Math.max(0, Math.min(rows.length - 1, target)));
  }

  // Shared --------------------------------------------------------------------

  private drop(): void {
    const from = this.from();
    const to = this.to();
    this.from.set(null);
    this.to.set(null);
    if (from === null || to === null) {
      return;
    }
    const item = this.items()[from];
    const total = this.items().length;
    if (from !== to) {
      this.items.set(cyrMoveItem(this.items(), from, to));
      this.moved.emit({ item, from, to });
    }
    this.announcement.set(cyrFormat(this.texts().sortableList.dropped, this.itemLabel()(item), to + 1, total));
    this.focusRow(to);
  }

  private cancel(): void {
    const from = this.from();
    if (from === null) {
      return;
    }
    const item = this.items()[from];
    this.from.set(null);
    this.to.set(null);
    this.announcement.set(cyrFormat(this.texts().sortableList.cancelled, this.itemLabel()(item), from + 1));
    this.focusRow(from);
  }

  private focusRow(index: number): void {
    queueMicrotask(() => this.rows()[index]?.nativeElement.focus());
  }
}
