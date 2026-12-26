import { cyrPlaceOverlay } from '../overlay/overlay';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrPaginatorComponent } from '../paginator/paginator.component';
import { CyrProgressSpinnerComponent } from '../progress-spinner/progress-spinner.component';
import { CyrSkeletonComponent } from '../skeleton/skeleton.component';
import {
  CYR_TABLE_MATCH_TEXT,
  CYR_TABLE_NUMBER_MATCHES,
  CYR_TABLE_TEXT_MATCHES,
  cyrActiveFilters,
  cyrCompareValues,
  cyrEditorText,
  cyrMatchesFilter,
  cyrNormalizeText,
  cyrOwnElement,
  cyrReadTableState,
  cyrTableHeaderCells,
  cyrClickedControl,
  cyrSettleNumber,
  cyrTypedNumber,
} from '../table/table-shared';
import type {
  CyrTableAlign,
  CyrTableColumn,
  CyrTableEditMode,
  CyrTableFilter,
  CyrTableFilterDisplay,
  CyrTableFilterOption,
  CyrTableFilters,
  CyrTableHeaderGroup,
  CyrTableLoadingMode,
  CyrTableMatch,
  CyrTableSort,
  CyrTableSortMode,
  CyrTableStateStorage,
} from '../table/table.models';
import { cn } from '../utils/cn';
import { cyrInputSizeClass } from '../utils/classes';
import { CyrConfig } from '../utils/config';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export interface CyrTreeTableNode<TData = Record<string, unknown>> {
  /** Unique identifier inside the table. */
  key: string;
  data: TData;
  children?: readonly CyrTreeTableNode<TData>[];
  /** false marks a node whose children are not loaded yet; expanding it emits nodeExpand so they can be added. */
  leaf?: boolean;
  selectable?: boolean;
}

/**
 * - `single`: one row at a time.
 * - `multiple`: each click adds or removes that row.
 * - `checkbox`: a checkbox per row; checking a row checks its descendants, and a parent shows a
 *   mixed state when only some of them are checked.
 */
export type CyrTreeTableSelectionMode = 'none' | 'single' | 'multiple' | 'checkbox';

/**
 * What a match keeps when searching or filtering:
 * - `branch`: a row that matches keeps all its descendants.
 * - `node`: every row has to match, or lead to a row that does.
 */
export type CyrTreeTableFilterScope = 'branch' | 'node';

export interface CyrTreeTableCellContext<TData> {
  $implicit: TData;
  node: CyrTreeTableNode<TData>;
  level: number;
}

export interface CyrTreeTableNodeEvent<TData = Record<string, unknown>> {
  originalEvent: Event;
  node: CyrTreeTableNode<TData>;
}

export interface CyrTreeTableCellEditEvent<TData = Record<string, unknown>> {
  node: CyrTreeTableNode<TData>;
  key: string;
  value: unknown;
  previous: unknown;
}

export interface CyrTreeTableRowEditEvent<TData = Record<string, unknown>> {
  node: CyrTreeTableNode<TData>;
  /** Only the values that changed, by column key. */
  changes: Record<string, unknown>;
}

export interface CyrTreeTableContextMenuEvent<TData = Record<string, unknown>> {
  node: CyrTreeTableNode<TData>;
  event: MouseEvent;
}

/** State saved with stateKey. */
export interface CyrTreeTableState {
  sort?: CyrTableSort | null;
  sorts?: readonly CyrTableSort[];
  filters?: CyrTableFilters;
  search?: string;
  page?: number;
  pageSize?: number;
  hiddenColumns?: readonly string[];
  columnWidths?: Readonly<Record<string, string>>;
  columnOrder?: readonly string[];
  expandedKeys?: readonly string[];
}

/** Column template: `<ng-template cyrTreeTableCell="size" let-data>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTreeTableCell]' })
export class CyrTreeTableCellDirective<TData = any> {
  readonly key = input.required<string>({ alias: 'cyrTreeTableCell' });
  readonly template = inject<TemplateRef<CyrTreeTableCellContext<TData>>>(TemplateRef);
  static ngTemplateContextGuard<TData>(_d: CyrTreeTableCellDirective<TData>, context: unknown): context is CyrTreeTableCellContext<TData> {
    return true;
  }
}

/** Content shown when there are no rows: `<ng-template cyrTreeTableEmpty>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTreeTableEmpty]' })
export class CyrTreeTableEmptyDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** Content of the loading mask: `<ng-template cyrTreeTableLoading>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTreeTableLoading]' })
export class CyrTreeTableLoadingDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

interface Row<TData> {
  node: CyrTreeTableNode<TData>;
  level: number;
  parent: string | null;
  position: number;
  setSize: number;
}

/** Result of the search and filters: the nodes that stay, and the ones opened to show a match inside them. */
interface Filtered<TData> {
  nodes: readonly CyrTreeTableNode<TData>[];
  opened: ReadonlySet<string>;
}

const fieldClass =
  'h-8 w-full min-w-0 rounded-md border border-input bg-background px-ui-2 text-ui-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25';
/** The field without its height, padding and text size, which come from the size of the controls. */
const searchBaseClass = fieldClass.replace(/\b(?:h-8|px-ui-2|text-ui-sm)\b/g, '').replace(/\s+/g, ' ').trim();
const smallButtonClass =
  'inline-flex h-8 cursor-pointer items-center justify-center rounded-md px-ui-3 text-ui-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/25';
/** Field of a cell being edited: as tall as the toggle of the first column, so the row keeps its height. */
const editorClass =
  'h-6 w-full min-w-0 rounded-sm border border-input bg-background px-ui-2 text-ui-sm font-normal text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25';
const iconButtonClass =
  'inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25';
const MIN_COLUMN_WIDTH = 48;
const EDIT_KEY = '__edit';

const alignClass: Record<CyrTableAlign, string> = {
  left: 'text-start',
  center: 'text-center',
  right: 'text-end tabular-nums',
};

let nextId = 0;

/**
 * Table whose rows nest: each row can expand to show its child rows, with columns, search,
 * filters, sorting, paging, selection and loading states like Table.
 */
