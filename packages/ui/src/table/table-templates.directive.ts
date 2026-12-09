import { Directive, TemplateRef, inject, input } from '@angular/core';

export interface CyrTableCellContext<TRow> {
  $implicit: TRow;
  row: TRow;
  index: number;
}

/**
 * Column template: `<ng-template cyrTableCell="actions" let-row>…</ng-template>`.
 * To type `row`, pass the table: `<ng-template cyrTableCell="name" [cyrTableCellOf]="table" let-row>`.
 */
@Directive({ selector: 'ng-template[cyrTableCell]' })
export class CyrTableCellDirective<TRow = unknown> {
  readonly key = input.required<string>({ alias: 'cyrTableCell' });
  readonly of = input<{ rows: () => readonly TRow[] } | undefined>(undefined, { alias: 'cyrTableCellOf' });
  readonly template = inject<TemplateRef<CyrTableCellContext<TRow>>>(TemplateRef);

  static ngTemplateContextGuard<TRow>(
    _directive: CyrTableCellDirective<TRow>,
    context: unknown,
  ): context is CyrTableCellContext<TRow> {
    return true;
  }
}

/** Content when there are no rows: `<ng-template cyrTableEmpty>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTableEmpty]' })
export class CyrTableEmptyDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** Content while loading, instead of the spinner: `<ng-template cyrTableLoading>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTableLoading]' })
export class CyrTableLoadingDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/**
 * Detail shown under an expanded row: `<ng-template cyrTableExpansion let-row>…</ng-template>`.
 * Its presence adds the expand button to each row. Pass `[cyrTableExpansionOf]="table"` to type `row`.
 */
@Directive({ selector: 'ng-template[cyrTableExpansion]' })
export class CyrTableExpansionDirective<TRow = any> {
  readonly of = input<{ rows: () => readonly TRow[] } | undefined>(undefined, { alias: 'cyrTableExpansionOf' });
  readonly template = inject<TemplateRef<CyrTableCellContext<TRow>>>(TemplateRef);

  static ngTemplateContextGuard<TRow>(
    _directive: CyrTableExpansionDirective<TRow>,
    context: unknown,
  ): context is CyrTableCellContext<TRow> {
    return true;
  }
}

export interface CyrTableGroupContext<TRow> {
  /** Value shared by the rows of the group. */
  $implicit: unknown;
  /** Rows of the group that pass the search and filters. */
  rows: readonly TRow[];
  count: number;
}

/** Content of each group header row: `<ng-template cyrTableGroupHeader let-value let-count="count">`. */
@Directive({ selector: 'ng-template[cyrTableGroupHeader]' })
export class CyrTableGroupHeaderDirective<TRow = any> {
  readonly of = input<{ rows: () => readonly TRow[] } | undefined>(undefined, { alias: 'cyrTableGroupHeaderOf' });
  readonly template = inject<TemplateRef<CyrTableGroupContext<TRow>>>(TemplateRef);

  static ngTemplateContextGuard<TRow>(
    _directive: CyrTableGroupHeaderDirective<TRow>,
    context: unknown,
  ): context is CyrTableGroupContext<TRow> {
    return true;
  }
}
