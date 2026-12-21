import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrSelectComponent } from '../select/select.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type CyrPaginatorSize, type CyrPaginatorState, type CyrPaginatorVariant } from './paginator.models';

let paginatorSequence = 0;

const BUTTON_BASE =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-ui-1 font-theme text-ui font-ui whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';

const SIZE: Record<CyrPaginatorSize, { box: string; text: string }> = {
  sm: { box: 'h-ui-control-sm min-w-ui-control-sm', text: 'px-ui-2' },
  md: { box: 'h-ui-control-md min-w-ui-control-md', text: 'px-ui-3' },
  lg: { box: 'h-ui-control-lg min-w-ui-control-lg', text: 'px-ui-4' },
};

/**
 * Page navigation: numbered pages, previous and next, optional first and last, the range of
 * rows and the rows-per-page selector. `page` starts at 1. Three styles: `chevron` (default),
 * `label` and `text`. Every text can be replaced through its input.
 */
@Component({
  selector: 'cyr-paginator',
  exportAs: 'cyrPaginator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'select-none cyr-chrome block',
    '[class.hidden]': 'hidden()',
  },
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrSelectComponent],
  template: `
    <nav [class]="navClass()" [attr.aria-label]="ariaLabel() ?? texts().paginator.label">
      @if (startTemplate(); as start) {
        <ng-container [ngTemplateOutlet]="start" [ngTemplateOutletContext]="{ $implicit: state() }" />
      }
      @if (showRange()) {
        <!-- The widest possible label reserves its width, so the buttons do not move while paging. -->
        <span class="inline-grid text-ui text-muted-foreground tabular-nums">
          <span class="invisible col-start-1 row-start-1 whitespace-nowrap" aria-hidden="true">{{ widestRangeLabel() }}</span>
          <span class="col-start-1 row-start-1 whitespace-nowrap text-end" aria-live="polite">{{ rangeLabel() }}</span>
        </span>
      }

      <div class="flex flex-wrap items-center gap-ui-1">
        @if (showFirstLast()) {
          <button
            type="button"
            [class]="navButtonClass()"
            [disabled]="isFirst()"
            [attr.aria-label]="iconNav() ? (firstLabel() ?? texts().paginator.first) : null"
            (click)="go(1)"
          >
            @if (iconNav()) {
              @if (firstIconTemplate(); as icon) {
                <ng-container [ngTemplateOutlet]="icon" />
              } @else {
                <cyr-builtin-icon icon="chevrons-left" />
              }
            } @else {
              <span class="cyr-paginator-label">{{ firstLabel() ?? texts().paginator.firstShort }}</span>
            }
          </button>
        }
        <button
          type="button"
          [class]="navButtonClass()"
          [disabled]="isFirst()"
          [attr.aria-label]="iconNav() ? (previousLabel() ?? texts().paginator.previousPage) : null"
          (click)="go(current() - 1)"
        >
          @if (iconNav()) {
            @if (previousIconTemplate(); as icon) {
              <ng-container [ngTemplateOutlet]="icon" />
            } @else {
              <cyr-builtin-icon icon="chevron-left" />
            }
          } @else {
            <span class="cyr-paginator-label">{{ previousLabel() ?? texts().paginator.previous }}</span>
          }
        </button>

        @if (showPageLinks()) {
          @for (pageNumber of pages(); track $index) {
            <button
              type="button"
              [class]="pageButtonClass(pageNumber === current())"
              [attr.aria-label]="pageLabel(pageNumber)"
              [attr.aria-current]="pageNumber === current() ? 'page' : null"
              (click)="go(pageNumber)"
            >
              <span class="cyr-paginator-label">{{ pageNumber }}</span>
            </button>
          }
        } @else {
          <span class="inline-grid px-ui-2 text-ui text-muted-foreground tabular-nums">
            <span class="invisible col-start-1 row-start-1 whitespace-nowrap" aria-hidden="true">{{ pageCount() }} / {{ pageCount() }}</span>
            <span class="col-start-1 row-start-1 whitespace-nowrap text-center">{{ current() }} / {{ pageCount() }}</span>
          </span>
        }

        <button
          type="button"
          [class]="navButtonClass()"
          [disabled]="isLast()"
          [attr.aria-label]="iconNav() ? (nextLabel() ?? texts().paginator.nextPage) : null"
          (click)="go(current() + 1)"
        >
          @if (iconNav()) {
            @if (nextIconTemplate(); as icon) {
              <ng-container [ngTemplateOutlet]="icon" />
            } @else {
              <cyr-builtin-icon icon="chevron-right" />
            }
          } @else {
            <span class="cyr-paginator-label">{{ nextLabel() ?? texts().paginator.next }}</span>
          }
        </button>
        @if (showFirstLast()) {
          <button
            type="button"
            [class]="navButtonClass()"
            [disabled]="isLast()"
            [attr.aria-label]="iconNav() ? (lastLabel() ?? texts().paginator.last) : null"
            (click)="go(pageCount())"
          >
            @if (iconNav()) {
              @if (lastIconTemplate(); as icon) {
                <ng-container [ngTemplateOutlet]="icon" />
              } @else {
                <cyr-builtin-icon icon="chevrons-right" />
              }
            } @else {
              <span class="cyr-paginator-label">{{ lastLabel() ?? texts().paginator.lastShort }}</span>
            }
          </button>
        }
      </div>

      @if (pageSizeOptions().length > 0) {
        <div class="flex items-center gap-ui-2">
          @if (showRowsPerPageLabel()) {
            <span [id]="rowsLabelId" class="text-ui text-muted-foreground">{{ rowsLabel() }}</span>
          }
          <cyr-select
            class="w-24"
            [options]="pageSizeOptions()"
            [value]="pageSize()"
            [size]="size()"
            [ariaLabel]="showRowsPerPageLabel() ? undefined : rowsLabel()"
            [ariaLabelledBy]="showRowsPerPageLabel() ? rowsLabelId : undefined"
            (valueChange)="changePageSize($event)"
          />
        </div>
      }
      @if (endTemplate(); as end) {
        <ng-container [ngTemplateOutlet]="end" [ngTemplateOutletContext]="{ $implicit: state() }" />
      }
    </nav>
  `,
  styles: `
    /* Centers the glyphs instead of the line box, whose space below the text is larger. */
    .cyr-paginator-label {
      line-height: 1;
      text-box: trim-both cap alphabetic;
    }
  `,
})
export class CyrPaginatorComponent {
  protected readonly texts = inject(CyrI18n).texts;

