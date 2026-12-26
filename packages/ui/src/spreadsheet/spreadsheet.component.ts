import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnDestroy,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CyrButtonComponent } from '../button/button.component';
import { CyrCheckboxComponent } from '../checkbox/checkbox.component';
import { CyrInputTextComponent } from '../input-text/input-text.component';
import { CyrMenuComponent } from '../menu/menu.component';
import { CyrPopoverComponent } from '../popover/popover.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import type { CyrMenuItem } from '../utils/models';
import {
  type CyrCellRange,
  cellAddress,
  columnName,
  normalizeRange,
  parseAddress,
  parseRange,
  rangeContains,
  rangeRef,
  rangesIntersect,
  shiftSpan,
} from './spreadsheet-address';
import { CyrSheetAxis } from './spreadsheet-axis';
import { CYR_SPREADSHEET_FUNCTIONS, CyrFormulaError, closeParentheses, dateToSerial, formulaRefsLoose } from './spreadsheet-formula';
import { SPREADSHEET_ICONS, type SpreadsheetIcon } from './spreadsheet-icons';
import { CyrWorkbook, type WbCell, type WbFormat, type WbProblem, type WbSheet, cssColor, dateEditText } from './spreadsheet-workbook';
import { workbookToXlsx } from './spreadsheet-xlsx';
import { xlsxToData } from './spreadsheet-xlsx-import';
import type {
  CyrSpreadsheetCellStyle,
  CyrSpreadsheetCellsChangeEvent,
  CyrSpreadsheetCsvOptions,
  CyrSpreadsheetData,
  CyrSpreadsheetNumberFormat,
  CyrSpreadsheetSelection,
  CyrSpreadsheetValue,
} from './spreadsheet.models';

type PaneId = 'corner' | 'top' | 'left' | 'main';

interface Pos {
  row: number;
  col: number;
}

interface Selection {
  active: Pos;
  anchor: Pos;
  extent: Pos;
  range: CyrCellRange;
}

interface Editing {
  /** Id of its sheet: what is typed is only written there. */
  sheet: string;
  row: number;
  col: number;
  text: string;
  /** The text of the cell when the edit started: confirming it leaves the cell as it was. */
  initial: string;
  /** `enter`: started by typing, arrows commit; `edit`: arrows move the caret. */
  mode: 'enter' | 'edit';
  source: 'cell' | 'bar';
}

/** What was copied or cut. */
interface Copied {
  sheet: string;
  range: CyrCellRange;
  /** The rows copied: a filter can hide some of the range. */
  rows: number[];
  cut: boolean;
  text: string;
  cells: (WbCell | undefined)[][];
}

interface CellView {
  row: number;
  col: number;
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  text: string;
  style: string;
  /** Kept out of `style`, which is written as text: they come from the data. */
  color: string | null;
  background: string | null;
  align: string;
  textStyle: string;
  /** Width of the text when it spills over empty cells to the right. */
  spill: number;
  selected: boolean;
  readonly: boolean;
  error: boolean;
  filter: boolean;
  filtered: boolean;
}

interface RowView {
  row: number;
  cells: CellView[];
}

interface PaneView {
  id: PaneId;
  left: number;
  top: number;
  width: number;
  height: number;
  tx: number;
  ty: number;
  rows: RowView[];
  merged: CellView[];
}

interface HeaderView {
  index: number;
  offset: number;
  size: number;
  label: string;
  selected: boolean;
}