@Component({
  selector: 'cyr-tree-table',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrPaginatorComponent, CyrProgressSpinnerComponent, CyrSkeletonComponent],
  template: `
    <div class="mb-ui-3 flex flex-wrap items-center gap-ui-2 empty:hidden">
      @if (searchable()) {
        <div class="relative w-full max-w-64">
          <cyr-builtin-icon
            icon="search"
            sizeClass="size-4"
            class="pointer-events-none absolute start-ui-2 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            [class]="searchClass()"
            [attr.aria-label]="searchPlaceholder() ?? texts().table.search"
            [placeholder]="searchPlaceholder() ?? texts().table.search"
            [value]="search()"
            (input)="setSearch($any($event.target).value)"
          />
        </div>
      }
      <ng-content select="[cyrTreeTableToolbar]" />
    </div>
    <div class="sr-only" aria-live="polite">{{ announcement() }}</div>
    <div
      class="relative overflow-auto rounded-md border border-border"
      [style.max-height]="scrollHeight() ?? null"
      [attr.aria-busy]="loading()"
    >
      @if (loading() && loadingMode() === 'overlay') {
        <div
          role="status"
          class="absolute inset-0 z-[4] flex flex-col items-center justify-center gap-ui-3 bg-background/70 p-ui-4 text-ui text-muted-foreground"
        >
          @if (loadingTemplate(); as custom) {
            <ng-container [ngTemplateOutlet]="custom.template" />
          } @else {
            <cyr-progress-spinner size="md" aria-hidden="true" />
            <span>{{ texts().table.loading }}</span>
          }
        </div>
      }
      <table
        #table
        role="treegrid"
        class="w-full border-separate border-spacing-0 text-ui"
        [style.min-width]="minWidth() ?? null"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-multiselectable]="multiSelect() || null"
        [attr.inert]="loading() && loadingMode() === 'overlay' ? '' : null"
        (keydown)="onKeydown($event)"
      >
        @if (caption(); as captionText) {
          <caption class="sr-only">{{ captionText }}</caption>
        }
        <thead [class]="headClass()">
          @if (headerGroups().length > 0) {
            <tr>
              @for (group of headerGroups(); track $index) {
                <th scope="colgroup" [attr.colspan]="group.span" [class]="groupCellClass(group.align ?? 'center')">{{ group.header }}</th>
              }
            </tr>
          }
          <tr>
            @for (column of shownColumns(); track column.key) {
              <th
                scope="col"
                [attr.data-fixed-key]="column.key"
                [class]="headerClass(column)"
                [style.width]="widthOf(column)"
                [style.min-width]="column.fixed || columnWidths()[column.key] ? widthOf(column) : null"
                [style.inset-inline-start.px]="column.fixed === 'start' ? startOffset(column.key) : null"
                [style.inset-inline-end.px]="column.fixed === 'end' ? endOffset(column.key) : null"
                [attr.aria-sort]="ariaSort(column)"
                [attr.draggable]="reorderableColumns() && !column.fixed ? 'true' : null"
                [attr.tabindex]="reorderableColumns() && !column.fixed && !column.sortable && !(column.filter && filterDisplay() === 'menu') ? 0 : null"
                (keydown)="onHeaderKeydown($event, column)"
                (dragstart)="onColumnDragStart($event, column)"
                (dragover)="onColumnDragOver($event, column)"
                (dragleave)="columnDropTarget.set(null)"
                (drop)="onColumnDrop($event, column)"
                (dragend)="endColumnDrag()"
              >
                <span class="inline-flex max-w-full items-center gap-ui-1" [class.flex-row-reverse]="column.align === 'right'">
                  @if (column.sortable) {
                    <button
                      type="button"
                      class="inline-flex cursor-pointer items-center gap-ui-1 rounded-sm font-ui outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25"
                      [attr.aria-label]="sortLabel(column)"
                      (click)="toggleSort(column)"
                    >
                      {{ column.header }}
                      <span aria-hidden="true" class="inline-flex items-center gap-0.5 text-ui-xs">
                        {{ sortIndicator(column) }}
                        @if (sortPriority(column); as priority) {
                          <span class="inline-flex size-4 items-center justify-center rounded-full bg-primary text-[0.625rem] font-semibold text-primary-foreground">{{ priority }}</span>
                        }
                      </span>
                    </button>
                  } @else {
                    {{ column.header }}
                  }
                  @if (column.filter && filterDisplay() === 'menu') {
                    <button
                      type="button"
                      [attr.data-filter-button]="column.key"
                      class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25"
                      [class.text-primary]="isFiltered(column.key)"
                      [attr.aria-label]="filterLabel(column)"
                      aria-haspopup="dialog"
                      [attr.aria-expanded]="openFilter() === column.key"
                      [attr.aria-controls]="id + '-filter'"
                      (click)="toggleFilterMenu(column, $event)"
                    >
                      <svg viewBox="0 0 24 24" class="size-3.5" [attr.fill]="isFiltered(column.key) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3 4h18l-7 8.5V19l-4 2v-8.5L3 4z" />
                      </svg>
                    </button>
                  }
                </span>
                @if (resizableColumns()) {
                  <span
                    role="separator"
                    tabindex="0"
                    aria-orientation="vertical"
                    [attr.aria-label]="resizeLabel(column)"
                    [attr.aria-valuenow]="widthValue(column)"
                    [attr.aria-valuemin]="widthValue(column) === null ? null : 48"
                    class="absolute inset-y-0 end-0 z-[4] w-1.5 cursor-col-resize touch-none bg-transparent outline-none transition-colors hover:bg-primary/50 focus-visible:bg-primary"
                    (pointerdown)="startResize($event, column)"
                    (keydown)="onResizeKeydown($event, column)"
                    (click)="$event.stopPropagation()"
                    (dragstart)="$event.preventDefault(); $event.stopPropagation()"
                  ></span>
                }
              </th>
            }
            @if (editMode() === 'row') {
              <th scope="col" data-fixed-key="__edit" [class]="editHeaderClass()" [style.inset-inline-end.px]="endOffset('__edit')">
                <span class="sr-only">{{ texts().table.actions }}</span>
              </th>
            }
          </tr>
          @if (filterDisplay() === 'row' && hasFilters()) {
            <tr>
              @for (column of shownColumns(); track column.key) {
                <td
                  [class]="filterCellClass(column)"
                  [style.inset-inline-start.px]="column.fixed === 'start' ? startOffset(column.key) : null"
                  [style.inset-inline-end.px]="column.fixed === 'end' ? endOffset(column.key) : null"
                >
                  @switch (column.filter) {
                    @case ('select') {
                      <select [class]="fieldClass + ' cursor-pointer'" [attr.aria-label]="filterLabel(column)" (change)="setFilter(column.key, $any($event.target).value)">
                        <option value="" [selected]="!isFiltered(column.key)">{{ texts().table.all }}</option>
                        @for (option of optionsOf(column); track option.value) {
                          <option [value]="option.value" [selected]="String(filters()[column.key]?.value ?? '') === String(option.value)">{{ option.label }}</option>
                        }
                      </select>
                    }
                    @case ('number') {
                      <input
                        type="number"
                        [class]="fieldClass"
                        [attr.aria-label]="filterLabel(column)"
                        [placeholder]="column.filterPlaceholder ?? ''"
                        [value]="filters()[column.key]?.value ?? ''"
                        (input)="onNumberFilter(column.key, $event)"
                        (blur)="settleNumber($event, filters()[column.key]?.value)"
                      />
                    }
                    @case ('text') {
                      <input
                        type="search"
                        [class]="fieldClass"
                        [attr.aria-label]="filterLabel(column)"
                        [placeholder]="column.filterPlaceholder ?? ''"
                        [value]="filters()[column.key]?.value ?? ''"
                        (input)="setFilter(column.key, $any($event.target).value)"
                      />
                    }
                  }
                </td>
              }
              @if (editMode() === 'row') {
                <td [class]="editHeaderClass()" [style.inset-inline-end.px]="endOffset('__edit')"></td>
              }
            </tr>
          }
        </thead>
        <tbody>
          @if (loading() && loadingMode() === 'skeleton') {
            @for (placeholder of skeletonRows(); track placeholder; let first = $first) {
              <tr [attr.aria-hidden]="first ? null : 'true'" [style.height.px]="rowHeight() ? floor(rowHeight()) : null">
                @for (column of shownColumns(); track column.key; let columnIndex = $index) {
                  <td
                    [class]="cellClass(column)"
                    [style.inset-inline-start.px]="column.fixed === 'start' ? startOffset(column.key) : null"
                    [style.inset-inline-end.px]="column.fixed === 'end' ? endOffset(column.key) : null"
                  >
                    @if (first && columnIndex === 0) {
                      <span role="status" class="sr-only">{{ texts().table.loading }}</span>
                    }
                    <!-- One line of text tall, like the cells it stands for. -->
                    <span class="flex h-[1lh] items-center gap-1.5">
                      @if (columnIndex === 0) {
                        <span class="inline-block size-6 shrink-0" aria-hidden="true"></span>
                      }
                      <cyr-skeleton [class]="skeletonAlign(column)" [width]="skeletonWidth(placeholder, columnIndex)" height="0.75rem" />
                    </span>
                  </td>
                }
                @if (editMode() === 'row') {
                  <td [class]="editCellClass(false, 0)" [style.inset-inline-end.px]="endOffset('__edit')"></td>
                }
              </tr>
            }
          } @else {
            @for (row of rows(); track row.node.key; let index = $index) {
              @let selected = isSelected(row.node);
              @let nodeLoading = isNodeLoading(row.node);
              <tr
                [attr.data-key]="row.node.key"
                [attr.aria-level]="row.level"
                [attr.aria-posinset]="row.position"
                [attr.aria-setsize]="row.setSize"
                [attr.aria-expanded]="hasChildren(row.node) ? isExpanded(row.node) : null"
                [attr.aria-selected]="selectionMode() !== 'none' && row.node.selectable !== false ? selected : null"
                [attr.aria-busy]="nodeLoading || null"
                [tabindex]="focusKey() === row.node.key ? 0 : -1"
                [class]="rowClass(row.node, selected, index)"
                (focus)="focusKey.set(row.node.key)"
                (click)="onRowClick($event, row.node)"
                (contextmenu)="onRowContextMenu($event, row.node)"
              >
                @for (column of shownColumns(); track column.key; let first = $first) {
                  <td
                    [class]="cellClass(column, selected, index)"
                    [style.inset-inline-start.px]="column.fixed === 'start' ? startOffset(column.key) : null"
                    [style.inset-inline-end.px]="column.fixed === 'end' ? endOffset(column.key) : null"
                    [attr.data-cell]="cellId(row.node, column)"
                    [attr.tabindex]="cellEditable(column) ? 0 : null"
                    (click)="onCellClick($event, row.node, column)"
                    (keydown)="onCellKeydown($event, row.node, column)"
                  >
                    @if (first) {
                      <span [class]="firstCellClass(column)" [style.padding-inline-start.rem]="(row.level - 1) * 1.25">
                        @if (nodeLoading) {
                          <span class="inline-flex size-6 shrink-0 items-center justify-center" aria-hidden="true">
                            <cyr-progress-spinner size="sm" />
                          </span>
                        } @else if (hasChildren(row.node)) {
                          <button
                            type="button"
                            tabindex="-1"
                            aria-hidden="true"
                            class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-accent"
                            (click)="toggle($event, row.node)"
                          >
                            <cyr-builtin-icon
                              icon="chevron-right"
                              sizeClass="size-4"
                              class="transition-transform rtl:-scale-x-100"
                              [class.rotate-90]="isExpanded(row.node)"
                            />
                          </button>
                        } @else {
                          <span class="inline-block size-6 shrink-0" aria-hidden="true"></span>
                        }
                        @if (selectionMode() === 'checkbox' && row.node.selectable !== false) {
                          <input
                            type="checkbox"
                            tabindex="-1"
                            aria-hidden="true"
                            class="size-4 cursor-pointer accent-primary"
                            [checked]="selected"
                            [indeterminate]="isPartial(row.node)"
                            (click)="$event.stopPropagation()"
                            (change)="toggleSelect($event, row.node)"
                          />
                        }
                        <ng-container [ngTemplateOutlet]="cell" [ngTemplateOutletContext]="{ column, row }" />
                      </span>
                    } @else {
                      <ng-container [ngTemplateOutlet]="cell" [ngTemplateOutletContext]="{ column, row }" />
                    }
                  </td>
                }
                @if (editMode() === 'row') {
                  <td [class]="editCellClass(selected, index)" [style.inset-inline-end.px]="endOffset('__edit')" (click)="$event.stopPropagation()">
                    <span class="flex justify-end gap-ui-1">
                      @if (isRowEditing(row.node)) {
                        <button type="button" [attr.data-row-action]="row.node.key" [class]="iconButtonClass" [attr.aria-label]="rowLabel('saveRow', row.node)" (click)="saveRow(row.node)">
                          <cyr-builtin-icon icon="check" sizeClass="size-4" aria-hidden="true" />
                        </button>
                        <button type="button" [class]="iconButtonClass" [attr.aria-label]="rowLabel('cancelEdit', row.node)" (click)="cancelRow(row.node)">
                          <cyr-builtin-icon icon="times" sizeClass="size-4" aria-hidden="true" />
                        </button>
                      } @else {
                        <button type="button" [attr.data-row-action]="row.node.key" [class]="iconButtonClass" [attr.aria-label]="rowLabel('editRow', row.node)" (click)="startRowEdit(row.node)">
                          <cyr-builtin-icon icon="pencil" sizeClass="size-4" aria-hidden="true" />
                        </button>
                      }
                    </span>
                  </td>
                }
              </tr>
            } @empty {
              @if (loading()) {
                <!-- No rows yet: blank space under the loading mask. -->
                <tr aria-hidden="true"><td [attr.colspan]="columnCount()" class="p-0" [style.height.px]="loadingHeight()"></td></tr>
              } @else {
                <tr>
                  <td class="p-0" [attr.colspan]="columnCount()">
                    <div
                      class="flex flex-col items-center justify-center gap-ui-3 p-ui-4 text-center text-ui text-muted-foreground"
                      [style.min-height.px]="emptyHeight()"
                    >
                      @if (emptyTemplate(); as empty) {
                        <ng-container [ngTemplateOutlet]="empty.template" />
                      } @else {
                        {{ emptyMessage() ?? texts().table.empty }}
                      }
                    </div>
                  </td>
                </tr>
              }
            }
            @if (fillerHeight() > 0) {
              <tr aria-hidden="true"><td [attr.colspan]="columnCount()" class="p-0" [style.height.px]="fillerHeight()"></td></tr>
            }
          }
        </tbody>
      </table>
    </div>
    @if (paginator()) {
      <cyr-paginator
        class="mt-ui-3 block"
        [total]="total()"
        [(page)]="page"
        [(pageSize)]="pageSize"
        [pageSizeOptions]="pageSizeOptions()"
        [showRange]="true"
      />
    }

    <div
      #filterMenu
      [id]="id + '-filter'"
      popover="auto"
      role="dialog"
      [attr.aria-label]="openColumn() ? filterLabel(openColumn()!) : null"
      class="m-0 w-60 rounded-md border border-border bg-popover p-ui-3 text-ui text-popover-foreground shadow-md"
      (toggle)="onFilterMenuToggle($event)"
      (keydown.enter)="onFilterEnter($event)"
    >
      @if (openColumn(); as column) {
        <div class="flex flex-col gap-ui-2">
          @if (column.filter !== 'select') {
            <select [class]="fieldClass + ' cursor-pointer'" [attr.aria-label]="texts().table.condition" (change)="draftMatch.set($any($event.target).value)">
              @for (match of matchesOf(column); track match) {
                <option [value]="match" [selected]="draftMatch() === match">{{ matchLabel(match) }}</option>
              }
            </select>
          }
          @if (column.filter === 'select') {
            <select data-filter-field [class]="fieldClass + ' cursor-pointer'" [attr.aria-label]="filterLabel(column)" (change)="draftValue.set($any($event.target).value)">
              <option value="" [selected]="draftValue() === ''">{{ texts().table.all }}</option>
              @for (option of optionsOf(column); track option.value) {
                <option [value]="option.value" [selected]="draftValue() === String(option.value)">{{ option.label }}</option>
              }
            </select>
          } @else {
            <input
              data-filter-field
              [type]="column.filter === 'number' ? 'number' : 'text'"
              [class]="fieldClass"
              [attr.aria-label]="filterLabel(column)"
              [placeholder]="column.filterPlaceholder ?? ''"
              [value]="draftValue()"
              (input)="draftValue.set(typedNumber($event) ?? draftValue())"
              (blur)="settleNumber($event, draftValue())"
            />
          }
          <div class="mt-ui-1 flex justify-between gap-ui-2">
            <button type="button" [class]="smallButtonClass + ' border border-border bg-background hover:bg-accent'" (click)="clearFilterMenu()">{{ texts().table.clearFilter }}</button>
            <button type="button" [class]="smallButtonClass + ' bg-primary text-primary-foreground hover:opacity-90'" (click)="applyFilterMenu()">{{ texts().table.applyFilter }}</button>
          </div>
        </div>
      }
    </div>

    <ng-template #cell let-column="column" let-row="row">
      @if (isEditing(row.node, column)) {
        @if (column.editor === 'select') {
          <select
            data-cell-editor
            [class]="editorClass + ' cursor-pointer py-0'"
            [attr.aria-label]="column.header"
            (change)="setDraft(row.node, column, $any($event.target).value)"
            (keydown)="onEditorKeydown($event, row.node, column)"
            (blur)="onEditorBlur(row.node, column)"
            (click)="$event.stopPropagation()"
          >
            @let options = editorOptionsOf(column);
            @if (unlistedValue(row.node, column, options); as value) {
              <option [value]="value.text" [selected]="draftOf(row.node, column) === value.text">{{ value.text }}</option>
            }
            @for (option of options; track option.value) {
              <option [value]="option.value" [selected]="draftOf(row.node, column) === String(option.value)">{{ option.label }}</option>
            }
          </select>
        } @else {
          <input
            data-cell-editor
            [type]="column.editor === 'number' ? 'number' : 'text'"
            [class]="editorClass"
            [attr.aria-label]="column.header"
            [value]="draftOf(row.node, column)"
            (input)="onEditorInput($event, row.node, column)"
            (keydown)="onEditorKeydown($event, row.node, column)"
            (blur)="onEditorBlur(row.node, column)"
            (click)="$event.stopPropagation()"
          />
        }
      } @else if (templateFor(column.key); as custom) {
        <ng-container
          [ngTemplateOutlet]="custom.template"
          [ngTemplateOutletContext]="{ $implicit: row.node.data, node: row.node, level: row.level }"
        />
      } @else {
        {{ text(column, row.node) }}
      }
    </ng-template>
  `,
  host: { class: 'cyr-chrome block' },
})
export class CyrTreeTableComponent<TData = Record<string, unknown>> {
  private readonly i18n = inject(CyrI18n);
  protected readonly texts = this.i18n.texts;
  protected readonly fieldClass = fieldClass;
  private readonly cyrConfig = inject(CyrConfig);
  /** The search of the toolbar sits next to other controls: it has their size (`CyrConfig.size`). */
  protected readonly searchClass = computed(() =>
    cn(searchBaseClass, cyrInputSizeClass[this.cyrConfig.size()], 'ps-8'),
  );
  protected readonly smallButtonClass = smallButtonClass;
  protected readonly editorClass = editorClass;
  protected readonly iconButtonClass = iconButtonClass;
  protected readonly String = String;