  /** Current page, starting at 1. Supports two-way binding. */
  readonly page = model(1);
  /** Rows per page. Supports two-way binding. */
  readonly pageSize = model(10);
  readonly total = input.required<number>();
  readonly variant = input<CyrPaginatorVariant>('chevron');
  readonly size = input<CyrPaginatorSize>('md');
  /** How many page numbers are shown around the current one. */
  readonly pageLinks = input(5, { transform: numberAttribute });
  /** Shows the page numbers; without them a `3 / 12` counter is shown. */
  readonly showPageLinks = input(true, { transform: booleanAttribute });
  /** Buttons to go to the first and the last page. */
  readonly showFirstLast = input(false, { transform: booleanAttribute });
  /** Shows the range of rows, such as "11–20 of 57". */
  readonly showRange = input(false, { transform: booleanAttribute });
  /** Options of the rows-per-page selector. Empty hides it. */
  readonly pageSizeOptions = input<readonly number[]>([]);
  /** Shows the rows-per-page text next to the selector; otherwise it is only its accessible name. */
  readonly showRowsPerPageLabel = input(false, { transform: booleanAttribute });
  /** Keeps the paginator visible when there is a single page. */
  readonly alwaysShow = input(true, { transform: booleanAttribute });
  readonly align = input<'start' | 'center' | 'end' | 'between'>('center');

  /** Text of the previous button, or its accessible name in the icon styles. */
  readonly previousLabel = input<string | undefined>(undefined);
  readonly nextLabel = input<string | undefined>(undefined);
  readonly firstLabel = input<string | undefined>(undefined);
  readonly lastLabel = input<string | undefined>(undefined);
  readonly rowsPerPageLabel = input<string | undefined>(undefined);
  /** Template of the range: `{first}`, `{last}`, `{total}`, `{page}` and `{pageCount}` are replaced. */
  readonly rangeTemplate = input<string | undefined>(undefined);
  /** Accessible name of each page button: `{page}` is replaced. */
  readonly pageLabelTemplate = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Emitted when the page or the page size changes. */
  readonly changed = output<CyrPaginatorState>();

  readonly startTemplate = contentChild<TemplateRef<{ $implicit: CyrPaginatorState }>>('start');
  readonly endTemplate = contentChild<TemplateRef<{ $implicit: CyrPaginatorState }>>('end');
  readonly firstIconTemplate = contentChild<TemplateRef<void>>('firsticon');
  readonly previousIconTemplate = contentChild<TemplateRef<void>>('previousicon');
  readonly nextIconTemplate = contentChild<TemplateRef<void>>('nexticon');
  readonly lastIconTemplate = contentChild<TemplateRef<void>>('lasticon');