interface StripView {
  key: string;
  left: number;
  top: number;
  width: number;
  height: number;
  tx: number;
  ty: number;
  items: HeaderView[];
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** What is under a point of the grid. */
interface Hit extends Pos {
  kind: 'cell' | 'col' | 'row' | 'corner';
}

const HEADER_HEIGHT = 28;
const REF_COLORS = ['#2563eb', '#dc2626', '#7c3aed', '#059669', '#d97706', '#db2777'];
const SWATCHES = [
  '#000000', '#434343', '#666666', '#999999', '#cccccc', '#ffffff',
  '#b91c1c', '#c2410c', '#a16207', '#15803d', '#0e7490', '#1d4ed8',
  '#7e22ce', '#be185d', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0',
  '#a5f3fc', '#bfdbfe', '#e9d5ff', '#fbcfe8', '#f1f5f9', '#fde68a',
];
const POINTABLE = /[=(,;+\-*/^&<>:]\s*$/;
const FUNCTION_TOKEN = /(?:^=|[=(,;+\-*/^&<>:\s])([A-Za-z][A-Za-z0-9.]*)$/;

let sequence = 0;

const TOOL =
  'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:text-foreground disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Spreadsheet with formulas, several sheets, formatting, sorting and filters. Draws only the cells in view,
 * so it works with large sheets. Reads and reports its content as plain data.
 */
@Component({
  selector: 'cyr-spreadsheet',
  exportAs: 'cyrSpreadsheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrPopoverComponent,
  ],
  host: { class: 'block font-theme text-ui cyr-chrome' },
  template: `
    <div
      [class]="frameClass()"
      [style.height]="height()"
      (focusout)="onFocusOut($event)"
    >
      @if (showToolbar()) {
        <div
          #toolbarEl
          role="toolbar"
          [attr.aria-label]="t().toolbar"
          [attr.aria-controls]="gridId"
          class="flex shrink-0 items-center gap-ui-1 overflow-x-auto border-b border-border px-ui-2 py-ui-1 [scrollbar-width:thin]"
          (keydown)="onToolbarKeydown($event)"
        >
          @if (!readonly()) {
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'undo', label: t().undo, action: 'undo', disabled: !canUndo(), keys: 'Control+Z' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'redo', label: t().redo, action: 'redo', disabled: !canRedo(), keys: 'Control+Y' }" />
            <span aria-hidden="true" class="mx-ui-1 h-5 w-px shrink-0 bg-border"></span>
            <button
              type="button"
              data-tool
              tabindex="-1"
              [class]="formatButtonClass"
              [attr.aria-label]="t().numberFormat + ': ' + formatLabel()"
              [attr.title]="t().numberFormat"
              (click)="formatMenu.toggle($event)"
            >
              <span class="truncate">{{ formatLabel() }}</span>
              <ng-container *ngTemplateOutlet="svg; context: { icon: 'chevronDown', cls: 'size-3.5 shrink-0' }" />
            </button>
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'decreaseDecimals', label: t().decreaseDecimals, action: 'decimals-' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'increaseDecimals', label: t().increaseDecimals, action: 'decimals+' }" />
            <span aria-hidden="true" class="mx-ui-1 h-5 w-px shrink-0 bg-border"></span>
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'bold', label: t().bold, action: 'bold', pressed: activeStyle().bold === true, keys: 'Control+B' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'italic', label: t().italic, action: 'italic', pressed: activeStyle().italic === true, keys: 'Control+I' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'underline', label: t().underline, action: 'underline', pressed: activeStyle().underline === true, keys: 'Control+U' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'strike', label: t().strike, action: 'strike', pressed: activeStyle().strike === true }" />
            <button
              type="button"
              data-tool
              tabindex="-1"
              [class]="toolClass"
              [attr.aria-label]="t().textColor"
              [attr.title]="t().textColor"
              aria-haspopup="dialog"
              (click)="openColors($event, 'color')"
            >
              <span class="relative inline-flex">
                <ng-container *ngTemplateOutlet="svg; context: { icon: 'textColor' }" />
                <span aria-hidden="true" class="absolute -bottom-1 inset-x-0 h-0.5 rounded-full" [style.background-color]="activeColors().color ?? 'currentColor'"></span>
              </span>
            </button>
            <button
              type="button"
              data-tool
              tabindex="-1"
              [class]="toolClass"
              [attr.aria-label]="t().fillColor"
              [attr.title]="t().fillColor"
              aria-haspopup="dialog"
              (click)="openColors($event, 'background')"
            >
              <span class="relative inline-flex">
                <ng-container *ngTemplateOutlet="svg; context: { icon: 'fillColor' }" />
                <span aria-hidden="true" class="absolute -bottom-1 inset-x-0 h-0.5 rounded-full" [style.background-color]="activeColors().background ?? 'transparent'"></span>
              </span>
            </button>
            <button
              type="button"
              data-tool
              tabindex="-1"
              [class]="toolClass"
              [attr.aria-label]="t().borders"
              [attr.title]="t().borders"
              (click)="bordersMenu.toggle($event)"
            >
              <ng-container *ngTemplateOutlet="svg; context: { icon: 'borders' }" />
            </button>
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'merge', label: activeMerged() ? t().unmerge : t().merge, action: 'merge', pressed: activeMerged() }" />
            <span aria-hidden="true" class="mx-ui-1 h-5 w-px shrink-0 bg-border"></span>
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'alignLeft', label: t().alignLeft, action: 'align-left', pressed: activeStyle().align === 'left' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'alignCenter', label: t().alignCenter, action: 'align-center', pressed: activeStyle().align === 'center' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'alignRight', label: t().alignRight, action: 'align-right', pressed: activeStyle().align === 'right' }" />
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'wrap', label: t().wrap, action: 'wrap', pressed: activeStyle().wrap === true }" />
            <span aria-hidden="true" class="mx-ui-1 h-5 w-px shrink-0 bg-border"></span>
            <button
              type="button"
              data-tool
              tabindex="-1"
              [class]="toolClass"
              [attr.aria-label]="t().freeze"
              [attr.title]="t().freeze"
              (click)="freezeMenu.toggle($event)"
            >
              <ng-container *ngTemplateOutlet="svg; context: { icon: 'freeze' }" />
            </button>
            <ng-container *ngTemplateOutlet="tool; context: { icon: 'filter', label: sheet().filterRange ? t().removeFilter : t().addFilter, action: 'filter', pressed: !!sheet().filterRange }" />
          }
          @if (!readonly()) {
            <span aria-hidden="true" class="mx-ui-1 h-5 w-px shrink-0 bg-border"></span>
          }
          <button
            type="button"
            data-tool
            tabindex="-1"
            [class]="toolClass"
            [attr.aria-label]="t().file"
            [attr.title]="t().file"
            (click)="fileMenu.toggle($event)"
          >
            <ng-container *ngTemplateOutlet="svg; context: { icon: 'file' }" />
          </button>
        </div>
      }

      @if (showFormulaBar()) {
        <div class="flex h-9 shrink-0 items-stretch border-b border-border text-ui-sm">
          <input
            #nameBox
            type="text"
            spellcheck="false"
            autocomplete="off"
            [attr.aria-label]="t().nameBox"
            class="w-20 shrink-0 border-e border-border bg-transparent px-ui-2 font-mono text-ui-xs outline-none focus-visible:bg-accent sm:w-28"
            [value]="selectionLabel()"
            (keydown)="onNameBoxKeydown($event)"
            (focus)="$any($event.target).select()"
          />
          <span aria-hidden="true" class="flex w-8 shrink-0 items-center justify-center border-e border-border font-serif text-ui-sm italic text-muted-foreground">fx</span>
          <input
            #formulaInput
            type="text"
            dir="auto"
            spellcheck="false"
            autocomplete="off"
            [attr.aria-label]="t().formula"
            [readOnly]="readonly() || activeReadonly()"
            class="min-w-0 flex-1 bg-transparent px-ui-2 font-mono text-ui-xs outline-none read-only:text-muted-foreground"
            [value]="barText()"
            (focus)="onBarFocus()"
            (input)="onEditorInput($event)"
            (keydown)="onEditorKeydown($event)"
            (click)="updateCaret($event)"
            (keyup)="updateCaret($event)"
          />
        </div>
      }

      <!-- The columns go from left to right in every language: the grid, its editor and what floats over them share that direction. -->
      <div dir="ltr" class="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          #scroller
          [id]="gridId"
          role="grid"
          tabindex="0"
          [attr.aria-label]="ariaLabel() ?? t().grid"
          [attr.aria-describedby]="descriptionId"
          [attr.aria-rowcount]="sheet().rowCount + 1"
          [attr.aria-colcount]="sheet().colCount"
          aria-multiselectable="true"
          [attr.aria-readonly]="readonly() || null"
          [attr.aria-activedescendant]="activeDescendant()"
          class="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-background outline-none [scrollbar-width:thin] focus-visible:shadow-[inset_0_0_0_2px_var(--color-ring)]"
          (scroll)="onScroll()"
          (keydown)="onGridKeydown($event)"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)"
          (dblclick)="onDoubleClick($event)"
          (contextmenu)="onContextMenu($event)"
          (copy)="onCopy($event, false)"
          (cut)="onCopy($event, true)"
          (paste)="onPaste($event)"
        >
          <div class="relative" [style.width.px]="totalWidth()" [style.height.px]="totalHeight()">
            <div class="sticky left-0 top-0 overflow-hidden" [style.width.px]="view().width" [style.height.px]="view().height">
              @for (pane of panes(); track pane.id) {
                <div class="absolute overflow-hidden" [style.left.px]="pane.left" [style.top.px]="pane.top" [style.width.px]="pane.width" [style.height.px]="pane.height">
                  <div class="absolute left-0 top-0 will-change-transform" [style.transform]="'translate(' + pane.tx + 'px,' + pane.ty + 'px)'">
                    @for (line of pane.rows; track line.row) {
                      <div role="row" class="contents" [attr.aria-rowindex]="line.row + 2">
                        @for (cell of line.cells; track cell.col) {
                          <ng-container *ngTemplateOutlet="cellTpl; context: { $implicit: cell }" />
                        }
                      </div>
                    }
                    @for (cell of pane.merged; track cell.id) {
                      <div role="row" class="contents" [attr.aria-rowindex]="cell.row + 2">
                        <ng-container *ngTemplateOutlet="cellTpl; context: { $implicit: cell }" />
                      </div>
                    }
                    @for (ref of refHighlights(); track $index) {
                      <div aria-hidden="true" class="pointer-events-none absolute z-[3] border-2 border-dashed" [style.border-color]="ref.color" [style.background-color]="ref.color + '14'" [style.left.px]="ref.left" [style.top.px]="ref.top" [style.width.px]="ref.width" [style.height.px]="ref.height"></div>
                    }
                    @if (copyRect(); as copy) {
                      <div aria-hidden="true" class="cyr-sheet-marquee pointer-events-none absolute z-[3]" [style.left.px]="copy.left - 1" [style.top.px]="copy.top - 1" [style.width.px]="copy.width + 1" [style.height.px]="copy.height + 1"></div>
                    }
                    @if (fillRect(); as fill) {
                      <div aria-hidden="true" class="pointer-events-none absolute z-[3] border border-dashed border-foreground/70" [style.left.px]="fill.left - 1" [style.top.px]="fill.top - 1" [style.width.px]="fill.width + 1" [style.height.px]="fill.height + 1"></div>
                    }
                    @if (selectionRect(); as sel) {
                      <div aria-hidden="true" class="pointer-events-none absolute z-[2] border border-primary bg-primary/10" [style.left.px]="sel.left - 1" [style.top.px]="sel.top - 1" [style.width.px]="sel.width + 1" [style.height.px]="sel.height + 1"></div>
                    }
                    <div aria-hidden="true" class="pointer-events-none absolute z-[2] border-2 border-primary" [style.left.px]="activeRect().left - 1" [style.top.px]="activeRect().top - 1" [style.width.px]="activeRect().width + 1" [style.height.px]="activeRect().height + 1"></div>
                    @if (!readonly() && !editing()) {
                      <div
                        aria-hidden="true"
                        data-fill-handle
                        class="absolute z-[4] flex size-5 cursor-crosshair touch-none items-center justify-center [@media(pointer:fine)]:size-3"
                        [style.left.px]="selectionBox().left + selectionBox().width - 10"
                        [style.top.px]="selectionBox().top + selectionBox().height - 10"
                        [title]="t().fillHandle"
                        (pointerdown)="startFill($event)"
                        (dblclick)="fillDownToData($event)"
                      >
                        <span class="size-2 border border-background bg-primary"></span>
                      </div>
                    }
                  </div>
                </div>
              }

              @for (strip of columnStrips(); track strip.key) {
                <div role="row" aria-rowindex="1" class="absolute overflow-hidden border-b border-border bg-muted" [style.left.px]="strip.left" [style.top.px]="0" [style.width.px]="strip.width" [style.height.px]="headerHeight">
                  <div class="absolute left-0 top-0" [style.transform]="'translateX(' + strip.tx + 'px)'">
                    @for (head of strip.items; track head.index) {
                      <div
                        role="columnheader"
                        [attr.aria-colindex]="head.index + 1"
                        [class]="headerClass(head.selected) + ' border-e justify-center'"
                        [style.left.px]="head.offset"
                        [style.width.px]="head.size"
                        [style.height.px]="headerHeight"
                      >
                        {{ head.label }}
                        @if (!readonly()) {
                          <span
                            aria-hidden="true"
                            data-resize="col"
                            [attr.data-index]="head.index"
                            class="absolute -end-1 top-0 z-[1] h-full w-2 cursor-col-resize touch-none hover:bg-primary/40"
                            [title]="resizeColumnLabel(head.label)"
                            (pointerdown)="startResize($event, 'col', head.index)"
                            (dblclick)="autofit($event, head.index)"
                          ></span>
                        }
                      </div>
                    }
                  </div>
                </div>
              }
              @for (strip of rowStrips(); track strip.key) {
                <div aria-hidden="true" class="absolute overflow-hidden border-e border-border bg-muted" [style.left.px]="0" [style.top.px]="strip.top" [style.width.px]="rowHeaderWidth()" [style.height.px]="strip.height">
                  <div class="absolute left-0 top-0" [style.transform]="'translateY(' + strip.ty + 'px)'">
                    @for (head of strip.items; track head.index) {
                      <div
                        [class]="headerClass(head.selected) + ' border-b justify-end pe-ui-2'"
                        [style.top.px]="head.offset"
                        [style.height.px]="head.size"
                        [style.width.px]="rowHeaderWidth()"
                      >
                        {{ head.label }}
                        @if (!readonly()) {
                          <span
                            data-resize="row"
                            class="absolute -bottom-1 left-0 z-[1] h-2 w-full cursor-row-resize touch-none hover:bg-primary/40"
                            (pointerdown)="startResize($event, 'row', head.index)"
                          ></span>
                        }
                      </div>
                    }
                  </div>
                </div>
              }
              <div
                aria-hidden="true"
                class="absolute left-0 top-0 z-[5] cursor-pointer border-b border-e border-border bg-muted hover:bg-accent"
                [style.width.px]="rowHeaderWidth()"
                [style.height.px]="headerHeight"
                [title]="texts().options.selectAll"
                (pointerdown)="$event.stopPropagation()"
                (click)="selectAll()"
              >
                <span class="absolute bottom-1 end-1 size-0 border-b-[7px] border-s-[7px] border-b-muted-foreground/60 border-s-transparent"></span>
              </div>
              @if (frozenWidth() > 0) {
                <div aria-hidden="true" class="pointer-events-none absolute top-0 z-[5] w-0.5 bg-border-strong bg-foreground/25" [style.left.px]="rowHeaderWidth() + frozenWidth() - 1" [style.height.px]="view().height"></div>
              }
              @if (frozenHeight() > 0) {
                <div aria-hidden="true" class="pointer-events-none absolute left-0 z-[5] h-0.5 bg-foreground/25" [style.top.px]="headerHeight + frozenHeight() - 1" [style.width.px]="view().width"></div>
              }

            </div>
          </div>
        </div>
        <!-- The editor sits next to the grid, not inside it: a grid may only hold rows. -->
        <textarea
          #editor
          rows="1"
          dir="auto"
          spellcheck="false"
          autocomplete="off"
          [attr.tabindex]="-1"
          [attr.aria-hidden]="editing()?.source === 'cell' ? null : 'true'"
          [attr.aria-label]="editorLabel()"
          [attr.aria-autocomplete]="'list'"
          [attr.aria-controls]="suggestions().length ? suggestionsId : null"
          [attr.aria-expanded]="suggestions().length > 0"
          [attr.aria-activedescendant]="suggestions().length ? suggestionsId + '-' + suggestionIndex() : null"
          role="combobox"
          [class]="editorClass()"
          [style.left.px]="editorRect().left"
          [style.top.px]="editorRect().top"
          [style.width.px]="editorRect().width"
          [style.height.px]="editorRect().height"
          [style.font-weight]="activeStyle().bold ? 600 : null"
          [style.font-style]="activeStyle().italic ? 'italic' : null"
          [style.text-align]="editing() ? activeStyle().align ?? 'left' : null"
          [value]="editing()?.source === 'cell' ? editing()!.text : ''"
          (input)="onEditorInput($event)"
          (keydown)="onEditorKeydown($event)"
          (click)="updateCaret($event)"
          (keyup)="updateCaret($event)"
          (paste)="onEditorPaste($event)"
          (pointerdown)="$event.stopPropagation()"
        ></textarea>
        @if (suggestions().length) {
          <ul
            [id]="suggestionsId"
            role="listbox"
            [attr.aria-label]="t().functions"
            class="absolute z-[6] max-h-56 w-56 overflow-y-auto rounded-md border border-border bg-popover p-1 text-ui-sm text-popover-foreground shadow-md"
            [style.left.px]="editorRect().left"
            [style.top.px]="suggestionsTop()"
            (pointerdown)="$event.preventDefault(); $event.stopPropagation()"
          >
            @for (name of suggestions(); track name; let i = $index) {
              <li
                role="option"
                [id]="suggestionsId + '-' + i"
                [attr.aria-selected]="i === suggestionIndex()"
                class="cursor-pointer rounded-sm px-ui-2 py-1 font-mono text-ui-xs aria-selected:bg-accent aria-selected:text-accent-foreground"
                (click)="acceptSuggestion(name)"
              >
                {{ name }}
              </li>
            }
          </ul>
        }
      </div>

      @if (showSheetTabs()) {
        <div class="flex h-10 shrink-0 items-center gap-ui-1 border-t border-border bg-muted/40 ps-ui-1 text-ui-sm">
          @if (!readonly()) {
            <button type="button" [class]="toolClass" [attr.aria-label]="t().addSheet" [title]="t().addSheet" (click)="addSheet()">
              <ng-container *ngTemplateOutlet="svg; context: { icon: 'plus' }" />
            </button>
          }
          <div role="tablist" [attr.aria-label]="t().sheets" #tabList class="flex min-w-0 flex-1 items-stretch gap-0.5 self-stretch overflow-x-auto" style="scrollbar-width: none" (keydown)="onTabsKeydown($event)">
            @for (item of sheetList(); track item.id; let i = $index) {
              @if (renaming() === item.id) {
                <input
                  #renameInput
                  type="text"
                  class="my-1 w-32 rounded-md border border-ring bg-background px-ui-2 text-ui-sm outline-none"
                  [attr.aria-label]="t().renameSheet"
                  [value]="item.name"
                  (keydown)="onRenameKeydown($event, item.id)"
                  (blur)="finishRename($event, item.id)"
                />
              } @else {
                <div
                  [class]="tabClass(item.id === sheet().id)"
                >
                  <button
                    type="button"
                    role="tab"
                    [attr.aria-selected]="item.id === sheet().id"
                    [attr.aria-controls]="gridId"
                    [tabindex]="item.id === sheet().id ? 0 : -1"
                    [attr.data-sheet]="item.id"
                    [class]="canDeleteSheet() ? 'h-full max-w-48 truncate ps-ui-3 pe-1 outline-none' : 'h-full max-w-48 truncate px-ui-3 outline-none'"
                    (click)="switchSheet(item.id)"
                    (dblclick)="startRename(item.id)"
                    (contextmenu)="openSheetMenu($event, item.id)"
                  >
                    {{ item.name }}
                  </button>
                  @if (canDeleteSheet()) {
                    <!-- Pointer shortcut; the keyboard deletes with Delete on the tab or from the menu. -->
                    <span
                      aria-hidden="true"
                      [title]="deleteSheetLabel(item.name)"
                      class="me-1 inline-flex size-5 cursor-pointer items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground group-hover:opacity-100 group-[.is-active]:opacity-100 [@media(pointer:coarse)]:opacity-100"
                      (click)="deleteSheet(item.id)"
                    >
                      <ng-container *ngTemplateOutlet="svg; context: { icon: 'close', cls: 'size-3.5' }" />
                    </span>
                  }
                </div>
              }
            }
          </div>
          @if (!readonly()) {
            <button
              type="button"
              class="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              [attr.aria-label]="sheetOptionsLabel(sheet().name)"
              [title]="sheetOptionsLabel(sheet().name)"
              (click)="sheetMenu.toggle($event)"
            >
              <ng-container *ngTemplateOutlet="svg; context: { icon: 'chevronDown', cls: 'size-4' }" />
            </button>
          }
          @if (summary(); as sum) {
            <div [attr.aria-label]="t().summary" role="status" class="hidden shrink-0 items-center gap-ui-3 px-ui-3 text-ui-xs text-muted-foreground sm:flex">
              @if (sum.count > 1 && sum.numbers > 0) {
                <span>{{ t().sum }}: <span class="font-medium text-foreground tabular-nums">{{ sum.sum }}</span></span>
                <span>{{ t().average }}: <span class="font-medium text-foreground tabular-nums">{{ sum.average }}</span></span>
              }
              <span>{{ t().count }}: <span class="font-medium text-foreground tabular-nums">{{ sum.count }}</span></span>
            </div>
          }
        </div>
      }

      <p [id]="descriptionId" class="sr-only">{{ t().description }}</p>
      <div class="sr-only" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
      @if (problem(); as message) {
        <div role="alert" class="pointer-events-none absolute z-[7] max-w-72 rounded-md border border-destructive/40 bg-popover px-ui-3 py-ui-2 text-ui-sm text-destructive shadow-md" [style.left.px]="problemPos().left" [style.top.px]="problemPos().top">
          {{ message }}
        </div>
      }
    </div>

    <cyr-menu #formatMenu popup [items]="formatItems()" [ariaLabel]="t().numberFormat" />
    <cyr-menu #bordersMenu popup [items]="borderItems()" [ariaLabel]="t().borders" />
    <cyr-menu #freezeMenu popup [items]="freezeItems()" [ariaLabel]="t().freeze" />
    <cyr-menu #fileMenu popup [items]="fileItems()" [ariaLabel]="t().file" />
    <cyr-menu #sheetMenu popup [items]="sheetItems()" [ariaLabel]="sheetOptionsLabel(sheet().name)" />
    <cyr-menu #cellMenu popup [items]="contextItems()" [ariaLabel]="t().cellMenu" />
    <cyr-menu #listMenu popup [items]="listItems()" [ariaLabel]="t().dataValidation" />

    <cyr-popover #colorPopover [ariaLabel]="colorTarget() === 'color' ? t().textColor : t().fillColor">
      <ng-template #content let-close="closeCallback">
        <div class="grid grid-cols-6 gap-1.5 p-0.5" role="group" [attr.aria-label]="colorTarget() === 'color' ? t().textColor : t().fillColor">
          @for (swatch of swatches; track swatch) {
            <button
              type="button"
              class="size-6 rounded-md border border-border outline-none ring-offset-1 ring-offset-popover hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring"
              [style.background-color]="swatch"
              [attr.aria-label]="swatch"
              [title]="swatch"
              (click)="applyColor(swatch); close()"
            ></button>
          }
        </div>
        <cyr-button class="mt-ui-2 block" variant="ghost" size="sm" [label]="t().resetColor" (pressed)="applyColor(null); close()" />
      </ng-template>
    </cyr-popover>

    <cyr-popover #filterPopover [ariaLabel]="filterLabel()" (onHide)="filterColumn.set(null)">
      <ng-template #content let-close="closeCallback">
        <div class="flex w-64 flex-col gap-ui-2">
          @if (!readonly()) {
            <div class="flex flex-col">
              <button type="button" class="flex items-center gap-ui-2 rounded-md px-ui-2 py-1.5 text-start text-ui-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring" (click)="sortFilterColumn(true); close()">
                <ng-container *ngTemplateOutlet="svg; context: { icon: 'sortAsc' }" />
                {{ t().sortAscending }}
              </button>
              <button type="button" class="flex items-center gap-ui-2 rounded-md px-ui-2 py-1.5 text-start text-ui-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring" (click)="sortFilterColumn(false); close()">
                <ng-container *ngTemplateOutlet="svg; context: { icon: 'sortDesc' }" />
                {{ t().sortDescending }}
              </button>
            </div>
            <div class="h-px bg-border"></div>
          }
          <cyr-input-text size="sm" fluid [debounce]="0" [placeholder]="t().search" [ariaLabel]="t().search" [value]="filterSearch()" (valueChange)="filterSearch.set($event)" />
          <div class="flex max-h-56 flex-col gap-1 overflow-y-auto pe-1">
            <cyr-checkbox [label]="t().selectAllValues" [value]="allFilterValuesChecked()" [indeterminate]="someFilterValuesChecked()" (valueChange)="toggleAllFilterValues($any($event))" />
            @for (entry of visibleFilterValues(); track entry.value) {
              <cyr-checkbox [label]="entry.label" [value]="entry.checked" (valueChange)="toggleFilterValue(entry.value, $any($event))" />
            }
          </div>
          <div class="flex justify-end gap-ui-2">
            <cyr-button variant="ghost" size="sm" [label]="texts().common.cancel" (pressed)="close()" />
            <cyr-button size="sm" [label]="t().apply" (pressed)="applyFilter(); close()" />
          </div>
        </div>
      </ng-template>
    </cyr-popover>

    <ng-template #cellTpl let-cell>
      <div
        role="gridcell"
        [id]="cell.id"
        [attr.aria-colindex]="cell.col + 1"
        [attr.aria-selected]="cell.selected"
        [attr.aria-readonly]="cell.readonly || null"
        [attr.aria-invalid]="cell.error || null"
        [attr.aria-label]="cell.row === activeCell().row && cell.col === activeCell().col ? activeLabel() : null"
        class="absolute box-border overflow-hidden border-b border-e border-border/70 px-1.5 leading-[1.35]"
        [class.z-[1]]="cell.spill > 0"
        [class.!overflow-visible]="cell.spill > 0"
        [style.left.px]="cell.left"
        [style.top.px]="cell.top"
        [style.width.px]="cell.width"
        [style.height.px]="cell.height"
        [style.color]="cell.color"
        [style.background-color]="cell.background"
        [style.text-align]="cell.align"
        [style]="cell.style"
      >
        <span
          class="block"
          [style.width.px]="cell.spill > 0 ? cell.spill : null"
          [style.background-color]="cell.spill > 0 ? (cell.background ?? 'var(--color-background)') : null"
          [style]="cell.textStyle"
        >{{ cell.text }}</span>
        @if (cell.filter) {
          <button
            type="button"
            tabindex="-1"
            data-filter-button
            [class]="filterButtonClass(cell.filtered)"
            [attr.aria-label]="filterColumnLabel(cell.col)"
            [title]="filterColumnLabel(cell.col)"
            (pointerdown)="$event.stopPropagation()"
            (click)="openFilter($event, cell.col)"
          >
            <ng-container *ngTemplateOutlet="svg; context: { icon: cell.filtered ? 'filter' : 'chevronDown', cls: 'size-3' }" />
          </button>
        }
        @if (cell.row === activeCell().row && cell.col === activeCell().col && activeList() && !readonly() && !cell.readonly) {
          <button
            type="button"
            tabindex="-1"
            class="absolute end-0.5 top-1/2 z-[1] inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-sm bg-background text-muted-foreground shadow-sm hover:text-foreground"
            [attr.aria-label]="t().dataValidation"
            (pointerdown)="$event.stopPropagation()"
            (click)="openList()"
          >
            <ng-container *ngTemplateOutlet="svg; context: { icon: 'chevronDown', cls: 'size-3.5' }" />
          </button>
        }
      </div>
    </ng-template>

    <ng-template #tool let-icon="icon" let-label="label" let-action="action" let-pressed="pressed" let-disabled="disabled" let-keys="keys">
      <button
        type="button"
        data-tool
        tabindex="-1"
        [class]="toolClass"
        [attr.aria-label]="label"
        [attr.title]="label"
        [attr.aria-pressed]="pressed === undefined ? null : pressed"
        [attr.aria-keyshortcuts]="keys ?? null"
        [disabled]="disabled ?? false"
        (mousedown)="$event.preventDefault()"
        (click)="runTool(action)"
      >
        <ng-container *ngTemplateOutlet="svg; context: { icon: icon }" />
      </button>
    </ng-template>

    <ng-template #svg let-icon="icon" let-cls="cls">
      <svg [class]="cls ?? 'size-4'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        @for (d of iconPaths(icon); track $index) {
          <path [attr.d]="d" />
        }
      </svg>
    </ng-template>
  `,
  styles: `
    .cyr-sheet-marquee {
      background:
        linear-gradient(90deg, var(--color-primary) 50%, transparent 0) repeat-x top / 8px 2px,
        linear-gradient(90deg, var(--color-primary) 50%, transparent 0) repeat-x bottom / 8px 2px,
        linear-gradient(0deg, var(--color-primary) 50%, transparent 0) repeat-y left / 2px 8px,
        linear-gradient(0deg, var(--color-primary) 50%, transparent 0) repeat-y right / 2px 8px;
      animation: cyr-sheet-march 0.6s linear infinite;
    }
    @keyframes cyr-sheet-march {
      to {
        background-position:
          8px 0,
          -8px 100%,
          0 -8px,
          100% 8px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .cyr-sheet-marquee {
        animation: none;
      }
    }
  `,
})
export class CyrSpreadsheetComponent implements OnDestroy {
  /** The workbook. Replacing it reloads the component; edits do not write back into it (read them with `dataChange` or `getData()`). */
  readonly data = input<CyrSpreadsheetData | null>(null);
  /** Shows the content without letting it change. Selecting, copying, filtering the view and downloading still work. */
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly showToolbar = input(true, { transform: booleanAttribute });
  readonly showFormulaBar = input(true, { transform: booleanAttribute });
  readonly showSheetTabs = input(true, { transform: booleanAttribute });
  /** Any CSS height. */
  readonly height = input('32rem');
  /** ISO 4217 code for the currency format. */
  readonly currency = input('USD');
  /** Name of downloaded files, without the extension. */
  readonly fileName = input('spreadsheet');
  readonly defaultColumnWidth = input(100, { transform: numberAttribute });
  readonly defaultRowHeight = input(28, { transform: numberAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Extra classes for the frame. */
  readonly class = input('');

  /** Cells changed by the user, an undo or a redo; one event per step. */
  readonly cellsChange = output<CyrSpreadsheetCellsChangeEvent>();
  /** The whole workbook after a change, a moment after the last edit. */
  readonly dataChange = output<CyrSpreadsheetData>();
  readonly selectionChange = output<CyrSpreadsheetSelection>();

  protected readonly texts = inject(CyrI18n).texts;
  private readonly i18n = inject(CyrI18n);
  protected readonly t = computed(() => this.texts().spreadsheet);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly editorRef = viewChild.required<ElementRef<HTMLTextAreaElement>>('editor');
  private readonly formulaInput = viewChild<ElementRef<HTMLInputElement>>('formulaInput');
  private readonly toolbarEl = viewChild<ElementRef<HTMLElement>>('toolbarEl');
  private readonly cellMenu = viewChild.required<CyrMenuComponent>('cellMenu');
  private readonly sheetMenu = viewChild.required<CyrMenuComponent>('sheetMenu');
  private readonly tabList = viewChild<ElementRef<HTMLElement>>('tabList');
  private readonly listMenu = viewChild.required<CyrMenuComponent>('listMenu');
  private readonly colorPopover = viewChild.required<CyrPopoverComponent>('colorPopover');
  private readonly filterPopover = viewChild.required<CyrPopoverComponent>('filterPopover');
  private readonly renameInput = viewChild<ElementRef<HTMLInputElement>>('renameInput');

  protected readonly gridId = `cyr-spreadsheet-${++sequence}`;
  protected readonly descriptionId = `${this.gridId}-description`;
  protected readonly suggestionsId = `${this.gridId}-functions`;
  protected readonly headerHeight = HEADER_HEIGHT;
  protected readonly toolClass = TOOL;
  protected readonly formatButtonClass = cn(TOOL, 'w-auto gap-1 px-ui-2 text-ui-xs font-medium tabular-nums');
  protected readonly swatches = SWATCHES;

  private workbook = new CyrWorkbook(null);
  /** Bumped on every change of the workbook, so views that read it update. */
  private readonly version = signal(0);
  private loadedData: CyrSpreadsheetData | null | undefined = undefined;

  private readonly selection = signal<Selection>({
    active: { row: 0, col: 0 },
    anchor: { row: 0, col: 0 },
    extent: { row: 0, col: 0 },
    range: { top: 0, left: 0, bottom: 0, right: 0 },
  });
  private readonly sheetStates = new Map<string, { selection: Selection; top: number; left: number }>();
  private readonly scroll = signal({ top: 0, left: 0 });
  protected readonly view = signal({ width: 0, height: 0 });
  protected readonly editing = signal<Editing | null>(null);
  private readonly caret = signal(0);
  protected readonly suggestionIndex = signal(0);
  private readonly suggestionsDismissed = signal(false);
  private readonly clipboard = signal<Copied | null>(null);
  private readonly fillTarget = signal<CyrCellRange | null>(null);
  protected readonly announcement = signal('');
  protected readonly problem = signal<string | null>(null);
  protected readonly renaming = signal<string | null>(null);
  protected readonly colorTarget = signal<'color' | 'background'>('color');
  protected readonly filterColumn = signal<number | null>(null);
  protected readonly filterSearch = signal('');
  private readonly filterChecked = signal<Set<string>>(new Set());
  /** The entries of the filter list, by what they show, with the values behind each one. */
  private readonly filterValues = signal<{ label: string; keys: Set<string> }[]>([]);

  private drag: { kind: 'select' | 'fill' | 'point' | 'touch'; pointerId: number; x: number; y: number; start?: number; moved?: boolean } | null = null;
  private resizing: { axis: 'row' | 'col'; index: number; start: number; size: number; pointerId: number; element: HTMLElement } | null = null;
  private pointRef: { start: number; end: number; anchor: Pos } | null = null;
  private clipboardPending: 'c' | 'x' | 'v' | null = null;
  private dataTimer: ReturnType<typeof setTimeout> | undefined;
  private problemTimer: ReturnType<typeof setTimeout> | undefined;
  private canvas: CanvasRenderingContext2D | null = null;
  private fontFamily = 'sans-serif';
  private readonly measureCache = new Map<string, number>();

  constructor() {
    effect(() => {
      const data = this.data();
      if (data === this.loadedData) return;
      untracked(() => this.load(data));
    });
    effect(() => {
      // An edit that was open when the sheet was locked is left without saving it.
      if (this.readonly()) untracked(() => this.editing() && this.cancelEdit(this.document.activeElement === this.editorRef().nativeElement));
    });
    afterNextRender(() => {
      const scroller = this.scroller().nativeElement;
      this.fontFamily = getComputedStyle(scroller).fontFamily || 'sans-serif';
      this.view.set({ width: scroller.clientWidth, height: scroller.clientHeight });
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => this.view.set({ width: scroller.clientWidth, height: scroller.clientHeight }));
        observer.observe(scroller);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });
    this.destroyRef.onDestroy(() => clearTimeout(this.problemTimer));
  }

  /** The outputs still work here, and not in a callback of `DestroyRef`: the last edit is reported before leaving. */
  ngOnDestroy(): void {
    this.reportData();
  }

  // ------------------------------------------------------------ public API

  /** The workbook as plain data, with the computed value of every formula. */
  getData(): CyrSpreadsheetData {
    return this.workbook.toData();
  }

  /** Sets a cell as if the user typed `value`. Formulas start with `=`. */
  setCell(address: string, value: CyrSpreadsheetValue, sheetId?: string): void {
    const cell = parseAddress(address);
    const sheet = sheetId ? this.workbook.sheetById(sheetId) : this.workbook.active;
    if (!cell || !sheet) return;
    const pos = this.topLeft(sheet, cell);
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) this.workbook.setValue(sheet, pos.row, pos.col, value, this.format());
    else this.workbook.setFromInput(sheet, pos.row, pos.col, value === null ? '' : String(value), this.format());
    this.changed();
  }

  /** Selects a cell or a range, such as `B4` or `A1:C10`, and scrolls to it. */
  select(ref: string): void {
    const range = parseRange(ref);
    if (!range || !this.confirmEdit()) return;
    this.setSelection({ row: range.top, col: range.left }, { row: range.bottom, col: range.right });
    this.scrollTo({ row: range.top, col: range.left });
  }

  focus(): void {
    this.scroller().nativeElement.focus();
  }

  undo(): void {
    // What is being typed is the last step: it is the one undone, and redo brings it back.
    if (!this.confirmEdit()) {
      this.cancelEdit();
      return;
    }
    if (this.workbook.undo()) {
      this.restoreAfterHistory();
      this.announce(this.t().undone);
    }
  }

  redo(): void {
    if (!this.confirmEdit()) return;
    if (this.workbook.redo()) {
      this.restoreAfterHistory();
      this.announce(this.t().redone);
    }
  }

  /**
   * The sheet on show as CSV text. A text that another spreadsheet would run as a formula is written
   * with an apostrophe before it, unless `escapeFormulas` is false. Throws when the sheet has more cells than
   * a text can hold.
   */
  toCsv(options: CyrSpreadsheetCsvOptions = {}): string {
    return this.workbook.toDelimited(this.workbook.active, null, ',', this.format(), {
      escapeFormulas: options.escapeFormulas ?? true,
    });
  }

  exportCsv(options: CyrSpreadsheetCsvOptions = {}): void {
    this.download(new Blob(['﻿' + this.toCsv(options)], { type: 'text/csv;charset=utf-8' }), `${this.fileName()}.csv`);
  }

  exportXlsx(): void {
    const bytes = workbookToXlsx(this.workbook, this.currencySymbol());
    this.download(
      new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${this.fileName()}.xlsx`,
    );
  }

  /** Replaces the sheet on show with CSV text; can be undone. */
  importCsv(text: string): void {
    this.closeEdit();
    const delimiter = this.guessDelimiter(text);
    this.workbook.importDelimited(this.workbook.active, text, delimiter, this.format());
    this.setSelection({ row: 0, col: 0 });
    this.changed();
  }

  /**
   * Replaces the workbook with an .xlsx file: values, formulas, formats, styles, widths, merged cells,
   * frozen panes and filters. The change can be undone. Rejects when the file cannot be read.
   */
  async importXlsx(file: ArrayBuffer | Blob): Promise<void> {
    const data = await xlsxToData(file instanceof Blob ? await file.arrayBuffer() : file);
    this.closeEdit();
    this.clipboard.set(null);
    this.sheetStates.clear();
    this.workbook.replaceAll(data);
    this.changed();
    this.setSelection({ row: 0, col: 0 });
    afterNextRender(() => this.applyScroll(0, 0), { injector: this.injector });
  }

  // ------------------------------------------------------------ derived state

  /** The sheet on show. It changes in place, so every change of the workbook counts as a new value. */
  protected readonly sheet = computed(
    () => {
      this.version();
      return this.workbook.active;
    },
    { equal: () => false },
  );

  protected readonly sheetList = computed(() => {
    this.version();
    return this.workbook.sheets.map((sheet) => ({ id: sheet.id, name: sheet.name }));
  });

  protected readonly canUndo = computed(() => {
    this.version();
    return this.workbook.canUndo();
  });

  protected readonly canRedo = computed(() => {
    this.version();
    return this.workbook.canRedo();
  });

  private readonly format = computed<WbFormat>(() => ({ locale: this.i18n.locale(), currency: this.currency() }));

  private readonly rowAxis = computed(() => {
    const sheet = this.sheet();
    return new CyrSheetAxis(sheet.rowCount, this.defaultRowHeight(), sheet.rowHeights, sheet.hiddenRows);
  });

  private readonly colAxis = computed(() => {
    const sheet = this.sheet();
    return new CyrSheetAxis(sheet.colCount, this.defaultColumnWidth(), sheet.colWidths, null);
  });

  /** Frozen columns, unless they would take more than half the view, as on a phone; then they scroll. */
  protected readonly frozenCols = computed(() => {
    const sheet = this.sheet();
    const width = this.view().width;
    return width && this.colAxis().offset(sheet.frozenCols) > (width - 48) * 0.5 ? 0 : sheet.frozenCols;
  });

  protected readonly frozenRows = computed(() => {
    const sheet = this.sheet();
    const height = this.view().height;
    return height && this.rowAxis().offset(sheet.frozenRows) > (height - HEADER_HEIGHT) * 0.5 ? 0 : sheet.frozenRows;
  });

  protected readonly rowHeaderWidth = computed(() => Math.max(40, String(this.sheet().rowCount).length * 8 + 18));
  protected readonly frozenWidth = computed(() => this.colAxis().offset(this.frozenCols()));
  protected readonly frozenHeight = computed(() => this.rowAxis().offset(this.frozenRows()));
  protected readonly totalWidth = computed(() => this.rowHeaderWidth() + this.colAxis().total);
  protected readonly totalHeight = computed(() => HEADER_HEIGHT + this.rowAxis().total);

  /** Rows and columns in view in the scrolling part, in blocks of 8 so scrolling does not rebuild on every pixel. */
  private readonly window = computed(
    () => {
      const sheet = this.sheet();
      const rows = this.rowAxis();
      const cols = this.colAxis();
      const { top, left } = this.scroll();
      const { width, height } = this.view();
      const mainHeight = Math.max(0, height - HEADER_HEIGHT - this.frozenHeight());
      const mainWidth = Math.max(0, width - this.rowHeaderWidth() - this.frozenWidth());
      const firstRow = rows.indexAt(this.frozenHeight() + top);
      const lastRow = rows.indexAt(this.frozenHeight() + top + mainHeight);
      const firstCol = cols.indexAt(this.frozenWidth() + left);
      const lastCol = cols.indexAt(this.frozenWidth() + left + mainWidth);
      return {
        rowStart: Math.max(this.frozenRows(), Math.floor(firstRow / 8) * 8),
        rowEnd: Math.min(sheet.rowCount - 1, Math.ceil((lastRow + 1) / 8) * 8 + 7),
        colStart: Math.max(this.frozenCols(), Math.floor(firstCol / 4) * 4),
        colEnd: Math.min(sheet.colCount - 1, Math.ceil((lastCol + 1) / 4) * 4 + 3),
      };
    },
    { equal: (a, b) => a.rowStart === b.rowStart && a.rowEnd === b.rowEnd && a.colStart === b.colStart && a.colEnd === b.colEnd },
  );

  protected readonly activeCell = computed(() => this.selection().active);

  private readonly selectionRange = computed(() => this.selection().range);

  /** The visible cells of each pane, without their positions on screen (those change on every scroll). */
  private readonly paneContent = computed(() => {
    const sheet = this.sheet();
    const win = this.window();
    const frozenRows: [number, number] = [0, this.frozenRows() - 1];
    const frozenCols: [number, number] = [0, this.frozenCols() - 1];
    const scrollRows: [number, number] = [win.rowStart, win.rowEnd];
    const scrollCols: [number, number] = [win.colStart, win.colEnd];
    return {
      corner: this.buildCells(frozenRows, frozenCols),
      top: this.buildCells(frozenRows, scrollCols),
      left: this.buildCells(scrollRows, frozenCols),
      main: this.buildCells(scrollRows, scrollCols),
    };
  });

  protected readonly panes = computed<PaneView[]>(() => {
    const { top, left } = this.scroll();
    const { width, height } = this.view();
    const rhw = this.rowHeaderWidth();
    const fw = this.frozenWidth();
    const fh = this.frozenHeight();
    const content = this.paneContent();
    const panes: PaneView[] = [];
    const add = (id: PaneId, x: number, y: number, w: number, h: number, tx: number, ty: number) => {
      if (w <= 0 || h <= 0) return;
      panes.push({ id, left: x, top: y, width: w, height: h, tx, ty, ...content[id] });
    };
    add('main', rhw + fw, HEADER_HEIGHT + fh, width - rhw - fw, height - HEADER_HEIGHT - fh, -(fw + left), -(fh + top));
    add('top', rhw + fw, HEADER_HEIGHT, width - rhw - fw, fh, -(fw + left), 0);
    add('left', rhw, HEADER_HEIGHT + fh, fw, height - HEADER_HEIGHT - fh, 0, -(fh + top));
    add('corner', rhw, HEADER_HEIGHT, fw, fh, 0, 0);
    return panes;
  });

  protected readonly columnStrips = computed<StripView[]>(() => {
    const sheet = this.sheet();
    const win = this.window();
    const cols = this.colAxis();
    const range = this.selectionRange();
    const { left } = this.scroll();
    const { width } = this.view();
    const rhw = this.rowHeaderWidth();
    const fw = this.frozenWidth();
    const items = (start: number, end: number): HeaderView[] => {
      const list: HeaderView[] = [];
      for (let col = start; col <= end; col++) {
        list.push({ index: col, offset: cols.offset(col), size: cols.size(col), label: columnName(col), selected: col >= range.left && col <= range.right });
      }
      return list;
    };
    const strips: StripView[] = [{ key: 'scroll', left: rhw + fw, top: 0, width: width - rhw - fw, height: HEADER_HEIGHT, tx: -(fw + left), ty: 0, items: items(win.colStart, win.colEnd) }];
    if (this.frozenCols() > 0) strips.push({ key: 'frozen', left: rhw, top: 0, width: fw, height: HEADER_HEIGHT, tx: 0, ty: 0, items: items(0, this.frozenCols() - 1) });
    return strips;
  });

  protected readonly rowStrips = computed<StripView[]>(() => {
    const sheet = this.sheet();
    const win = this.window();
    const rows = this.rowAxis();
    const range = this.selectionRange();
    const { top } = this.scroll();
    const { height } = this.view();
    const fh = this.frozenHeight();
    const items = (start: number, end: number): HeaderView[] => {
      const list: HeaderView[] = [];
      for (let row = start; row <= end; row++) {
        const size = rows.size(row);
        if (size === 0) continue;
        list.push({ index: row, offset: rows.offset(row), size, label: String(row + 1), selected: row >= range.top && row <= range.bottom });
      }
      return list;
    };
    const strips: StripView[] = [{ key: 'scroll', left: 0, top: HEADER_HEIGHT + fh, width: 0, height: height - HEADER_HEIGHT - fh, tx: 0, ty: -(fh + top), items: items(win.rowStart, win.rowEnd) }];
    if (this.frozenRows() > 0) strips.push({ key: 'frozen', left: 0, top: HEADER_HEIGHT, width: 0, height: fh, tx: 0, ty: 0, items: items(0, this.frozenRows() - 1) });
    return strips;
  });

  /** A range in the content coordinates of the panes. */
  private rangeRect(range: CyrCellRange): Rect {
    const rows = this.rowAxis();
    const cols = this.colAxis();
    const left = cols.offset(range.left);
    const top = rows.offset(range.top);
    return { left, top, width: cols.offset(range.right + 1) - left, height: rows.offset(range.bottom + 1) - top };
  }

  protected readonly activeRect = computed(() => {
    const { row, col } = this.activeCell();
    const merge = this.workbook.mergeAt(this.sheet(), row, col);
    return this.rangeRect(merge ?? { top: row, left: col, bottom: row, right: col });
  });

  protected readonly selectionBox = computed(() => this.rangeRect(this.selectionRange()));

  protected readonly selectionRect = computed(() => {
    return this.isSingle(this.selectionRange()) ? null : this.selectionBox();
  });

  protected readonly copyRect = computed(() => {
    const copy = this.clipboard();
    return copy && copy.sheet === this.sheet().id ? this.rangeRect(this.normalizeToMerges(copy.range)) : null;
  });

  protected readonly fillRect = computed(() => {
    const target = this.fillTarget();
    return target ? this.rangeRect(target) : null;
  });

  /** References of the formula being edited, outlined in the grid in their colors. */
  protected readonly refHighlights = computed(() => {
    const edit = this.editing();
    if (!edit || !edit.text.startsWith('=')) return [];
    const sheet = this.sheet();
    // Whole columns and rows are outlined as far as the sheet goes.
    const inSheet = (ref: CyrCellRange) => ({ ...ref, bottom: Math.max(ref.top, Math.min(ref.bottom, sheet.rowCount - 1)), right: Math.max(ref.left, Math.min(ref.right, sheet.colCount - 1)) });
    return formulaRefsLoose(edit.text)
      .filter((ref) => ref.sheet === undefined || ref.sheet.toLowerCase() === sheet.name.toLowerCase())
      .slice(0, 24)
      .map((ref, i) => ({ color: REF_COLORS[i % REF_COLORS.length], ...this.rangeRect(inSheet(ref)) }));
  });

  /** Position on screen of a range's rectangle, taking the frozen panes and the scroll into account. */
  private viewRect(range: CyrCellRange): Rect {
    const sheet = this.sheet();
    const rect = this.rangeRect(range);
    const { top, left } = this.scroll();
    const x = range.left < this.frozenCols() ? rect.left : rect.left - left;
    const y = range.top < this.frozenRows() ? rect.top : rect.top - top;
    return { left: this.rowHeaderWidth() + x, top: HEADER_HEIGHT + y, width: rect.width, height: rect.height };
  }

  protected readonly editorRect = computed(() => {
    const { row, col } = this.activeCell();
    const edit = this.editing();
    const merge = this.workbook.mergeAt(this.sheet(), row, col);
    const rect = this.viewRect(merge ?? { top: row, left: col, bottom: row, right: col });
    if (!edit || edit.source !== 'cell') return rect;
    const lines = edit.text.split('\n');
    const widest = Math.max(...lines.map((line) => this.measure(line, !!this.activeStyle().bold)));
    const maxWidth = Math.max(rect.width, this.view().width - rect.left - 4);
    return {
      left: rect.left,
      top: rect.top,
      width: Math.min(maxWidth, Math.max(rect.width, widest + 20)),
      height: Math.max(rect.height, lines.length * 18 + 9),
    };
  });

  protected readonly editorClass = computed(() =>
    cn(
      'absolute z-[6] m-0 box-border resize-none overflow-hidden whitespace-pre border-2 border-primary bg-background px-1.5 py-[3px] text-[13px] leading-[18px] text-foreground outline-none shadow-md',
      this.editing()?.source !== 'cell' && 'pointer-events-none opacity-0',
    ),
  );

  protected readonly suggestionsTop = computed(() => {
    const rect = this.editorRect();
    return rect.top + rect.height + 2 + 224 > this.view().height ? Math.max(0, rect.top - 226) : rect.top + rect.height + 2;
  });

  protected readonly suggestions = computed(() => {
    const edit = this.editing();
    if (!edit || !edit.text.startsWith('=') || this.suggestionsDismissed()) return [];
    const before = edit.text.slice(0, this.caret());
    const match = FUNCTION_TOKEN.exec(before);
    if (!match) return [];
    const prefix = match[1].toUpperCase();
    const after = edit.text.slice(this.caret());
    if (/^\s*\(/.test(after)) return [];
    return CYR_SPREADSHEET_FUNCTIONS.filter((name) => name.startsWith(prefix) && name !== prefix)
      .sort((a, b) => a.length - b.length || a.localeCompare(b))
      .slice(0, 8);
  });

  protected readonly activeStyle = computed<CyrSpreadsheetCellStyle>(() => {
    this.version();
    const { row, col } = this.activeCell();
    return this.workbook.cell(this.sheet(), row, col)?.style ?? {};
  });

  /** The colors of the active cell, for the toolbar. */
  protected readonly activeColors = computed(() => ({ color: cssColor(this.activeStyle().color), background: cssColor(this.activeStyle().background) }));

  protected readonly activeReadonly = computed(() => {
    this.version();
    const { row, col } = this.activeCell();
    return !!this.workbook.cell(this.sheet(), row, col)?.readonly;
  });

  protected readonly activeList = computed(() => {
    this.version();
    const { row, col } = this.activeCell();
    const rule = this.workbook.cell(this.sheet(), row, col)?.validation;
    return rule?.type === 'list' ? rule.options : null;
  });

  protected readonly activeMerged = computed(() => {
    this.version();
    const range = this.selectionRange();
    return this.sheet().merges.some((merge) => rangesIntersect(merge, range));
  });

  protected readonly selectionLabel = computed(() => {
    const sel = this.selection();
    const range = sel.range;
    const merge = this.workbook.mergeAt(this.sheet(), range.top, range.left);
    if (merge && rangeRef(merge) === rangeRef(range)) return cellAddress(merge.top, merge.left);
    return rangeRef(range);
  });

  protected readonly barText = computed(() => {
    const edit = this.editing();
    if (edit) return edit.text;
    this.version();
    const { row, col } = this.activeCell();
    return this.workbook.editText(this.sheet(), row, col, this.format());
  });

  protected readonly activeLabel = computed(() => {
    this.version();
    const { row, col } = this.activeCell();
    const sheet = this.sheet();
    const address = cellAddress(row, col);
    const text = this.workbook.display(sheet, row, col, this.format());
    const formula = this.workbook.cell(sheet, row, col)?.formula;
    return [address, text, formula ? cyrFormat(this.t().formulaOf, formula) : ''].filter(Boolean).join(', ');
  });

  protected readonly activeDescendant = computed(() => {
    // Before the view is measured (server rendering, hidden tabs) no cell is drawn to point at.
    if (!this.view().width) return null;
    const { row, col } = this.activeCell();
    const sheet = this.sheet();
    const win = this.window();
    const merge = this.workbook.mergeAt(sheet, row, col);
    const anchor = merge ? { row: merge.top, col: merge.left } : { row, col };
    const rowVisible = anchor.row < this.frozenRows() || (anchor.row >= win.rowStart && anchor.row <= win.rowEnd) || !!merge;
    const colVisible = anchor.col < this.frozenCols() || (anchor.col >= win.colStart && anchor.col <= win.colEnd) || !!merge;
    return rowVisible && colVisible && this.rowAxis().size(anchor.row) > 0 ? this.cellId(anchor.row, anchor.col) : null;
  });

  protected readonly editorLabel = computed(() => cellAddress(this.activeCell().row, this.activeCell().col));

  protected readonly summary = computed(() => {
    this.version();
    const range = this.selectionRange();
    const sheet = this.sheet();
    const area = (range.bottom - range.top + 1) * (range.right - range.left + 1);
    if (this.isSingle(range)) return null;
    let count = 0;
    let numbers = 0;
    let sum = 0;
    const visit = (row: number, col: number) => {
      if (sheet.hiddenRows.has(row)) return;
      const value = this.workbook.value(sheet, row, col);
      if (value === null || value === '') return;
      count++;
      if (typeof value === 'number') {
        numbers++;
        sum += value;
      }
    };
    if (area <= sheet.cells.size) {
      for (let row = range.top; row <= range.bottom; row++) for (let col = range.left; col <= range.right; col++) visit(row, col);
    } else {
      for (const key of sheet.cells.keys()) {
        const row = Math.floor(key / 16384);
        const col = key % 16384;
        if (rangeContains(range, row, col)) visit(row, col);
      }
    }
    if (count === 0) return null;
    const number = new Intl.NumberFormat(this.i18n.locale(), { maximumFractionDigits: 2 });
    return { count, numbers, sum: number.format(sum), average: numbers ? number.format(sum / numbers) : '' };
  });

  protected readonly formatLabel = computed(() => {
    const t = this.t();
    const labels: Record<CyrSpreadsheetNumberFormat, string> = {
      general: '123',
      number: '0.00',
      currency: this.currencySymbol(),
      percent: '%',
      date: t.formatDate,
      datetime: t.formatDateTime,
      text: t.formatText,
    };
    return labels[this.activeStyle().format ?? 'general'];
  });

  protected readonly problemPos = computed(() => {
    const rect = this.editorRect();
    let top = rect.top + rect.height + 4;
    if (top + 48 > this.view().height) top = Math.max(0, rect.top - 52);
    // The grid sits below the toolbar and the formula bar; the message is placed in the frame.
    const offset = this.scroller().nativeElement.offsetTop;
    return { left: Math.min(rect.left, Math.max(0, this.view().width - 288)), top: top + offset };
  });

  // ------------------------------------------------------------ menus

  protected readonly formatItems = computed<CyrMenuItem[]>(() => {
    const t = this.t();
    const set = (format: CyrSpreadsheetNumberFormat) => () => this.applyStyle({ format: format === 'general' ? undefined : format, decimals: undefined });
    const sample = (format: CyrSpreadsheetNumberFormat, value: number) =>
      format === 'general' ? '' : this.workbookFormat(value, format);
    return [
      { label: t.formatGeneral, command: set('general') },
      { label: `${t.formatNumber}  ${sample('number', 1234.5)}`, command: set('number') },
      { label: `${t.formatCurrency}  ${sample('currency', 1234.5)}`, command: set('currency') },
      { label: `${t.formatPercent}  ${sample('percent', 0.125)}`, command: set('percent') },
      { label: `${t.formatDate}  ${sample('date', 46372)}`, command: set('date') },
      { label: `${t.formatDateTime}  ${sample('datetime', 46372.5)}`, command: set('datetime') },
      { label: t.formatText, command: set('text') },
    ];
  });

  protected readonly borderItems = computed<CyrMenuItem[]>(() => {
    const t = this.t();
    return [
      { label: t.bordersAll, command: () => this.applyBorders('all') },
      { label: t.bordersOuter, command: () => this.applyBorders('outer') },
      { label: t.bordersBottom, command: () => this.applyBorders('bottom') },
      { label: t.bordersNone, command: () => this.applyBorders('none') },
    ];
  });

  protected readonly freezeItems = computed<CyrMenuItem[]>(() => {
    const t = this.t();
    const { row, col } = this.activeCell();
    return [
      { label: t.freezeNone, command: () => this.freeze(0, 0) },
      { label: t.freezeFirstRow, command: () => this.freeze(1, this.workbook.active.frozenCols) },
      { label: cyrFormat(t.freezeRows, row + 1), command: () => this.freeze(row + 1, this.workbook.active.frozenCols) },
      { label: cyrFormat(t.freezeColumns, columnName(col)), command: () => this.freeze(this.workbook.active.frozenRows, col + 1) },
    ];
  });

  protected readonly fileItems = computed<CyrMenuItem[]>(() => {
    const t = this.t();
    return [
      { label: t.newWorkbook, icon: 'plus', visible: !this.readonly(), command: () => this.newWorkbook() },
      { separator: true, visible: !this.readonly() },
      { label: t.exportXlsx, icon: 'download', command: () => this.exportXlsx() },
      { label: t.exportCsv, icon: 'download', command: () => this.saveCsv() },
      { label: t.importFile, icon: 'file', visible: !this.readonly(), command: () => this.pickFile() },
    ];
  });

  protected readonly sheetItems = computed<CyrMenuItem[]>(() => {
    const t = this.t();
    const list = this.sheetList();
    const index = list.findIndex((item) => item.id === this.sheet().id);
    // The tabs go from right to left on the pages that do.
    const left = this.isRtl() ? 1 : -1;
    const isLast = (step: number) => (step < 0 ? index <= 0 : index >= list.length - 1);
    return [
      { label: t.renameSheet, icon: 'pencil', command: () => this.startRename(this.sheet().id) },
      { label: t.duplicateSheet, icon: 'copy', command: () => this.duplicateSheet() },
      { label: t.moveLeft, icon: 'chevron-left', disabled: isLast(left), command: () => this.moveSheet(left) },
      { label: t.moveRight, icon: 'chevron-right', disabled: isLast(-left), command: () => this.moveSheet(-left) },
      { separator: true },
      { label: t.deleteSheet, icon: 'trash', disabled: list.length < 2, command: () => this.deleteSheet(this.sheet().id) },
      ...(list.length > 1
        ? [
            { separator: true },
            { label: t.sheets, items: list.map((item) => ({ label: item.name, icon: item.id === this.sheet().id ? 'check' : undefined, command: () => this.switchSheet(item.id) })) },
          ]
        : []),
    ];
  });

  protected readonly contextItems = computed<CyrMenuItem[]>(() => {
    const t = this.t();
    const range = this.selectionRange();
    const rows = this.visibleCount(range);
    const cols = range.right - range.left + 1;
    const editable = !this.readonly();
    const whole = this.wholeLines(range);
    // With whole columns selected, the commands for rows would take every row of the sheet, and the other way round.
    const forRows = editable && whole !== 'col';
    const forCols = editable && whole !== 'row';
    return [
      { label: t.cut, visible: editable, command: () => this.clipboardAction('cut') },
      { label: t.copy, command: () => this.clipboardAction('copy') },
      { label: t.paste, visible: editable, command: () => this.clipboardAction('paste') },
      { label: t.pasteValues, visible: editable, command: () => this.clipboardAction('paste-values') },
      { separator: true, visible: editable },
      { label: t.insertRowAbove, visible: forRows, command: () => this.insert('row', range.top, rows) },
      { label: t.insertRowBelow, visible: forRows, command: () => this.insert('row', range.bottom + 1, rows) },
      { label: t.insertColumnLeft, visible: forCols, command: () => this.insert('col', range.left, cols) },
      { label: t.insertColumnRight, visible: forCols, command: () => this.insert('col', range.right + 1, cols) },
      { separator: true, visible: editable },
      { label: cyrFormat(t.deleteRows, rows), visible: forRows, command: () => this.insert('row', range.top, -rows) },
      { label: cyrFormat(t.deleteColumns, cols), visible: forCols, command: () => this.insert('col', range.left, -cols) },
      { label: t.clearContents, visible: editable, command: () => this.clearSelection() },
      { separator: true, visible: editable },
      { label: t.sortAscending, visible: editable, command: () => this.sortSelection(true) },
      { label: t.sortDescending, visible: editable, command: () => this.sortSelection(false) },
    ];
  });

  protected readonly listItems = computed<CyrMenuItem[]>(() =>
    (this.activeList() ?? []).map((option) => ({ label: option, command: () => this.commitText(option, this.activeCell()) })),
  );

  protected readonly filterLabel = computed(() => {
    const col = this.filterColumn();
    return col === null ? this.t().filter : cyrFormat(this.t().filterColumn, columnName(col));
  });

  protected readonly visibleFilterValues = computed(() => {
    const search = this.filterSearch().trim().toLowerCase();
    const checked = this.filterChecked();
    const empty = this.t().emptyValue;
    return this.filterValues()
      .filter(({ label }) => !search || (label || empty).toLowerCase().includes(search))
      .slice(0, 500)
      .map(({ label }) => ({ value: label, label: label === '' ? empty : label, checked: checked.has(label) }));
  });

  protected readonly allFilterValuesChecked = computed(() => this.filterValues().every(({ label }) => this.filterChecked().has(label)));
  protected readonly someFilterValuesChecked = computed(() => !this.allFilterValuesChecked() && this.filterChecked().size > 0);

  // ------------------------------------------------------------ template helpers

  protected frameClass(): string {
    return cn('relative flex flex-col overflow-hidden rounded-lg border border-border bg-background text-foreground', this.class());
  }

  protected headerClass(selected: boolean): string {
    return cn(
      'absolute flex select-none items-center border-border text-ui-xs tabular-nums text-muted-foreground',
      selected && 'bg-primary/15 font-semibold text-foreground',
    );
  }

  protected tabClass(active: boolean): string {
    return cn(
      'group flex shrink-0 items-center rounded-b-md border-x border-b border-transparent text-muted-foreground hover:bg-accent hover:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
      active && 'is-active border-border bg-background font-medium text-primary shadow-sm',
    );
  }

  protected filterButtonClass(filtered: boolean): string {
    return cn(
      'absolute end-0.5 top-1/2 z-[1] inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:text-foreground',
      filtered && 'border-primary bg-primary text-primary-foreground hover:text-primary-foreground',
    );
  }

  protected iconPaths(icon: SpreadsheetIcon): readonly string[] {
    return SPREADSHEET_ICONS[icon];
  }

  protected resizeColumnLabel(label: string): string {
    return cyrFormat(this.t().resizeColumn, label);
  }

  protected sheetOptionsLabel(name: string): string {
    return cyrFormat(this.t().sheetOptions, name);
  }

  protected filterColumnLabel(col: number): string {
    return cyrFormat(this.t().filterColumn, columnName(col));
  }

  /** Whether the page goes from right to left, which the toolbar and the tabs follow. */
  private isRtl(): boolean {
    return this.browser && getComputedStyle(this.host.nativeElement).direction === 'rtl';
  }

  protected cellId(row: number, col: number): string {
    return `${this.gridId}-${row}-${col}`;
  }

  private currencySymbol(): string {
    try {
      const parts = new Intl.NumberFormat(this.i18n.locale(), { style: 'currency', currency: this.currency() }).formatToParts(1);
      return parts.find((part) => part.type === 'currency')?.value ?? '$';
    } catch {
      return '$';
    }
  }

  private workbookFormat(value: number, format: CyrSpreadsheetNumberFormat): string {
    return this.workbook.display(
      { ...this.workbook.active, cells: new Map([[0, { value, style: { format } }]]) } as WbSheet,
      0,
      0,
      this.format(),
    );
  }

  private measure(text: string, bold: boolean): number {
    if (!this.browser) return text.length * 7;
    const key = (bold ? 'b' : '') + text;
    const known = this.measureCache.get(key);
    if (known !== undefined) return known;
    if (!this.canvas) this.canvas = this.document.createElement('canvas').getContext('2d');
    if (!this.canvas) return text.length * 7;
    this.canvas.font = `${bold ? 600 : 400} 13px ${this.fontFamily}`;
    const width = this.canvas.measureText(text).width;
    if (this.measureCache.size > 5000) this.measureCache.clear();
    this.measureCache.set(key, width);
    return width;
  }

  // ------------------------------------------------------------ building the cells

  private buildCells(rowSpan: [number, number], colSpan: [number, number]): { rows: RowView[]; merged: CellView[] } {
    const [rowStart, rowEnd] = rowSpan;
    const [colStart, colEnd] = colSpan;
    if (rowEnd < rowStart || colEnd < colStart) return { rows: [], merged: [] };
    const sheet = this.sheet();
    const rows = this.rowAxis();
    const cols = this.colAxis();
    const range = this.selectionRange();
    const format = this.format();
    const filter = sheet.filterRange;
    const visibleMerges = sheet.merges.filter((m) => m.bottom >= rowStart && m.top <= rowEnd && m.right >= colStart && m.left <= colEnd);
    const covered = (row: number, col: number) => visibleMerges.some((m) => rangeContains(m, row, col));
    const lines: RowView[] = [];
    for (let row = rowStart; row <= rowEnd; row++) {
      const height = rows.size(row);
      if (height === 0) continue;
      const top = rows.offset(row);
      const cells: CellView[] = [];
      for (let col = colStart; col <= colEnd; col++) {
        if (visibleMerges.length && covered(row, col)) continue;
        cells.push(this.cellView(sheet, row, col, cols.offset(col), top, cols.size(col), height, range, format, filter, colEnd));
      }
      lines.push({ row, cells });
    }
    const merged = visibleMerges.map((m) => {
      const rect = this.rangeRect(m);
      return this.cellView(sheet, m.top, m.left, rect.left, rect.top, rect.width, rect.height, range, format, filter, colEnd);
    });
    return { rows: lines, merged };
  }

  private cellView(
    sheet: WbSheet,
    row: number,
    col: number,
    left: number,
    top: number,
    width: number,
    height: number,
    range: CyrCellRange,
    format: WbFormat,
    filter: CyrCellRange | null,
    lastCol: number,
  ): CellView {
    const cell = this.workbook.cell(sheet, row, col);
    const text = cell ? this.workbook.display(sheet, row, col, format) : '';
    const value = cell ? (cell.formula ? cell.computed ?? null : cell.value) : null;
    const conditional = cell || sheet.conditional.length ? this.workbook.conditionalStyle(sheet, row, col) : null;
    const style: CyrSpreadsheetCellStyle = conditional ? { ...cell?.style, ...conditional } : cell?.style ?? {};
    const isFilterHeader = !!filter && row === filter.top && col >= filter.left && col <= filter.right;
    const error = value instanceof CyrFormulaError;
    const align = style.align ?? (typeof value === 'number' && style.format !== 'text' ? 'right' : typeof value === 'boolean' || error ? 'center' : 'left');
    const background = cssColor(style.background) ?? null;
    const color = cssColor(style.color) ?? (error ? 'var(--color-destructive)' : null);
    const css: string[] = [];
    if (style.bold) css.push('font-weight:600');
    if (style.italic) css.push('font-style:italic');
    const decoration = [style.underline && 'underline', style.strike && 'line-through'].filter(Boolean).join(' ');
    if (decoration) css.push(`text-decoration:${decoration}`);
    const b = style.borders;
    if (b && (b.top || b.right || b.bottom || b.left)) {
      const shadows = [b.top && 'inset 0 1px 0 var(--color-foreground)', b.left && 'inset 1px 0 0 var(--color-foreground)', b.bottom && 'inset 0 -1px 0 var(--color-foreground)', b.right && 'inset -1px 0 0 var(--color-foreground)'].filter(Boolean);
      css.push(`box-shadow:${shadows.join(',')}`);
    }
    css.push('font-size:13px', 'display:flex', 'flex-direction:column', `justify-content:${style.wrap ? 'flex-start' : 'center'}`);
    if (isFilterHeader) css.push('padding-inline-end:24px');
    // A text in a language that goes from right to left is read in its own direction, wherever the cell aligns it.
    const textCss: string[] = ['unicode-bidi:plaintext', style.wrap ? 'white-space:pre-wrap;overflow-wrap:anywhere;padding-block:3px' : 'white-space:pre;overflow:hidden;text-overflow:clip'];
    // Text spills over the empty cells to its right, as in other spreadsheets.
    let spill = 0;
    if (typeof value === 'string' && text && !style.wrap && align === 'left' && !isFilterHeader) {
      const needed = this.measure(text, !!style.bold) + 12;
      if (needed > width) {
        const cols = this.colAxis();
        let room = width;
        for (let next = col + 1; next <= Math.min(lastCol, col + 30) && room < needed; next++) {
          const neighbor = this.workbook.cell(sheet, row, next);
          if ((neighbor && ((neighbor.value !== null && neighbor.value !== '') || neighbor.formula)) || this.workbook.mergeAt(sheet, row, next)) break;
          room += cols.size(next);
        }
        if (room > width) {
          spill = Math.min(room, needed) - 12;
          textCss.push('position:relative', 'margin-inline-start:-6px', 'padding-inline-start:6px', 'box-sizing:content-box');
        }
      }
    }
    return {
      row,
      col,
      id: this.cellId(row, col),
      left,
      top,
      width,
      height,
      text,
      style: css.join(';'),
      color,
      background,
      align,
      textStyle: textCss.join(';'),
      spill,
      selected: rangeContains(range, row, col),
      readonly: !!cell?.readonly,
      error,
      filter: isFilterHeader,
      filtered: isFilterHeader && sheet.filters.has(col),
    };
  }

  // ------------------------------------------------------------ loading and changes

  private load(data: CyrSpreadsheetData | null): void {
    this.loadedData = data;
    // An edit waiting to be reported is of the workbook that leaves: reported now, it would be taken for this one.
    clearTimeout(this.dataTimer);
    this.dataTimer = undefined;
    this.workbook = new CyrWorkbook(data, undefined, this.format());
    this.sheetStates.clear();
    this.editing.set(null);
    this.clipboard.set(null);
    this.selection.set({
      active: { row: 0, col: 0 },
      anchor: { row: 0, col: 0 },
      extent: { row: 0, col: 0 },
      range: { top: 0, left: 0, bottom: 0, right: 0 },
    });
    this.version.update((v) => v + 1);
    if (this.browser) {
      afterNextRender(() => this.applyScroll(0, 0), { injector: this.injector });
    }
  }

  private readonly injector = inject(Injector);

  /** After every change of the workbook: refresh the view and report it. */
  private changed(): void {
    this.version.update((v) => v + 1);
    this.revealTab();
    const copy = this.clipboard();
    // What was cut is not there any more (the rows were sorted, the change undone): pasting it would empty other cells.
    if (copy?.cut && !this.holds(copy)) this.clipboard.set(null);
    const { lastChanges } = this.workbook;
    this.workbook.lastChanges = [];
    clearTimeout(this.dataTimer);
    this.dataTimer = setTimeout(() => this.reportData(), 250);
    for (const change of lastChanges) this.cellsChange.emit(change);
  }

  /** Reports the workbook if a change is waiting for it. */
  private reportData(): void {
    if (this.dataTimer === undefined) return;
    clearTimeout(this.dataTimer);
    this.dataTimer = undefined;
    this.dataChange.emit(this.workbook.toData());
  }

  /** Whether the cells that were copied are still in their place, unchanged. */
  private holds(copy: Copied): boolean {
    const sheet = this.workbook.sheetById(copy.sheet);
    return !!sheet && copy.rows.every((row, r) => copy.cells[r].every((cell, c) => this.workbook.cell(sheet, row, copy.range.left + c) === cell));
  }

  private restoreAfterHistory(): void {
    this.editing.set(null);
    this.changed();
    const sheet = this.sheet();
    const sel = this.selection();
    this.setSelection(this.clampPos(sel.anchor, sheet), this.clampPos(sel.extent, sheet));
  }

  private clampPos(pos: Pos, sheet: WbSheet): Pos {
    return { row: Math.min(pos.row, sheet.rowCount - 1), col: Math.min(pos.col, sheet.colCount - 1) };
  }

  private announce(message: string): void {
    // Clearing first makes screen readers repeat the same message.
    this.announcement.set('');
    queueMicrotask(() => this.announcement.set(message));
  }

  private showProblem(problem: WbProblem): void {
    const t = this.t();
    const messages: Record<WbProblem['kind'], string> = {
      list: cyrFormat(t.invalidList, ...problem.detail),
      number: t.invalidNumber,
      integer: t.invalidInteger,
      date: t.invalidDate,
      range: cyrFormat(t.invalidRange, ...problem.detail),
      readonly: t.readonlyCell,
    };
    this.problem.set(problem.message ?? messages[problem.kind]);
    clearTimeout(this.problemTimer);
    this.problemTimer = setTimeout(() => this.problem.set(null), 3500);
  }

  // ------------------------------------------------------------ selection and scrolling

  private normalizeToMerges(range: CyrCellRange): CyrCellRange {
    const sheet = this.workbook.active;
    if (!sheet.merges.length) return range;
    let result = range;
    let grew = true;
    while (grew) {
      grew = false;
      for (const merge of sheet.merges) {
        if (rangesIntersect(merge, result)) {
          const next = {
            top: Math.min(result.top, merge.top),
            left: Math.min(result.left, merge.left),
            bottom: Math.max(result.bottom, merge.bottom),
            right: Math.max(result.right, merge.right),
          };
          if (next.top !== result.top || next.left !== result.left || next.bottom !== result.bottom || next.right !== result.right) {
            result = next;
            grew = true;
          }
        }
      }
    }
    return result;
  }

  private setSelection(anchor: Pos, extent: Pos = anchor, active: Pos = anchor): void {
    const sheet = this.workbook.active;
    const clamp = (pos: Pos) => ({ row: Math.max(0, Math.min(sheet.rowCount - 1, pos.row)), col: Math.max(0, Math.min(sheet.colCount - 1, pos.col)) });
    const a = clamp(anchor);
    const e = clamp(extent);
    const merge = this.workbook.mergeAt(sheet, active.row, active.col);
    const activePos = merge ? { row: merge.top, col: merge.left } : clamp(active);
    const lines = normalizeRange({ top: a.row, left: a.col, bottom: e.row, right: e.col });
    // A column is selected alone, also when a title joined over several goes through it: deleting it takes no other.
    const range = this.wholeLines(lines) ? lines : this.normalizeToMerges(lines);
    this.selection.set({ active: activePos, anchor: a, extent: e, range });
    this.selectionChange.emit({ sheet: sheet.id, active: cellAddress(activePos.row, activePos.col), range: rangeRef(range) });
  }

  /** The cell that shows what a cell holds: the first of the merged ones, or itself. */
  private topLeft(sheet: WbSheet, pos: Pos): Pos {
    const merge = this.workbook.mergeAt(sheet, pos.row, pos.col);
    return merge ? { row: merge.top, col: merge.left } : pos;
  }

  /** Whether a range is one cell, also when it is made of several merged ones. */
  private isSingle(range: CyrCellRange): boolean {
    if (range.top === range.bottom && range.left === range.right) return true;
    const merge = this.workbook.mergeAt(this.sheet(), range.top, range.left);
    return !!merge && rangeRef(merge) === rangeRef(range);
  }

  /** The selection, where a merged cell counts as one: the others it covers hold nothing. */
  private cellSelection(): CyrCellRange {
    const range = this.selectionRange();
    return this.isSingle(range) ? { ...range, bottom: range.top, right: range.left } : range;
  }

  protected selectAll(): void {
    if (!this.confirmEdit()) return;
    const sheet = this.sheet();
    this.setSelection({ row: 0, col: 0 }, { row: sheet.rowCount - 1, col: sheet.colCount - 1 });
    this.focus();
  }

  private scrollTo(pos: Pos): void {
    const sheet = this.sheet();
    const rows = this.rowAxis();
    const cols = this.colAxis();
    const { width, height } = this.view();
    const scroller = this.scroller().nativeElement;
    let { scrollTop, scrollLeft } = scroller;
    const mainHeight = height - HEADER_HEIGHT - this.frozenHeight();
    const mainWidth = width - this.rowHeaderWidth() - this.frozenWidth();
    if (pos.row >= this.frozenRows()) {
      const top = rows.offset(pos.row) - this.frozenHeight();
      const bottom = top + rows.size(pos.row);
      if (top < scrollTop) scrollTop = top;
      else if (bottom > scrollTop + mainHeight) scrollTop = bottom - mainHeight;
    }
    if (pos.col >= this.frozenCols()) {
      const left = cols.offset(pos.col) - this.frozenWidth();
      const right = left + cols.size(pos.col);
      if (left < scrollLeft) scrollLeft = left;
      else if (right > scrollLeft + mainWidth) scrollLeft = Math.min(left, right - mainWidth);
    }
    this.applyScroll(scrollTop, scrollLeft);
  }

  private applyScroll(top: number, left: number): void {
    const scroller = this.scroller().nativeElement;
    if (scroller.scrollTop !== top) scroller.scrollTop = top;
    if (scroller.scrollLeft !== left) scroller.scrollLeft = left;
    this.scroll.set({ top: scroller.scrollTop, left: scroller.scrollLeft });
  }

  protected onScroll(): void {
    const scroller = this.scroller().nativeElement;
    this.scroll.set({ top: scroller.scrollTop, left: scroller.scrollLeft });
  }

  /** Moves the active cell or the selection's moving corner with the keyboard. */
  private move(dRow: number, dCol: number, extend: boolean, jump: boolean): void {
    const sheet = this.sheet();
    const sel = this.selection();
    const from = extend ? sel.extent : sel.active;
    let target: Pos;
    if (jump) {
      target = this.workbook.jump(sheet, from.row, from.col, dRow, dCol);
    } else {
      // From a merged cell, step out of its far edge.
      const merge = this.workbook.mergeAt(sheet, from.row, from.col);
      const row = dRow > 0 && merge ? merge.bottom : dRow < 0 && merge ? merge.top : from.row;
      const col = dCol > 0 && merge ? merge.right : dCol < 0 && merge ? merge.left : from.col;
      target = {
        row: dRow ? this.rowAxis().step(row, dRow > 0 ? 1 : -1, Math.abs(dRow)) : from.row,
        col: dCol ? Math.max(0, Math.min(sheet.colCount - 1, col + dCol)) : from.col,
      };
    }
    if (extend) this.setSelection(sel.anchor, target, sel.active);
    else this.setSelection(target);
    this.scrollTo(target);
  }

  /** Enter and Tab move inside a selection of several cells instead of leaving it. */
  private moveWithin(dRow: number, dCol: number): void {
    const sel = this.selection();
    const range = sel.range;
    if (this.isSingle(range)) {
      this.move(dRow, dCol, false, false);
      return;
    }
    let { row, col } = sel.active;
    const sheet = this.sheet();
    const { hiddenRows } = sheet;
    const merges = sheet.merges.filter((merge) => rangesIntersect(merge, range));
    const cells = (range.bottom - range.top + 1) * (range.right - range.left + 1);
    // Rows hidden by a filter and cells hidden under a merged one are passed over: an entry there would not be seen.
    for (let step = 0; step < Math.min(cells, 10_000_000 / (merges.length + 1)); step++) {
      if (dCol) {
        col += dCol;
        if (col > range.right) {
          col = range.left;
          row = row + 1 > range.bottom ? range.top : row + 1;
        } else if (col < range.left) {
          col = range.right;
          row = row - 1 < range.top ? range.bottom : row - 1;
        }
      } else {
        row += dRow;
        if (row > range.bottom) {
          row = range.top;
          col = col + 1 > range.right ? range.left : col + 1;
        } else if (row < range.top) {
          row = range.bottom;
          col = col - 1 < range.left ? range.right : col - 1;
        }
      }
      if (hiddenRows.has(row)) {
        if (dCol) col = dCol > 0 ? range.right : range.left;
        continue;
      }
      const merge = merges.find((item) => rangeContains(item, row, col));
      if (!merge || (merge.top === row && merge.left === col)) {
        this.selection.set({ ...sel, active: { row, col } });
        this.scrollTo({ row, col });
        return;
      }
      // Forwards, to its far edge; backwards, next to its first line, where the cell that shows may be.
      if (dCol) col = dCol > 0 ? merge.right : Math.min(col, merge.left + 1);
      else row = dRow > 0 ? merge.bottom : Math.min(row, merge.top + 1);
    }
  }

  // ------------------------------------------------------------ keyboard

  protected onGridKeydown(event: KeyboardEvent): void {
    if (event.target !== this.scroller().nativeElement) return;
    const ctrl = event.ctrlKey || event.metaKey;
    const key = event.key;
    const sheet = this.sheet();
    const sel = this.selection();
    const editable = !this.readonly();
    const handled = () => event.preventDefault();
    if (key.startsWith('Arrow')) {
      if (event.altKey && key === 'ArrowDown') {
        handled();
        this.openDropdown();
        return;
      }
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[key];
      if (d) {
        handled();
        this.move(d[0], d[1], event.shiftKey, ctrl);
      }
      return;
    }
    switch (key) {
      case 'Tab':
        handled();
        this.moveWithin(0, event.shiftKey ? -1 : 1);
        return;
      case 'Enter':
        handled();
        if (event.shiftKey) this.moveWithin(-1, 0);
        else if (editable) this.startEdit('edit');
        else this.moveWithin(1, 0);
        return;
      case 'F2':
        handled();
        if (editable) this.startEdit('edit');
        return;
      case 'Escape':
        if (this.clipboard()) {
          handled();
          this.clipboard.set(null);
        }
        return;
      case 'Delete':
        handled();
        if (editable) this.clearSelection();
        return;
      case 'Backspace':
        handled();
        if (!editable) return;
        if (this.isSingle(sel.range)) this.startEdit('enter', '');
        else this.clearSelection();
        return;
      case 'Home':
        handled();
        if (ctrl) this.setSelection({ row: 0, col: 0 });
        else this.setSelection({ row: sel.active.row, col: 0 });
        this.scrollTo(this.selection().active);
        return;
      case 'End': {
        handled();
        const used = this.workbook.usedRange(sheet) ?? { top: 0, left: 0, bottom: 0, right: 0 };
        const target = ctrl ? { row: used.bottom, col: used.right } : { row: sel.active.row, col: used.right };
        this.setSelection(target);
        this.scrollTo(target);
        return;
      }
      case 'PageDown':
      case 'PageUp': {
        handled();
        const page = Math.max(1, Math.floor((this.view().height - HEADER_HEIGHT - this.frozenHeight()) / this.defaultRowHeight()) - 1);
        const direction = key === 'PageDown' ? 1 : -1;
        if (event.altKey) this.move(0, direction * Math.max(1, Math.floor(this.view().width / this.defaultColumnWidth()) - 1), event.shiftKey, false);
        else this.move(direction * page, 0, event.shiftKey, false);
        return;
      }
      case 'ContextMenu':
        handled();
        this.openContextMenuAtActive();
        return;
      case 'F10':
        if (event.shiftKey) {
          handled();
          this.openContextMenuAtActive();
        }
        return;
      case ' ':
        if (ctrl) {
          handled();
          this.setSelection({ row: 0, col: sel.range.left }, { row: sheet.rowCount - 1, col: sel.range.right }, sel.active);
          return;
        }
        if (event.shiftKey) {
          handled();
          this.setSelection({ row: sel.range.top, col: 0 }, { row: sel.range.bottom, col: sheet.colCount - 1 }, sel.active);
          return;
        }
        break;
    }
    if (ctrl && !event.altKey && !event.shiftKey && ['c', 'x', 'v'].includes(key.toLowerCase())) {
      this.nativeClipboard(key.toLowerCase() as 'c' | 'x' | 'v');
      return;
    }
    if (ctrl && !event.altKey) {
      const lower = key.toLowerCase();
      const shortcuts: Record<string, () => void> = {
        a: () => this.selectAll(),
      };
      if (editable) {
        Object.assign(shortcuts, {
          z: () => (event.shiftKey ? this.redo() : this.undo()),
          y: () => this.redo(),
          b: () => this.toggleStyle('bold'),
          i: () => this.toggleStyle('italic'),
          u: () => this.toggleStyle('underline'),
          '5': () => this.toggleStyle('strike'),
          d: () => this.fillFromEdge('down'),
          r: () => this.fillFromEdge('right'),
          ';': () => this.commitText(dateEditText(Math.floor(dateToSerial(new Date())), 'date', this.format()), sel.active),
        });
      }
      const action = shortcuts[lower];
      if (action) {
        handled();
        action();
      }
      return;
    }
    // Typing replaces the cell: the editor takes the focus before the character arrives.
    if (editable && !event.altKey && (key.length === 1 || key === 'Process' || key === 'Dead')) {
      this.startEdit('enter', '');
    }
  }

  protected onToolbarKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
    const tools = Array.from(this.toolbarEl()?.nativeElement.querySelectorAll<HTMLElement>('[data-tool]:not([disabled])') ?? []);
    if (!tools.length) return;
    const index = tools.indexOf(this.document.activeElement as HTMLElement);
    event.preventDefault();
    let next = index;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tools.length - 1;
    else next = (index + ((event.key === 'ArrowRight') !== this.isRtl() ? 1 : -1) + tools.length) % tools.length;
    tools.forEach((tool, i) => tool.setAttribute('tabindex', i === next ? '0' : '-1'));
    tools[next].focus();
  }

  protected onNameBoxKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      (event.target as HTMLInputElement).value = this.selectionLabel();
      this.focus();
      return;
    }
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const text = (event.target as HTMLInputElement).value.trim().toUpperCase();
    const range = parseRange(text);
    if (range) {
      this.select(text);
      this.focus();
    } else {
      (event.target as HTMLInputElement).value = this.selectionLabel();
    }
  }

  protected onTabsKeydown(event: KeyboardEvent): void {
    const tab = (event.target as HTMLElement).closest<HTMLElement>('[role="tab"]');
    if (tab && event.key === 'Delete') {
      event.preventDefault();
      this.deleteSheet(tab.dataset['sheet'] ?? '');
      return;
    }
    if (tab && !this.readonly() && (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) {
      event.preventDefault();
      const box = tab.getBoundingClientRect();
      this.sheetMenu().showAt(box.left, box.top - 4);
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
    const target = event.target as HTMLElement;
    if (target.getAttribute('role') !== 'tab') return;
    event.preventDefault();
    const list = this.sheetList();
    const index = list.findIndex((item) => item.id === this.sheet().id);
    const next =
      event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1 : (index + ((event.key === 'ArrowRight') !== this.isRtl() ? 1 : -1) + list.length) % list.length;
    if (!this.switchSheet(list[next].id, false)) return;
    afterNextRender(() => this.document.querySelector<HTMLElement>(`#${this.gridId}-tabs [data-sheet="${list[next].id}"], [data-sheet="${list[next].id}"]`)?.focus(), {
      injector: this.injector,
    });
  }

  // ------------------------------------------------------------ editing

  /**
   * Confirms the open edit before something that changes the sheets, moves cells or takes another one, so what was
   * typed is written where it was typed. False when its cell does not accept it: the editor stays open, with the reason.
   */
  private confirmEdit(): boolean {
    const edit = this.editing();
    if (!edit) return true;
    const input = edit.source === 'cell' ? this.editorRef().nativeElement : this.formulaInput()?.nativeElement;
    const confirmed = this.commit(edit.text);
    if (!confirmed) input?.focus({ preventScroll: true });
    // The editor is hidden from here on, and the keyboard is for the grid.
    else if (input && this.document.activeElement === input) this.focus();
    return confirmed;
  }

  /** The same before its cell goes away: what the cell does not accept goes with it. */
  private closeEdit(): void {
    if (!this.confirmEdit()) this.cancelEdit();
  }

  private startEdit(mode: Editing['mode'], text?: string): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const { row, col } = this.activeCell();
    const sheet = this.sheet();
    if (this.workbook.cell(sheet, row, col)?.readonly) {
      this.showProblem({ kind: 'readonly', detail: [] });
      return;
    }
    const initial = this.workbook.editText(sheet, row, col, this.format());
    const value = text ?? initial;
    this.editing.set({ sheet: sheet.id, row, col, text: value, initial, mode, source: 'cell' });
    this.suggestionsDismissed.set(false);
    this.clipboard.set(null);
    this.pointRef = null;
    this.scrollTo({ row, col });
    const editor = this.editorRef().nativeElement;
    editor.value = value;
    editor.focus({ preventScroll: true });
    editor.setSelectionRange(value.length, value.length);
    this.caret.set(value.length);
  }

