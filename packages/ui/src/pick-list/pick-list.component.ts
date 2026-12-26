import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { type BuiltinIconKind } from '../icon/icon.models';
import { cyrNextLayer } from '../overlay/overlay';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type CyrOption } from '../utils/models';
import {
  type CyrPickListItemContext,
  type CyrPickListMoveEvent,
  type CyrPickListReorderEvent,
  type CyrPickListSelectionEvent,
  type CyrPickListSide,
} from './pick-list.models';

let pickListSequence = 0;

/** Distance in pixels a pointer has to travel before a press turns into a drag. */
const DRAG_START_DISTANCE = 5;
/** Height of the band near the edges of a list that scrolls it while dragging. */
const AUTO_SCROLL_EDGE = 32;

const CONTROL_BUTTON =
  'inline-flex size-ui-control-md shrink-0 cursor-pointer items-center justify-center rounded-md bg-muted text-foreground transition-colors hover:bg-accent hover:text-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';

type ReorderAction = 'top' | 'up' | 'down' | 'bottom';
type TransferAction = 'toTarget' | 'allToTarget' | 'toSource' | 'allToSource';

interface DragState<T> {
  from: CyrPickListSide;
  items: readonly T[];
}

interface DropState {
  side: CyrPickListSide;
  /** Position among the visible items of the list. */
  index: number;
}

/**
 * Two lists to move items between and reorder: buttons at the sides reorder, buttons in the
 * middle transfer, and items can be dragged within a list or to the other one. Supports
 * multiple selection with the mouse and the keyboard, filtering and custom item templates.
 */