  readonly value = input.required<readonly CyrTreeTableNode<TData>[]>();
  readonly columns = input.required<readonly CyrTableColumn<TData>[]>();
  readonly selectionMode = input<CyrTreeTableSelectionMode>('none');
  /** Keys of the selected rows. Supports two-way binding. */
  readonly selection = model<readonly string[]>([]);
  /** Keys of the expanded rows. Supports two-way binding. */
  readonly expandedKeys = model<readonly string[]>([]);
  /** Sort of sortMode single. Supports two-way binding. Rows are sorted among their siblings. */
  readonly sort = model<CyrTableSort | null>(null);
  /** Sorts of sortMode multiple, in order of priority. Supports two-way binding. */
  readonly sorts = model<readonly CyrTableSort[]>([]);
  /** single: one column at a time. multiple: each click adds the column after the ones already sorted. */
  readonly sortMode = input<CyrTableSortMode>('single');
  /** Maximum height; the header stays visible while the rows scroll. */
  readonly scrollHeight = input<string | undefined>(undefined);
  /** Minimum width of the table, such as '48rem'; narrower containers scroll sideways. */
  readonly minWidth = input<string | undefined>(undefined);
  /** Text when there are no rows. Defaults to the translated "no results" text. */
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Accessible title of the table (not visible). */
  readonly caption = input<string | undefined>(undefined);
  readonly size = input<'sm' | 'md'>('md');
  readonly striped = input(false, { transform: booleanAttribute });
  /** Lines between the columns. */
  readonly gridlines = input(false, { transform: booleanAttribute });
  /** Keys of the hidden columns. Supports two-way binding. */
  readonly hiddenColumns = model<readonly string[]>([]);
  /** Header cells that span several columns, in a row above the column headers. */
  readonly headerGroups = input<readonly CyrTableHeaderGroup[]>([]);

  /** Shows a search field above the table. */
  readonly searchable = input(false, { transform: booleanAttribute });
  readonly searchPlaceholder = input<string | undefined>(undefined);
  /** Search text. Supports two-way binding. */
  readonly search = model('');
  /** Column keys the search looks at. Defaults to every shown column. */
  readonly searchKeys = input<readonly string[] | undefined>(undefined);
  /** Filters by column key. Supports two-way binding. Columns with `filter` show a field. */
  readonly filters = model<CyrTableFilters>({});
  /** row: a field under each header. menu: a button in each header that opens the field. */
  readonly filterDisplay = input<CyrTableFilterDisplay>('row');
  /** branch: a match keeps all its descendants. node: every row has to match, or lead to a match. */
  readonly filterScope = input<CyrTreeTableFilterScope>('branch');

