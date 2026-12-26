import { cyrPlaceOverlay } from '../overlay/overlay';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  type TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrPaginatorComponent } from '../paginator/paginator.component';
import { CyrProgressSpinnerComponent } from '../progress-spinner/progress-spinner.component';
import { CyrSkeletonComponent } from '../skeleton/skeleton.component';
import { cn } from '../utils/cn';
import { cyrInputSizeClass } from '../utils/classes';
import { CyrConfig } from '../utils/config';
import { cyrEscapeCsvFormula } from '../utils/csv';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import {
  type CyrTableCellContext,
  CyrTableCellDirective,
  CyrTableEmptyDirective,
  CyrTableExpansionDirective,
  type CyrTableGroupContext,
  CyrTableGroupHeaderDirective,
  CyrTableLoadingDirective,
} from './table-templates.directive';
import {
  type CyrTableAlign,
  type CyrTableCellEditEvent,
  type CyrTableColumn,
  type CyrTableCsvOptions,
  type CyrTableEditMode,
  type CyrTableRowContextMenuEvent,
  type CyrTableRowEditEvent,
  type CyrTableRowReorderEvent,
  type CyrTableState,
  type CyrTableStateStorage,
  type CyrTableFilter,
  type CyrTableFilterDisplay,
  type CyrTableFilterOption,
  type CyrTableFilters,
  type CyrTableHeaderGroup,
  type CyrTableMatch,
  type CyrTableLoadingMode,
  type CyrTableSelectionMode,
  type CyrTableSort,
  type CyrTableSortMode,
} from './table.models';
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
} from './table-shared';

const alignClass: Record<CyrTableAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const SELECT_KEY = '__select';
const EXPAND_KEY = '__expand';
const VIRTUAL_BUFFER = 6;
const MIN_COLUMN_WIDTH = 48;
const DRAG_KEY = '__drag';

interface RenderItem<TRow> {
  track: unknown;
  row?: TRow;
  index: number;
  group?: { value: unknown; label: string; count: number; rows: readonly TRow[]; collapsed: boolean };
}

const fieldClass =
  'h-8 w-full min-w-0 rounded-md border border-input bg-background px-ui-2 text-ui-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25';
/** The field without its height, padding and text size, which come from the size of the controls. */
const searchBaseClass = fieldClass.replace(/\b(?:h-8|px-ui-2|text-ui-sm)\b/g, '').replace(/\s+/g, ' ').trim();
/** Field of a cell being edited. It sits in a box one line tall, so the row keeps its height. */
const editorClass = fieldClass.replace('h-8', 'h-7');
const smallButtonClass =
  'inline-flex h-8 cursor-pointer items-center justify-center rounded-md px-ui-3 text-ui-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/25';

let nextId = 0;

/**
 * Data table with filters, sorting by one or several columns, pagination, selection, expandable rows,
 * fixed header and columns, column templates and loading and empty states.
 *
 * - In memory (default): filters, sorts and paginates `rows` here.
 * - `lazy`: the data comes from the server. The table only changes `search`, `filters`, `sort`, `sorts`,
 *   `page` and `pageSize` (bind them with `[(…)]`) and shows `rows` as is, with `totalRecords` for the paginator.
 */
