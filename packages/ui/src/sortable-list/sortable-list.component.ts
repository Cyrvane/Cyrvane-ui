import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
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
  private readonly injector = inject(Injector);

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
  /** The moving item and the index it was taken from. The item is what counts: the list can change while it moves. */
  private readonly grabbed = signal<{ item: T; index: number } | null>(null);
  /** Index the moving item goes to; null until it leaves its place. */
  private readonly target = signal<number | null>(null);
  private pointer: { id: number; startX: number; startY: number; started: boolean } | null = null;
  /** Stops following the pointer. */
  private release: (() => void) | undefined;
  protected readonly announcement = signal('');

  /** Where the moving item is in the list now; null when nothing moves or the item is gone. */
  private readonly from = computed(() => {
    const grabbed = this.grabbed();
    if (grabbed === null) {
      return null;
    }
    const items = this.items();
    const trackBy = this.trackBy();
    const key = trackBy(grabbed.item);
    // Its first place goes first, for a list with the same value twice.
    if (grabbed.index < items.length && trackBy(items[grabbed.index]) === key) {
      return grabbed.index;
    }
    const index = items.findIndex((item) => trackBy(item) === key);
    return index < 0 ? null : index;
  });
  /** Index the moving item is shown at. */
  protected readonly moving = computed(() => {
    const from = this.from();
    const target = this.target();
    return from === null || target === null ? from : Math.min(target, this.items().length - 1);
  });

  /** The list as it looks while moving: the item already at its new place. */
  protected readonly shown = computed(() => {
    const from = this.from();
    const to = this.moving();
    return from === null || to === null || from === to ? this.items() : cyrMoveItem(this.items(), from, to);
  });

  protected readonly listClasses = computed(() =>
    cn('m-0 flex list-none gap-ui-2 p-0', this.orientation() === 'vertical' ? 'flex-col' : 'flex-row flex-wrap', this.class()),
  );

  constructor() {
    // The moving item left the list: there is nothing to drop.
    effect(() => {
      if (this.grabbed() !== null && this.from() === null) {
        untracked(() => {
          this.release?.();
          this.grabbed.set(null);
          this.announcement.set('');
        });
      }
    });
    // Moving an element takes the focus from it, whether the keys or a change of the list move it.
    afterRenderEffect(() => {
      this.shown();
      const moving = this.moving();
      if (moving !== null && this.pointer === null) {
        this.rows()[moving]?.nativeElement.focus();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.release?.();
      this.grabbed.set(null);
    });
  }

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
    const rtl = !vertical && this.rtl();
    const back = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const total = this.items().length;
    const moving = this.moving();
    const picked = moving !== null;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (picked) {
        this.drop();
      } else {
        this.target.set(null);
        this.grabbed.set({ item: this.items()[index], index });
        this.announcement.set(cyrFormat(this.texts().sortableList.grabbed, this.label(index), index + 1, total));
      }
      return;
    }
    if (event.key === 'Escape' && picked) {
      event.preventDefault();
      this.cancel();
      return;
    }
    const current = moving ?? index;
    let next: number | null = null;
    if (event.key === back) next = current - 1;
    else if (event.key === forward) next = current + 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = total - 1;
    if (next === null) {
      return;
    }
    event.preventDefault();
    next = Math.max(0, Math.min(total - 1, next));
    if (picked) {
      this.target.set(next);
      this.announcement.set(cyrFormat(this.texts().sortableList.moved, next + 1, total));
    } else {
      this.rows()[next]?.nativeElement.focus();
    }
  }

  protected onBlur(): void {
    // Leaving the list while moving with the keyboard cancels the move.
    queueMicrotask(() => {
      if (this.grabbed() !== null && this.pointer === null && !this.host.nativeElement.contains(this.host.nativeElement.ownerDocument.activeElement)) {
        this.cancel();
      }
    });
  }

  // Pointer -------------------------------------------------------------------

  protected onPointerDown(event: PointerEvent, index: number): void {
    // Another finger does not take over the drag.
    if (this.disabled() || event.button !== 0 || (this.pointer !== null && !event.isPrimary)) {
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
    const view = row.ownerDocument.defaultView;
    if (view === null) {
      return;
    }
    if (this.pointer !== null) {
      // The end of the last drag never came, as when the browser opens a dialog over the page.
      this.release?.();
      this.grabbed.set(null);
    }
    this.pointer = { id: event.pointerId, startX: event.clientX, startY: event.clientY, started: false };
    // The item under the pointer now: the list may change before the drag starts.
    const item = this.shown()[index];
    const move = (e: PointerEvent): void => this.onPointerMove(e, item, index);
    const up = (e: PointerEvent): void => {
      if (e.pointerId !== event.pointerId) {
        return;
      }
      const started = this.pointer?.started;
      this.release?.();
      if (started) {
        this.drop();
      }
    };
    const cancel = (e: PointerEvent): void => {
      if (e.pointerId === event.pointerId) {
        this.release?.();
        this.cancel();
      }
    };
    this.release = () => {
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', cancel);
      this.pointer = null;
      this.release = undefined;
    };
    view.addEventListener('pointermove', move);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', cancel);
  }

  private onPointerMove(event: PointerEvent, item: T, index: number): void {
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
      this.target.set(null);
      this.grabbed.set({ item, index });
    }
    event.preventDefault();
    const moving = this.moving();
    if (moving !== null) {
      // The new place is the number of other items that the pointer has passed.
      this.target.set(this.passed(event.clientX, event.clientY).filter((index) => index !== moving).length);
    }
  }

  /** Indexes of the items whose middle is before a point, in reading order. */
  private passed(x: number, y: number): number[] {
    const items = this.rows().map((row, index) => ({ index, rect: row.nativeElement.getBoundingClientRect() }));
    if (this.orientation() === 'vertical') {
      return items.filter(({ rect }) => y > rect.top + rect.height / 2).map(({ index }) => index);
    }
    // A horizontal list wraps: the lines above count whole, and only the nearest one looks at the side.
    const lines: { top: number; bottom: number; items: typeof items }[] = [];
    for (const item of items) {
      const line = lines[lines.length - 1];
      if (line !== undefined && item.rect.top < line.bottom - 1) {
        line.top = Math.min(line.top, item.rect.top);
        line.bottom = Math.max(line.bottom, item.rect.bottom);
        line.items.push(item);
      } else {
        lines.push({ top: item.rect.top, bottom: item.rect.bottom, items: [item] });
      }
    }
    const distances = lines.map(({ top, bottom }) => Math.max(top - y, y - bottom, 0));
    const nearest = distances.indexOf(Math.min(...distances));
    const rtl = this.rtl();
    return lines
      .slice(0, nearest + 1)
      .flatMap((line, i) =>
        i < nearest
          ? line.items
          : line.items.filter(({ rect }) => (rtl ? x < rect.left + rect.width / 2 : x > rect.left + rect.width / 2)),
      )
      .map(({ index }) => index);
  }

  private rtl(): boolean {
    return getComputedStyle(this.host.nativeElement).direction === 'rtl';
  }

  // Shared --------------------------------------------------------------------

  private drop(): void {
    const from = this.from();
    const to = this.moving();
    this.grabbed.set(null);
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
    this.grabbed.set(null);
    if (from === null) {
      return;
    }
    const item = this.items()[from];
    this.announcement.set(cyrFormat(this.texts().sortableList.cancelled, this.itemLabel()(item), from + 1));
    this.focusRow(from);
  }

  /** Focuses an item once the list shows it at its new place. */
  private focusRow(index: number): void {
    afterNextRender(() => this.rows()[index]?.nativeElement.focus(), { injector: this.injector });
  }
}