  /** Pages the rows of the first level; each one keeps its children on its page. */
  readonly paginator = input(false, { transform: booleanAttribute });
  readonly page = model(1);
  /** Rows of the first level per page. */
  readonly pageSize = model(10);
  readonly pageSizeOptions = input<readonly number[]>([]);

  readonly loading = input(false, { transform: booleanAttribute });
  /** overlay covers the rows with a mask and a spinner; skeleton shows placeholder rows. */
  readonly loadingMode = input<CyrTableLoadingMode>('overlay');
  /** Number of placeholder rows while loading. Defaults to the rows in view, or the page size. */
  readonly loadingRows = input<number | undefined>(undefined);
  /** Keys of the rows whose children are loading: they show a spinner in place of the toggle. */
  readonly loadingKeys = input<readonly string[]>([]);

  /** Editing of the columns with editor: cell edits one cell at a time; row edits a row with save and cancel buttons. */
  readonly editMode = input<CyrTableEditMode>('none');
  /** Adds a handle to the end of each header that changes the width of the column. */
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  /** CSS widths set by resizing, by column key. Supports two-way binding. */
  readonly columnWidths = model<Readonly<Record<string, string>>>({});
  /** Lets the columns be moved by dragging their header, or with Alt and the arrow keys. */
  readonly reorderableColumns = input(false, { transform: booleanAttribute });
  /** Keys of the columns in the order shown; columns not in it keep their place at the end. Supports two-way binding. */
  readonly columnOrder = model<readonly string[]>([]);
  /** Row of the last context menu, to act on it from the menu items. Supports two-way binding. */
  readonly contextNode = model<CyrTreeTableNode<TData> | null>(null);
  /** Saves the sorting, filters, page, columns and expanded rows under this key and restores them. */
  readonly stateKey = input<string | undefined>(undefined);
  readonly stateStorage = input<CyrTableStateStorage>('local');

  readonly nodeExpand = output<CyrTreeTableNodeEvent<TData>>();
  readonly nodeCollapse = output<CyrTreeTableNodeEvent<TData>>();
  readonly nodeSelect = output<CyrTreeTableNodeEvent<TData>>();
  readonly nodeUnselect = output<CyrTreeTableNodeEvent<TData>>();
  /** Emits a new value of a cell with editMode cell; update value with it. */
  readonly cellEdit = output<CyrTreeTableCellEditEvent<TData>>();
  /** Emits the changed values of a row with editMode row; update value with them. */
  readonly rowEdit = output<CyrTreeTableRowEditEvent<TData>>();
  /** Emits the row and the event of a right click on a row. */
  readonly nodeContextMenu = output<CyrTreeTableContextMenuEvent<TData>>();

  private readonly cellTemplates = contentChildren(CyrTreeTableCellDirective);
  protected readonly emptyTemplate = contentChild(CyrTreeTableEmptyDirective);
  protected readonly loadingTemplate = contentChild(CyrTreeTableLoadingDirective);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly tableRef = viewChild.required<ElementRef<HTMLTableElement>>('table');
  private readonly filterMenu = viewChild.required<ElementRef<HTMLElement>>('filterMenu');
  protected readonly id = `cyr-tree-table-${nextId++}`;

  protected readonly openFilter = signal<string | null>(null);
  protected readonly draftValue = signal('');
  protected readonly typedNumber = cyrTypedNumber;
  protected readonly settleNumber = cyrSettleNumber;
  protected readonly draftMatch = signal<CyrTableMatch>('contains');
  private readonly offsets = signal<{ start: Record<string, number>; end: Record<string, number> }>({ start: {}, end: {} });
  private readonly layoutTick = signal(0);
  /** Text typed in the editors of each row being edited, by column key; the untouched ones are not here. */
  private readonly drafts = signal<ReadonlyMap<string, Readonly<Record<string, string>>>>(new Map());
  private readonly editingCell = signal<{ node: string; key: string } | null>(null);
  protected readonly announcement = signal('');
  protected readonly draggedColumn = signal<string | null>(null);
  protected readonly columnDropTarget = signal<string | null>(null);

  private readonly expanded = computed(() => new Set(this.expandedKeys()));
  private readonly chosen = computed(() => new Set(this.selection()));
  private readonly loadingSet = computed(() => new Set(this.loadingKeys()));
  protected readonly multiSelect = computed(() => this.selectionMode() === 'multiple' || this.selectionMode() === 'checkbox');

  /** Columns in the order of columnOrder. */
  private readonly orderedColumns = computed(() => {
    const order = this.columnOrder();
    const columns = this.columns();
    if (order.length === 0) {
      return columns;
    }
    const position = new Map(order.map((key, index) => [key, index]));
    const place = (column: CyrTableColumn<TData>) => position.get(column.key) ?? order.length + columns.indexOf(column);
    return [...columns].sort((left, right) => place(left) - place(right));
  });

  /** Visible columns, in order. */
  readonly shownColumns = computed(() => {
    const hidden = new Set(this.hiddenColumns());
    return this.orderedColumns().filter((column) => !hidden.has(column.key));
  });

  protected readonly columnCount = computed(() => this.shownColumns().length + (this.editMode() === 'row' ? 1 : 0));

  protected readonly hasFilters = computed(() => this.shownColumns().some((column) => column.filter));
  protected readonly openColumn = computed(() => this.columns().find((column) => column.key === this.openFilter()) ?? null);
  private readonly hasFixed = computed(() => this.shownColumns().some((column) => column.fixed));

  /** Sorting in effect, in order of priority. */
  readonly activeSorts = computed<readonly CyrTableSort[]>(() => {
    if (this.sortMode() === 'multiple') {
      return this.sorts();
    }
    const sort = this.sort();
    return sort ? [sort] : [];
  });

  /** Nodes that pass the search and filters, following filterScope; ancestors of a match open to show it. */
  private readonly filtered = computed<Filtered<TData>>(() => {
    const query = this.normalize(this.search().trim());
    const byKey = new Map(this.columns().map((column) => [column.key, column]));
    const inData = (nodes: readonly CyrTreeTableNode<TData>[], key: string): boolean =>
      nodes.some((node) => key in (node.data as object) || inData(node.children ?? [], key));
    // A saved filter can be of a column that no longer exists: it would leave the table empty.
    const active = cyrActiveFilters(this.filters()).filter(([key]) => byKey.has(key) || inData(this.value(), key));
    if (!query && active.length === 0) {
      return { nodes: this.value(), opened: new Set() };
    }
    const searchKeys = this.searchKeys() ?? this.shownColumns().map((column) => column.key);
    const searchColumns = searchKeys.map((key) => byKey.get(key)).filter((column) => column !== undefined);
    const matches = (node: CyrTreeTableNode<TData>): boolean => {
      for (const [key, filter] of active) {
        const column = byKey.get(key);
        const raw = column ? this.raw(column, node) : (node.data as Record<string, unknown>)[key];
        if (!cyrMatchesFilter(raw, filter as CyrTableFilter, column?.filter ?? 'text', (text) => this.normalize(text))) {
          return false;
        }
      }
      return !query || searchColumns.some((column) => this.normalize(this.text(column, node)).includes(query));
    };
    const keepBranch = this.filterScope() === 'branch';
    const opened = new Set<string>();
    const visit = (nodes: readonly CyrTreeTableNode<TData>[]): CyrTreeTableNode<TData>[] =>
      nodes.flatMap((node) => {
        const self = matches(node);
        if (self && keepBranch) {
          return [node];
        }
        const children = visit(node.children ?? []);
        if (children.length > 0) {
          opened.add(node.key);
          return [{ ...node, children }];
        }
        return self ? [{ ...node, children: node.children ? [] : undefined }] : [];
      });
    return { nodes: visit(this.value()), opened };
  });

  /** Rows of the first level after filters and sort. */
  private readonly roots = computed(() => this.sorted(this.filtered().nodes));

  /** Number of rows of the first level, for the paginator. */
  readonly total = computed(() => this.roots().length);

  private readonly pageRoots = computed(() => {
    const roots = this.roots();
    if (!this.paginator()) {
      return roots;
    }
    const size = Math.max(1, this.pageSize());
    const count = Math.max(1, Math.ceil(roots.length / size));
    const page = Math.min(Math.max(1, this.page()), count);
    return roots.slice((page - 1) * size, page * size);
  });

  /** Visible rows, in order. */
  protected readonly rows = computed<Row<TData>[]>(() => {
    const rows: Row<TData>[] = [];
    const opened = this.filtered().opened;
    const walk = (nodes: readonly CyrTreeTableNode<TData>[], level: number, parent: string | null) => {
      nodes.forEach((node, index) => {
        rows.push({ node, level, parent, position: index + 1, setSize: nodes.length });
        if (node.children?.length && (this.expanded().has(node.key) || opened.has(node.key))) {
          walk(this.sorted(node.children), level + 1, node.key);
        }
      });
    };
    walk(this.pageRoots(), 1, null);
    return rows;
  });

  /** Row in the tab order. It stays the same while it is shown, whatever changes around it. */
  protected readonly focusKey = linkedSignal<Row<TData>[], string | null>({
    source: this.rows,
    computation: (rows, previous) => {
      const key = previous?.value ?? null;
      return key !== null && rows.some((row) => row.node.key === key) ? key : (rows[0]?.node.key ?? null);
    },
  });

  /** Average height of the rendered rows, measured after each render. */
  protected readonly rowHeight = signal(0);
  /** Height of the body the last time it showed rows or was loading, so the empty state keeps it. */
  private readonly bodyHeight = signal(0);