@Component({
  selector: 'cyr-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome block' },
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrPaginatorComponent, CyrProgressSpinnerComponent, CyrSkeletonComponent],
  template: `
    <div class="mb-ui-3 flex flex-wrap items-center gap-ui-2 empty:hidden">
      @if (searchable()) {
        <div class="relative w-full max-w-64">
          <cyr-builtin-icon icon="search" sizeClass="size-4" class="pointer-events-none absolute start-ui-2 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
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
      <ng-content select="[cyrTableToolbar]" />
    </div>
    <div class="sr-only" aria-live="polite">{{ announcement() }}</div>
    @if (reorderableRows()) {
      <span [id]="id + '-move-hint'" class="sr-only">{{ texts().table.moveHint }}</span>
    }
    <!-- With a fixed height, or wider than its box, the body scrolls, so keyboard users can focus it to scroll with the arrows. -->
    <div
      #scroller
      class="relative overflow-auto rounded-md border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      [style.max-height]="scrollHeight() ?? null"
      [attr.tabindex]="scrollHeight() || scrollsSideways() ? 0 : null"
      [attr.role]="(scrollHeight() || scrollsSideways()) && caption() ? 'region' : null"
      [attr.aria-label]="(scrollHeight() || scrollsSideways()) && caption() ? caption() : null"
      [attr.aria-busy]="loading()"
      (scroll)="onScroll()"
    >
      @if (loading() && loadingMode() === 'overlay') {
        <div
          role="status"
          class="absolute inset-0 z-[4] flex flex-col items-center justify-center gap-ui-3 bg-background/70 p-ui-4 text-ui text-muted-foreground"
        >
          @if (loadingTemplate(); as custom) {
            <ng-container *ngTemplateOutlet="custom.template" />
          } @else {
            <cyr-progress-spinner size="md" aria-hidden="true" />
            <span>{{ texts().table.loading }}</span>
          }
        </div>
      }
      <table
        #table
        class="w-full border-separate border-spacing-0 text-ui"
        [class.table-fixed]="fixedLayout()"
        [style.min-width]="minWidth() ?? null"
        [attr.aria-rowcount]="virtualActive() ? rowCountForAria() : null"
        [attr.inert]="loading() && loadingMode() === 'overlay' ? '' : null"
      >
        @if (caption(); as captionText) {
          <caption class="sr-only">{{ captionText }}</caption>
        }
        <thead [class]="headClass()">
          @if (headerGroups().length > 0) {
            <tr>
              @if (utilityCount() > 0) {
                <td [attr.colspan]="utilityCount()" [class]="groupCellClass('left')"></td>
              }
              @for (group of headerGroups(); track $index) {
                <th scope="colgroup" [attr.colspan]="group.span" [class]="groupCellClass(group.align ?? 'center')">{{ group.header }}</th>
              }
              @if (editMode() === 'row') {
                <td [class]="groupCellClass('left')"></td>
              }
            </tr>
          }
          <tr>
            @if (reorderableRows()) {
              <th scope="col" data-fixed-key="__drag" [class]="utilityHeaderClass('__drag')" [style.inset-inline-start.px]="startOffset('__drag')">
                <span class="sr-only">{{ texts().table.moveRow.replace('{0}', '').trim() }}</span>
              </th>
            }
            @if (expansionTemplate()) {
              <th scope="col" data-fixed-key="__expand" [class]="utilityHeaderClass('__expand')" [style.inset-inline-start.px]="startOffset('__expand')">
                <span class="sr-only">{{ texts().table.detailsColumn }}</span>
              </th>
            }
            @if (selectionMode() !== 'none') {
              <th scope="col" data-fixed-key="__select" [class]="utilityHeaderClass('__select')" [style.inset-inline-start.px]="startOffset('__select')">
                @if (selectionMode() === 'multiple') {
                  <input
                    type="checkbox"
                    class="size-4 cursor-pointer accent-primary"
                    [checked]="allSelected()"
                    [indeterminate]="someSelected()"
                    [disabled]="visibleRows().length === 0"
                    [attr.aria-label]="texts().table.selectAll"
                    (change)="toggleAll()"
                  />
                }
              </th>
            }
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
              <th scope="col" data-fixed-key="__edit" [class]="utilityHeaderClass('__edit') + ' w-20'" [style.inset-inline-end.px]="endOffset('__edit')"><span class="sr-only">{{ texts().table.actions }}</span></th>
            }
          </tr>
          @if (filterDisplay() === 'row' && hasFilters()) {
            <tr>
              @if (reorderableRows()) {
                <td [class]="utilityHeaderClass('__drag')" [style.inset-inline-start.px]="startOffset('__drag')"></td>
              }
              @if (expansionTemplate()) {
                <td [class]="utilityHeaderClass('__expand')" [style.inset-inline-start.px]="startOffset('__expand')"></td>
              }
              @if (selectionMode() !== 'none') {
                <td [class]="utilityHeaderClass('__select')" [style.inset-inline-start.px]="startOffset('__select')"></td>
              }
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
                <td [class]="utilityHeaderClass('__edit')" [style.inset-inline-end.px]="endOffset('__edit')"></td>
              }
            </tr>
          }
        </thead>
        <tbody>
          @if (loading() && loadingMode() === 'skeleton') {
            @for (placeholder of skeletonRows(); track placeholder; let first = $first) {
              <tr [attr.aria-hidden]="first ? null : 'true'" [style.height.px]="rowHeight() ? floor(rowHeight()) : null">
                @if (utilityCount() > 0) {
                  <td [attr.colspan]="utilityCount()" class="border-t border-border"></td>
                }
                @for (column of shownColumns(); track column.key; let columnIndex = $index) {
                  <td [class]="cellClass(column)">
                    @if (first && columnIndex === 0) {
                      <span role="status" class="sr-only">{{ texts().table.loading }}</span>
                    }
                    <!-- One line of text tall, like the cells it stands for. -->
                    <span class="flex h-[1lh] items-center">
                      <cyr-skeleton [class]="skeletonAlign(column)" [width]="skeletonWidth(placeholder, columnIndex)" height="0.75rem" />
                    </span>
                  </td>
                }
                @if (editMode() === 'row') {
                  <td class="border-t border-border"></td>
                }
              </tr>
            }
          } @else {
            @if (virtualActive() && virtualWindow().top > 0) {
              <tr aria-hidden="true"><td [attr.colspan]="columnCount()" class="p-0" [style.height.px]="virtualWindow().top"></td></tr>
            }
            @for (item of renderedItems(); track item.track) {
              @if (item.group; as group) {
                <tr [class]="groupRowClass()" [style.height.px]="virtualActive() ? virtualRowHeight() : null">
                  <th scope="rowgroup" [attr.colspan]="columnCount()" class="border-t border-border px-ui-3 py-ui-2 text-start font-ui">
                    @if (collapsibleGroups()) {
                      <button
                        type="button"
                        class="inline-flex cursor-pointer items-center gap-ui-2 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
                        [attr.aria-expanded]="!group.collapsed"
                        (click)="toggleGroup(group.value)"
                      >
                        <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" class="transition-transform rtl:-scale-x-100" [class.rotate-90]="!group.collapsed" aria-hidden="true" />
                        <ng-container *ngTemplateOutlet="groupContent; context: { $implicit: group }" />
                      </button>
                    } @else {
                      <ng-container *ngTemplateOutlet="groupContent; context: { $implicit: group }" />
                    }
                  </th>
                </tr>
              } @else {
              @let row = item.row!;
              @let index = item.index;
              <tr
                [class]="rowClass(row, index)"
                [style.height.px]="virtualActive() ? virtualRowHeight() : null"
                [attr.aria-rowindex]="virtualActive() ? index + headerRowCount() + 1 : null"
                [attr.aria-selected]="selectionMode() === 'none' ? null : isSelected(row)"
                [attr.data-row-index]="index"
                [attr.tabindex]="rowTabIndex(index)"
                (click)="onRowClick(row, $event)"
                (focus)="activeIndex.set(index)"
                (keydown)="onRowKeydown($event, row, index)"
                (contextmenu)="onRowContextMenu(row, $event)"
                (dragover)="onRowDragOver($event, row)"
                (dragleave)="rowDropTarget.set(null)"
                (drop)="onRowDrop($event, row)"
              >
                @if (reorderableRows()) {
                  <td [class]="utilityCellClass('__drag', row, index)" [style.inset-inline-start.px]="startOffset('__drag')" (click)="$event.stopPropagation()">
                    <button
                      type="button"
                      draggable="true"
                      [attr.data-row-handle]="rowId(row)"
                      class="inline-flex size-6 cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25 active:cursor-grabbing"
                      [attr.aria-label]="moveLabel(row, index)"
                      [attr.aria-describedby]="id + '-move-hint'"
                      (keydown)="onHandleKeydown($event, row)"
                      (dragstart)="onRowDragStart($event, row)"
                      (dragend)="endRowDrag()"
                    >
                      <svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
                        <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" /><circle cx="9" cy="12" r="1.5" />
                        <circle cx="15" cy="12" r="1.5" /><circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
                      </svg>
                    </button>
                  </td>
                }
                @if (expansionTemplate()) {
                  <td [class]="utilityCellClass('__expand', row, index)" [style.inset-inline-start.px]="startOffset('__expand')" (click)="$event.stopPropagation()">
                    <button
                      type="button"
                      class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25"
                      [attr.aria-label]="detailsLabel(row, index)"
                      [attr.aria-expanded]="isExpanded(row)"
                      [attr.aria-controls]="isExpanded(row) ? detailId(index) : null"
                      (click)="toggleExpanded(row)"
                    >
                      <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" class="transition-transform rtl:-scale-x-100" [class.rotate-90]="isExpanded(row)" aria-hidden="true" />
                    </button>
                  </td>
                }
                @if (selectionMode() !== 'none') {
                  <td [class]="utilityCellClass('__select', row, index)" [style.inset-inline-start.px]="startOffset('__select')" (click)="$event.stopPropagation()">
                    <input
                      [type]="selectionMode() === 'single' ? 'radio' : 'checkbox'"
                      class="size-4 cursor-pointer accent-primary"
                      [checked]="isSelected(row)"
                      [attr.aria-label]="selectRowLabel(row, index)"
                      (change)="toggleRow(row)"
                    />
                  </td>
                }
                @for (column of shownColumns(); track column.key) {
                  <td
                    [class]="cellClass(column, row, index)"
                    [style.inset-inline-start.px]="column.fixed === 'start' ? startOffset(column.key) : null"
                    [style.inset-inline-end.px]="column.fixed === 'end' ? endOffset(column.key) : null"
                    [attr.data-cell]="cellId(row, column)"
                    [attr.tabindex]="cellEditable(column) ? 0 : null"
                    (click)="onCellClick($event, row, column)"
                    (keydown)="onCellKeydown($event, row, column)"
                  >
                    @if (isEditing(row, column)) {
                      <!-- One line tall: the taller field spills into the padding of the cell. -->
                      <span class="flex h-[1lh] items-center">
                      @if (column.editor === 'select') {
                        <select
                          data-cell-editor
                          [class]="editorClass + ' cursor-pointer py-0'"
                          [attr.aria-label]="column.header"
                          (change)="setDraft(row, column, $any($event.target).value)"
                          (keydown)="onEditorKeydown($event, row, column)"
                          (blur)="onEditorBlur(row, column)"
                          (click)="$event.stopPropagation()"
                        >
                          @let options = editorOptionsOf(column);
                          @if (unlistedValue(row, column, options); as value) {
                            <option [value]="value.text" [selected]="draftOf(row, column) === value.text">{{ value.text }}</option>
                          }
                          @for (option of options; track option.value) {
                            <option [value]="option.value" [selected]="draftOf(row, column) === String(option.value)">{{ option.label }}</option>
                          }
                        </select>
                      } @else {
                        <input
                          data-cell-editor
                          [type]="column.editor === 'number' ? 'number' : 'text'"
                          [class]="editorClass"
                          [attr.aria-label]="column.header"
                          [value]="draftOf(row, column)"
                          (input)="onEditorInput($event, row, column)"
                          (keydown)="onEditorKeydown($event, row, column)"
                          (blur)="onEditorBlur(row, column)"
                          (click)="$event.stopPropagation()"
                        />
                      }
                      </span>
                    } @else if (cellTemplate(column.key); as template) {
                      <ng-container *ngTemplateOutlet="template; context: cellContext(row, index)" />
                    } @else {
                      {{ display(row, column) }}
                    }
                  </td>
                }
                @if (editMode() === 'row') {
                  <td [class]="utilityCellClass('__edit', row, index)" [style.inset-inline-end.px]="endOffset('__edit')" (click)="$event.stopPropagation()">
                    <span class="flex h-[1lh] items-center justify-end gap-ui-1">
                      @if (isRowEditing(row)) {
                        <button type="button" [attr.data-row-action]="rowId(row)" [class]="iconButtonClass" [attr.aria-label]="rowLabel('saveRow', row, index)" (click)="saveRow(row)">
                          <cyr-builtin-icon icon="check" sizeClass="size-4" aria-hidden="true" />
                        </button>
                        <button type="button" [class]="iconButtonClass" [attr.aria-label]="rowLabel('cancelEdit', row, index)" (click)="cancelRow(row)">
                          <cyr-builtin-icon icon="times" sizeClass="size-4" aria-hidden="true" />
                        </button>
                      } @else {
                        <button type="button" [attr.data-row-action]="rowId(row)" [class]="iconButtonClass" [attr.aria-label]="rowLabel('editRow', row, index)" (click)="startRowEdit(row)">
                          <cyr-builtin-icon icon="pencil" sizeClass="size-4" aria-hidden="true" />
                        </button>
                      }
                    </span>
                  </td>
                }
              </tr>
              @if (expansionTemplate(); as expansion) {
                @if (isExpanded(row)) {
                  <tr [id]="detailId(index)">
                    <td [attr.colspan]="columnCount()" class="border-t border-border bg-muted/30 p-ui-4">
                      <ng-container *ngTemplateOutlet="expansion.template; context: cellContext(row, index)" />
                    </td>
                  </tr>
                }
              }
              }
            } @empty {
              @if (loading()) {
                <!-- No rows yet: blank space under the loading mask. -->
                <tr aria-hidden="true"><td [attr.colspan]="columnCount()" class="p-0" [style.height.px]="loadingHeight()"></td></tr>
              } @else {
                <tr>
                  <td class="border-t border-border p-0" [attr.colspan]="columnCount()">
                    <!-- As wide as the visible part and stuck to it: a wide table that scrolls sideways
                         keeps the message in view instead of centring it on the whole width. -->
                    <div
                      class="sticky start-0 flex flex-col items-center justify-center gap-ui-3 p-ui-4 text-center text-ui text-muted-foreground"
                      [style.min-height.px]="emptyHeight()"
                      [style.width.px]="viewportWidth() || null"
                    >
                      @if (emptyTemplate(); as empty) {
                        <ng-container *ngTemplateOutlet="empty.template" />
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
            @if (virtualActive() && virtualWindow().bottom > 0) {
              <tr aria-hidden="true"><td [attr.colspan]="columnCount()" class="p-0" [style.height.px]="virtualWindow().bottom"></td></tr>
            }
          }
        </tbody>
        @if (hasFooter()) {
          <tfoot class="bg-muted font-ui text-foreground">
            <tr>
              @if (utilityCount() > 0) {
                <td [attr.colspan]="utilityCount()" class="border-t border-border"></td>
              }
              @for (column of shownColumns(); track column.key) {
                <td
                  [class]="footerClass(column)"
                  [style.inset-inline-start.px]="column.fixed === 'start' ? startOffset(column.key) : null"
                  [style.inset-inline-end.px]="column.fixed === 'end' ? endOffset(column.key) : null"
                >{{ column.footer ?? '' }}</td>
              }
              @if (editMode() === 'row') {
                <td class="border-t border-border bg-muted"></td>
              }
            </tr>
          </tfoot>
        }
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

    <ng-template #groupContent let-group>
      @if (groupHeaderTemplate(); as custom) {
        <ng-container *ngTemplateOutlet="custom.template; context: groupContext(group)" />
      } @else {
        <span>{{ group.label }}</span>
        <span class="ms-ui-2 text-ui-xs font-normal text-muted-foreground">{{ groupCountLabel(group.count) }}</span>
      }
    </ng-template>
  `,
})
export class CyrTableComponent<TRow extends object = Record<string, unknown>> {
  private readonly i18n = inject(CyrI18n);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly texts = this.i18n.texts;
  protected readonly fieldClass = fieldClass;
  private readonly cyrConfig = inject(CyrConfig);
  /** The search of the toolbar sits next to other controls: it has their size (`CyrConfig.size`). */
  protected readonly searchClass = computed(() =>
    cn(searchBaseClass, cyrInputSizeClass[this.cyrConfig.size()], 'ps-8'),
  );
  protected readonly editorClass = editorClass;
  protected readonly smallButtonClass = smallButtonClass;
  protected readonly iconButtonClass =
    'inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25';
  protected readonly String = String;
  protected readonly id = `cyr-table-${nextId++}`;