  readonly rowsLabelId = `cyr-paginator-${++paginatorSequence}-rows`;

  readonly pageCount = computed(() => Math.max(1, Math.ceil(Math.max(0, this.total()) / Math.max(1, this.pageSize()))));

  /**
   * The page that is shown: `page` kept between 1 and the last page. When the total drops (a filter,
   * a deleted row) `page` can point after the end until the app corrects it.
   */
  protected readonly current = computed(() => Math.min(Math.max(1, Math.trunc(this.page()) || 1), this.pageCount()));

  readonly isFirst = computed(() => this.current() <= 1);
  readonly isLast = computed(() => this.current() >= this.pageCount());
  readonly iconNav = computed(() => this.variant() !== 'label');
  readonly hidden = computed(() => !this.alwaysShow() && this.pageCount() <= 1);
  readonly rowsLabel = computed(() => this.rowsPerPageLabel() ?? this.texts().paginator.rowsPerPage);

  readonly state = computed<CyrPaginatorState>(() => ({
    page: this.current(),
    pageSize: this.pageSize(),
    pageCount: this.pageCount(),
    total: this.total(),
    first: (this.current() - 1) * this.pageSize(),
  }));

  readonly pages = computed(() => {
    const count = this.pageCount();
    const links = Math.max(1, this.pageLinks());
    const current = Math.min(this.current(), count);
    let start = Math.max(1, current - Math.floor(links / 2));
    const end = Math.min(count, start + links - 1);
    start = Math.max(1, end - links + 1);
    const pageNumbers: number[] = [];
    for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
      pageNumbers.push(pageNumber);
    }
    return pageNumbers;
  });

  readonly rangeLabel = computed(() => {
    const total = this.total();
    const first = total === 0 ? 0 : (this.current() - 1) * this.pageSize() + 1;
    const last = Math.min(total, this.current() * this.pageSize());
    return this.formatRange(first, last, total, this.current());
  });

  /** Range label with every number as wide as the total, to reserve its width. */
  protected readonly widestRangeLabel = computed(() => {
    const total = this.total();
    return this.formatRange(total, total, total, this.pageCount());
  });

  private formatRange(first: number, last: number, total: number, page: number): string {
    const custom = this.rangeTemplate();
    if (custom === undefined) {
      return cyrFormat(this.texts().paginator.range, first, last, total);
    }
    return custom
      .replaceAll('{first}', String(first))
      .replaceAll('{last}', String(last))
      .replaceAll('{total}', String(total))
      .replaceAll('{pageCount}', String(this.pageCount()))
      .replaceAll('{page}', String(page));
  }

  readonly navClass = computed(() => {
    const justify = {
      start: 'justify-start',
      center: 'justify-center',
      end: 'justify-end',
      between: 'justify-between',
    }[this.align()];
    return cn('flex flex-wrap items-center gap-x-ui-4 gap-y-ui-2', justify);
  });

  readonly navButtonClass = computed(() => {
    const size = SIZE[this.size()];
    const iconOnly = this.iconNav();
    if (this.variant() === 'text') {
      return cn(BUTTON_BASE, size.box, 'rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground');
    }
    return cn(
      BUTTON_BASE,
      size.box,
      !iconOnly && size.text,
      'rounded-md border border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
    );
  });

  pageButtonClass(current: boolean): string {
    const size = SIZE[this.size()];
    if (this.variant() === 'text') {
      return cn(
        BUTTON_BASE,
        size.box,
        'rounded-full px-ui-2 tabular-nums',
        current ? 'bg-primary/15 font-semibold text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
      );
    }
    return cn(
      BUTTON_BASE,
      size.box,
      'rounded-md border px-ui-2 tabular-nums',
      current
        ? 'border-primary bg-primary font-semibold text-primary-foreground'
        : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
    );
  }

  pageLabel(pageNumber: number): string {
    const custom = this.pageLabelTemplate();
    if (custom !== undefined) {
      return custom.replaceAll('{page}', String(pageNumber));
    }
    return cyrFormat(this.texts().paginator.page, pageNumber);
  }

  go(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.pageCount() || nextPage === this.page()) {
      return;
    }
    this.page.set(nextPage);
    this.changed.emit(this.state());
  }

  changePageSize(value: unknown): void {
    const size = Number(value);
    if (!Number.isInteger(size) || size < 1 || size === this.pageSize()) {
      return;
    }
    // Keeps the first visible row on screen.
    const firstRow = (this.current() - 1) * this.pageSize();
    this.pageSize.set(size);
    this.page.set(Math.floor(firstRow / size) + 1);
    this.changed.emit(this.state());
  }
}