  private readonly placeholderCount = computed(() => {
    const given = this.loadingRows();
    if (given !== undefined) {
      return Math.max(1, Math.floor(given));
    }
    const pageSize = Math.max(1, this.pageSize());
    if (this.paginator() && this.total() > pageSize) {
      return pageSize;
    }
    return Math.min(Math.max(this.rows().length, 3), this.paginator() ? pageSize : 10);
  });

  protected readonly skeletonRows = computed(() => Array.from({ length: this.placeholderCount() }, (_, index) => index));

  /** Height of the loading state: the rows it replaces, so the page does not jump. */
  protected readonly loadingHeight = computed(() => {
    if (this.loadingRows() === undefined && this.bodyHeight() > 0) {
      return this.bodyHeight();
    }
    return this.placeholderCount() * (this.rowHeight() || 44);
  });

  /** Height of the empty state: the height the body had while loading or showing rows. */
  protected readonly emptyHeight = computed(() => this.bodyHeight() || 3 * (this.rowHeight() || 44));

  /** Space under a short last page, as tall as the rows of the first level it lacks. */
  protected readonly fillerHeight = computed(() => {
    if (!this.paginator() || (this.loading() && this.loadingMode() === 'skeleton')) {
      return 0;
    }
    const size = Math.max(1, this.pageSize());
    const count = this.pageRoots().length;
    if (this.total() <= size || count === 0 || count >= size) {
      return 0;
    }
    return (size - count) * this.rowHeight();
  });

  /** Rendered widths of the columns, in pixels, by key. */
  private readonly measuredWidths = signal<Readonly<Record<string, number>>>({});

  constructor() {
    // Rendered width of each column, so a resize separator reports its value before any resize.
    afterRenderEffect(() => {
      this.shownColumns();
      this.columnWidths();
      if (!this.resizableColumns()) {
        return;
      }
      const widths: Record<string, number> = {};
      for (const cell of cyrTableHeaderCells(this.tableRef().nativeElement)) {
        widths[cell.dataset['fixedKey'] ?? ''] = Math.round(cell.getBoundingClientRect().width);
      }
      if (JSON.stringify(widths) !== JSON.stringify(this.measuredWidths())) {
        this.measuredWidths.set(widths);
      }
    });

    // Restore the saved state once per key, then save every change.
    let restoredKey: string | null = null;
    effect(() => {
      const key = this.stateKey();
      if (!key || !this.browser) {
        return;
      }
      untracked(() => this.restoreState(key));
      restoredKey = key;
    });
    effect(() => {
      const key = this.stateKey();
      const state: CyrTreeTableState = {
        sort: this.sort(),
        sorts: this.sorts(),
        filters: this.filters(),
        search: this.search(),
        page: this.page(),
        pageSize: this.pageSize(),
        hiddenColumns: this.hiddenColumns(),
        columnWidths: this.columnWidths(),
        columnOrder: this.columnOrder(),
        expandedKeys: this.expandedKeys(),
      };
      if (!key || key !== restoredKey) {
        return;
      }
      try {
        this.storage()?.setItem(key, JSON.stringify(state));
      } catch {
        // Storage full or not available.
      }
    });

    // Height of the body while it shows rows or loads, for the empty state that may follow.
    afterRenderEffect(() => {
      const empty = !this.loading() && this.rows().length === 0;
      this.loadingMode();
      if (empty) {
        return;
      }
      const body = this.tableRef().nativeElement.tBodies[0];
      const height = body ? body.getBoundingClientRect().height : 0;
      if (height > 0 && Math.abs(height - this.bodyHeight()) > 0.5) {
        this.bodyHeight.set(height);
      }
    });

    // Height of the rows, for the loading and empty states and the space of a short last page.
    afterRenderEffect(() => {
      this.rows();
      const rows = [...(this.tableRef().nativeElement.tBodies[0]?.rows ?? [])].filter((row) => row.dataset['key'] !== undefined);
      if (rows.length === 0) {
        return;
      }
      const average = rows.reduce((sum, row) => sum + row.getBoundingClientRect().height, 0) / rows.length;
      if (Math.abs(average - this.rowHeight()) > 0.5) {
        this.rowHeight.set(average);
      }
    });

    // The fixed columns measure again when the table changes size.
    effect((onCleanup) => {
      const table = this.tableRef().nativeElement;
      if (!this.browser || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.layoutTick.update((tick) => tick + 1));
      observer.observe(table);
      onCleanup(() => observer.disconnect());
    });

    // Offsets of the fixed columns: the widths of the fixed cells before them.
    afterRenderEffect(() => {
      this.layoutTick();
      this.shownColumns();
      if (!this.hasFixed()) {
        return;
      }
      const cells = cyrTableHeaderCells(this.tableRef().nativeElement);
      const start: Record<string, number> = {};
      const end: Record<string, number> = {};
      let running = 0;
      for (const cell of cells) {
        const key = cell.dataset['fixedKey']!;
        if (this.fixedSide(key) === 'start') {
          start[key] = running;
          running += cell.getBoundingClientRect().width;
        }
      }
      running = 0;
      for (const cell of [...cells].reverse()) {
        const key = cell.dataset['fixedKey']!;
        if (this.fixedSide(key) === 'end') {
          end[key] = running;
          running += cell.getBoundingClientRect().width;
        }
      }
      const next = { start, end };
      if (JSON.stringify(next) !== JSON.stringify(this.offsets())) {
        this.offsets.set(next);
      }
    });

    inject(DestroyRef).onDestroy(() => {
      if (this.openFilter() !== null) {
        this.filterMenu().nativeElement.hidePopover?.();
      }
    });
  }

  private sorted(nodes: readonly CyrTreeTableNode<TData>[]): readonly CyrTreeTableNode<TData>[] {
    const resolved = this.activeSorts()
      .map((sort) => ({ column: this.columns().find((item) => item.key === sort.key), factor: sort.direction === 'asc' ? 1 : -1 }))
      .filter((entry): entry is { column: CyrTableColumn<TData>; factor: number } => entry.column !== undefined);
    if (resolved.length === 0) {
      return nodes;
    }
    const collator = new Intl.Collator(this.i18n.locale(), { numeric: true, sensitivity: 'base' });
    return [...nodes].sort((a, b) => {
      for (const { column, factor } of resolved) {
        const result = cyrCompareValues(this.raw(column, a), this.raw(column, b), collator, factor);
        if (result !== 0) {
          return result;
        }
      }
      return 0;
    });
  }

  private raw(column: CyrTableColumn<TData>, node: CyrTreeTableNode<TData>): unknown {
    return column.value ? column.value(node.data) : (node.data as Record<string, unknown>)[column.key];
  }

  private normalize(value: string): string {
    return cyrNormalizeText(value, this.i18n.locale());
  }

  protected text(column: CyrTableColumn<TData>, node: CyrTreeTableNode<TData>): string {
    const value = this.raw(column, node);
    return value === null || value === undefined ? '' : String(value);
  }

  protected templateFor(key: string): CyrTreeTableCellDirective | undefined {
    return this.cellTemplates().find((template) => template.key() === key);
  }

  protected hasChildren(node: CyrTreeTableNode<TData>): boolean {
    return !!node.children?.length || node.leaf === false;
  }

  protected isExpanded(node: CyrTreeTableNode<TData>): boolean {
    return this.expanded().has(node.key) || this.filtered().opened.has(node.key);
  }

  protected isNodeLoading(node: CyrTreeTableNode<TData>): boolean {
    return this.loadingSet().has(node.key);
  }

  protected isSelected(node: CyrTreeTableNode<TData>): boolean {
    return this.chosen().has(node.key);
  }

  /** Some, but not all, descendants are checked. */
  protected isPartial(node: CyrTreeTableNode<TData>): boolean {
    if (this.isSelected(node)) {
      return false;
    }
    const keys = this.descendants(node);
    return keys.some((key) => this.chosen().has(key));
  }

  private descendants(node: CyrTreeTableNode<TData>): string[] {
    return (node.children ?? []).flatMap((child) => [child.key, ...this.descendants(child)]);
  }

  // Columns and classes

  private fixedSide(key: string): 'start' | 'end' | null {
    if (key === EDIT_KEY) {
      return this.shownColumns().some((column) => column.fixed === 'end') ? 'end' : null;
    }
    return this.columns().find((column) => column.key === key)?.fixed ?? null;
  }

  protected startOffset(key: string): number | null {
    return this.fixedSide(key) === 'start' ? (this.offsets().start[key] ?? 0) : null;
  }

  protected endOffset(key: string): number | null {
    return this.offsets().end[key] ?? 0;
  }

  private fixedClass(side: 'start' | 'end' | null | undefined, header = false): string | false {
    if (!side) {
      return false;
    }
    // No line of its own: like the other columns, it has one only with gridlines.
    return cn('sticky', header ? 'z-[3]' : 'z-[1]');
  }

  private paddingClass(): string {
    return this.size() === 'sm' ? 'px-ui-2 py-ui-1' : 'px-ui-3 py-ui-2';
  }

  private gridClass(): string | false {
    return this.gridlines() && 'border-e border-border last:border-e-0';
  }

  protected headClass(): string {
    return cn('bg-muted text-muted-foreground', this.scrollHeight() && 'sticky top-0 z-[2]');
  }

  protected groupCellClass(align: CyrTableAlign): string {
    return cn(this.paddingClass(), 'border-b border-border bg-muted font-ui', alignClass[align], this.gridlines() && 'border-e last:border-e-0');
  }