  readonly columns = input.required<readonly CyrTableColumn<TRow>[]>();
  readonly rows = input.required<readonly TRow[]>();
  /** Row identity for tracking, selection and expansion: property name or function. */
  readonly rowKey = input<string | ((row: TRow) => unknown)>('id');
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * How loading looks: overlay covers the rows with a mask and a spinner, keeping the height of
   * the table; skeleton shows placeholder rows.
   */
  readonly loadingMode = input<CyrTableLoadingMode>('overlay');
  /** Number of placeholder rows while loading. Defaults to the rows in view, or the page size. */
  readonly loadingRows = input<number | undefined>(undefined);
  readonly emptyMessage = input<string | undefined>(undefined);
  /** Accessible title of the table (not visible). */
  readonly caption = input<string | undefined>(undefined);
  readonly striped = input(false, { transform: booleanAttribute });
  /** Lines between the columns. */
  readonly gridlines = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'md'>('md');

  /** Server data: the table does not filter, sort or paginate, it only changes the models. */
  readonly lazy = input(false, { transform: booleanAttribute });
  /** Total rows on the server (with `lazy`). */
  readonly totalRecords = input<number | undefined>(undefined);

  /** Sorting with sortMode single. */
  readonly sort = model<CyrTableSort | null>(null);
  /** Sorting with sortMode multiple, in order of priority. */
  readonly sorts = model<readonly CyrTableSort[]>([]);
  readonly sortMode = input<CyrTableSortMode>('single');

  /** Shows a search field above the table. */
  readonly searchable = input(false, { transform: booleanAttribute });
  readonly searchPlaceholder = input<string | undefined>(undefined);
  /** Text searched in every column, or in searchKeys. Supports two-way binding. */
  readonly search = model('');
  /** Keys searched; defaults to the visible columns. */
  readonly searchKeys = input<readonly string[] | undefined>(undefined);
  /** Filters by column key. Supports two-way binding. */
  readonly filters = model<CyrTableFilters>({});
  readonly filterDisplay = input<CyrTableFilterDisplay>('row');

  readonly paginator = input(false, { transform: booleanAttribute });
  readonly page = model(1);
  readonly pageSize = model(10);
  readonly pageSizeOptions = input<readonly number[]>([]);

  readonly selectionMode = input<CyrTableSelectionMode>('none');
  readonly selection = model<readonly TRow[]>([]);

  /** Keys of the expanded rows. Supports two-way binding. */
  readonly expandedKeys = model<readonly unknown[]>([]);
  /** Opening a row closes the others. */
  readonly singleExpand = input(false, { transform: booleanAttribute });

  /** Keys of the hidden columns. Supports two-way binding. */
  readonly hiddenColumns = model<readonly string[]>([]);
  /** Header cells that span several columns, above the column headers. */
  readonly headerGroups = input<readonly CyrTableHeaderGroup[]>([]);
  /** Maximum CSS height; the rows scroll under a fixed header. */
  readonly scrollHeight = input<string | undefined>(undefined);
  /** Minimum CSS width of the table; narrower containers scroll sideways. */
  readonly minWidth = input<string | undefined>(undefined);
  /**
   * The columns keep the widths of `width` (the ones without it share the rest) instead of
   * following their content, so changing the rows or the page does not move them.
   */
  readonly fixedLayout = input(false, { transform: booleanAttribute });

  /** Editing of the columns with editor: cell or row. */
  readonly editMode = input<CyrTableEditMode>('none');
  /** Groups the rows by a key or a function, with a header row for each group. */
  readonly groupBy = input<string | ((row: TRow) => unknown) | undefined>(undefined);
  /** Group headers become buttons that show or hide their rows. */
  readonly collapsibleGroups = input(false, { transform: booleanAttribute });
  /** Values of the collapsed groups. Supports two-way binding. */
  readonly collapsedGroups = model<readonly unknown[]>([]);
  /** Fixed height of each row in pixels. With scrollHeight, only the rows in view are drawn. */
  readonly virtualRowHeight = input<number | undefined>(undefined);

  /** Adds a handle to the end of each header that changes the width of the column. */
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  /** CSS widths set by resizing, by column key. Supports two-way binding. */
  readonly columnWidths = model<Readonly<Record<string, string>>>({});
  /** Lets the columns be moved by dragging their header, or with Alt and the arrow keys. */
  readonly reorderableColumns = input(false, { transform: booleanAttribute });
  /** Keys of the columns in the order shown; columns not in it keep their place at the end. Supports two-way binding. */
  readonly columnOrder = model<readonly string[]>([]);
  /** Adds a handle to each row that moves it by dragging or with the arrow keys. Emits rowReorder. */
  readonly reorderableRows = input(false, { transform: booleanAttribute });
  /** Lets the rows take the focus and be moved with the arrow keys. Defaults to true with selection. */
  readonly focusableRows = input<boolean | undefined>(undefined);
  /** Row of the last context menu, to act on it from the menu items. Supports two-way binding. */
  readonly contextRow = model<TRow | null>(null);
  /** Saves the sorting, filters, page, hidden columns, widths and order under this key and restores them. */
  readonly stateKey = input<string | undefined>(undefined);
  readonly stateStorage = input<CyrTableStateStorage>('local');

  readonly rowClick = output<TRow>();
  /** Emits the rows in their new order after moving one; set rows with it. */
  readonly rowReorder = output<CyrTableRowReorderEvent<TRow>>();
  /** Emits the row and the event of a right click on a row. */
  readonly rowContextMenu = output<CyrTableRowContextMenuEvent<TRow>>();
  /** Emits a new value of a cell with editMode cell; update rows with it. */
  readonly cellEdit = output<CyrTableCellEditEvent<TRow>>();
  /** Emits the changed values of a row with editMode row; update rows with them. */
  readonly rowEdit = output<CyrTableRowEditEvent<TRow>>();