  protected onBarFocus(): void {
    if (this.readonly() || this.activeReadonly()) return;
    const edit = this.editing();
    if (edit) {
      this.editing.set({ ...edit, source: 'bar', mode: 'edit' });
      return;
    }
    const { row, col } = this.activeCell();
    const sheet = this.sheet();
    const text = this.workbook.editText(sheet, row, col, this.format());
    this.editing.set({ sheet: sheet.id, row, col, text, initial: text, mode: 'edit', source: 'bar' });
    this.suggestionsDismissed.set(false);
  }

  protected onEditorInput(event: Event): void {
    const element = event.target as HTMLInputElement | HTMLTextAreaElement;
    const edit = this.editing();
    if (!edit) return;
    this.editing.set({ ...edit, text: element.value });
    this.caret.set(element.selectionStart ?? element.value.length);
    this.suggestionIndex.set(0);
    this.suggestionsDismissed.set(false);
    this.pointRef = null;
  }

  protected updateCaret(event: Event): void {
    const element = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.caret.set(element.selectionStart ?? element.value.length);
  }

  protected onEditorKeydown(event: KeyboardEvent): void {
    event.stopPropagation();
    // The keys that choose and confirm a word of an input method are for its list, not for the cell.
    if (event.isComposing || event.keyCode === 229) return;
    const edit = this.editing();
    if (!edit) return;
    const element = event.target as HTMLInputElement | HTMLTextAreaElement;
    const suggestions = this.suggestions();
    if (suggestions.length) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.suggestionIndex.update((i) => (i + step + suggestions.length) % suggestions.length);
        return;
      }
      if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey)) {
        event.preventDefault();
        this.acceptSuggestion(suggestions[this.suggestionIndex()] ?? suggestions[0]);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        this.suggestionsDismissed.set(true);
        return;
      }
    }
    switch (event.key) {
      case 'Enter':
        if (event.altKey && element instanceof HTMLTextAreaElement) {
          event.preventDefault();
          const start = element.selectionStart;
          element.setRangeText('\n', start, element.selectionEnd, 'end');
          this.onEditorInput(event);
          return;
        }
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) {
          this.commitToSelection();
          return;
        }
        if (this.commit(edit.text)) {
          this.focus();
          this.moveWithin(event.shiftKey ? -1 : 1, 0);
        }
        return;
      case 'Tab':
        event.preventDefault();
        if (this.commit(edit.text)) {
          this.focus();
          this.moveWithin(0, event.shiftKey ? -1 : 1);
        }
        return;
      case 'Escape':
        event.preventDefault();
        this.cancelEdit();
        return;
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        if (edit.mode === 'enter' && edit.source === 'cell' && !element.value.startsWith('=')) {
          event.preventDefault();
          if (this.commit(edit.text)) {
            this.focus();
            const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key]!;
            this.move(d[0], d[1], false, false);
          }
        }
        return;
    }
  }

  protected acceptSuggestion(name: string): void {
    const edit = this.editing();
    if (!edit) return;
    const caret = this.caret();
    const before = edit.text.slice(0, caret);
    const match = FUNCTION_TOKEN.exec(before);
    if (!match) return;
    const start = caret - match[1].length;
    const text = edit.text.slice(0, start) + name + '(' + edit.text.slice(caret);
    const position = start + name.length + 1;
    this.editing.set({ ...edit, text });
    const element = edit.source === 'cell' ? this.editorRef().nativeElement : this.formulaInput()?.nativeElement;
    if (element) {
      element.value = text;
      element.focus();
      element.setSelectionRange(position, position);
    }
    this.caret.set(position);
    this.suggestionIndex.set(0);
  }

  /** Writes the edited text; false when the validation rejected it and the editor stays open. */
  private commit(text: string): boolean {
    const edit = this.editing();
    if (!edit) return true;
    // Confirming a cell as it was opened does not write it: no text holds everything a value can be.
    const sheet = this.workbook.sheetById(edit.sheet);
    const untouched = text === edit.initial || this.readonly() || !sheet;
    const problem = untouched ? null : this.workbook.setFromInput(sheet, edit.row, edit.col, closeParentheses(text), this.format());
    if (problem) {
      this.showProblem(problem);
      return false;
    }
    this.problem.set(null);
    this.editing.set(null);
    this.pointRef = null;
    if (!untouched) this.changed();
    return true;
  }

  private commitText(text: string, pos: Pos): void {
    if (this.readonly()) return;
    // It takes the place of what was being typed there.
    this.cancelEdit(false);
    const problem = this.workbook.setFromInput(this.workbook.active, pos.row, pos.col, text, this.format());
    if (problem) this.showProblem(problem);
    else this.changed();
  }

  /** Ctrl+Enter: the same entry in every selected cell; formulas move their references from the active one. */
  private commitToSelection(): void {
    const edit = this.editing();
    if (!edit) return;
    const range = this.selectionRange();
    const sheet = this.workbook.active;
    const format = this.format();
    if (this.isSingle(range)) {
      if (this.commit(edit.text)) this.focus();
      return;
    }
    this.workbook.lastProblem = null;
    const rejected: WbProblem[] = [];
    this.workbook.transaction(() => {
      const problem = edit.text === edit.initial ? null : this.workbook.setFromInput(sheet, edit.row, edit.col, closeParentheses(edit.text), format);
      if (problem) {
        rejected.push(problem);
        return;
      }
      const source = this.workbook.cell(sheet, edit.row, edit.col);
      this.workbook.paste(sheet, { row: range.top, col: range.left }, [[source]], { row: edit.row, col: edit.col }, { size: this.visibleSize(range), format });
    });
    if (rejected.length) {
      // As with Enter, the editor stays open with what was typed.
      this.showProblem(rejected[0]);
      return;
    }
    this.problem.set(null);
    this.editing.set(null);
    this.pointRef = null;
    this.changed();
    this.focus();
    if (this.workbook.lastProblem) this.showProblem(this.workbook.lastProblem);
  }

  /** How many rows of a range a filter leaves on show. */
  private visibleCount(range: CyrCellRange): number {
    const { hiddenRows } = this.sheet();
    let count = range.bottom - range.top + 1;
    hiddenRows.forEach((row) => row >= range.top && row <= range.bottom && count--);
    return count;
  }

  private visibleSize(range: CyrCellRange): { rows: number; cols: number } {
    return { rows: this.visibleCount(range), cols: range.right - range.left + 1 };
  }

  private cancelEdit(refocus = true): void {
    const edit = this.editing();
    this.editing.set(null);
    this.problem.set(null);
    this.pointRef = null;
    if (edit && refocus) this.focus();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    const frame = event.currentTarget as HTMLElement;
    if (next && frame.contains(next)) return;
    // Focus moved to a menu or a popover of this component, or the page lost focus: keep the edit.
    if (next && (next as HTMLElement).closest?.('[role="menu"], [role="dialog"]')) return;
    const edit = this.editing();
    if (next && edit && !this.commit(edit.text)) this.cancelEdit();
    // Whoever leaves may be about to open another workbook: this one is reported while it is still the one on show.
    this.reportData();
  }

  // ------------------------------------------------------------ pointer

  /** The cell under a point of the grid, or a header. */
  private hit(event: PointerEvent | MouseEvent): Hit {
    const box = this.scroller().nativeElement.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const sheet = this.sheet();
    const { top, left } = this.scroll();
    const rhw = this.rowHeaderWidth();
    const cx = x - rhw;
    const cy = y - HEADER_HEIGHT;
    const col = Math.min(sheet.colCount - 1, this.colAxis().indexAt(cx < this.frozenWidth() ? cx : cx + left));
    const row = Math.min(sheet.rowCount - 1, this.rowAxis().indexAt(cy < this.frozenHeight() ? cy : cy + top));
    if (x < rhw && y < HEADER_HEIGHT) return { kind: 'corner', row: 0, col: 0 };
    if (y < HEADER_HEIGHT) return { kind: 'col', row: 0, col };
    if (x < rhw) return { kind: 'row', row, col: 0 };
    return { kind: 'cell', row, col };
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      if (event.button === 2 && !(event.target as HTMLElement).closest('textarea')) this.selectForMenu(this.hit(event));
      return;
    }
    const target = event.target as HTMLElement;
    if (target.closest('[data-resize], [data-fill-handle], [data-filter-button], textarea')) return;
    const hit = this.hit(event);
    const edit = this.editing();
    // Pointing at cells while typing a formula inserts their references.
    if (edit && hit.kind === 'cell' && this.canPoint(edit)) {
      event.preventDefault();
      this.insertReference({ row: hit.row, col: hit.col }, { row: hit.row, col: hit.col }, true);
      this.drag = { kind: 'point', pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      this.scroller().nativeElement.setPointerCapture(event.pointerId);
      return;
    }
    if (edit && !this.commit(edit.text)) {
      event.preventDefault();
      return;
    }
    if (event.pointerType === 'touch') {
      // Touch scrolls the grid; a tap selects when the finger lifts.
      this.drag = { kind: 'touch', pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      return;
    }
    event.preventDefault();
    this.focus();
    const sel = this.selection();
    if (hit.kind === 'corner') {
      this.selectAll();
      return;
    }
    if (hit.kind === 'col') this.selectColumns(event.shiftKey ? sel.anchor.col : hit.col, hit.col);
    else if (hit.kind === 'row') this.selectRows(event.shiftKey ? sel.anchor.row : hit.row, hit.row);
    else if (event.shiftKey) {
      this.setSelection(sel.anchor, { row: hit.row, col: hit.col }, sel.active);
    } else {
      this.setSelection({ row: hit.row, col: hit.col });
    }
    this.drag = { kind: 'select', pointerId: event.pointerId, x: event.clientX, y: event.clientY, start: hit.kind === 'col' ? 1 : hit.kind === 'row' ? 2 : 0 };
    this.scroller().nativeElement.setPointerCapture(event.pointerId);
  }

  private selectColumns(from: number, to: number): void {
    const sheet = this.sheet();
    const last = sheet.rowCount - 1;
    let row = this.firstVisibleRow();
    // The active cell is one of the column, not the one a merged title starts in.
    for (let merge = this.workbook.mergeAt(sheet, row, from); merge && merge.left !== from && merge.bottom < last; merge = this.workbook.mergeAt(sheet, row, from)) row = merge.bottom + 1;
    this.setSelection({ row: 0, col: from }, { row: last, col: to }, { row, col: from });
  }

  private selectRows(from: number, to: number): void {
    const sheet = this.sheet();
    const last = sheet.colCount - 1;
    let col = 0;
    for (let merge = this.workbook.mergeAt(sheet, from, col); merge && merge.top !== from && merge.right < last; merge = this.workbook.mergeAt(sheet, from, col)) col = merge.right + 1;
    this.setSelection({ row: from, col: 0 }, { row: to, col: last }, { row: from, col });
  }

  /**
   * Selects what a menu is opened on, unless it is already part of the selection: the commands of the menu act on
   * the selection. A column is part of it only when it is selected from end to end, and so is a row. False when an
   * open edit cannot be confirmed first.
   */
  private selectForMenu(hit: Hit): boolean {
    if (!this.confirmEdit()) return false;
    const range = this.selectionRange();
    const whole = this.wholeLines(range);
    if (hit.kind === 'corner') {
      if (whole !== 'all') this.selectAll();
    } else if (hit.kind === 'col') {
      if ((whole !== 'col' && whole !== 'all') || hit.col < range.left || hit.col > range.right) this.selectColumns(hit.col, hit.col);
    } else if (hit.kind === 'row') {
      if ((whole !== 'row' && whole !== 'all') || hit.row < range.top || hit.row > range.bottom) this.selectRows(hit.row, hit.row);
    } else if (!rangeContains(range, hit.row, hit.col)) this.setSelection(hit);
    return true;
  }

  /** Whether a range is of whole columns, of whole rows or of the whole sheet. */
  private wholeLines(range: CyrCellRange): 'col' | 'row' | 'all' | null {
    const { rowCount, colCount } = this.sheet();
    const columns = range.top === 0 && range.bottom === rowCount - 1;
    const rows = range.left === 0 && range.right === colCount - 1;
    if (columns && rows) return 'all';
    // In a sheet of one row a cell is a column too, but it is not what was selected.
    return columns && rowCount > 1 ? 'col' : rows && colCount > 1 ? 'row' : null;
  }

  private firstVisibleRow(): number {
    return this.frozenRows() > 0 ? 0 : this.rowAxis().indexAt(this.scroll().top);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.resizing && event.pointerId === this.resizing.pointerId) {
      const r = this.resizing;
      const delta = (r.axis === 'col' ? event.clientX : event.clientY) - r.start;
      const size = Math.max(r.axis === 'col' ? 24 : 16, r.size + delta);
      r.element.style.setProperty(r.axis === 'col' ? 'translate' : 'translate', r.axis === 'col' ? `${size - r.size}px 0` : `0 ${size - r.size}px`);
      return;
    }
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (drag.kind === 'touch') {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) drag.moved = true;
      return;
    }
    this.autoScroll(event);
    const hit = this.hit(event);
    const sheet = this.sheet();
    if (drag.kind === 'point') {
      const anchor = this.pointRef?.anchor ?? { row: hit.row, col: hit.col };
      this.insertReference(anchor, { row: hit.row, col: hit.col }, false);
      return;
    }
    if (drag.kind === 'fill') {
      const source = this.selectionRange();
      const dRow = hit.row > source.bottom ? hit.row - source.bottom : hit.row < source.top ? hit.row - source.top : 0;
      const dCol = hit.col > source.right ? hit.col - source.right : hit.col < source.left ? hit.col - source.left : 0;
      if (!dRow && !dCol) {
        this.fillTarget.set(null);
        return;
      }
      const vertical = Math.abs(dRow) >= Math.abs(dCol);
      this.fillTarget.set(
        vertical
          ? normalizeRange({ top: dRow > 0 ? source.top : hit.row, bottom: dRow > 0 ? hit.row : source.bottom, left: source.left, right: source.right })
          : normalizeRange({ top: source.top, bottom: source.bottom, left: dCol > 0 ? source.left : hit.col, right: dCol > 0 ? hit.col : source.right }),
      );
      return;
    }
    const sel = this.selection();
    if (drag.start === 1) this.setSelection(sel.anchor, { row: sheet.rowCount - 1, col: hit.col }, sel.active);
    else if (drag.start === 2) this.setSelection(sel.anchor, { row: hit.row, col: sheet.colCount - 1 }, sel.active);
    else this.setSelection(sel.anchor, { row: hit.row, col: hit.col }, sel.active);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.resizing && event.pointerId === this.resizing.pointerId) {
      const r = this.resizing;
      this.resizing = null;
      r.element.style.removeProperty('translate');
      const delta = (r.axis === 'col' ? event.clientX : event.clientY) - r.start;
      if (event.type !== 'pointercancel' && Math.abs(delta) > 1 && !this.readonly()) {
        this.workbook.resize(this.workbook.active, r.axis, r.index, Math.max(r.axis === 'col' ? 24 : 16, r.size + delta));
        this.changed();
      }
      return;
    }
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.drag = null;
    if (drag.kind === 'touch') {
      if (drag.moved || event.type === 'pointercancel') return;
      const hit = this.hit(event);
      const { active } = this.selection();
      if (hit.kind === 'cell') {
        const cell = this.topLeft(this.sheet(), hit);
        if (active.row === cell.row && active.col === cell.col && !this.readonly()) {
          this.startEdit('edit');
          return;
        }
        this.setSelection(cell);
      } else if (hit.kind === 'col') {
        this.selectColumns(hit.col, hit.col);
      } else if (hit.kind === 'row') {
        this.selectRows(hit.row, hit.row);
      } else {
        this.selectAll();
      }
      this.focus();
      return;
    }
    if (drag.kind === 'fill') {
      const target = this.fillTarget();
      this.fillTarget.set(null);
      if (target && event.type !== 'pointercancel' && !this.readonly()) {
        const source = this.selectionRange();
        if (rangeContains(source, target.top, target.left) && rangeContains(source, target.bottom, target.right)) return;
        this.workbook.fill(this.workbook.active, source, target, this.format());
        this.changed();
        this.setSelection({ row: target.top, col: target.left }, { row: target.bottom, col: target.right });
        this.announce(cyrFormat(this.t().filled, rangeRef(target)));
        if (this.workbook.lastProblem) this.showProblem(this.workbook.lastProblem);
      }
    }
  }

  private autoScroll(event: PointerEvent): void {
    const scroller = this.scroller().nativeElement;
    const box = scroller.getBoundingClientRect();
    const edge = 24;
    if (event.clientY > box.bottom - edge) scroller.scrollTop += 16;
    else if (event.clientY < box.top + HEADER_HEIGHT + this.frozenHeight() + 4 && scroller.scrollTop > 0) scroller.scrollTop -= 16;
    if (event.clientX > box.right - edge) scroller.scrollLeft += 16;
    else if (event.clientX < box.left + this.rowHeaderWidth() + this.frozenWidth() + 4 && scroller.scrollLeft > 0) scroller.scrollLeft -= 16;
  }

  protected onDoubleClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('[data-resize], [data-fill-handle], textarea, button')) return;
    const hit = this.hit(event);
    if (hit.kind !== 'cell' || this.readonly()) return;
    this.setSelection({ row: hit.row, col: hit.col });
    this.startEdit('edit');
  }

  protected onContextMenu(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('textarea')) return;
    event.preventDefault();
    if (this.selectForMenu(this.hit(event))) this.cellMenu().showAt(event.clientX, event.clientY);
  }

  private openContextMenuAtActive(): void {
    const rect = this.viewRect(this.selectionRange());
    const box = this.scroller().nativeElement.getBoundingClientRect();
    this.cellMenu().showAt(box.left + Math.min(rect.left + 16, this.view().width - 8), box.top + Math.min(rect.top + rect.height, this.view().height - 8));
  }

  protected startResize(event: PointerEvent, axis: 'row' | 'col', index: number): void {
    event.stopPropagation();
    event.preventDefault();
    const element = event.target as HTMLElement;
    this.resizing = {
      axis,
      index,
      start: axis === 'col' ? event.clientX : event.clientY,
      size: axis === 'col' ? this.colAxis().size(index) : this.rowAxis().size(index),
      pointerId: event.pointerId,
      element,
    };
    this.scroller().nativeElement.setPointerCapture(event.pointerId);
  }

  /** Double-click on a column edge: fits the column to its longest value. */
  protected autofit(event: MouseEvent, col: number): void {
    event.stopPropagation();
    const sheet = this.workbook.active;
    let widest = 0;
    for (const [key, cell] of sheet.cells) {
      if (key % 16384 !== col) continue;
      const row = Math.floor(key / 16384);
      if (cell.style?.wrap || this.workbook.mergeAt(sheet, row, col)) continue;
      const text = this.workbook.display(sheet, row, col, this.format());
      widest = Math.max(widest, this.measure(text, !!cell.style?.bold));
    }
    this.workbook.resize(sheet, 'col', col, widest ? Math.min(600, Math.ceil(widest + 18)) : null);
    this.changed();
  }

  protected startFill(event: PointerEvent): void {
    event.stopPropagation();
    event.preventDefault();
    this.drag = { kind: 'fill', pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    this.scroller().nativeElement.setPointerCapture(event.pointerId);
  }

  /** Double-click on the fill handle: fills down as far as the column on the left has data. */
  protected fillDownToData(event: MouseEvent): void {
    event.stopPropagation();
    const sheet = this.workbook.active;
    const source = this.selectionRange();
    const guide = source.left > 0 ? source.left - 1 : source.right + 1;
    let bottom = source.bottom;
    while (bottom + 1 < sheet.rowCount) {
      const value = this.workbook.value(sheet, bottom + 1, guide);
      if (value === null || value === '') break;
      bottom++;
    }
    if (bottom === source.bottom) return;
    const target = { ...source, bottom };
    this.workbook.fill(sheet, source, target, this.format());
    this.changed();
    this.setSelection({ row: target.top, col: target.left }, { row: target.bottom, col: target.right });
    if (this.workbook.lastProblem) this.showProblem(this.workbook.lastProblem);
  }

  private canPoint(edit: Editing): boolean {
    if (!edit.text.startsWith('=')) return false;
    const caret = this.caret();
    if (this.pointRef && this.pointRef.end === caret) return true;
    return POINTABLE.test(edit.text.slice(0, caret));
  }

  private insertReference(anchor: Pos, extent: Pos, fresh: boolean): void {
    const edit = this.editing();
    if (!edit) return;
    const range = this.normalizeToMerges(normalizeRange({ top: anchor.row, left: anchor.col, bottom: extent.row, right: extent.col }));
    const ref = this.isSingle(range) ? cellAddress(range.top, range.left) : rangeRef(range);
    let start = this.caret();
    let end = start;
    if (this.pointRef && (!fresh || this.pointRef.end === start)) {
      start = this.pointRef.start;
      end = this.pointRef.end;
    }
    const text = edit.text.slice(0, start) + ref + edit.text.slice(end);
    this.pointRef = { start, end: start + ref.length, anchor };
    this.editing.set({ ...edit, text });
    const element = edit.source === 'cell' ? this.editorRef().nativeElement : this.formulaInput()?.nativeElement;
    if (element) {
      element.value = text;
      element.setSelectionRange(start + ref.length, start + ref.length);
    }
    this.caret.set(start + ref.length);
    this.suggestionsDismissed.set(true);
  }

  // ------------------------------------------------------------ clipboard

  protected onCopy(event: ClipboardEvent, cut: boolean): void {
    if (event.target !== this.scroller().nativeElement) return;
    event.preventDefault();
    if ((cut && this.readonly()) || !this.confirmEdit()) return;
    this.copySelection(cut, event.clipboardData);
  }

  private copySelection(cut: boolean, data: DataTransfer | null): string {
    const sheet = this.workbook.active;
    const range = this.workbook.copyArea(sheet, this.cellSelection());
    // More cells than a text can hold are not copied.
    if (!range) return '';
    const text = this.workbook.toDelimited(sheet, range, '\t', this.format());
    data?.setData('text/plain', text);
    this.clipboard.set({ sheet: sheet.id, range, rows: this.workbook.visibleRows(sheet, range.top, range.bottom), cut, text, cells: this.workbook.copyRange(sheet, range) });
    this.announce(cyrFormat(cut ? this.t().cutDone : this.t().copied, rangeRef(range)));
    return text;
  }

  /**
   * Browsers only copy and paste through an editable element: the hidden editor takes the focus for a moment,
   * the browser does the rest, and the focus comes back to the grid.
   */
  private nativeClipboard(action: 'c' | 'x' | 'v'): void {
    if ((action !== 'c' && this.readonly()) || !this.confirmEdit()) return;
    const editor = this.editorRef().nativeElement;
    this.clipboardPending = action;
    editor.value = action === 'v' ? '' : this.copySelection(action === 'x', null);
    editor.focus({ preventScroll: true });
    editor.select();
    setTimeout(() => {
      if (this.editing()) return;
      this.clipboardPending = null;
      editor.value = '';
      if (this.document.activeElement === editor) this.focus();
    }, 50);
  }

  protected onEditorPaste(event: ClipboardEvent): void {
    if (this.editing() || this.clipboardPending !== 'v') return;
    event.preventDefault();
    this.clipboardPending = null;
    this.pasteText(event.clipboardData?.getData('text/plain') ?? '', false);
    this.focus();
  }

  protected onPaste(event: ClipboardEvent): void {
    if (event.target !== this.scroller().nativeElement || this.readonly()) return;
    event.preventDefault();
    this.pasteText(event.clipboardData?.getData('text/plain') ?? '', false);
  }

  private pasteText(text: string, valuesOnly: boolean): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const sheet = this.workbook.active;
    const sel = this.selection();
    const at = { row: sel.range.top, col: sel.range.left };
    const copy = this.clipboard();
    let target: CyrCellRange;
    if (copy && copy.text.replace(/\r\n/g, '\n') === text.replace(/\r\n/g, '\n')) {
      const source = this.workbook.sheetById(copy.sheet);
      // A single copied cell fills the whole selection.
      const single = copy.cells.length === 1 && copy.cells[0].length === 1;
      const origin = { row: copy.rows[0] ?? copy.range.top, col: copy.range.left, rows: copy.rows };
      target = this.workbook.paste(sheet, at, copy.cells, origin, {
        valuesOnly,
        cut: copy.cut && source && this.holds(copy) ? { sheet: source, range: copy.range } : undefined,
        size: single ? this.visibleSize(this.cellSelection()) : undefined,
        format: this.format(),
      });
      if (copy.cut) this.clipboard.set(null);
    } else {
      // An empty clipboard, or one that holds no text (a picture), pastes nothing.
      if (text === '') return;
      target = this.workbook.pasteText(sheet, at, text, this.format());
    }
    this.changed();
    this.setSelection({ row: target.top, col: target.left }, { row: target.bottom, col: target.right });
    this.announce(cyrFormat(this.t().pasted, rangeRef(target)));
    if (this.workbook.lastProblem) this.showProblem(this.workbook.lastProblem);
  }

  private async clipboardAction(action: 'cut' | 'copy' | 'paste' | 'paste-values'): Promise<void> {
    if (!this.confirmEdit()) return;
    const clipboard = this.browser ? navigator.clipboard : undefined;
    if (action === 'cut' || action === 'copy') {
      const text = this.copySelection(action === 'cut', null);
      await clipboard?.writeText(text).catch(() => undefined);
      this.focus();
      return;
    }
    try {
      const text = (await clipboard?.readText()) ?? this.clipboard()?.text ?? '';
      this.pasteText(text, action === 'paste-values');
    } catch {
      const internal = this.clipboard();
      if (internal) this.pasteText(internal.text, action === 'paste-values');
      else this.announce(this.t().clipboardBlocked);
    }
    this.focus();
  }

  // ------------------------------------------------------------ commands

  protected runTool(action: string): void {
    switch (action) {
      case 'undo':
        this.undo();
        break;
      case 'redo':
        this.redo();
        break;
      case 'bold':
      case 'italic':
      case 'underline':
      case 'strike':
      case 'wrap':
        this.toggleStyle(action);
        break;
      case 'align-left':
      case 'align-center':
      case 'align-right': {
        const align = action.slice(6) as 'left' | 'center' | 'right';
        this.applyStyle({ align: this.activeStyle().align === align ? undefined : align });
        break;
      }
      case 'decimals-':
      case 'decimals+':
        this.changeDecimals(action === 'decimals+' ? 1 : -1);
        break;
      case 'merge':
        this.toggleMerge();
        break;
      case 'filter':
        this.toggleFilter();
        break;
    }
  }

  private toggleStyle(key: 'bold' | 'italic' | 'underline' | 'strike' | 'wrap'): void {
    this.applyStyle({ [key]: this.activeStyle()[key] ? undefined : true });
  }

  private applyStyle(patch: Partial<CyrSpreadsheetCellStyle>): void {
    if (this.readonly()) return;
    this.workbook.styleRange(this.workbook.active, this.selectionRange(), patch);
    this.changed();
  }

  private changeDecimals(step: number): void {
    const { row, col } = this.activeCell();
    const style = this.activeStyle();
    const value = this.workbook.value(this.sheet(), row, col);
    let current = style.decimals;
    if (current === undefined) {
      if (style.format === 'number' || style.format === 'currency') current = 2;
      else if (style.format === 'percent') current = 0;
      else current = typeof value === 'number' ? Math.min(10, (String(value).split('.')[1] ?? '').length) : 0;
    }
    this.applyStyle({ decimals: Math.max(0, Math.min(10, current + step)) });
  }

  private applyBorders(kind: 'all' | 'outer' | 'bottom' | 'none'): void {
    if (this.readonly()) return;
    const range = this.selectionRange();
    const sheet = this.workbook.active;
    this.workbook.transaction(() => {
      for (let row = range.top; row <= range.bottom; row++) {
        for (let col = range.left; col <= range.right; col++) {
          const borders =
            kind === 'none'
              ? undefined
              : kind === 'all'
                ? { top: true, right: true, bottom: true, left: true }
                : kind === 'bottom'
                  ? row === range.bottom
                    ? { ...this.workbook.cell(sheet, row, col)?.style?.borders, bottom: true }
                    : this.workbook.cell(sheet, row, col)?.style?.borders
                  : {
                      ...this.workbook.cell(sheet, row, col)?.style?.borders,
                      ...(row === range.top ? { top: true } : {}),
                      ...(row === range.bottom ? { bottom: true } : {}),
                      ...(col === range.left ? { left: true } : {}),
                      ...(col === range.right ? { right: true } : {}),
                    };
          this.workbook.styleRange(sheet, { top: row, left: col, bottom: row, right: col }, { borders });
        }
      }
    });
    this.changed();
  }

  private toggleMerge(): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const range = this.selectionRange();
    const sheet = this.workbook.active;
    const merged = this.activeMerged();
    const problem = merged ? null : this.workbook.merge(sheet, range);
    if (problem) {
      this.showProblem(problem);
      return;
    }
    if (merged) this.workbook.unmerge(sheet, range);
    this.changed();
    this.setSelection({ row: range.top, col: range.left }, { row: range.bottom, col: range.right });
  }

  private freeze(rows: number, cols: number): void {
    if (this.readonly() || !this.confirmEdit()) return;
    this.workbook.freeze(this.workbook.active, rows, cols);
    this.changed();
    this.applyScroll(0, 0);
  }

  protected openColors(event: Event, target: 'color' | 'background'): void {
    this.colorTarget.set(target);
    this.colorPopover().toggle(event, event.currentTarget as HTMLElement ?? undefined);
  }

  protected applyColor(color: string | null): void {
    this.applyStyle({ [this.colorTarget()]: color ?? undefined });
  }

  private clearSelection(): void {
    if (this.readonly() || !this.confirmEdit()) return;
    this.workbook.clearRange(this.workbook.active, this.selectionRange());
    this.changed();
  }

  private insert(axis: 'row' | 'col', index: number, count: number): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const sheet = this.workbook.active;
    const copy = this.clipboard();
    const held = !!copy && this.holds(copy);
    // Deleting the selected rows with a filter on deletes the ones on show, from the last to the first.
    const spans: [number, number][] = [];
    if (axis === 'row' && count < 0) {
      const range = this.selectionRange();
      for (const row of this.workbook.visibleRows(sheet, range.top, range.bottom).reverse()) {
        const last = spans[spans.length - 1];
        if (last && last[0] === row + 1) (last[0]--, last[1]--);
        else spans.push([row, -1]);
      }
    } else spans.push([index, count]);
    if (spans.some(([at, by]) => this.workbook.locked(sheet, axis, at, by))) {
      this.showProblem({ kind: 'readonly', detail: [] });
      return;
    }
    this.workbook.transaction(() => spans.forEach(([at, by]) => this.workbook.shift(sheet, axis, at, by)));
    if (copy && held) this.followCopy(copy, sheet, axis, spans);
    this.changed();
    const sel = this.selection();
    this.setSelection(this.clampPos(sel.anchor, sheet), this.clampPos(sel.extent, sheet));
    this.focus();
  }

  /** Keeps the copied range on its cells after rows or columns are inserted or deleted around it. */
  private followCopy(copy: Copied, sheet: WbSheet, axis: 'row' | 'col', spans: readonly [number, number][]): void {
    let { rows } = copy;
    let { left, right } = copy.range;
    if (copy.sheet === sheet.id) {
      for (const [index, count] of spans) {
        const move = (at: number) => shiftSpan(at, at, index, count, Infinity)?.[0] ?? -1;
        if (axis === 'row') rows = rows.map(move);
        else [left, right] = [move(left), move(right)];
      }
    }
    const source = this.workbook.sheetById(copy.sheet);
    const distance = rows[0] - copy.rows[0];
    // Lines inserted in the middle of the block, or deleted from it, leave another one: a cut cannot be finished, a copy stays as it was.
    const whole = rows.every((row, r) => row >= 0 && row - copy.rows[r] === distance) && left >= 0 && right - left === copy.range.right - copy.range.left;
    if (!source || !rows.length || !whole) return;
    const cells = rows.map((row) => copy.cells[0].map((_, c) => this.workbook.cell(source, row, left + c)));
    this.clipboard.set({ ...copy, rows, cells, range: { top: copy.range.top + distance, bottom: copy.range.bottom + distance, left, right } });
  }

  private sortSelection(ascending: boolean): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const sheet = this.workbook.active;
    let range = this.selectionRange();
    // A single cell sorts the block of data around it, below its titles.
    const single = this.isSingle(range);
    if (single) range = this.workbook.regionAround(sheet, range.top, range.left);
    this.reportSort(this.workbook.sort(sheet, range, this.activeCell().col, ascending, this.workbook.hasHeader(sheet, range, single)));
  }

  private reportSort(problem: WbProblem | null): void {
    if (problem) {
      this.showProblem(problem);
      return;
    }
    this.changed();
    this.announce(this.t().sorted);
  }

  /** Ctrl+D and Ctrl+R: the first row or column of the selection over the rest of it; with one line selected, the one before it. */
  private fillFromEdge(direction: 'down' | 'right'): void {
    if (!this.confirmEdit()) return;
    const range = this.cellSelection();
    const sheet = this.workbook.active;
    const { rows: height, cols: width } = this.visibleSize(range);
    let source: CyrCellRange;
    let at: Pos;
    let size: { rows: number; cols: number };
    if (direction === 'down') {
      const visible = this.workbook.visibleRows(sheet, range.top, range.bottom);
      const single = visible.length < 2;
      const row = single ? this.rowAxis().step(visible[0] ?? range.top, -1) : visible[0];
      const next = single ? visible[0] : visible[1];
      if (next === undefined || row === next) return;
      source = { ...range, top: row, bottom: row };
      at = { row: next, col: range.left };
      size = { rows: single ? 1 : height - 1, cols: width };
    } else {
      const single = width === 1;
      const col = single ? range.left - 1 : range.left;
      if (col < 0) return;
      source = { ...range, left: col, right: col };
      at = { row: range.top, col: col + 1 };
      size = { rows: height, cols: single ? 1 : width - 1 };
    }
    const rows = this.workbook.visibleRows(sheet, source.top, source.bottom);
    this.workbook.paste(sheet, at, this.workbook.copyRange(sheet, source), { row: source.top, col: source.left, rows }, { size, format: this.format() });
    this.changed();
    if (this.workbook.lastProblem) this.showProblem(this.workbook.lastProblem);
  }

  // ------------------------------------------------------------ filters

  private toggleFilter(): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const sheet = this.workbook.active;
    if (sheet.filterRange) {
      this.workbook.setFilterRange(sheet, null);
    } else {
      let range = this.selectionRange();
      if (range.top === range.bottom || this.isSingle(range)) range = this.workbook.regionAround(sheet, range.top, range.left);
      this.workbook.setFilterRange(sheet, range);
    }
    this.changed();
  }

  private openDropdown(): void {
    const { row, col } = this.activeCell();
    const filter = this.sheet().filterRange;
    if (filter && row === filter.top && col >= filter.left && col <= filter.right) {
      const button = this.document.getElementById(this.cellId(row, col))?.querySelector<HTMLElement>('[data-filter-button]');
      if (button) this.openFilter({ currentTarget: button, target: button } as unknown as Event, col);
      return;
    }
    if (this.activeList()) this.openList();
  }

  protected openFilter(event: Event, col: number): void {
    if (!this.confirmEdit()) return;
    const sheet = this.workbook.active;
    const values = this.workbook.columnValues(sheet, col, this.format());
    const current = sheet.filters.get(col);
    this.filterColumn.set(col);
    this.filterSearch.set('');
    this.filterValues.set(values);
    this.filterChecked.set(new Set(values.filter(({ keys }) => !current || [...keys].some((key) => current.has(key))).map(({ label }) => label)));
    const anchor = ((event.target as HTMLElement | null)?.closest('button') ?? event.currentTarget) as HTMLElement;
    this.filterPopover().show(event, anchor);
  }

  protected toggleFilterValue(value: string, checked: boolean): void {
    const next = new Set(this.filterChecked());
    if (checked) next.add(value);
    else next.delete(value);
    this.filterChecked.set(next);
  }

  protected toggleAllFilterValues(checked: boolean): void {
    this.filterChecked.set(new Set(checked ? this.filterValues().map(({ label }) => label) : []));
  }

  protected applyFilter(): void {
    const col = this.filterColumn();
    if (col === null || !this.confirmEdit()) return;
    const sheet = this.workbook.active;
    const checked = this.filterValues().filter(({ label }) => this.filterChecked().has(label));
    const all = checked.length === this.filterValues().length;
    this.workbook.setFilter(sheet, col, all ? null : new Set(checked.flatMap(({ keys }) => [...keys])));
    this.changed();
    const range = sheet.filterRange;
    const shown = range ? range.bottom - range.top - [...sheet.hiddenRows].filter((row) => row > range.top && row <= range.bottom).length : 0;
    this.announce(cyrFormat(this.t().filtered, shown));
    this.focus();
  }

  protected sortFilterColumn(ascending: boolean): void {
    const col = this.filterColumn();
    const sheet = this.workbook.active;
    if (col === null || !sheet.filterRange || this.readonly() || !this.confirmEdit()) return;
    this.reportSort(this.workbook.sort(sheet, sheet.filterRange, col, ascending, true));
    this.focus();
  }

  protected openList(): void {
    const rect = this.viewRect({ top: this.activeCell().row, left: this.activeCell().col, bottom: this.activeCell().row, right: this.activeCell().col });
    const box = this.scroller().nativeElement.getBoundingClientRect();
    this.listMenu().showAt(box.left + rect.left, box.top + rect.top + rect.height);
  }

  // ------------------------------------------------------------ sheets

  /** Shows another sheet; false when an open edit cannot be confirmed first. */
  protected switchSheet(id: string, focusGrid = true): boolean {
    const current = this.workbook.active;
    if (id === current.id) return true;
    if (!this.confirmEdit()) return false;
    const scroller = this.scroller().nativeElement;
    this.sheetStates.set(current.id, { selection: this.selection(), top: scroller.scrollTop, left: scroller.scrollLeft });
    this.workbook.activeId = id;
    this.version.update((v) => v + 1);
    const saved = this.sheetStates.get(id);
    if (saved) {
      this.selection.set(saved.selection);
    } else {
      this.setSelection({ row: 0, col: 0 });
    }
    afterNextRender(() => this.applyScroll(saved?.top ?? 0, saved?.left ?? 0), { injector: this.injector });
    this.revealTab();
    if (focusGrid) this.focus();
    return true;
  }

  protected addSheet(): void {
    if (!this.confirmEdit()) return;
    const names = new Set(this.workbook.sheets.map((sheet) => sheet.name.toLowerCase()));
    let n = this.workbook.sheets.length + 1;
    while (names.has(cyrFormat(this.t().sheetName, n).toLowerCase())) n++;
    const scroller = this.scroller().nativeElement;
    this.sheetStates.set(this.workbook.activeId, { selection: this.selection(), top: scroller.scrollTop, left: scroller.scrollLeft });
    this.workbook.addSheet(cyrFormat(this.t().sheetName, n));
    this.changed();
    this.setSelection({ row: 0, col: 0 });
    afterNextRender(() => this.applyScroll(0, 0), { injector: this.injector });
  }

  private duplicateSheet(): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const source = this.workbook.active;
    const names = new Set(this.workbook.sheets.map((sheet) => sheet.name.toLowerCase()));
    let name = cyrFormat(this.t().copyOf, source.name);
    for (let i = 2; names.has(name.toLowerCase()); i++) name = `${cyrFormat(this.t().copyOf, source.name)} ${i}`;
    const index = this.workbook.sheets.indexOf(source);
    this.workbook.transaction(() => {
      const copy = this.workbook.addSheet(name);
      Object.assign(copy, {
        rowCount: source.rowCount,
        colCount: source.colCount,
        colWidths: new Map(source.colWidths),
        rowHeights: new Map(source.rowHeights),
        frozenRows: source.frozenRows,
        frozenCols: source.frozenCols,
        merges: source.merges.map((m) => ({ ...m })),
        conditional: [...source.conditional],
      });
      for (const [key, cell] of source.cells) this.workbook.put(copy, Math.floor(key / 16384), key % 16384, { ...cell, computed: undefined });
      this.workbook.moveSheet(copy, index + 1);
    });
    this.changed();
    this.setSelection({ row: 0, col: 0 });
  }

  private moveSheet(step: number): void {
    if (this.readonly() || !this.confirmEdit()) return;
    const sheet = this.workbook.active;
    this.workbook.moveSheet(sheet, this.workbook.sheets.indexOf(sheet) + step);
    this.changed();
  }

  protected readonly canDeleteSheet = computed(() => !this.readonly() && this.sheetList().length > 1);

  protected deleteSheetLabel(name: string): string {
    return cyrFormat(this.t().deleteSheetNamed, name);
  }

  /** Deletes a sheet; Ctrl+Z brings it back, so no confirmation is asked. */
  protected deleteSheet(id: string): void {
    const sheet = this.workbook.sheetById(id);
    if (!sheet || this.workbook.sheets.length < 2 || this.readonly()) return;
    const wasActive = sheet.id === this.workbook.activeId;
    if (wasActive) this.closeEdit();
    else if (!this.confirmEdit()) return;
    this.workbook.deleteSheet(sheet);
    this.changed();
    if (wasActive) this.setSelection({ row: 0, col: 0 });
    this.announce(cyrFormat(this.t().sheetDeleted, sheet.name));
    this.focusTab(this.workbook.activeId);
  }

  protected openSheetMenu(event: MouseEvent, id: string): void {
    if (this.readonly()) return;
    event.preventDefault();
    if (!this.switchSheet(id, false)) return;
    this.sheetMenu().showAt(event.clientX, event.clientY);
  }

  /** Starts over with one empty sheet; Ctrl+Z brings the previous workbook back. */
  private newWorkbook(): void {
    if (this.readonly()) return;
    this.closeEdit();
    this.workbook.transaction(() => {
      for (const sheet of this.workbook.sheets) {
        for (const key of [...sheet.cells.keys()]) this.workbook.put(sheet, Math.floor(key / 16384), key % 16384, undefined);
      }
      const name = cyrFormat(this.t().sheetName, 1);
      const fresh = this.workbook.addSheet(name);
      this.workbook.sheets = [fresh];
      this.workbook.activeId = fresh.id;
    });
    this.sheetStates.clear();
    this.clipboard.set(null);
    this.changed();
    this.setSelection({ row: 0, col: 0 });
    afterNextRender(() => this.applyScroll(0, 0), { injector: this.injector });
    this.announce(this.t().newWorkbookDone);
    this.focus();
  }

  protected startRename(id: string): void {
    if (this.readonly() || !this.confirmEdit()) return;
    this.switchSheet(id, false);
    this.renaming.set(id);
    afterNextRender(
      () => {
        const input = this.renameInput()?.nativeElement;
        input?.focus();
        input?.select();
      },
      { injector: this.injector },
    );
  }

  protected onRenameKeydown(event: KeyboardEvent, id: string): void {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.finishRename(event, id);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.renaming.set(null);
      this.focusTab(id);
    }
  }

  protected finishRename(event: Event, id: string): void {
    if (this.renaming() !== id) return;
    const name = (event.target as HTMLInputElement).value.trim();
    const sheet = this.workbook.sheetById(id);
    this.renaming.set(null);
    if (!sheet || !name || name === sheet.name || this.readonly()) {
      if (event.type !== 'blur') this.focusTab(id);
      return;
    }
    if (this.workbook.sheets.some((other) => other !== sheet && other.name.toLowerCase() === name.toLowerCase())) {
      this.announce(this.t().sheetNameTaken);
      this.problem.set(this.t().sheetNameTaken);
      clearTimeout(this.problemTimer);
      this.problemTimer = setTimeout(() => this.problem.set(null), 3500);
      return;
    }
    this.workbook.renameSheet(sheet, name);
    this.changed();
    if (event.type !== 'blur') this.focusTab(id);
  }

  private focusTab(id: string): void {
    afterNextRender(() => this.tabList()?.nativeElement.querySelector<HTMLElement>(`[data-sheet="${id}"]`)?.focus(), { injector: this.injector });
  }

  /** Keeps the tab of the sheet on show in view when there are more tabs than room. */
  private revealTab(): void {
    afterNextRender(
      () => {
        const list = this.tabList()?.nativeElement;
        const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]')?.parentElement;
        if (!list || !tab) return;
        // Only the tab strip scrolls; scrollIntoView would also move the page around the component.
        const box = list.getBoundingClientRect();
        const rect = tab.getBoundingClientRect();
        if (rect.left < box.left) list.scrollLeft -= box.left - rect.left;
        else if (rect.right > box.right) list.scrollLeft += rect.right - box.right;
      },
      { injector: this.injector },
    );
  }


  // ------------------------------------------------------------ files

  /** The CSV of the menu. A sheet with more cells than a text can hold has nothing to download. */
  private saveCsv(): void {
    try {
      this.exportCsv();
    } catch (problem) {
      if (!(problem instanceof RangeError)) throw problem;
    }
  }

  private pickFile(): void {
    const input = this.document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.csv,.tsv,text/csv,text/tab-separated-values,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (/\.xlsx$/i.test(file.name) || file.type.includes('spreadsheetml')) await this.importXlsx(file);
        else this.importCsv(await file.text());
        this.announce(cyrFormat(this.t().imported, file.name));
      } catch {
        this.problem.set(this.t().importFailed);
        this.announce(this.t().importFailed);
        clearTimeout(this.problemTimer);
        this.problemTimer = setTimeout(() => this.problem.set(null), 4000);
      }
      this.focus();
    });
    input.click();
  }

  private guessDelimiter(text: string): string {
    const line = text.split(/\r?\n/, 1)[0] ?? '';
    const counts = [',', ';', '\t'].map((d) => [d, line.split(d).length] as const);
    return counts.sort((a, b) => b[1] - a[1])[0][0];
  }

  private download(blob: Blob, name: string): void {
    if (!this.browser) return;
    const url = URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