  protected headerClass(column: CyrTableColumn<TData>): string {
    return cn(
      this.paddingClass(),
      'bg-muted font-ui',
      alignClass[column.align ?? 'left'],
      this.gridClass(),
      this.resizableColumns() && !column.fixed && 'relative',
      this.reorderableColumns() && !column.fixed && 'cursor-grab',
      this.draggedColumn() === column.key && 'opacity-50',
      this.columnDropTarget() === column.key && 'shadow-[inset_2px_0_0_var(--color-primary)]',
      this.fixedClass(column.fixed, true),
    );
  }

  protected editHeaderClass(): string {
    return cn('w-20 bg-muted px-ui-3 py-ui-2', this.gridClass(), this.fixedClass(this.fixedSide(EDIT_KEY), true));
  }

  protected editCellClass(selected: boolean, index: number): string {
    const side = this.fixedSide(EDIT_KEY);
    return cn(this.paddingClass(), 'border-t border-border', this.gridClass(), side && this.fixedBackground(selected, index), this.fixedClass(side));
  }

  /** Toggle, checkbox and content of the first column, aligned like the column. */
  protected firstCellClass(column: CyrTableColumn<TData>): string {
    return cn('flex items-center gap-1.5', { left: '', center: 'justify-center', right: 'justify-end' }[column.align ?? 'left']);
  }

  protected filterCellClass(column: CyrTableColumn<TData>): string {
    return cn('bg-muted px-ui-2 pb-ui-2 font-normal', this.gridClass(), this.fixedClass(column.fixed, true));
  }

  protected cellClass(column: CyrTableColumn<TData>, selected = false, index = 0): string {
    return cn(
      this.paddingClass(),
      'border-t border-border',
      alignClass[column.align ?? 'left'],
      this.gridClass(),
      column.fixed && this.fixedBackground(selected, index),
      this.fixedClass(column.fixed),
    );
  }

  /** Opaque background of fixed cells, so the cells that scroll under them do not show through. */
  private fixedBackground(selected: boolean, index: number): string {
    if (selected) {
      return 'bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-background))]';
    }
    return cn(
      this.striped() && index % 2 === 1 ? 'bg-[color-mix(in_oklab,var(--color-muted)_40%,var(--color-background))]' : 'bg-background',
      this.selectionMode() !== 'none' && 'group-hover:bg-[color-mix(in_oklab,var(--color-accent)_60%,var(--color-background))]',
    );
  }

  protected rowClass(node: CyrTreeTableNode<TData>, selected: boolean, index: number): string {
    return cn(
      'group outline-none transition-colors focus-visible:bg-accent focus-visible:shadow-[inset_2px_0_0_var(--color-ring)]',
      this.striped() && index % 2 === 1 && 'bg-muted/40',
      this.selectionMode() !== 'none' && node.selectable !== false && 'cursor-pointer hover:bg-accent/60',
      selected && 'bg-primary/10',
    );
  }

  protected floor(value: number): number {
    return Math.floor(value);
  }

  protected skeletonWidth(row: number, column: number): string {
    return ['70%', '45%', '60%', '35%', '55%'][(row * 2 + column) % 5];
  }

  protected skeletonAlign(column: CyrTableColumn<TData>): string {
    return { left: '', center: 'mx-auto', right: 'ms-auto' }[column.align ?? 'left'];
  }

  // Sorting