  private readonly cellTemplates = contentChildren(CyrTableCellDirective);
  protected readonly emptyTemplate = contentChild(CyrTableEmptyDirective);
  protected readonly loadingTemplate = contentChild(CyrTableLoadingDirective);
  protected readonly expansionTemplate = contentChild(CyrTableExpansionDirective);
  protected readonly groupHeaderTemplate = contentChild(CyrTableGroupHeaderDirective);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly tableRef = viewChild.required<ElementRef<HTMLTableElement>>('table');
  private readonly filterMenu = viewChild.required<ElementRef<HTMLElement>>('filterMenu');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly openFilter = signal<string | null>(null);
  protected readonly draftValue = signal('');
  protected readonly typedNumber = cyrTypedNumber;
  protected readonly settleNumber = cyrSettleNumber;
  protected readonly draftMatch = signal<CyrTableMatch>('contains');
  private readonly offsets = signal<{ start: Record<string, number>; end: Record<string, number> }>({ start: {}, end: {} });
  private readonly layoutTick = signal(0);
  /** Visible width of the scroller, for the empty message; 0 until measured. */
  protected readonly viewportWidth = signal(0);
  /** The table is wider than its box, so the body scrolls sideways (measured again when either changes size). */
  protected readonly scrollsSideways = computed(() => {
    this.layoutTick();
    if (!this.browser || this.viewportWidth() === 0) {
      return false;
    }
    const scroller = this.scroller().nativeElement;
    return scroller.scrollWidth > scroller.clientWidth + 1;
  });
  private readonly scrollTop = signal(0);
  private readonly viewportHeight = signal(0);
  /** Text typed in the editors of each row being edited, by column key; the untouched ones are not here. */
  private readonly drafts = signal<ReadonlyMap<unknown, Readonly<Record<string, string>>>>(new Map());
  private readonly editingCell = signal<{ row: unknown; key: string } | null>(null);
  protected readonly announcement = signal('');
  protected readonly draggedColumn = signal<string | null>(null);
  protected readonly columnDropTarget = signal<string | null>(null);
  protected readonly draggedRow = signal<TRow | null>(null);
  protected readonly rowDropTarget = signal<TRow | null>(null);
  protected readonly activeIndex = signal(0);
  /** Row a Shift click selects from. Kept as the row, not its place: sorting or paging moves it. */
  private anchorRow: TRow | null = null;
  private get anchorIndex(): number | null {
    const anchor = this.anchorRow;
    if (anchor === null) {
      return null;
    }
    const key = this.keyOf(anchor);
    const index = this.visibleRows().findIndex((row) => this.keyOf(row) === key);
    return index < 0 ? null : index;
  }
  private set anchorIndex(index: number | null) {
    this.anchorRow = index === null ? null : (this.visibleRows()[index] ?? null);
  }
  protected readonly rowsFocusable = computed(() => this.focusableRows() ?? this.selectionMode() !== 'none');

  /** Average height of the rendered data rows, measured after each render. */
  private readonly rowHeight = signal(0);

  /**
   * Empty space under the rows of a short last page, as tall as the rows it lacks,
   * so the table and the paginator keep their place while paging.
   */
  protected readonly fillerHeight = computed(() => {
    if (!this.paginator() || (this.loading() && this.loadingMode() === 'skeleton') || this.virtualActive()) {
      return 0;
    }
    const pageSize = Math.max(1, this.pageSize());
    const count = this.visibleRows().length;
    if (this.total() <= pageSize || count === 0 || count >= pageSize) {
      return 0;
    }
    return (pageSize - count) * this.rowHeight();
  });

  /** Height of the body the last time it showed rows or was loading, so the empty state keeps it. */
  private readonly bodyHeight = signal(0);

  /** Number of rows the loading state stands for. */
  private readonly placeholderCount = computed(() => {
    const given = this.loadingRows();
    if (given !== undefined) {
      return Math.max(1, Math.floor(given));
    }
    const pageSize = Math.max(1, this.pageSize());
    if (this.paginator() && this.total() > pageSize) {
      return pageSize;
    }
    return Math.min(Math.max(this.visibleRows().length, 3), this.paginator() ? pageSize : 10);
  });

  protected readonly skeletonRows = computed(() => Array.from({ length: this.placeholderCount() }, (_, index) => index));

  /** Height of the loading state: the rows it replaces, so the page does not jump. */
  protected readonly loadingHeight = computed(() => {
    if (this.loadingRows() === undefined && this.bodyHeight() > 0) {
      return this.bodyHeight();
    }
    // The measured row height once there is one; before that, a regular row of 2.75rem.
    return this.placeholderCount() * (this.rowHeight() || 44);
  });

  /** Height of the empty state: the height the body had while loading or showing rows. */
  protected readonly emptyHeight = computed(() => this.bodyHeight() || 3 * (this.rowHeight() || 44));

  private readonly templatesByKey = computed(() => {
    const map = new Map<string, TemplateRef<CyrTableCellContext<TRow>>>();
    for (const directive of this.cellTemplates()) {
      map.set(directive.key(), directive.template as TemplateRef<CyrTableCellContext<TRow>>);
    }
    return map;
  });

  /** Visible columns, in order. */
  /** Columns in the order of columnOrder. */
  private readonly orderedColumns = computed(() => {
    const order = this.columnOrder();
    const columns = this.columns();
    if (order.length === 0) {
      return columns;
    }
    const position = new Map(order.map((key, index) => [key, index]));
    return [...columns].sort((left, right) => (position.get(left.key) ?? order.length + columns.indexOf(left)) - (position.get(right.key) ?? order.length + columns.indexOf(right)));
  });

  readonly shownColumns = computed(() => {
    const hidden = new Set(this.hiddenColumns());
    return this.orderedColumns().filter((column) => !hidden.has(column.key));
  });

  protected readonly openColumn = computed(() => this.columns().find((column) => column.key === this.openFilter()) ?? null);
  protected readonly hasFilters = computed(() => this.shownColumns().some((column) => column.filter));
  protected readonly hasFooter = computed(() => this.shownColumns().some((column) => column.footer !== undefined));
  protected readonly utilityCount = computed(
    () => (this.selectionMode() === 'none' ? 0 : 1) + (this.expansionTemplate() ? 1 : 0) + (this.reorderableRows() ? 1 : 0),
  );
  private readonly hasStartFixed = computed(() => this.shownColumns().some((column) => column.fixed === 'start'));
  private readonly hasFixed = computed(() => this.shownColumns().some((column) => column.fixed));

  /** Sorting in effect, in order of priority. */
  readonly activeSorts = computed<readonly CyrTableSort[]>(() => {
    if (this.sortMode() === 'multiple') {
      return this.sorts();
    }
    const sort = this.sort();
    return sort ? [sort] : [];
  });

  private readonly filteredRows = computed(() => {
    const rows = this.rows();
    if (this.lazy()) {
      return rows;
    }
    const columns = new Map(this.columns().map((column) => [column.key, column]));
    // A saved filter can be of a column that no longer exists: it would leave the table empty.
    const active = cyrActiveFilters(this.filters()).filter(([key]) => columns.has(key) || rows.some((row) => key in row));
    const term = this.normalize(this.search().trim());
    const searchKeys = this.searchKeys() ?? this.shownColumns().map((column) => column.key);
    if (active.length === 0 && term === '') {
      return rows;
    }
    return rows.filter((row) => {
      for (const [key, filter] of active) {
        const column = columns.get(key);
        const raw = column ? this.rawValue(row, column) : (row as Record<string, unknown>)[key];
        if (!this.matches(raw, filter, column?.filter ?? 'text')) {
          return false;
        }
      }
      if (term === '') {
        return true;
      }
      return searchKeys.some((key) => {
        const column = columns.get(key);
        const raw = column ? this.rawValue(row, column) : (row as Record<string, unknown>)[key];
        return raw !== null && raw !== undefined && this.normalize(String(raw)).includes(term);
      });
    });
  });

  private readonly sortedRows = computed(() => {
    const rows = this.filteredRows();
    const sorts = this.activeSorts();
    if (this.lazy() || sorts.length === 0) {
      return rows;
    }
    const resolved = sorts
      .map((sort) => ({ column: this.columns().find((item) => item.key === sort.key), factor: sort.direction === 'asc' ? 1 : -1 }))
      .filter((entry): entry is { column: CyrTableColumn<TRow>; factor: number } => entry.column !== undefined);
    if (resolved.length === 0) {
      return rows;
    }
    const collator = new Intl.Collator(this.i18n.locale(), { numeric: true, sensitivity: 'base' });
    return [...rows].sort((left, right) => {
      for (const { column, factor } of resolved) {
        const result = cyrCompareValues(this.rawValue(left, column), this.rawValue(right, column), collator, factor);
        if (result !== 0) {
          return result;
        }
      }
      return 0;
    });
  });

  readonly total = computed(() => {
    if (this.lazy()) {
      return this.totalRecords() ?? this.rows().length;
    }
    return this.filteredRows().length;
  });

  /** Rows of each group together, groups in order of their first row. */
  private readonly groupedRows = computed(() => {
    const rows = this.sortedRows();
    if (this.groupBy() === undefined) {
      return rows;
    }
    const groups = new Map<unknown, TRow[]>();
    for (const row of rows) {
      const value = this.groupOf(row);
      const list = groups.get(value);
      if (list) {
        list.push(row);
      } else {
        groups.set(value, [row]);
      }
    }
    return [...groups.values()].flat();
  });