@Component({
  selector: 'cyr-pick-list',
  exportAs: 'cyrPickList',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome block' },
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div [class]="layoutClass()">
      @if (showReorderControls()) {
        <ng-container [ngTemplateOutlet]="reorderControls" [ngTemplateOutletContext]="{ $implicit: 'source' }" />
      }
      <ng-container [ngTemplateOutlet]="listTemplate" [ngTemplateOutletContext]="{ $implicit: 'source' }" />
      @if (showTransferControls()) {
        <div class="flex items-center justify-center gap-ui-2 md:flex-col">
          @for (action of transferActions; track action.id) {
            <button
              type="button"
              [class]="controlClass"
              [disabled]="!canTransfer(action.id)"
              [attr.aria-label]="texts().pickList[action.label]"
              [attr.aria-controls]="listId('source') + ' ' + listId('target')"
              (click)="transfer(action.id)"
            >
              <span class="contents md:hidden"><cyr-builtin-icon [icon]="action.mobileIcon" /></span>
              <span class="hidden md:contents"><cyr-builtin-icon [icon]="action.icon" /></span>
            </button>
          }
        </div>
      }
      <ng-container [ngTemplateOutlet]="listTemplate" [ngTemplateOutletContext]="{ $implicit: 'target' }" />
      @if (showReorderControls()) {
        <ng-container [ngTemplateOutlet]="reorderControls" [ngTemplateOutletContext]="{ $implicit: 'target' }" />
      }
    </div>
    <span class="sr-only" aria-live="polite">{{ announcement() }}</span>

    <ng-template #reorderControls let-side>
      <div class="flex items-center justify-center gap-ui-2 md:flex-col">
        @for (action of reorderActions; track action.id) {
          <button
            type="button"
            [class]="controlClass"
            [disabled]="!canReorder(side)"
            [attr.aria-label]="texts().pickList[action.label]"
            [attr.aria-controls]="listId(side)"
            (click)="reorder(side, action.id)"
          >
            <cyr-builtin-icon [icon]="action.icon" />
          </button>
        }
      </div>
    </ng-template>

    <ng-template #listTemplate let-side>
      <div
        [class]="panelClass(side)"
        [attr.data-pick-list-side]="side"
      >
        @if (headerTemplate(side); as header) {
          <div [id]="headerId(side)" class="px-ui-3 pt-ui-3 text-ui font-ui text-foreground">
            <ng-container [ngTemplateOutlet]="header" />
          </div>
        } @else if (headerText(side); as text) {
          <div [id]="headerId(side)" class="px-ui-3 pt-ui-3 text-ui font-ui text-foreground">{{ text }}</div>
        }
        @if (filter()) {
          <div class="relative px-ui-2 pt-ui-2">
            <input
              type="search"
              class="h-ui-control-md w-full rounded-md border border-input bg-background shadow-field pl-ui-3 pr-9 text-ui text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              [placeholder]="filterPlaceholder(side)"
              [attr.aria-label]="filterPlaceholder(side)"
              [attr.aria-controls]="listId(side)"
              [value]="filterValue(side)"
              [disabled]="disabled()"
              (input)="onFilter(side, $event)"
            />
            <cyr-builtin-icon icon="search" class="pointer-events-none absolute top-1/2 right-ui-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        }
        <div class="relative min-h-0 flex-1">
          <ul
            #list
            [id]="listId(side)"
            role="listbox"
            aria-multiselectable="true"
            [attr.aria-label]="listAriaLabel(side)"
            [attr.aria-labelledby]="listAriaLabelledBy(side)"
            [attr.aria-activedescendant]="activeDescendant(side)"
            [attr.aria-disabled]="disabled() ? 'true' : null"
            [attr.tabindex]="disabled() ? -1 : 0"
            [class]="listClass()"
            [style.height]="scrollHeight()"
            (focus)="onListFocus(side)"
            (blur)="focusedList.set(null)"
            (keydown)="onListKeydown(side, $event)"
          >
            @for (item of visible(side); track trackKey(item, $index); let i = $index) {
              @if (dropIndicatorAt(side, i)) {
                <li role="presentation" aria-hidden="true" class="mx-ui-2 my-px h-0.5 rounded-full bg-primary"></li>
              }
              <li
                [id]="optionId(side, i)"
                role="option"
                [attr.aria-selected]="isSelected(side, item)"
                [attr.aria-disabled]="isItemDisabled(item) ? 'true' : null"
                [attr.data-index]="i"
                [attr.data-focused]="isFocused(side, i)"
                [class]="optionClass(side, item, i)"
                (pointerdown)="onPointerDown(side, item, $event)"
                (click)="onOptionClick(side, item, i, $event)"
                (dblclick)="onOptionDoubleClick(side, item)"
              >
                @if (itemTemplate(); as template) {
                  <ng-container
                    [ngTemplateOutlet]="template"
                    [ngTemplateOutletContext]="{ $implicit: item, index: i, selected: isSelected(side, item), side: side }"
                  />
                } @else {
                  {{ labelOf(item) }}
                }
              </li>
            }
            @if (dropIndicatorAt(side, visible(side).length)) {
              <li role="presentation" aria-hidden="true" class="mx-ui-2 my-px h-0.5 rounded-full bg-primary"></li>
            }
          </ul>
          @if (visible(side).length === 0) {
            <div class="pointer-events-none absolute inset-0 grid place-items-center p-ui-4 text-center text-ui text-muted-foreground">
              @if (emptyTemplate(side); as empty) {
                <ng-container [ngTemplateOutlet]="empty" />
              } @else {
                {{ emptyText(side) }}
              }
            </div>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class CyrPickListComponent<T = CyrOption> {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** Items of the left list. Supports two-way binding. */
  readonly source = model<readonly T[]>([]);
  /** Items of the right list. Supports two-way binding. */
  readonly target = model<readonly T[]>([]);
  /** Property shown as the text of each item and used by the filter. */
  readonly optionLabel = input('label');
  /** Property that identifies each item; without it the item itself is compared. */
  readonly dataKey = input<string | undefined>('value');
  /** Property that marks an item as disabled: it cannot be selected or moved. */
  readonly optionDisabled = input('disabled');
  readonly sourceHeader = input<string | undefined>(undefined);
  readonly targetHeader = input<string | undefined>(undefined);
  /** Buttons at the sides that reorder each list. */
  readonly showReorderControls = input(true, { transform: booleanAttribute });
  /** Buttons in the middle that move items between the lists. */
  readonly showTransferControls = input(true, { transform: booleanAttribute });
  /**
   * Drag items within a list and to the other one. Always on when the transfer buttons are
   * hidden, since dragging is then the way to move items with a pointer.
   */
  readonly dragdrop = input(true, { transform: booleanAttribute });
  readonly filter = input(false, { transform: booleanAttribute });
  /** Properties the filter looks at, separated by commas. The label by default. */
  readonly filterBy = input<string | undefined>(undefined);
  readonly filterLocale = input<string | undefined>(undefined);
  readonly sourceFilterPlaceholder = input<string | undefined>(undefined);
  readonly targetFilterPlaceholder = input<string | undefined>(undefined);
  readonly sourceEmptyMessage = input<string | undefined>(undefined);
  readonly targetEmptyMessage = input<string | undefined>(undefined);
  readonly emptyFilterMessage = input<string | undefined>(undefined);
  /** Height of each list. */
  readonly scrollHeight = input('18rem');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly sourceAriaLabel = input<string | undefined>(undefined);
  readonly targetAriaLabel = input<string | undefined>(undefined);
  readonly sourceAriaLabelledBy = input<string | undefined>(undefined);
  readonly targetAriaLabelledBy = input<string | undefined>(undefined);

  readonly moved = output<CyrPickListMoveEvent<T>>();
  readonly reordered = output<CyrPickListReorderEvent<T>>();
  readonly selectionChange = output<CyrPickListSelectionEvent<T>>();

  readonly itemTemplate = contentChild<TemplateRef<CyrPickListItemContext<T>>>('item');
  readonly sourceHeaderTemplate = contentChild<TemplateRef<void>>('sourceHeader');
  readonly targetHeaderTemplate = contentChild<TemplateRef<void>>('targetHeader');
  readonly sourceEmptyTemplate = contentChild<TemplateRef<void>>('sourceEmpty');
  readonly targetEmptyTemplate = contentChild<TemplateRef<void>>('targetEmpty');

  private readonly id = `cyr-pick-list-${++pickListSequence}`;
  protected readonly controlClass = CONTROL_BUTTON;

  protected readonly transferActions: readonly {
    id: TransferAction;
    label: 'moveToTarget' | 'moveAllToTarget' | 'moveToSource' | 'moveAllToSource';
    icon: BuiltinIconKind;
    mobileIcon: BuiltinIconKind;
  }[] = [
    { id: 'toTarget', label: 'moveToTarget', icon: 'chevron-right', mobileIcon: 'chevron-down' },
    { id: 'allToTarget', label: 'moveAllToTarget', icon: 'chevrons-right', mobileIcon: 'chevrons-down' },
    { id: 'toSource', label: 'moveToSource', icon: 'chevron-left', mobileIcon: 'chevron-up' },
    { id: 'allToSource', label: 'moveAllToSource', icon: 'chevrons-left', mobileIcon: 'chevrons-up' },
  ];

  protected readonly reorderActions: readonly {
    id: ReorderAction;
    label: 'moveTop' | 'moveUp' | 'moveDown' | 'moveBottom';
    icon: BuiltinIconKind;
  }[] = [
    { id: 'top', label: 'moveTop', icon: 'chevrons-up' },
    { id: 'up', label: 'moveUp', icon: 'chevron-up' },
    { id: 'down', label: 'moveDown', icon: 'chevron-down' },
    { id: 'bottom', label: 'moveBottom', icon: 'chevrons-down' },
  ];

  private readonly selection = signal<Record<CyrPickListSide, ReadonlySet<unknown>>>({ source: new Set(), target: new Set() });
  private readonly filters = signal<Record<CyrPickListSide, string>>({ source: '', target: '' });
  private readonly focusIndex = signal<Record<CyrPickListSide, number>>({ source: -1, target: -1 });
  protected readonly focusedList = signal<CyrPickListSide | null>(null);
  /** Item of each list a Shift click selects from. Kept as the item, not its place: moving or filtering changes it. */
  private readonly anchor: Partial<Record<CyrPickListSide, { item: T }>> = {};
  protected readonly announcement = signal('');

  protected readonly drag = signal<DragState<T> | null>(null);
  private readonly drop = signal<DropState | null>(null);
  private suppressClick = false;

  /** Dragging is forced on when there are no transfer buttons. */
  readonly dragEnabled = computed(() => !this.disabled() && (this.dragdrop() || !this.showTransferControls()));

  private readonly visibleSource = computed(() => this.applyFilter(this.source(), this.filters().source));
  private readonly visibleTarget = computed(() => this.applyFilter(this.target(), this.filters().target));

  readonly layoutClass = computed(() => {
    const reorder = this.showReorderControls();
    const transfer = this.showTransferControls();
    let columns = 'md:grid-cols-2';
    if (reorder && transfer) {
      columns = 'md:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto]';
    } else if (reorder) {
      columns = 'md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto]';
    } else if (transfer) {
      columns = 'md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]';
    }
    return cn('grid grid-cols-1 items-center gap-ui-3', columns);
  });

  readonly listClass = computed(() =>
    cn('h-full overflow-y-auto overscroll-contain p-ui-1 outline-none', this.drag() !== null && 'cursor-grabbing'),
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.endDrag?.());
  }

  // Template helpers.

  visible(side: CyrPickListSide): readonly T[] {
    return side === 'source' ? this.visibleSource() : this.visibleTarget();
  }

  listId(side: CyrPickListSide): string {
    return `${this.id}-${side}`;
  }

  headerId(side: CyrPickListSide): string {
    return `${this.id}-${side}-header`;
  }

  optionId(side: CyrPickListSide, index: number): string {
    return `${this.id}-${side}-option-${index}`;
  }

  headerTemplate(side: CyrPickListSide): TemplateRef<void> | undefined {
    return side === 'source' ? this.sourceHeaderTemplate() : this.targetHeaderTemplate();
  }

  headerText(side: CyrPickListSide): string | undefined {
    return side === 'source' ? this.sourceHeader() : this.targetHeader();
  }

  emptyTemplate(side: CyrPickListSide): TemplateRef<void> | undefined {
    return side === 'source' ? this.sourceEmptyTemplate() : this.targetEmptyTemplate();
  }

  emptyText(side: CyrPickListSide): string {
    if (this.filters()[side].trim() !== '' && this.list(side).length > 0) {
      return this.emptyFilterMessage() ?? this.texts().pickList.emptyFilter;
    }
    const custom = side === 'source' ? this.sourceEmptyMessage() : this.targetEmptyMessage();
    return custom ?? this.texts().pickList.empty;
  }

  filterPlaceholder(side: CyrPickListSide): string {
    const custom = side === 'source' ? this.sourceFilterPlaceholder() : this.targetFilterPlaceholder();
    return custom ?? this.texts().pickList.filter;
  }

  filterValue(side: CyrPickListSide): string {
    return this.filters()[side];
  }

  listAriaLabel(side: CyrPickListSide): string | null {
    const custom = side === 'source' ? this.sourceAriaLabel() : this.targetAriaLabel();
    if (custom !== undefined) {
      return custom;
    }
    if (this.listAriaLabelledBy(side) !== null) {
      return null;
    }
    return side === 'source' ? this.texts().pickList.source : this.texts().pickList.target;
  }

  listAriaLabelledBy(side: CyrPickListSide): string | null {
    const custom = side === 'source' ? this.sourceAriaLabelledBy() : this.targetAriaLabelledBy();
    if (custom !== undefined) {
      return custom;
    }
    const custom2 = side === 'source' ? this.sourceAriaLabel() : this.targetAriaLabel();
    if (custom2 === undefined && (this.headerTemplate(side) !== undefined || this.headerText(side) !== undefined)) {
      return this.headerId(side);
    }
    return null;
  }

  activeDescendant(side: CyrPickListSide): string | null {
    const index = this.focusIndex()[side];
    if (this.focusedList() !== side || index < 0 || index >= this.visible(side).length) {
      return null;
    }
    return this.optionId(side, index);
  }

  panelClass(side: CyrPickListSide): string {
    const drop = this.drop();
    return cn(
      'flex min-w-0 flex-col overflow-hidden rounded-md border bg-card transition-colors',
      drop !== null && drop.side === side ? 'border-primary' : 'border-border',
      this.disabled() && 'opacity-60',
    );
  }

  optionClass(side: CyrPickListSide, item: T, index: number): string {
    const selected = this.isSelected(side, item);
    const disabled = this.isItemDisabled(item) || this.disabled();
    return cn(
      'relative flex select-none items-center gap-ui-2 rounded-md px-ui-3 py-ui-2 text-ui text-foreground transition-colors',
      !disabled && 'cursor-pointer hover:bg-accent hover:text-accent-foreground',
      selected && 'bg-primary/15 hover:bg-primary/20',
      this.isFocused(side, index) && 'ring-2 ring-inset ring-ring',
      disabled && 'cursor-default opacity-50',
      this.isDragged(side, item) && 'opacity-40',
    );
  }

  isFocused(side: CyrPickListSide, index: number): boolean {
    return this.focusedList() === side && this.focusIndex()[side] === index;
  }

  isSelected(side: CyrPickListSide, item: T): boolean {
    return this.selection()[side].has(this.keyOf(item));
  }

  isDragged(side: CyrPickListSide, item: T): boolean {
    const drag = this.drag();
    if (drag === null || drag.from !== side) {
      return false;
    }
    const key = this.keyOf(item);
    return drag.items.some((dragged) => this.keyOf(dragged) === key);
  }

  dropIndicatorAt(side: CyrPickListSide, index: number): boolean {
    const drop = this.drop();
    return drop !== null && drop.side === side && drop.index === index;
  }

  labelOf(item: T): string {
    if (item !== null && typeof item === 'object') {
      const value = (item as Record<string, unknown>)[this.optionLabel()];
      return value === undefined || value === null ? '' : String(value);
    }
    return String(item);
  }

  trackKey(item: T, index: number): unknown {
    const key = this.keyOf(item);
    return key === item ? index : key;
  }

  isItemDisabled(item: T): boolean {
    if (item !== null && typeof item === 'object') {
      return (item as Record<string, unknown>)[this.optionDisabled()] === true;
    }
    return false;
  }

  // Buttons.

  canTransfer(action: TransferAction): boolean {
    if (this.disabled()) {
      return false;
    }
    switch (action) {
      case 'toTarget':
        return this.selectedItems('source').length > 0;
      case 'toSource':
        return this.selectedItems('target').length > 0;
      case 'allToTarget':
        return this.visible('source').some((item) => !this.isItemDisabled(item));
      case 'allToSource':
        return this.visible('target').some((item) => !this.isItemDisabled(item));
    }
  }

  canReorder(side: CyrPickListSide): boolean {
    return !this.disabled() && this.selectedItems(side).length > 0;
  }

  transfer(action: TransferAction): void {
    switch (action) {
      case 'toTarget':
        this.moveItems('source', 'target', this.selectedItems('source'));
        break;
      case 'toSource':
        this.moveItems('target', 'source', this.selectedItems('target'));
        break;
      case 'allToTarget':
        this.moveItems('source', 'target', this.visible('source').filter((item) => !this.isItemDisabled(item)));
        break;
      case 'allToSource':
        this.moveItems('target', 'source', this.visible('target').filter((item) => !this.isItemDisabled(item)));
        break;
    }
  }

  reorder(side: CyrPickListSide, action: ReorderAction): void {
    const items = [...this.list(side)];
    const selected = this.selection()[side];
    const isSelected = (item: T): boolean => selected.has(this.keyOf(item));
    let next: T[] = [...items];
    if (action === 'top') {
      next = [...items.filter(isSelected), ...items.filter((item) => !isSelected(item))];
    } else if (action === 'bottom') {
      next = [...items.filter((item) => !isSelected(item)), ...items.filter(isSelected)];
    } else if (action === 'up') {
      for (let i = 1; i < next.length; i += 1) {
        const current = next[i] as T;
        const previous = next[i - 1] as T;
        if (isSelected(current) && !isSelected(previous)) {
          next[i - 1] = current;
          next[i] = previous;
        }
      }
    } else {
      for (let i = next.length - 2; i >= 0; i -= 1) {
        const current = next[i] as T;
        const following = next[i + 1] as T;
        if (isSelected(current) && !isSelected(following)) {
          next[i + 1] = current;
          next[i] = following;
        }
      }
    }
    if (next.every((item, i) => item === items[i])) {
      return;
    }
    this.setList(side, next);
    this.reordered.emit({ items: this.selectedItems(side), side });
    this.announce(this.texts().pickList.reordered);
    this.focusFirstSelected(side);
  }

  // Filter.

  onFilter(side: CyrPickListSide, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filters.update((current) => ({ ...current, [side]: value }));
    this.focusIndex.update((current) => ({ ...current, [side]: -1 }));
  }

  // Mouse selection.

  onOptionClick(side: CyrPickListSide, item: T, index: number, event: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    if (this.disabled() || this.isItemDisabled(item)) {
      return;
    }
    this.focusIndex.update((current) => ({ ...current, [side]: index }));
    const anchor = this.anchorIndex(side);
    if (event.shiftKey && anchor >= 0) {
      this.selectRange(side, anchor, index, event.ctrlKey || event.metaKey);
      return;
    }
    this.toggle(side, item);
    this.anchor[side] = { item };
    this.clearOther(side);
  }

  onOptionDoubleClick(side: CyrPickListSide, item: T): void {
    if (this.disabled() || this.isItemDisabled(item)) {
      return;
    }
    const other: CyrPickListSide = side === 'source' ? 'target' : 'source';
    this.moveItems(side, other, [item]);
  }

  // Keyboard.

  onListFocus(side: CyrPickListSide): void {
    this.focusedList.set(side);
    if (this.focusIndex()[side] >= 0) {
      return;
    }
    const visible = this.visible(side);
    const firstSelected = visible.findIndex((item) => this.isSelected(side, item));
    this.setFocus(side, firstSelected >= 0 ? firstSelected : visible.length > 0 ? 0 : -1);
  }

  onListKeydown(side: CyrPickListSide, event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }
    const visible = this.visible(side);
    if (visible.length === 0) {
      return;
    }
    const current = Math.max(0, this.focusIndex()[side]);
    const last = visible.length - 1;
    const ctrl = event.ctrlKey || event.metaKey;
    const other: CyrPickListSide = side === 'source' ? 'target' : 'source';

    if (event.altKey) {
      // Keyboard alternative to the buttons and to dragging.
      const toOther = side === 'source' ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === toOther) {
        event.preventDefault();
        this.moveItems(side, other, this.selectedItems(side));
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const action: ReorderAction = event.key === 'ArrowUp' ? (event.shiftKey ? 'top' : 'up') : event.shiftKey ? 'bottom' : 'down';
        this.reorder(side, action);
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const next = event.key === 'ArrowDown' ? Math.min(last, current + 1) : Math.max(0, current - 1);
        this.setFocus(side, next);
        if (event.shiftKey) {
          const item = visible[next];
          if (item !== undefined && !this.isItemDisabled(item)) {
            this.toggle(side, item);
            this.anchor[side] = { item };
          }
        }
        break;
      }
      case 'Home':
      case 'End': {
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : last;
        if (ctrl && event.shiftKey) {
          this.selectRange(side, current, next, true);
        }
        this.setFocus(side, next);
        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const anchor = this.anchorIndex(side);
        if (event.key === ' ' && event.shiftKey && anchor >= 0) {
          this.selectRange(side, anchor, current, true);
          break;
        }
        const item = visible[current];
        if (item !== undefined && !this.isItemDisabled(item)) {
          this.toggle(side, item);
          this.anchor[side] = { item };
        }
        break;
      }
      case 'a':
      case 'A':
        if (ctrl) {
          event.preventDefault();
          const all = visible.filter((item) => !this.isItemDisabled(item));
          const allSelected = all.every((item) => this.isSelected(side, item));
          this.setSelection(side, allSelected ? [] : all);
        }
        break;
    }
  }

  // Drag and drop.

  private endDrag: (() => void) | undefined;

  onPointerDown(side: CyrPickListSide, item: T, event: PointerEvent): void {
    if (!this.dragEnabled() || event.button !== 0 || !event.isPrimary || this.isItemDisabled(item)) {
      return;
    }
    const view = this.document.defaultView;
    const element = event.currentTarget;
    if (view === null || !(element instanceof HTMLElement)) {
      return;
    }
    const startX = event.clientX;
    const startY = event.clientY;
    let ghost: HTMLElement | null = null;
    let offsetX = 0;
    let offsetY = 0;
    let frame = 0;

    const onMove = (move: PointerEvent): void => {
      if (move.pointerId !== event.pointerId) {
        return;
      }
      if (ghost === null) {
        if (Math.hypot(move.clientX - startX, move.clientY - startY) < DRAG_START_DISTANCE) {
          return;
        }
        const dragged = this.isSelected(side, item)
          ? this.selectedItems(side)
          : [item];
        if (!this.isSelected(side, item)) {
          this.setSelection(side, [item]);
          this.anchor[side] = { item };
          this.clearOther(side);
        }
        this.drag.set({ from: side, items: dragged });
        const rect = element.getBoundingClientRect();
        offsetX = startX - rect.left;
        offsetY = startY - rect.top;
        ghost = this.createGhost(element, rect, dragged.length);
      }
      move.preventDefault();
      ghost.style.transform = `translate3d(${move.clientX - offsetX}px, ${move.clientY - offsetY}px, 0)`;
      cancelAnimationFrame(frame);
      const x = move.clientX;
      const y = move.clientY;
      frame = requestAnimationFrame(() => this.updateDrop(x, y));
    };

    const onUp = (up: PointerEvent): void => {
      if (up.pointerId !== event.pointerId) {
        return;
      }
      const dropped = ghost !== null;
      finish();
      if (dropped) {
        this.suppressClick = true;
        setTimeout(() => (this.suppressClick = false));
        this.updateDrop(up.clientX, up.clientY);
        this.applyDrop();
      }
      this.drag.set(null);
      this.drop.set(null);
    };

    const onKey = (key: KeyboardEvent): void => {
      if (key.key === 'Escape' && ghost !== null) {
        // The key is for the drag: a dialog that holds the lists does not close too.
        key.preventDefault();
        key.stopPropagation();
        finish();
        this.drag.set(null);
        this.drop.set(null);
      }
    };

    const finish = (): void => {
      cancelAnimationFrame(frame);
      ghost?.remove();
      ghost = null;
      view.removeEventListener('pointermove', onMove);
      view.removeEventListener('pointerup', onUp);
      view.removeEventListener('pointercancel', onUp);
      view.removeEventListener('keydown', onKey, true);
      this.endDrag = undefined;
    };

    this.endDrag = finish;
    view.addEventListener('pointermove', onMove, { passive: false });
    view.addEventListener('pointerup', onUp);
    view.addEventListener('pointercancel', onUp);
    view.addEventListener('keydown', onKey, true);
  }

  private createGhost(element: HTMLElement, rect: DOMRect, count: number): HTMLElement {
    const ghost = element.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.className = cn(
      'cyr-chrome pointer-events-none fixed top-0 left-0 flex items-center gap-ui-2 rounded-md border border-border bg-popover px-ui-3 py-ui-2 text-ui text-popover-foreground shadow-lg',
    );
    ghost.style.zIndex = String(cyrNextLayer());
    ghost.style.width = `${rect.width}px`;
    ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
    if (count > 1) {
      const badge = this.document.createElement('span');
      badge.textContent = String(count);
      badge.className = 'absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground';
      ghost.appendChild(badge);
    }
    this.document.body.appendChild(ghost);
    return ghost;
  }

  private updateDrop(x: number, y: number): void {
    const hit = this.document.elementFromPoint(x, y);
    const panel = hit?.closest<HTMLElement>('[data-pick-list-side]');
    if (panel === null || panel === undefined || !this.host.nativeElement.contains(panel)) {
      this.drop.set(null);
      return;
    }
    const side = panel.getAttribute('data-pick-list-side') as CyrPickListSide;
    const list = panel.querySelector<HTMLElement>('[role="listbox"]');
    if (list === null) {
      return;
    }
    const listRect = list.getBoundingClientRect();
    if (y < listRect.top + AUTO_SCROLL_EDGE) {
      list.scrollTop -= 8;
    } else if (y > listRect.bottom - AUTO_SCROLL_EDGE) {
      list.scrollTop += 8;
    }
    const options = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'));
    let index = options.length;
    for (const option of options) {
      const rect = option.getBoundingClientRect();
      if (y < rect.top + rect.height / 2) {
        index = Number(option.getAttribute('data-index'));
        break;
      }
    }
    const current = this.drop();
    if (current === null || current.side !== side || current.index !== index) {
      this.drop.set({ side, index });
    }
  }

  private applyDrop(): void {
    const drag = this.drag();
    const drop = this.drop();
    if (drag === null || drop === null) {
      return;
    }
    // The lists can change during the drag: only the items that are still there move.
    const dragged = new Set(drag.items.map((item) => this.keyOf(item)));
    const items = this.list(drag.from).filter((item) => dragged.has(this.keyOf(item)));
    if (items.length === 0) {
      return;
    }
    const keys = new Set(items.map((item) => this.keyOf(item)));
    const visible = this.visible(drop.side);
    const destination = this.list(drop.side);
    // Item the dragged ones go before, skipping the dragged ones themselves.
    let before: T | undefined;
    for (let i = drop.index; i < visible.length; i += 1) {
      const candidate = visible[i] as T;
      if (!keys.has(this.keyOf(candidate))) {
        before = candidate;
        break;
      }
    }
    const remaining = destination.filter((item) => !keys.has(this.keyOf(item)));
    let insertAt = before === undefined ? remaining.length : remaining.indexOf(before);
    if (insertAt < 0) {
      insertAt = remaining.length;
    }
    const next = [...remaining.slice(0, insertAt), ...items, ...remaining.slice(insertAt)];

    if (drag.from === drop.side) {
      if (next.every((item, i) => item === destination[i])) {
        return;
      }
      this.setList(drop.side, next);
      this.reordered.emit({ items, side: drop.side });
      this.announce(this.texts().pickList.reordered);
      return;
    }
    const origin = this.list(drag.from).filter((item) => !keys.has(this.keyOf(item)));
    this.setList(drag.from, origin);
    this.setList(drop.side, next);
    this.setSelection(drag.from, []);
    this.setSelection(drop.side, items);
    this.moved.emit({ items, from: drag.from, to: drop.side });
    this.announce(cyrFormat(this.texts().pickList.moved, items.length));
  }

  // State changes.

  private moveItems(from: CyrPickListSide, to: CyrPickListSide, items: readonly T[]): void {
    const movable = items.filter((item) => !this.isItemDisabled(item));
    if (movable.length === 0 || this.disabled()) {
      return;
    }
    const keys = new Set(movable.map((item) => this.keyOf(item)));
    this.setList(from, this.list(from).filter((item) => !keys.has(this.keyOf(item))));
    this.setList(to, [...this.list(to), ...movable]);
    this.setSelection(from, []);
    this.setSelection(to, movable);
    this.focusIndex.update((current) => ({ ...current, [from]: Math.min(current[from], this.visible(from).length - 1) }));
    this.moved.emit({ items: movable, from, to });
    this.announce(cyrFormat(this.texts().pickList.moved, movable.length));
  }

  private list(side: CyrPickListSide): readonly T[] {
    return side === 'source' ? this.source() : this.target();
  }

  private setList(side: CyrPickListSide, items: readonly T[]): void {
    if (side === 'source') {
      this.source.set(items);
    } else {
      this.target.set(items);
    }
  }

  private selectedItems(side: CyrPickListSide): readonly T[] {
    const selected = this.selection()[side];
    return this.list(side).filter((item) => selected.has(this.keyOf(item)) && !this.isItemDisabled(item));
  }

  private setSelection(side: CyrPickListSide, items: readonly T[]): void {
    this.selection.update((current) => ({ ...current, [side]: new Set(items.map((item) => this.keyOf(item))) }));
    this.selectionChange.emit({ items: this.selectedItems(side), side });
  }

  private toggle(side: CyrPickListSide, item: T): void {
    const key = this.keyOf(item);
    this.selection.update((current) => {
      const next = new Set(current[side]);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return { ...current, [side]: next };
    });
    this.selectionChange.emit({ items: this.selectedItems(side), side });
  }

  /** Where the item a Shift click selects from is in the visible list, or -1. */
  private anchorIndex(side: CyrPickListSide): number {
    const anchor = this.anchor[side];
    if (anchor === undefined) {
      return -1;
    }
    const key = this.keyOf(anchor.item);
    return this.visible(side).findIndex((item) => this.keyOf(item) === key);
  }

  private selectRange(side: CyrPickListSide, from: number, to: number, keep: boolean): void {
    const visible = this.visible(side);
    const [start, end] = from <= to ? [from, to] : [to, from];
    const range = visible.slice(start, end + 1).filter((item) => !this.isItemDisabled(item));
    const base = keep ? this.selectedItems(side) : [];
    const keys = new Set(base.map((item) => this.keyOf(item)));
    this.setSelection(side, [...base, ...range.filter((item) => !keys.has(this.keyOf(item)))]);
  }

  /** Selection lives in one list at a time, so the buttons act on a clear set of items. */
  private clearOther(side: CyrPickListSide): void {
    const other: CyrPickListSide = side === 'source' ? 'target' : 'source';
    if (this.selection()[other].size > 0) {
      this.setSelection(other, []);
    }
  }

  private setFocus(side: CyrPickListSide, index: number): void {
    this.focusIndex.update((current) => ({ ...current, [side]: index }));
    if (index < 0) {
      return;
    }
    queueMicrotask(() => {
      this.document.getElementById(this.optionId(side, index))?.scrollIntoView?.({ block: 'nearest' });
    });
  }

  private focusFirstSelected(side: CyrPickListSide): void {
    const index = this.visible(side).findIndex((item) => this.isSelected(side, item));
    if (index >= 0) {
      this.setFocus(side, index);
    }
  }

  private announce(message: string): void {
    this.announcement.set('');
    queueMicrotask(() => this.announcement.set(message));
  }

  private applyFilter(items: readonly T[], query: string): readonly T[] {
    const term = query.trim();
    if (!this.filter() || term === '') {
      return items;
    }
    const locale = this.filterLocale();
    const needle = term.toLocaleLowerCase(locale);
    const fields = (this.filterBy() ?? this.optionLabel())
      .split(',')
      .map((field) => field.trim())
      .filter((field) => field !== '');
    return items.filter((item) => {
      if (item === null || typeof item !== 'object') {
        return String(item).toLocaleLowerCase(locale).includes(needle);
      }
      const record = item as Record<string, unknown>;
      return fields.some((field) => {
        const value = record[field];
        return value !== undefined && value !== null && String(value).toLocaleLowerCase(locale).includes(needle);
      });
    });
  }

  private keyOf(item: T): unknown {
    const dataKey = this.dataKey();
    if (dataKey !== undefined && item !== null && typeof item === 'object' && dataKey in item) {
      return (item as Record<string, unknown>)[dataKey];
    }
    return item;
  }
}