  protected ariaSort(column: CyrTableColumn<TData>): 'ascending' | 'descending' | 'none' | null {
    if (!column.sortable) {
      return null;
    }
    // Only the column that sorts first is announced as sorted.
    const first = this.activeSorts()[0];
    if (first === undefined || first.key !== column.key) {
      return 'none';
    }
    return first.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected sortIndicator(column: CyrTableColumn<TData>): string {
    const sort = this.activeSorts().find((item) => item.key === column.key);
    if (sort === undefined) {
      return '↕';
    }
    return sort.direction === 'asc' ? '↑' : '↓';
  }

  /** Position of the column in a sorting by several columns. */
  protected sortPriority(column: CyrTableColumn<TData>): number | null {
    const sorts = this.activeSorts();
    if (sorts.length < 2) {
      return null;
    }
    const index = sorts.findIndex((item) => item.key === column.key);
    return index < 0 ? null : index + 1;
  }

  protected sortLabel(column: CyrTableColumn<TData>): string {
    // The priority badge is visible, so it is part of the name too ("Sort by Name, 2").
    const priority = this.sortPriority(column);
    const label = cyrFormat(this.texts().table.sortBy, column.header);
    return priority ? `${label}, ${priority}` : label;
  }

  /**
   * Unsorted → ascending → descending → unsorted. With sortMode multiple, the column is added after the
   * others or changes in its place. Goes back to the first page.
   */
  toggleSort(column: CyrTableColumn<TData>): void {
    if (this.sortMode() === 'multiple') {
      const sorts = this.sorts();
      const current = sorts.find((item) => item.key === column.key);
      if (current === undefined) {
        this.sorts.set([...sorts, { key: column.key, direction: 'asc' }]);
      } else if (current.direction === 'asc') {
        this.sorts.set(sorts.map((item) => (item.key === column.key ? { key: item.key, direction: 'desc' } : item)));
      } else {
        this.sorts.set(sorts.filter((item) => item.key !== column.key));
      }
    } else {
      const current = this.sort();
      if (current === null || current.key !== column.key) {
        this.sort.set({ key: column.key, direction: 'asc' });
      } else if (current.direction === 'asc') {
        this.sort.set({ key: column.key, direction: 'desc' });
      } else {
        this.sort.set(null);
      }
    }
    this.page.set(1);
  }

  // Search and filters

  /** Sets the search text and goes back to the first page. */
  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  /** Sets the filter of a column; an empty value removes it. Goes back to the first page. */
  setFilter(key: string, value: string | number | null, match?: CyrTableMatch): void {
    const next: Record<string, CyrTableFilter> = { ...this.filters() };
    if (value === null || value === '') {
      delete next[key];
    } else {
      const previous = next[key]?.match;
      next[key] = { value, ...(match ?? previous ? { match: match ?? previous } : {}) };
    }
    this.filters.set(next);
    this.page.set(1);
  }

  protected onNumberFilter(key: string, event: Event): void {
    const value = cyrTypedNumber(event);
    if (value !== undefined) {
      this.setFilter(key, value);
    }
  }

  /** Removes the search and every filter. */
  clearFilters(): void {
    this.filters.set({});
    this.search.set('');
    this.page.set(1);
  }

  protected isFiltered(key: string): boolean {
    const value = this.filters()[key]?.value;
    return value !== undefined && value !== null && value !== '';
  }

  protected filterLabel(column: CyrTableColumn<TData>): string {
    return cyrFormat(this.texts().table.filterBy, column.header);
  }

  protected matchesOf(column: CyrTableColumn<TData>): readonly CyrTableMatch[] {
    return column.filter === 'number' ? CYR_TABLE_NUMBER_MATCHES : CYR_TABLE_TEXT_MATCHES;
  }

  protected matchLabel(match: CyrTableMatch): string {
    return (this.texts().table as unknown as Record<string, string>)[CYR_TABLE_MATCH_TEXT[match]];
  }

  /** Choices of a select filter: the given ones or the different values of the column, in every level. */
  protected optionsOf(column: CyrTableColumn<TData>): readonly CyrTableFilterOption[] {
    if (column.filterOptions) {
      return column.filterOptions;
    }
    const values = new Set<string>();
    const walk = (nodes: readonly CyrTreeTableNode<TData>[]) =>
      nodes.forEach((node) => {
        const raw = this.raw(column, node);
        if (raw !== null && raw !== undefined && raw !== '') {
          values.add(String(raw));
        }
        walk(node.children ?? []);
      });
    walk(this.value());
    const collator = new Intl.Collator(this.i18n.locale(), { numeric: true });
    return [...values].sort(collator.compare).map((value) => ({ label: value, value }));
  }

  protected toggleFilterMenu(column: CyrTableColumn<TData>, event: MouseEvent): void {
    event.stopPropagation();
    const menu = this.filterMenu().nativeElement;
    if (this.openFilter() === column.key) {
      menu.hidePopover();
      return;
    }
    const filter = this.filters()[column.key];
    this.draftValue.set(filter?.value === null || filter?.value === undefined ? '' : String(filter.value));
    this.draftMatch.set(filter?.match ?? (column.filter === 'text' ? 'contains' : 'equals'));
    this.openFilter.set(column.key);
    const button = event.currentTarget as HTMLElement;
    menu.showPopover();
    this.placeMenu(button);
    afterNextRender(() => menu.querySelector<HTMLElement>('[data-filter-field]')?.focus(), { injector: this.injector });
  }

  private placeMenu(button: HTMLElement): void {
    const menu = this.filterMenu().nativeElement;
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    menu.style.position = 'fixed';
    cyrPlaceOverlay(menu, button, { side: 'bottom', align: 'start', rtl });
  }

  protected onFilterMenuToggle(event: Event): void {
    if ((event as ToggleEvent).newState !== 'closed') {
      return;
    }
    const key = this.openFilter();
    this.openFilter.set(null);
    const menu = this.filterMenu().nativeElement;
    // Return the focus to the button when it was inside the menu or got lost.
    const active = document.activeElement;
    if (key !== null && (active === null || active === document.body || menu.contains(active))) {
      this.element.nativeElement.querySelector<HTMLElement>(`[data-filter-button="${CSS.escape(key)}"]`)?.focus();
    }
  }

  protected onFilterEnter(event: Event): void {
    if ((event.target as HTMLElement).tagName === 'INPUT') {
      event.preventDefault();
      this.applyFilterMenu();
    }
  }

  protected applyFilterMenu(): void {
    const column = this.openColumn();
    if (column) {
      const value = this.draftValue();
      this.setFilter(column.key, column.filter === 'number' && value !== '' ? Number(value) : value, column.filter === 'select' ? undefined : this.draftMatch());
    }
    this.filterMenu().nativeElement.hidePopover();
  }

  protected clearFilterMenu(): void {
    const column = this.openColumn();
    if (column) {
      this.setFilter(column.key, null);
    }
    this.filterMenu().nativeElement.hidePopover();
  }

  // Expansion and selection

  /** Expands or collapses a row. */
  setExpanded(node: CyrTreeTableNode<TData>, expanded: boolean, event: Event = new Event('toggle')): void {
    if (!this.hasChildren(node) || this.isExpanded(node) === expanded) {
      return;
    }
    this.expandedKeys.update((keys) => (expanded ? [...keys, node.key] : keys.filter((key) => key !== node.key)));
    (expanded ? this.nodeExpand : this.nodeCollapse).emit({ originalEvent: event, node });
  }

  /** Expands every row that has children. */
  expandAll(): void {
    const keys: string[] = [];
    const walk = (nodes: readonly CyrTreeTableNode<TData>[]) =>
      nodes.forEach((node) => {
        if (node.children?.length) {
          keys.push(node.key);
          walk(node.children);
        }
      });
    walk(this.value());
    this.expandedKeys.set(keys);
  }

  collapseAll(): void {
    this.expandedKeys.set([]);
  }

  protected toggle(event: Event, node: CyrTreeTableNode<TData>): void {
    event.stopPropagation();
    // The button is not in the tab order: the keyboard goes on from its row.
    this.focusKey.set(node.key);
    this.rowElement(node.key)?.focus({ preventScroll: true });
    this.setExpanded(node, !this.isExpanded(node), event);
  }

  private rowElement(key: string): HTMLElement | undefined {
    return cyrOwnElement(this.tableRef().nativeElement, `tr[data-key="${CSS.escape(key)}"]`);
  }

  protected onRowClick(event: Event, node: CyrTreeTableNode<TData>): void {
    this.focusKey.set(node.key);
    // A button of the row does its own thing: opening its menu does not select it.
    if (this.selectionMode() !== 'none' && !cyrClickedControl(event)) {
      this.toggleSelect(event, node);
    }
  }

  protected toggleSelect(event: Event, node: CyrTreeTableNode<TData>): void {
    const mode = this.selectionMode();
    if (mode === 'none' || node.selectable === false) {
      return;
    }
    const select = !this.isSelected(node);
    const original = this.original(node);
    if (mode === 'single') {
      this.selection.set(select ? [node.key] : []);
    } else if (mode === 'multiple') {
      this.selection.set(select ? [...this.selection(), node.key] : this.selection().filter((key) => key !== node.key));
    } else {
      const keys = new Set(this.selection());
      const visit = (item: CyrTreeTableNode<TData>): void => {
        // The rows that cannot be selected stay as the app left them.
        if (item.selectable !== false) {
          if (select) {
            keys.add(item.key);
          } else {
            keys.delete(item.key);
          }
        }
        item.children?.forEach(visit);
      };
      visit(original);
      this.syncAncestors(keys);
      this.selection.set([...keys]);
    }
    (select ? this.nodeSelect : this.nodeUnselect).emit({ originalEvent: event, node: original });
  }

  /** The node as given in value: a filtered copy may lack some of its children. */
  private original(node: CyrTreeTableNode<TData>): CyrTreeTableNode<TData> {
    let found: CyrTreeTableNode<TData> | undefined;
    const walk = (nodes: readonly CyrTreeTableNode<TData>[]) => {
      for (const item of nodes) {
        if (found) {
          return;
        }
        if (item.key === node.key) {
          found = item;
          return;
        }
        walk(item.children ?? []);
      }
    };
    walk(this.value());
    return found ?? node;
  }

  /** A parent is checked exactly when all its descendants that can be selected are. */
  private syncAncestors(keys: Set<string>): void {
    // Whether everything selectable in the branch of a node is checked; null when nothing in it is selectable.
    const visit = (node: CyrTreeTableNode<TData>): boolean | null => {
      const branches = (node.children ?? []).map(visit).filter((checked) => checked !== null);
      const all = branches.length > 0 ? branches.every(Boolean) : null;
      if (node.selectable === false) {
        return all;
      }
      if (all === null) {
        return keys.has(node.key);
      }
      if (all) {
        keys.add(node.key);
      } else {
        keys.delete(node.key);
      }
      return all;
    };
    this.value().forEach(visit);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (target.tagName !== 'TR' || target.closest('table') !== this.tableRef().nativeElement) {
      return;
    }
    const rows = this.rows();
    const index = rows.findIndex((row) => row.node.key === target.dataset['key']);
    const row = rows[index];
    if (!row) {
      return;
    }
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      this.contextNode.set(this.original(row.node));
      return;
    }
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(index + 1, rows.length - 1);
        break;
      case 'ArrowUp':
        next = Math.max(index - 1, 0);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = rows.length - 1;
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (this.hasChildren(row.node) && !this.isExpanded(row.node)) {
          this.setExpanded(row.node, true, event);
        } else if (this.isExpanded(row.node) && rows[index + 1]?.parent === row.node.key) {
          next = index + 1;
        }
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (this.isExpanded(row.node) && !this.filtered().opened.has(row.node.key)) {
          this.setExpanded(row.node, false, event);
        } else if (row.parent) {
          next = rows.findIndex((entry) => entry.node.key === row.parent);
        }
        break;
      case ' ':
      case 'Enter':
        if (this.selectionMode() !== 'none') {
          this.toggleSelect(event, row.node);
        } else {
          this.setExpanded(row.node, !this.isExpanded(row.node), event);
        }
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next !== null && rows[next]) {
      const key = rows[next].node.key;
      this.focusKey.set(key);
      const element = this.rowElement(key);
      if (element) {
        element.focus();
      } else {
        // The row has just opened: it is not drawn yet.
        afterNextRender(() => this.rowElement(key)?.focus(), { injector: this.injector });
      }
    }
  }

  protected onRowContextMenu(event: MouseEvent, node: CyrTreeTableNode<TData>): void {
    const original = this.original(node);
    this.focusKey.set(node.key);
    this.contextNode.set(original);
    this.nodeContextMenu.emit({ node: original, event });
  }

  private announce(text: string): void {
    this.announcement.set('');
    afterNextRender(() => this.announcement.set(text), { injector: this.injector });
  }

  private focusLater(selector: string): void {
    afterNextRender(() => cyrOwnElement(this.tableRef().nativeElement, selector)?.focus(), { injector: this.injector });
  }

  // Editing

  protected cellEditable(column: CyrTableColumn<TData>): boolean {
    return this.editMode() === 'cell' && column.editor !== undefined;
  }

  protected cellId(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): string | null {
    return column.editor !== undefined && this.editMode() !== 'none' ? `${node.key}::${column.key}` : null;
  }

  private cellSelector(node: CyrTreeTableNode<TData>, key: string): string {
    return `[data-cell="${CSS.escape(`${node.key}::${key}`)}"]`;
  }

  protected isRowEditing(node: CyrTreeTableNode<TData>): boolean {
    return this.editMode() === 'row' && this.drafts().has(node.key);
  }

  protected isEditing(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): boolean {
    if (column.editor === undefined) {
      return false;
    }
    if (this.editMode() === 'row') {
      return this.isRowEditing(node);
    }
    const cell = this.editingCell();
    return this.editMode() === 'cell' && cell !== null && cell.key === column.key && cell.node === node.key;
  }

  /** Text of the editor of a cell: what was typed in it, or its value. */
  protected draftOf(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): string {
    const draft = this.drafts().get(node.key);
    return draft !== undefined && Object.hasOwn(draft, column.key) ? draft[column.key] : cyrEditorText(this.property(node, column.key));
  }

  /** The new value of a cell, or null if its editor was not changed. */
  private edited(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): { value: unknown; previous: unknown } | null {
    const previous = this.property(node, column.key);
    const text = this.draftOf(node, column);
    if (text === cyrEditorText(previous)) {
      return null;
    }
    const value = this.parse(column, text);
    return value === previous ? null : { value, previous };
  }

  /** Value of a cell that is not one of the choices of its select, such as an empty one: the select shows it as it is. */
  protected unlistedValue(
    node: CyrTreeTableNode<TData>,
    column: CyrTableColumn<TData>,
    options: readonly CyrTableFilterOption[],
  ): { text: string } | null {
    const text = cyrEditorText(this.property(node, column.key));
    return options.some((option) => String(option.value) === text) ? null : { text };
  }

  protected onEditorInput(event: Event, node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): void {
    const field = event.target as HTMLInputElement;
    // Half a number, such as "-", reads as empty: writing that back would erase what is being typed.
    if (!field.validity.badInput) {
      this.setDraft(node, column, field.value);
    }
  }

  protected setDraft(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>, value: string): void {
    const next = new Map(this.drafts());
    next.set(node.key, { ...(next.get(node.key) ?? {}), [column.key]: value });
    this.drafts.set(next);
  }

  protected editorOptionsOf(column: CyrTableColumn<TData>): readonly CyrTableFilterOption[] {
    return column.editorOptions ?? this.optionsOf(column);
  }

  /** Text that names a row for assistive technology: its first column. */
  private rowName(node: CyrTreeTableNode<TData>): string {
    const column = this.shownColumns()[0];
    return (column && this.text(column, node)) || node.key;
  }

  protected rowLabel(text: 'editRow' | 'saveRow' | 'cancelEdit', node: CyrTreeTableNode<TData>): string {
    return cyrFormat(this.texts().table[text], this.rowName(node));
  }

  private property(node: CyrTreeTableNode<TData>, key: string): unknown {
    return (node.data as Record<string, unknown>)[key];
  }

  /** Value of an editor turned into the type of the column. */
  private parse(column: CyrTableColumn<TData>, value: string): unknown {
    if (column.editor === 'number') {
      return value === '' ? null : Number(value);
    }
    if (column.editor === 'select') {
      return this.editorOptionsOf(column).find((option) => String(option.value) === value)?.value ?? value;
    }
    return value;
  }

  /** Starts editing a cell with editMode cell. */
  editCell(node: CyrTreeTableNode<TData>, key: string): void {
    const column = this.columns().find((item) => item.key === key);
    if (!column || !this.cellEditable(column)) {
      return;
    }
    this.drafts.set(new Map());
    this.editingCell.set({ node: node.key, key });
    this.focusLater(`${this.cellSelector(node, key)} [data-cell-editor]`);
  }

  protected onCellClick(event: Event, node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): void {
    if (this.isEditing(node, column)) {
      event.stopPropagation();
    } else if (this.cellEditable(column) && !(event.target as HTMLElement).closest('button, input')) {
      event.stopPropagation();
      this.focusKey.set(node.key);
      this.editCell(node, column.key);
    }
  }

  protected onCellKeydown(event: KeyboardEvent, node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): void {
    if (event.target !== event.currentTarget || !this.cellEditable(column)) {
      return;
    }
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault();
      this.editCell(node, column.key);
    }
  }

  protected onEditorKeydown(event: KeyboardEvent, node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): void {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      if (this.editMode() === 'row') {
        this.saveRow(node);
      } else {
        this.commitCell(node, column);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (this.editMode() === 'row') {
        this.cancelRow(node);
      } else {
        this.closeCell(node, column, true);
      }
    }
  }

  protected onEditorBlur(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>): void {
    if (this.editMode() === 'cell' && this.isEditing(node, column)) {
      this.commitCell(node, column, false);
    }
  }

  private commitCell(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>, refocus = true): void {
    const edited = this.edited(node, column);
    this.closeCell(node, column, refocus);
    if (edited !== null) {
      this.cellEdit.emit({ node: this.original(node), key: column.key, ...edited });
    }
  }

  private closeCell(node: CyrTreeTableNode<TData>, column: CyrTableColumn<TData>, refocus: boolean): void {
    this.editingCell.set(null);
    this.drafts.set(new Map());
    if (refocus) {
      this.focusLater(this.cellSelector(node, column.key));
    }
  }

  /** Starts editing a row with editMode row. */
  startRowEdit(node: CyrTreeTableNode<TData>): void {
    const next = new Map(this.drafts());
    next.set(node.key, {});
    this.drafts.set(next);
    this.focusLater(`[data-cell^="${CSS.escape(`${node.key}::`)}"] [data-cell-editor]`);
  }

  /** Emits the changed values of a row and leaves editing. */
  saveRow(node: CyrTreeTableNode<TData>): void {
    const changes: Record<string, unknown> = {};
    for (const column of this.columns()) {
      const edited = column.editor === undefined ? null : this.edited(node, column);
      if (edited !== null) {
        changes[column.key] = edited.value;
      }
    }
    this.closeRow(node);
    if (Object.keys(changes).length > 0) {
      this.rowEdit.emit({ node: this.original(node), changes });
    }
  }

  /** Leaves editing a row without changes. */
  cancelRow(node: CyrTreeTableNode<TData>): void {
    this.closeRow(node);
  }

  private closeRow(node: CyrTreeTableNode<TData>): void {
    const next = new Map(this.drafts());
    next.delete(node.key);
    this.drafts.set(next);
    this.focusLater(`[data-row-action="${CSS.escape(node.key)}"]`);
  }

  // Column width and order

  protected widthOf(column: CyrTableColumn<TData>): string | null {
    return this.columnWidths()[column.key] ?? column.width ?? null;
  }

  protected resizeLabel(column: CyrTableColumn<TData>): string {
    return cyrFormat(this.texts().table.resizeColumn, column.header);
  }

  /** Width of the column for its separator: the one set by resizing, or else the rendered one. */
  protected widthValue(column: CyrTableColumn<TData>): number | null {
    const width = this.columnWidths()[column.key];
    return width?.endsWith('px') ? Math.round(Number.parseFloat(width)) : (this.measuredWidths()[column.key] ?? null);
  }

  private headerCell(key: string): HTMLElement | null {
    return cyrTableHeaderCells(this.tableRef().nativeElement).find((cell) => cell.dataset['fixedKey'] === key) ?? null;
  }

  /** Sets the width of a column, in pixels. */
  setColumnWidth(key: string, width: number): void {
    this.columnWidths.set({ ...this.columnWidths(), [key]: `${Math.max(MIN_COLUMN_WIDTH, Math.round(width))}px` });
  }

  protected startResize(event: PointerEvent, column: CyrTableColumn<TData>): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement;
    const cell = this.headerCell(column.key);
    if (!cell) {
      return;
    }
    const startX = event.clientX;
    const startWidth = cell.getBoundingClientRect().width;
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    handle.setPointerCapture(event.pointerId);
    const move = (moveEvent: PointerEvent) => {
      const delta = (moveEvent.clientX - startX) * (rtl ? -1 : 1);
      this.setColumnWidth(column.key, startWidth + delta);
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  protected onResizeKeydown(event: KeyboardEvent, column: CyrTableColumn<TData>): void {
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    const grow = rtl ? 'ArrowLeft' : 'ArrowRight';
    const shrink = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key !== grow && event.key !== shrink) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const width = this.headerCell(column.key)?.getBoundingClientRect().width ?? MIN_COLUMN_WIDTH;
    const step = event.shiftKey ? 64 : 16;
    this.setColumnWidth(column.key, width + (event.key === grow ? step : -step));
  }

  /** Moves a column by a number of places among the columns. */
  moveColumn(key: string, delta: number): void {
    const order = this.orderedColumns().map((column) => column.key);
    const from = order.indexOf(key);
    const to = Math.min(Math.max(0, from + delta), order.length - 1);
    if (from < 0 || from === to) {
      return;
    }
    order.splice(to, 0, ...order.splice(from, 1));
    this.columnOrder.set(order);
    const column = this.columns().find((item) => item.key === key);
    const shown = this.shownColumns();
    this.announce(cyrFormat(this.texts().table.moved, column?.header ?? key, shown.findIndex((item) => item.key === key) + 1, shown.length));
  }

  protected onHeaderKeydown(event: KeyboardEvent, column: CyrTableColumn<TData>): void {
    if (!this.reorderableColumns() || column.fixed || !event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
      return;
    }
    event.preventDefault();
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    const focused = event.target as HTMLElement;
    this.moveColumn(column.key, forward ? 1 : -1);
    afterNextRender(() => focused.focus(), { injector: this.injector });
  }

  protected onColumnDragStart(event: DragEvent, column: CyrTableColumn<TData>): void {
    if (!this.reorderableColumns() || column.fixed) {
      return;
    }
    this.draggedColumn.set(column.key);
    event.dataTransfer?.setData('text/plain', column.header);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  protected onColumnDragOver(event: DragEvent, column: CyrTableColumn<TData>): void {
    const dragged = this.draggedColumn();
    if (dragged !== null && dragged !== column.key && !column.fixed) {
      event.preventDefault();
      this.columnDropTarget.set(column.key);
    }
  }

  protected onColumnDrop(event: DragEvent, column: CyrTableColumn<TData>): void {
    const dragged = this.draggedColumn();
    event.preventDefault();
    if (dragged !== null && dragged !== column.key) {
      const order = this.orderedColumns().map((item) => item.key);
      this.moveColumn(dragged, order.indexOf(column.key) - order.indexOf(dragged));
    }
    this.endColumnDrag();
  }

  protected endColumnDrag(): void {
    this.draggedColumn.set(null);
    this.columnDropTarget.set(null);
  }

  // Saved state

  private storage(): Storage | null {
    if (!this.browser) {
      return null;
    }
    try {
      return this.stateStorage() === 'session' ? sessionStorage : localStorage;
    } catch {
      return null;
    }
  }

  private restoreState(key: string): void {
    let text: string | null | undefined;
    try {
      text = this.storage()?.getItem(key);
    } catch {
      // Storage not available.
    }
    const state = cyrReadTableState(text);
    if (state.sort !== undefined) this.sort.set(state.sort);
    if (state.sorts) this.sorts.set(state.sorts);
    if (state.filters) this.filters.set(state.filters);
    if (state.search !== undefined) this.search.set(state.search);
    if (state.page) this.page.set(state.page);
    if (state.pageSize) this.pageSize.set(state.pageSize);
    if (state.hiddenColumns) this.hiddenColumns.set(state.hiddenColumns);
    if (state.columnWidths) this.columnWidths.set(state.columnWidths);
    if (state.columnOrder) this.columnOrder.set(state.columnOrder);
    if (state.expandedKeys) this.expandedKeys.set(state.expandedKeys);
  }

  /** Removes the saved state of stateKey; the current view stays as it is. */
  clearState(): void {
    const key = this.stateKey();
    if (key) {
      try {
        this.storage()?.removeItem(key);
      } catch {
        // Storage not available.
      }
    }
  }
}