  private readonly groupMembers = computed(() => {
    const groups = new Map<unknown, TRow[]>();
    if (this.groupBy() !== undefined) {
      for (const row of this.groupedRows()) {
        const value = this.groupOf(row);
        const list = groups.get(value);
        if (list) {
          list.push(row);
        } else {
          groups.set(value, [row]);
        }
      }
    }
    return groups;
  });

  /** Rows and group headers in display order, without the rows of collapsed groups. */
  private readonly items = computed<RenderItem<TRow>[]>(() => {
    const rows = this.visibleRows();
    const items: RenderItem<TRow>[] = [];
    const grouped = this.groupBy() !== undefined;
    const collapsed = new Set(this.collapsedGroups());
    let current: unknown = Symbol('none');
    rows.forEach((row, index) => {
      if (grouped) {
        const value = this.groupOf(row);
        if (value !== current) {
          current = value;
          const members = this.groupMembers().get(value) ?? [];
          items.push({
            track: `group:${String(value)}`,
            index,
            group: {
              value,
              label: value === null || value === undefined ? '' : String(value),
              count: members.length,
              rows: members,
              collapsed: collapsed.has(value),
            },
          });
        }
        if (collapsed.has(value)) {
          return;
        }
      }
      items.push({ track: this.trackRow(row, index), row, index });
    });
    return items;
  });

  /** Positions, in the current list, of the rows that are drawn or can scroll into view: not the ones of collapsed groups. */
  private readonly reachableRows = computed(() => this.items().flatMap((item) => (item.row === undefined ? [] : [item.index])));

  /** Position of the row in the tab order: the last one with the focus, or the nearest one if its group is collapsed. */
  private readonly tabStop = computed(() => this.nearestRow(this.activeIndex()));

  /** Draws only the rows in view: needs a row height, a scroll height and no expandable rows. */
  readonly virtualActive = computed(() => !!this.virtualRowHeight() && !!this.scrollHeight() && !this.expansionTemplate());

  protected readonly virtualWindow = computed(() => {
    const items = this.items();
    const height = this.virtualRowHeight() ?? 1;
    const viewport = this.viewportHeight() || 600;
    // A list that got shorter leaves the scroll position past its end until the browser corrects it.
    const last = Math.max(0, items.length - Math.ceil(viewport / height));
    const start = Math.max(0, Math.min(Math.floor(this.scrollTop() / height), last) - VIRTUAL_BUFFER);
    const end = Math.min(items.length, Math.ceil((this.scrollTop() + viewport) / height) + VIRTUAL_BUFFER);
    return { start, end, top: start * height, bottom: Math.max(0, items.length - end) * height };
  });

  protected readonly renderedItems = computed(() => {
    if (!this.virtualActive()) {
      return this.items();
    }
    const { start, end } = this.virtualWindow();
    return this.items().slice(start, end);
  });

  protected readonly headerRowCount = computed(
    () => 1 + (this.headerGroups().length > 0 ? 1 : 0) + (this.filterDisplay() === 'row' && this.hasFilters() ? 1 : 0),
  );

  protected readonly rowCountForAria = computed(() => this.visibleRows().length + this.headerRowCount());

  readonly visibleRows = computed(() => {
    const rows = this.groupedRows();
    if (this.lazy() || !this.paginator()) {
      return rows;
    }
    const pageSize = Math.max(1, this.pageSize());
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    const page = Math.min(Math.max(1, this.page()), pageCount);
    return rows.slice((page - 1) * pageSize, page * pageSize);
  });

  readonly columnCount = computed(() => this.shownColumns().length + this.utilityCount() + (this.editMode() === 'row' ? 1 : 0));

  private readonly selectedKeys = computed(() => new Set(this.selection().map((row) => this.keyOf(row))));
  private readonly expandedSet = computed(() => new Set(this.expandedKeys()));

  readonly allSelected = computed(() => {
    const rows = this.visibleRows();
    return rows.length > 0 && rows.every((row) => this.selectedKeys().has(this.keyOf(row)));
  });

  readonly someSelected = computed(() => {
    const rows = this.visibleRows();
    const count = rows.filter((row) => this.selectedKeys().has(this.keyOf(row))).length;
    return count > 0 && count < rows.length;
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

    // Re-measure the fixed columns when the table changes size.
    effect((onCleanup) => {
      const table = this.tableRef().nativeElement;
      if (!this.browser || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.layoutTick.update((tick) => tick + 1));
      observer.observe(table);
      onCleanup(() => observer.disconnect());
    });

    // The visible width, which changes with the window and not with the columns.
    effect((onCleanup) => {
      const scroller = this.scroller().nativeElement;
      if (!this.browser || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.viewportWidth.set(scroller.clientWidth));
      observer.observe(scroller);
      onCleanup(() => observer.disconnect());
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
      const state: CyrTableState = {
        sort: this.sort(),
        sorts: this.sorts(),
        filters: this.filters(),
        search: this.search(),
        page: this.page(),
        pageSize: this.pageSize(),
        hiddenColumns: this.hiddenColumns(),
        columnWidths: this.columnWidths(),
        columnOrder: this.columnOrder(),
        collapsedGroups: this.collapsedGroups(),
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

    // Height of the scrolling area, for virtual scrolling.
    effect((onCleanup) => {
      const scroller = this.scroller().nativeElement;
      if (!this.browser || typeof ResizeObserver === 'undefined' || !this.virtualActive()) {
        return;
      }
      const observer = new ResizeObserver(() => this.viewportHeight.set(scroller.clientHeight));
      observer.observe(scroller);
      onCleanup(() => observer.disconnect());
    });

    // Height of the body while it shows rows or loads, for the empty state that may follow.
    afterRenderEffect(() => {
      const empty = !this.loading() && this.renderedItems().length === 0;
      this.loadingMode();
      if (empty || this.virtualActive()) {
        return;
      }
      const body = this.tableRef().nativeElement.tBodies[0];
      const height = body ? body.getBoundingClientRect().height : 0;
      if (height > 0 && Math.abs(height - this.bodyHeight()) > 0.5) {
        this.bodyHeight.set(height);
      }
    });

    // Height of the data rows, for the loading and empty states and the space of a short last page.
    afterRenderEffect(() => {
      this.visibleRows();
      const rows = this.rowElements();
      if (rows.length === 0) {
        return;
      }
      const average = rows.reduce((sum, row) => sum + row.getBoundingClientRect().height, 0) / rows.length;
      if (Math.abs(average - this.rowHeight()) > 0.5) {
        this.rowHeight.set(average);
      }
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

  private fixedSide(key: string): 'start' | 'end' | null {
    if (key === '__edit') {
      return this.shownColumns().some((column) => column.fixed === 'end') ? 'end' : null;
    }
    if (key === SELECT_KEY || key === EXPAND_KEY || key === DRAG_KEY) {
      return this.hasStartFixed() ? 'start' : null;
    }
    return this.columns().find((column) => column.key === key)?.fixed ?? null;
  }

  protected startOffset(key: string): number | null {
    return this.fixedSide(key) === 'start' ? (this.offsets().start[key] ?? 0) : null;
  }

  protected endOffset(key: string): number | null {
    return this.offsets().end[key] ?? 0;
  }

  protected headClass(): string {
    return cn('bg-muted text-muted-foreground', this.scrollHeight() && 'sticky top-0 z-[2]');
  }

  private fixedClass(side: 'start' | 'end' | null | undefined, header = false): string | false {
    if (!side) {
      return false;
    }
    // No line of its own: like the other columns, it has one only with gridlines.
    return cn('sticky', header ? 'z-[3]' : 'z-[1]');
  }

  private gridClass(): string | false {
    return this.gridlines() && 'border-e border-border last:border-e-0';
  }

  headerClass(column: CyrTableColumn<TRow>): string {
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

  protected utilityHeaderClass(key: string): string {
    return cn('w-10 bg-muted px-ui-3 py-ui-2', this.gridClass(), this.fixedClass(this.fixedSide(key), true));
  }

  protected groupCellClass(align: CyrTableAlign): string {
    return cn(this.paddingClass(), 'border-b border-border bg-muted font-ui', alignClass[align], this.gridlines() && 'border-e last:border-e-0');
  }

  protected filterCellClass(column: CyrTableColumn<TRow>): string {
    return cn('bg-muted px-ui-2 pb-ui-2 font-normal', this.gridClass(), this.fixedClass(column.fixed, true));
  }

  cellClass(column: CyrTableColumn<TRow>, row?: TRow, index = 0): string {
    return cn(
      this.paddingClass(),
      'border-t border-border',
      alignClass[column.align ?? 'left'],
      this.gridClass(),
      column.fixed && row !== undefined && this.fixedBackground(row, index),
      this.fixedClass(column.fixed),
    );
  }

  protected floor(value: number): number {
    return Math.floor(value);
  }

  protected skeletonWidth(row: number, column: number): string {
    return ['70%', '45%', '60%', '35%', '55%'][(row * 2 + column) % 5];
  }

  protected skeletonAlign(column: CyrTableColumn<TRow>): string {
    return { left: '', center: 'mx-auto', right: 'ms-auto' }[column.align ?? 'left'];
  }

  protected utilityCellClass(key: string, row: TRow, index: number): string {
    const side = this.fixedSide(key);
    return cn('w-10 border-t border-border px-ui-3 py-ui-2', this.gridClass(), side && this.fixedBackground(row, index), this.fixedClass(side));
  }

  protected footerClass(column: CyrTableColumn<TRow>): string {
    return cn(this.paddingClass(), 'border-t border-border bg-muted', alignClass[column.align ?? 'left'], this.gridClass(), this.fixedClass(column.fixed));
  }

  /** Opaque background of fixed cells, so the cells that scroll under them do not show through. */
  private fixedBackground(row: TRow, index: number): string {
    if (this.isSelected(row)) {
      return 'bg-accent';
    }
    return cn(
      this.striped() && index % 2 === 1 ? 'bg-[color-mix(in_oklab,var(--color-muted)_40%,var(--color-background))]' : 'bg-background',
      this.selectionMode() !== 'none' && 'group-hover:bg-[color-mix(in_oklab,var(--color-accent)_60%,var(--color-background))]',
    );
  }

  rowClass(row: TRow, index: number): string {
    return cn(
      'group outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
      this.draggedRow() === row && 'opacity-50',
      this.rowDropTarget() === row && 'shadow-[inset_0_2px_0_var(--color-primary)]',
      this.striped() && index % 2 === 1 && 'bg-muted/40',
      this.selectionMode() !== 'none' && 'cursor-pointer hover:bg-accent/60',
      this.isSelected(row) && 'bg-accent',
    );
  }

  cellTemplate(key: string): TemplateRef<CyrTableCellContext<TRow>> | undefined {
    return this.templatesByKey().get(key);
  }

  cellContext(row: TRow, index: number): CyrTableCellContext<TRow> {
    return { $implicit: row, row, index };
  }

  display(row: TRow, column: CyrTableColumn<TRow>): string {
    const value = this.rawValue(row, column);
    if (value === null || value === undefined) {
      return '';
    }
    return String(value);
  }

  trackRow(row: TRow, index: number): unknown {
    const key = this.keyOf(row);
    return key === row ? index : key;
  }

  ariaSort(column: CyrTableColumn<TRow>): 'ascending' | 'descending' | 'none' | null {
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

  sortIndicator(column: CyrTableColumn<TRow>): string {
    const sort = this.activeSorts().find((item) => item.key === column.key);
    if (sort === undefined) {
      return '↕';
    }
    return sort.direction === 'asc' ? '↑' : '↓';
  }

  /** Position of the column in a sorting by several columns. */
  protected sortPriority(column: CyrTableColumn<TRow>): number | null {
    const sorts = this.activeSorts();
    if (sorts.length < 2) {
      return null;
    }
    const index = sorts.findIndex((item) => item.key === column.key);
    return index < 0 ? null : index + 1;
  }

  /** "Select Ana": uses the text of the first column, or the row number if it is empty. */
  selectRowLabel(row: TRow, index: number): string {
    return cyrFormat(this.texts().table.selectRow, this.rowName(row, index));
  }

  protected detailsLabel(row: TRow, index: number): string {
    return cyrFormat(this.texts().table.details, this.rowName(row, index));
  }

  private rowName(row: TRow, index: number): string | number {
    const firstColumn = this.shownColumns()[0];
    const text = firstColumn ? this.display(row, firstColumn) : '';
    return text || index + 1;
  }

  sortLabel(column: CyrTableColumn<TRow>): string {
    // The priority badge is visible, so it is part of the name too ("Sort by Name, 2").
    const priority = this.sortPriority(column);
    const label = cyrFormat(this.texts().table.sortBy, column.header);
    return priority ? `${label}, ${priority}` : label;
  }

  protected filterLabel(column: CyrTableColumn<TRow>): string {
    return cyrFormat(this.texts().table.filterBy, column.header);
  }

  /**
   * Unsorted → ascending → descending → unsorted. With sortMode multiple, the column is added after the
   * others or changes in its place. Goes back to the first page.
   */
  toggleSort(column: CyrTableColumn<TRow>): void {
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

  protected matchesOf(column: CyrTableColumn<TRow>): readonly CyrTableMatch[] {
    return column.filter === 'number' ? CYR_TABLE_NUMBER_MATCHES : CYR_TABLE_TEXT_MATCHES;
  }

  protected matchLabel(match: CyrTableMatch): string {
    return (this.texts().table as unknown as Record<string, string>)[CYR_TABLE_MATCH_TEXT[match]];
  }

  /** Choices of a select filter: the given ones or the different values of the column. */
  protected optionsOf(column: CyrTableColumn<TRow>): readonly CyrTableFilterOption[] {
    if (column.filterOptions) {
      return column.filterOptions;
    }
    const values = new Set<string>();
    for (const row of this.rows()) {
      const raw = this.rawValue(row, column);
      if (raw !== null && raw !== undefined && raw !== '') {
        values.add(String(raw));
      }
    }
    const collator = new Intl.Collator(this.i18n.locale(), { numeric: true });
    return [...values].sort(collator.compare).map((value) => ({ label: value, value }));
  }

  protected toggleFilterMenu(column: CyrTableColumn<TRow>, event: MouseEvent): void {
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
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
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
      this.host.nativeElement.querySelector<HTMLElement>(`[data-filter-button="${CSS.escape(key)}"]`)?.focus();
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

  protected onScroll(): void {
    if (this.virtualActive()) {
      this.scrollTop.set(this.scroller().nativeElement.scrollTop);
    }
  }

  /** Scrolls to a row of the current list (0-based), also with virtual scrolling. */
  scrollToRow(index: number): void {
    const scroller = this.scroller().nativeElement;
    if (this.virtualActive()) {
      const position = this.items().findIndex((item) => item.row !== undefined && item.index === index);
      scroller.scrollTop = Math.max(0, position) * (this.virtualRowHeight() ?? 0);
      return;
    }
    this.rowElement(index)?.scrollIntoView({ block: 'nearest' });
  }

  /** The data rows of this table that are drawn, without the ones of a table inside them. */
  private rowElements(): HTMLElement[] {
    return [...(this.tableRef().nativeElement.tBodies[0]?.rows ?? [])].filter((row) => row.dataset['rowIndex'] !== undefined);
  }

  private rowElement(index: number): HTMLElement | undefined {
    return this.rowElements().find((row) => row.dataset['rowIndex'] === String(index));
  }

  // Grouping

  private groupOf(row: TRow): unknown {
    const groupBy = this.groupBy();
    if (typeof groupBy === 'function') {
      return groupBy(row);
    }
    return groupBy === undefined ? undefined : (row as Record<string, unknown>)[groupBy];
  }

  /** Shows or hides the rows of a group. */
  toggleGroup(value: unknown): void {
    const collapsed = this.collapsedGroups();
    this.collapsedGroups.set(collapsed.includes(value) ? collapsed.filter((item) => item !== value) : [...collapsed, value]);
  }

  protected groupRowClass(): string {
    return 'bg-muted/60';
  }

  protected groupContext(group: { value: unknown; rows: readonly TRow[]; count: number }): CyrTableGroupContext<TRow> {
    return { $implicit: group.value, rows: group.rows, count: group.count };
  }

  protected groupCountLabel(count: number): string {
    return cyrFormat(this.texts().table.groupCount, count);
  }

  // Editing

  protected cellEditable(column: CyrTableColumn<TRow>): boolean {
    return this.editMode() === 'cell' && column.editor !== undefined;
  }

  protected rowId(row: TRow): string {
    const key = this.keyOf(row);
    if (typeof key !== 'object' || key === null) {
      return String(key);
    }
    let id = this.objectIds.get(key);
    if (id === undefined) {
      id = `row-${++this.objectIdCount}`;
      this.objectIds.set(key, id);
    }
    return id;
  }

  /** Ids of rows whose key is the row object itself. */
  private readonly objectIds = new WeakMap<object, string>();
  private objectIdCount = 0;

  protected cellId(row: TRow, column: CyrTableColumn<TRow>): string | null {
    return column.editor !== undefined && this.editMode() !== 'none' ? `${this.rowId(row)}::${column.key}` : null;
  }

  protected isRowEditing(row: TRow): boolean {
    return this.editMode() === 'row' && this.drafts().has(this.keyOf(row));
  }

  protected isEditing(row: TRow, column: CyrTableColumn<TRow>): boolean {
    if (column.editor === undefined) {
      return false;
    }
    if (this.editMode() === 'row') {
      return this.isRowEditing(row);
    }
    const cell = this.editingCell();
    return this.editMode() === 'cell' && cell !== null && cell.key === column.key && cell.row === this.keyOf(row);
  }

  /** Text of the editor of a cell: what was typed in it, or its value. */
  protected draftOf(row: TRow, column: CyrTableColumn<TRow>): string {
    const draft = this.drafts().get(this.keyOf(row));
    return draft !== undefined && Object.hasOwn(draft, column.key) ? draft[column.key] : cyrEditorText(this.property(row, column.key));
  }

  /** The new value of a cell, or null if its editor was not changed. */
  private edited(row: TRow, column: CyrTableColumn<TRow>): { value: unknown; previous: unknown } | null {
    const previous = this.property(row, column.key);
    const text = this.draftOf(row, column);
    if (text === cyrEditorText(previous)) {
      return null;
    }
    const value = this.parse(column, text);
    return value === previous ? null : { value, previous };
  }

  /** Value of a cell that is not one of the choices of its select, such as an empty one: the select shows it as it is. */
  protected unlistedValue(row: TRow, column: CyrTableColumn<TRow>, options: readonly CyrTableFilterOption[]): { text: string } | null {
    const text = cyrEditorText(this.property(row, column.key));
    return options.some((option) => String(option.value) === text) ? null : { text };
  }

  protected onEditorInput(event: Event, row: TRow, column: CyrTableColumn<TRow>): void {
    const field = event.target as HTMLInputElement;
    // Half a number, such as "-", reads as empty: writing that back would erase what is being typed.
    if (!field.validity.badInput) {
      this.setDraft(row, column, field.value);
    }
  }

  protected setDraft(row: TRow, column: CyrTableColumn<TRow>, value: string): void {
    const key = this.keyOf(row);
    const next = new Map(this.drafts());
    next.set(key, { ...(next.get(key) ?? {}), [column.key]: value });
    this.drafts.set(next);
  }

  protected editorOptionsOf(column: CyrTableColumn<TRow>): readonly CyrTableFilterOption[] {
    return column.editorOptions ?? this.optionsOf(column);
  }

  protected rowLabel(text: 'editRow' | 'saveRow' | 'cancelEdit', row: TRow, index: number): string {
    return cyrFormat(this.texts().table[text], this.rowName(row, index));
  }

  private property(row: TRow, key: string): unknown {
    return (row as Record<string, unknown>)[key];
  }

  /** Value of an editor turned into the type of the column. */
  private parse(column: CyrTableColumn<TRow>, value: string): unknown {
    if (column.editor === 'number') {
      return value === '' ? null : Number(value);
    }
    if (column.editor === 'select') {
      return this.editorOptionsOf(column).find((option) => String(option.value) === value)?.value ?? value;
    }
    return value;
  }

  private focusLater(selector: string): void {
    afterNextRender(() => cyrOwnElement(this.tableRef().nativeElement, selector)?.focus(), { injector: this.injector });
  }

  private cellSelector(row: TRow, key: string): string {
    return `[data-cell="${CSS.escape(`${this.rowId(row)}::${key}`)}"]`;
  }

  /** Starts editing a cell with editMode cell. */
  editCell(row: TRow, key: string): void {
    const column = this.columns().find((item) => item.key === key);
    if (!column || !this.cellEditable(column)) {
      return;
    }
    this.drafts.set(new Map());
    this.editingCell.set({ row: this.keyOf(row), key });
    this.focusLater(`${this.cellSelector(row, key)} [data-cell-editor]`);
  }

  protected onCellClick(event: Event, row: TRow, column: CyrTableColumn<TRow>): void {
    if (this.isEditing(row, column)) {
      event.stopPropagation();
    } else if (this.cellEditable(column)) {
      event.stopPropagation();
      this.editCell(row, column.key);
    }
  }

  protected onCellKeydown(event: KeyboardEvent, row: TRow, column: CyrTableColumn<TRow>): void {
    if (event.target !== event.currentTarget || !this.cellEditable(column)) {
      return;
    }
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault();
      this.editCell(row, column.key);
    }
  }

  protected onEditorKeydown(event: KeyboardEvent, row: TRow, column: CyrTableColumn<TRow>): void {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      if (this.editMode() === 'row') {
        this.saveRow(row);
      } else {
        this.commitCell(row, column);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (this.editMode() === 'row') {
        this.cancelRow(row);
      } else {
        this.closeCell(row, column, true);
      }
    }
  }

  protected onEditorBlur(row: TRow, column: CyrTableColumn<TRow>): void {
    if (this.editMode() === 'cell' && this.isEditing(row, column)) {
      this.commitCell(row, column, false);
    }
  }

  private commitCell(row: TRow, column: CyrTableColumn<TRow>, refocus = true): void {
    const edited = this.edited(row, column);
    this.closeCell(row, column, refocus);
    if (edited !== null) {
      this.cellEdit.emit({ row, key: column.key, ...edited });
    }
  }

  private closeCell(row: TRow, column: CyrTableColumn<TRow>, refocus: boolean): void {
    this.editingCell.set(null);
    this.drafts.set(new Map());
    if (refocus) {
      this.focusLater(this.cellSelector(row, column.key));
    }
  }

  /** Starts editing a row with editMode row. */
  startRowEdit(row: TRow): void {
    const next = new Map(this.drafts());
    next.set(this.keyOf(row), {});
    this.drafts.set(next);
    this.focusLater(`[data-cell^="${CSS.escape(`${this.rowId(row)}::`)}"] [data-cell-editor]`);
  }

  /** Emits the changed values of a row and leaves editing. */
  saveRow(row: TRow): void {
    const changes: Record<string, unknown> = {};
    for (const column of this.columns()) {
      const edited = column.editor === undefined ? null : this.edited(row, column);
      if (edited !== null) {
        changes[column.key] = edited.value;
      }
    }
    this.closeRow(row);
    if (Object.keys(changes).length > 0) {
      this.rowEdit.emit({ row, changes });
    }
  }

  /** Leaves editing a row without changes. */
  cancelRow(row: TRow): void {
    this.closeRow(row);
  }

  private closeRow(row: TRow): void {
    const next = new Map(this.drafts());
    next.delete(this.keyOf(row));
    this.drafts.set(next);
    this.focusLater(`[data-row-action="${CSS.escape(this.rowId(row))}"]`);
  }

  // Export

  /** The rows as CSV text: the visible exportable columns, with the text shown in the cells. */
  toCsv(options: CyrTableCsvOptions = {}): string {
    const separator = options.separator ?? ',';
    const columns = this.shownColumns().filter((column) => column.exportable !== false);
    const source = options.rows ?? 'filtered';
    const rows =
      source === 'all'
        ? this.rows()
        : source === 'page'
          ? this.visibleRows()
          : source === 'selected'
            ? this.selection()
            : this.groupedRows();
    const quote = (value: string) =>
      /["\n\r]/.test(value) || value.includes(separator) ? `"${value.replaceAll('"', '""')}"` : value;
    const escape = options.escapeFormulas ?? true;
    // Numbers are data; only a text can be a formula in the program that opens the file.
    const cell = (value: string, text = true) => quote(escape && text ? cyrEscapeCsvFormula(value) : value);
    const lines = [columns.map((column) => cell(column.header)).join(separator)];
    for (const row of rows) {
      lines.push(columns.map((column) => cell(this.display(row, column), typeof this.rawValue(row, column) !== 'number')).join(separator));
    }
    return lines.join('\r\n');
  }

  /** Downloads the rows as a CSV file. */
  exportCsv(options: CyrTableCsvOptions = {}): void {
    if (!this.browser) {
      return;
    }
    // The byte order mark lets spreadsheet programs read accents correctly.
    const blob = new Blob(['﻿' + this.toCsv(options)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = options.fileName ?? 'table.csv';
    link.click();
    // Some browsers start the download after the click returns: the address lives a moment longer.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Column width and order

  protected widthOf(column: CyrTableColumn<TRow>): string | null {
    return this.columnWidths()[column.key] ?? column.width ?? null;
  }

  protected resizeLabel(column: CyrTableColumn<TRow>): string {
    return cyrFormat(this.texts().table.resizeColumn, column.header);
  }

  /** Width of the column for its separator: the one set by resizing, or else the rendered one. */
  protected widthValue(column: CyrTableColumn<TRow>): number | null {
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

  protected startResize(event: PointerEvent, column: CyrTableColumn<TRow>): void {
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
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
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

  protected onResizeKeydown(event: KeyboardEvent, column: CyrTableColumn<TRow>): void {
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const grow = rtl ? 'ArrowLeft' : 'ArrowRight';
    const shrink = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key !== grow && event.key !== shrink) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const cell = this.headerCell(column.key);
    const width = cell?.getBoundingClientRect().width ?? MIN_COLUMN_WIDTH;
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

  protected onHeaderKeydown(event: KeyboardEvent, column: CyrTableColumn<TRow>): void {
    if (!this.reorderableColumns() || !event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
      return;
    }
    event.preventDefault();
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    const focused = event.target as HTMLElement;
    this.moveColumn(column.key, forward ? 1 : -1);
    afterNextRender(() => focused.focus(), { injector: this.injector });
  }

  protected onColumnDragStart(event: DragEvent, column: CyrTableColumn<TRow>): void {
    if (!this.reorderableColumns() || column.fixed) {
      return;
    }
    this.draggedColumn.set(column.key);
    event.dataTransfer?.setData('text/plain', column.header);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  protected onColumnDragOver(event: DragEvent, column: CyrTableColumn<TRow>): void {
    const dragged = this.draggedColumn();
    if (dragged !== null && dragged !== column.key && !column.fixed) {
      event.preventDefault();
      this.columnDropTarget.set(column.key);
    }
  }

  protected onColumnDrop(event: DragEvent, column: CyrTableColumn<TRow>): void {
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

  // Row order

  protected moveLabel(row: TRow, index: number): string {
    return cyrFormat(this.texts().table.moveRow, this.rowName(row, index));
  }

  /** Moves a row by a number of places in rows and emits the new order. */
  moveRow(row: TRow, delta: number): void {
    const rows = [...this.rows()];
    const from = rows.indexOf(row);
    const to = Math.min(Math.max(0, from + delta), rows.length - 1);
    if (from < 0 || from === to) {
      return;
    }
    rows.splice(to, 0, ...rows.splice(from, 1));
    this.rowReorder.emit({ rows, previousIndex: from, currentIndex: to });
    this.announce(cyrFormat(this.texts().table.moved, this.rowName(row, from), to + 1, rows.length));
    this.focusLater(`[data-row-handle="${CSS.escape(this.rowId(row))}"]`);
  }

  protected onHandleKeydown(event: KeyboardEvent, row: TRow): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.moveRow(row, event.key === 'ArrowDown' ? 1 : -1);
  }

  protected onRowDragStart(event: DragEvent, row: TRow): void {
    this.draggedRow.set(row);
    const tr = (event.currentTarget as HTMLElement).closest('tr');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', this.rowId(row));
      if (tr) {
        event.dataTransfer.setDragImage(tr, 16, 16);
      }
    }
  }

  protected onRowDragOver(event: DragEvent, row: TRow): void {
    const dragged = this.draggedRow();
    if (dragged !== null && dragged !== row) {
      event.preventDefault();
      this.rowDropTarget.set(row);
    }
  }

  protected onRowDrop(event: DragEvent, row: TRow): void {
    const dragged = this.draggedRow();
    event.preventDefault();
    if (dragged !== null && dragged !== row) {
      const rows = this.rows();
      this.moveRow(dragged, rows.indexOf(row) - rows.indexOf(dragged));
    }
    this.endRowDrag();
  }

  protected endRowDrag(): void {
    this.draggedRow.set(null);
    this.rowDropTarget.set(null);
  }

  // Row focus, keyboard selection and context menu

  protected rowTabIndex(index: number): number | null {
    if (!this.rowsFocusable()) {
      return null;
    }
    return index === this.tabStop() ? 0 : -1;
  }

  /** The row at a position or, if its group is collapsed, the next one that is not, or else the last one; null without rows. */
  private nearestRow(index: number): number | null {
    const rows = this.reachableRows();
    return rows.find((row) => row >= index) ?? rows[rows.length - 1] ?? null;
  }

  /** Moves the focus to a row of the current list (0-based). In a collapsed group, to the nearest row out of it. */
  focusRow(index: number): void {
    const target = this.nearestRow(index);
    if (target === null) {
      return;
    }
    this.activeIndex.set(target);
    const element = this.rowElement(target);
    if (element) {
      element.focus();
      return;
    }
    this.scrollToRow(target);
    afterNextRender(() => this.rowElement(target)?.focus(), { injector: this.injector });
  }

  /** Adds the rows between two positions of the current list to the selection. */
  selectRange(from: number, to: number): void {
    if (this.selectionMode() !== 'multiple') {
      return;
    }
    const rows = this.visibleRows().slice(Math.min(from, to), Math.max(from, to) + 1);
    const keys = this.selectedKeys();
    this.selection.set([...this.selection(), ...rows.filter((row) => !keys.has(this.keyOf(row)))]);
  }

  protected onRowKeydown(event: KeyboardEvent, row: TRow, index: number): void {
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      this.contextRow.set(row);
      return;
    }
    if (event.target !== event.currentTarget) {
      return;
    }
    const multiple = this.selectionMode() === 'multiple';
    const mod = event.ctrlKey || event.metaKey;
    const rows = this.reachableRows();
    const position = rows.indexOf(index);
    let target = index;
    switch (event.key) {
      case 'ArrowDown':
        target = rows[position + 1] ?? index;
        break;
      case 'ArrowUp':
        target = rows[position - 1] ?? index;
        break;
      case 'Home':
        target = rows[0] ?? index;
        break;
      case 'End':
        target = rows[rows.length - 1] ?? index;
        break;
      case ' ':
        event.preventDefault();
        if (this.selectionMode() !== 'none') {
          this.toggleRow(row);
          this.anchorIndex = index;
        }
        return;
      case 'Enter':
        event.preventDefault();
        this.onRowClick(row);
        return;
      case 'a':
      case 'A':
        if (mod && multiple) {
          event.preventDefault();
          if (!this.allSelected()) {
            this.toggleAll();
          }
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    if (event.shiftKey && multiple && (mod || event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      this.selectRange(this.anchorIndex ?? index, target);
    }
    this.focusRow(target);
  }

  protected onRowContextMenu(row: TRow, event: MouseEvent): void {
    this.contextRow.set(row);
    this.rowContextMenu.emit({ row, event });
  }

  private announce(text: string): void {
    this.announcement.set('');
    afterNextRender(() => this.announcement.set(text), { injector: this.injector });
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
    if (state.collapsedGroups) this.collapsedGroups.set(state.collapsedGroups);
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

  isExpanded(row: TRow): boolean {
    return this.expandedSet().has(this.keyOf(row));
  }

  toggleExpanded(row: TRow): void {
    const key = this.keyOf(row);
    if (this.isExpanded(row)) {
      this.expandedKeys.set(this.expandedKeys().filter((item) => item !== key));
    } else {
      this.expandedKeys.set(this.singleExpand() ? [key] : [...this.expandedKeys(), key]);
    }
  }

  protected detailId(index: number): string {
    return `${this.id}-detail-${index}`;
  }

  isSelected(row: TRow): boolean {
    return this.selectedKeys().has(this.keyOf(row));
  }

  toggleRow(row: TRow): void {
    const key = this.keyOf(row);
    if (this.selectionMode() === 'single') {
      this.selection.set(this.isSelected(row) ? [] : [row]);
      return;
    }
    if (this.isSelected(row)) {
      this.selection.set(this.selection().filter((item) => this.keyOf(item) !== key));
      return;
    }
    this.selection.set([...this.selection(), row]);
  }

  toggleAll(): void {
    const visibleKeys = new Set(this.visibleRows().map((row) => this.keyOf(row)));
    const others = this.selection().filter((row) => !visibleKeys.has(this.keyOf(row)));
    this.selection.set(this.allSelected() ? others : [...others, ...this.visibleRows()]);
  }

  onRowClick(row: TRow, event?: MouseEvent): void {
    const index = this.visibleRows().indexOf(row);
    // A button of the row does its own thing: opening its menu does not select it.
    if (cyrClickedControl(event)) {
      if (index >= 0) {
        this.activeIndex.set(index);
      }
      return;
    }
    if (event?.shiftKey && this.selectionMode() === 'multiple' && this.anchorIndex !== null) {
      this.selectRange(this.anchorIndex, index);
    } else if (this.selectionMode() !== 'none') {
      this.toggleRow(row);
      this.anchorIndex = index;
    }
    if (index >= 0) {
      this.activeIndex.set(index);
    }
    this.rowClick.emit(row);
  }

  private paddingClass(): string {
    return this.size() === 'sm' ? 'px-ui-2 py-ui-1' : 'px-ui-3 py-ui-2';
  }

  private keyOf(row: TRow): unknown {
    const rowKey = this.rowKey();
    if (typeof rowKey === 'function') {
      return rowKey(row);
    }
    if (rowKey in row) {
      return (row as Record<string, unknown>)[rowKey];
    }
    return row;
  }

  private rawValue(row: TRow, column: CyrTableColumn<TRow>): unknown {
    if (column.value !== undefined) {
      return column.value(row);
    }
    return (row as Record<string, unknown>)[column.key];
  }

  /** Lower case without accents, so "Cordoba" finds "Córdoba". */
  private normalize(value: string): string {
    return cyrNormalizeText(value, this.i18n.locale());
  }

  private matches(raw: unknown, filter: CyrTableFilter, type: CyrTableColumn['filter']): boolean {
    return cyrMatchesFilter(raw, filter, type, (value) => this.normalize(value));
  }
}
