import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'table',
  name: 'Table',
  category: 'data',
  descriptionKey: 'components.table.description',
  importStatement: `import { CyrTableCellDirective, CyrTableComponent, CyrTableEmptyDirective, CyrTableExpansionDirective } from '@cyrvane/ui';`,
  selector: 'cyr-table',
  usageHtml: `<cyr-table [columns]="columns" [rows]="people" />`,
  api: [
    {
      name: 'columns',
      type: 'InputSignal<readonly CyrTableColumn<TRow>[]>',
      descriptionKey: 'components.table.api.columns',
    },
    {
      name: 'rows',
      type: 'InputSignal<readonly TRow[]>',
      descriptionKey: 'components.table.api.rows',
    },
    {
      name: 'rowKey',
      type: 'InputSignal<string | ((row: TRow) => unknown)>',
      defaultValue: `'id'`,
      descriptionKey: 'components.table.api.rowKey',
    },
    {
      name: 'sort',
      type: 'ModelSignal<CyrTableSort | null>',
      defaultValue: 'null',
      descriptionKey: 'components.table.api.sort',
    },
    {
      name: 'paginator',
      type: 'InputSignal<boolean>',
      defaultValue: 'false',
      descriptionKey: 'components.table.api.paginator',
    },
    {
      name: 'page',
      type: 'ModelSignal<number>',
      defaultValue: '1',
      descriptionKey: 'components.table.api.page',
    },
    {
      name: 'pageSize',
      type: 'ModelSignal<number>',
      defaultValue: '10',
      descriptionKey: 'components.table.api.pageSize',
    },
    {
      name: 'pageSizeOptions',
      type: 'InputSignal<readonly number[]>',
      defaultValue: '[]',
      descriptionKey: 'components.table.api.pageSizeOptions',
    },
    {
      name: 'lazy',
      type: 'InputSignal<boolean>',
      defaultValue: 'false',
      descriptionKey: 'components.table.api.lazy',
    },
    {
      name: 'totalRecords',
      type: 'InputSignal<number | undefined>',
      descriptionKey: 'components.table.api.totalRecords',
    },
    {
      name: 'selectionMode',
      type: `'none' | 'single' | 'multiple'`,
      defaultValue: `'none'`,
      descriptionKey: 'components.table.api.selectionMode',
    },
    {
      name: 'selection',
      type: 'ModelSignal<readonly TRow[]>',
      defaultValue: '[]',
      descriptionKey: 'components.table.api.selection',
    },
    {
      name: 'loading',
      type: 'InputSignal<boolean>',
      defaultValue: 'false',
      descriptionKey: 'components.table.api.loading',
    },
    {
      name: 'loadingMode',
      type: "InputSignal<'overlay' | 'skeleton'>",
      defaultValue: "'overlay'",
      descriptionKey: 'components.table.api.loadingMode',
    },
    {
      name: 'loadingRows',
      type: 'InputSignal<number | undefined>',
      defaultValue: 'undefined',
      descriptionKey: 'components.table.api.loadingRows',
    },
    {
      name: 'emptyMessage',
      type: 'InputSignal<string | undefined>',
      descriptionKey: 'components.table.api.emptyMessage',
    },
    {
      name: 'caption',
      type: 'InputSignal<string | undefined>',
      descriptionKey: 'components.table.api.caption',
    },
    {
      name: 'striped',
      type: 'InputSignal<boolean>',
      defaultValue: 'false',
      descriptionKey: 'components.table.api.striped',
    },
    {
      name: 'size',
      type: `'sm' | 'md'`,
      defaultValue: `'md'`,
      descriptionKey: 'components.table.api.size',
    },
    { name: 'sortMode', type: `'single' | 'multiple'`, defaultValue: `'single'`, descriptionKey: 'components.table.api.sortMode' },
    { name: 'sorts', type: `CyrTableSort[]`, defaultValue: `[]`, descriptionKey: 'components.table.api.sorts' },
    { name: 'searchable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.searchable' },
    { name: 'searchPlaceholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.searchPlaceholder' },
    { name: 'search', type: `string`, defaultValue: `''`, descriptionKey: 'components.table.api.search' },
    { name: 'searchKeys', type: `string[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.searchKeys' },
    { name: 'filters', type: `CyrTableFilters`, defaultValue: `{}`, descriptionKey: 'components.table.api.filters' },
    { name: 'filterDisplay', type: `'row' | 'menu'`, defaultValue: `'row'`, descriptionKey: 'components.table.api.filterDisplay' },
    { name: 'expandedKeys', type: `unknown[]`, defaultValue: `[]`, descriptionKey: 'components.table.api.expandedKeys' },
    { name: 'singleExpand', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.singleExpand' },
    { name: 'hiddenColumns', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.table.api.hiddenColumns' },
    { name: 'headerGroups', type: `CyrTableHeaderGroup[]`, defaultValue: `[]`, descriptionKey: 'components.table.api.headerGroups' },
    { name: 'scrollHeight', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.scrollHeight' },
    { name: 'minWidth', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.minWidth' },
    { name: 'fixedLayout', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.fixedLayout' },
    { name: 'gridlines', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.gridlines' },
    { name: 'editMode', type: `'none' | 'cell' | 'row'`, defaultValue: `'none'`, descriptionKey: 'components.table.api.editMode' },
    { name: 'groupBy', type: `string | ((row: TRow) => unknown) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.groupBy' },
    { name: 'collapsibleGroups', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.collapsibleGroups' },
    { name: 'collapsedGroups', type: `unknown[]`, defaultValue: `[]`, descriptionKey: 'components.table.api.collapsedGroups' },
    { name: 'virtualRowHeight', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.virtualRowHeight' },
    { name: 'resizableColumns', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.resizableColumns' },
    { name: 'columnWidths', type: `Record<string, string>`, defaultValue: `{}`, descriptionKey: 'components.table.api.columnWidths' },
    { name: 'reorderableColumns', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.reorderableColumns' },
    { name: 'columnOrder', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.table.api.columnOrder' },
    { name: 'reorderableRows', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.table.api.reorderableRows' },
    { name: 'focusableRows', type: `boolean | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.focusableRows' },
    { name: 'contextRow', type: `TRow | null`, defaultValue: `null`, descriptionKey: 'components.table.api.contextRow' },
    { name: 'stateKey', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table.api.stateKey' },
    { name: 'stateStorage', type: `'local' | 'session'`, defaultValue: `'local'`, descriptionKey: 'components.table.api.stateStorage' },
  ],
  emitters: [
    {
      name: 'rowClick',
      parameters: 'row: TRow',
      descriptionKey: 'components.table.emitters.rowClick',
    },
    { name: 'cellEdit', parameters: 'CyrTableCellEditEvent<TRow>', descriptionKey: 'components.table.emitters.cellEdit' },
    { name: 'rowEdit', parameters: 'CyrTableRowEditEvent<TRow>', descriptionKey: 'components.table.emitters.rowEdit' },
    { name: 'rowReorder', parameters: 'CyrTableRowReorderEvent<TRow>', descriptionKey: 'components.table.emitters.rowReorder' },
    { name: 'rowContextMenu', parameters: 'CyrTableRowContextMenuEvent<TRow>', descriptionKey: 'components.table.emitters.rowContextMenu' },
  ],
  templates: [
    {
      name: 'cyrTableCell',
      type: 'TemplateRef<CyrTableCellContext<TRow>>',
      descriptionKey: 'components.table.templates.cell',
    },
    {
      name: 'cyrTableEmpty',
      type: 'TemplateRef<void>',
      descriptionKey: 'components.table.templates.empty',
    },
    {
      name: 'cyrTableLoading',
      type: 'TemplateRef<void>',
      descriptionKey: 'components.table.templates.loading',
    },
    {
      name: 'cyrTableExpansion',
      type: 'TemplateRef<CyrTableCellContext<TRow>>',
      descriptionKey: 'components.table.templates.expansion',
    },
    {
      name: '[cyrTableToolbar]',
      type: 'ng-content',
      descriptionKey: 'components.table.templates.toolbar',
    },
    {
      name: 'cyrTableGroupHeader',
      type: 'TemplateRef<CyrTableGroupContext<TRow>>',
      descriptionKey: 'components.table.templates.groupHeader',
    },
  ],
  interfaces: [
    {
      name: 'CyrTableColumn<TRow>',
      descriptionKey: 'components.table.interfaces.column.description',
      props: [
        { name: 'key', type: 'string', descriptionKey: 'components.table.interfaces.column.key' },
        { name: 'header', type: 'string', descriptionKey: 'components.table.interfaces.column.header' },
        { name: 'sortable', type: 'boolean', descriptionKey: 'components.table.interfaces.column.sortable' },
        {
          name: 'align',
          type: `'left' | 'center' | 'right'`,
          descriptionKey: 'components.table.interfaces.column.align',
        },
        { name: 'width', type: 'string', descriptionKey: 'components.table.interfaces.column.width' },
        {
          name: 'value',
          type: '(row: TRow) => string | number | null | undefined',
          descriptionKey: 'components.table.interfaces.column.value',
        },
        { name: 'filter', type: `'text' | 'number' | 'select'`, descriptionKey: 'components.table.interfaces.column.filter' },
        { name: 'filterOptions', type: '{ label: string; value: string | number }[]', descriptionKey: 'components.table.interfaces.column.filterOptions' },
        { name: 'filterPlaceholder', type: 'string', descriptionKey: 'components.table.interfaces.column.filterPlaceholder' },
        { name: 'fixed', type: `'start' | 'end'`, descriptionKey: 'components.table.interfaces.column.fixed' },
        { name: 'footer', type: 'string', descriptionKey: 'components.table.interfaces.column.footer' },
        { name: 'editor', type: `'text' | 'number' | 'select'`, descriptionKey: 'components.table.interfaces.column.editor' },
        { name: 'editorOptions', type: '{ label: string; value: string | number }[]', descriptionKey: 'components.table.interfaces.column.editorOptions' },
        { name: 'exportable', type: 'boolean', descriptionKey: 'components.table.interfaces.column.exportable' },
      ],
    },
    {
      name: 'CyrTableSort',
      descriptionKey: 'components.table.interfaces.sort.description',
      props: [
        { name: 'key', type: 'string', descriptionKey: 'components.table.interfaces.sort.key' },
        { name: 'direction', type: `'asc' | 'desc'`, descriptionKey: 'components.table.interfaces.sort.direction' },
      ],
    },
    {
      name: 'CyrTableFilter',
      descriptionKey: 'components.table.interfaces.filter.description',
      props: [
        { name: 'value', type: 'string | number | null', descriptionKey: 'components.table.interfaces.filter.value' },
        { name: 'match', type: 'CyrTableMatch', descriptionKey: 'components.table.interfaces.filter.match' },
      ],
    },
    {
      name: 'CyrTableHeaderGroup',
      descriptionKey: 'components.table.interfaces.headerGroup.description',
      props: [
        { name: 'header', type: 'string', descriptionKey: 'components.table.interfaces.headerGroup.header' },
        { name: 'span', type: 'number', descriptionKey: 'components.table.interfaces.headerGroup.span' },
        { name: 'align', type: `'left' | 'center' | 'right'`, descriptionKey: 'components.table.interfaces.headerGroup.align' },
      ],
    },
    {
      name: 'CyrTableCellEditEvent<TRow>',
      descriptionKey: 'components.table.interfaces.cellEdit.description',
      props: [
        { name: 'row', type: 'TRow', descriptionKey: 'components.table.interfaces.cellEdit.row' },
        { name: 'key', type: 'string', descriptionKey: 'components.table.interfaces.cellEdit.key' },
        { name: 'value', type: 'unknown', descriptionKey: 'components.table.interfaces.cellEdit.value' },
        { name: 'previous', type: 'unknown', descriptionKey: 'components.table.interfaces.cellEdit.previous' },
      ],
    },
    {
      name: 'CyrTableRowEditEvent<TRow>',
      descriptionKey: 'components.table.interfaces.rowEdit.description',
      props: [
        { name: 'row', type: 'TRow', descriptionKey: 'components.table.interfaces.rowEdit.row' },
        { name: 'changes', type: 'Record<string, unknown>', descriptionKey: 'components.table.interfaces.rowEdit.changes' },
      ],
    },
    {
      name: 'CyrTableCsvOptions',
      descriptionKey: 'components.table.interfaces.csv.description',
      props: [
        { name: 'rows', type: `'filtered' | 'page' | 'selected' | 'all'`, descriptionKey: 'components.table.interfaces.csv.rows' },
        { name: 'separator', type: 'string', descriptionKey: 'components.table.interfaces.csv.separator' },
        { name: 'fileName', type: 'string', descriptionKey: 'components.table.interfaces.csv.fileName' },
        { name: 'escapeFormulas', type: 'boolean', descriptionKey: 'components.table.interfaces.csv.escapeFormulas' },
      ],
    },
    {
      name: 'CyrTableRowReorderEvent<TRow>',
      descriptionKey: 'components.table.interfaces.rowReorder.description',
      props: [
        { name: 'rows', type: 'TRow[]', descriptionKey: 'components.table.interfaces.rowReorder.rows' },
        { name: 'previousIndex', type: 'number', descriptionKey: 'components.table.interfaces.rowReorder.previousIndex' },
        { name: 'currentIndex', type: 'number', descriptionKey: 'components.table.interfaces.rowReorder.currentIndex' },
      ],
    },
    {
      name: 'CyrTableRowContextMenuEvent<TRow>',
      descriptionKey: 'components.table.interfaces.rowContextMenu.description',
      props: [
        { name: 'row', type: 'TRow', descriptionKey: 'components.table.interfaces.rowContextMenu.row' },
        { name: 'event', type: 'MouseEvent', descriptionKey: 'components.table.interfaces.rowContextMenu.event' },
      ],
    },
    {
      name: 'CyrTableState',
      descriptionKey: 'components.table.interfaces.state.description',
      props: [
        { name: 'sort / sorts', type: 'CyrTableSort | null / CyrTableSort[]', descriptionKey: 'components.table.interfaces.state.sort' },
        { name: 'filters / search', type: 'CyrTableFilters / string', descriptionKey: 'components.table.interfaces.state.filters' },
        { name: 'page / pageSize', type: 'number', descriptionKey: 'components.table.interfaces.state.page' },
        { name: 'hiddenColumns / columnOrder', type: 'string[]', descriptionKey: 'components.table.interfaces.state.columns' },
        { name: 'columnWidths', type: 'Record<string, string>', descriptionKey: 'components.table.interfaces.state.columnWidths' },
        { name: 'collapsedGroups', type: 'unknown[]', descriptionKey: 'components.table.interfaces.state.collapsedGroups' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.table.examples.basic.title',
      descriptionKey: 'components.table.examples.basic.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];`,
      keyboard: [],
    },
    {
      id: 'sort',
      titleKey: 'components.table.examples.sort.title',
      descriptionKey: 'components.table.examples.sort.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" [(sort)]="sort" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role', sortable: true },
  { key: 'age', header: 'Age', sortable: true, align: 'right', width: '6rem' },
];
readonly sort = signal<CyrTableSort | null>(null);`,
      keyboard: [],
    },
    {
      id: 'pagination',
      titleKey: 'components.table.examples.pagination.title',
      descriptionKey: 'components.table.examples.pagination.description',
      usageHtml: `<cyr-table
  [columns]="columns"
  [rows]="people"
  paginator
  [pageSizeOptions]="[5, 10, 25]"
  [(page)]="page"
  [(pageSize)]="pageSize"
/>`,
      keyboard: [],
    },
    {
      id: 'selection',
      titleKey: 'components.table.examples.selection.title',
      descriptionKey: 'components.table.examples.selection.description',
      usageHtml: `<cyr-table
  [columns]="columns"
  [rows]="people"
  selectionMode="multiple"
  [(selection)]="selected"
/>`,
      keyboard: [],
    },
    {
      id: 'templates',
      titleKey: 'components.table.examples.templates.title',
      descriptionKey: 'components.table.examples.templates.description',
      usageHtml: `<cyr-table #table [columns]="columns" [rows]="people">
  <ng-template cyrTableCell="status" [cyrTableCellOf]="table" let-row>
    <cyr-tag [label]="row.status" [severity]="statusSeverity(row.status)" />
  </ng-template>
  <ng-template cyrTableCell="actions" [cyrTableCellOf]="table" let-row>
    <cyr-button size="sm" variant="ghost" (pressed)="edit(row)">Edit</cyr-button>
  </ng-template>
</cyr-table>`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.table.examples.loading.title',
      descriptionKey: 'components.table.examples.loading.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people()" [loading]="loading()">
  <cyr-button cyrTableToolbar icon="refresh" label="Refresh" [disabled]="loading()" (pressed)="refresh()" />
</cyr-table>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
  { key: 'age', header: 'Age', align: 'right', width: '6rem' },
];
readonly people = signal<Person[]>(PEOPLE);
readonly loading = signal(false);

refresh(): void {
  this.loading.set(true);
  // Stands for a request to the server.
  setTimeout(() => {
    this.people.set(PEOPLE);
    this.loading.set(false);
  }, 1500);
}`,
      keyboard: [],
    },
    {
      id: 'loading-skeleton',
      titleKey: 'components.table.examples.loading-skeleton.title',
      descriptionKey: 'components.table.examples.loading-skeleton.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people()" [loading]="loading()" loadingMode="skeleton">
  <cyr-button cyrTableToolbar icon="refresh" label="Refresh" [disabled]="loading()" (pressed)="refresh()" />
</cyr-table>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
  { key: 'age', header: 'Age', align: 'right', width: '6rem' },
];
readonly people = signal<Person[]>(PEOPLE);
readonly loading = signal(false);

refresh(): void {
  this.loading.set(true);
  // Stands for a request to the server.
  setTimeout(() => {
    this.people.set(PEOPLE);
    this.loading.set(false);
  }, 1500);
}`,
      keyboard: [],
    },
    {
      id: 'empty',
      titleKey: 'components.table.examples.empty.title',
      descriptionKey: 'components.table.examples.empty.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people()" [loading]="loading()">
  <cyr-button cyrTableToolbar variant="outline" [disabled]="loading()" (pressed)="load(false)">Load people</cyr-button>
  <cyr-button cyrTableToolbar variant="outline" [disabled]="loading()" (pressed)="load(true)">Load nothing</cyr-button>
  <ng-template cyrTableEmpty>No people match this request.</ng-template>
</cyr-table>`,
      usageTs: `readonly people = signal<Person[]>(PEOPLE);
readonly loading = signal(false);

load(empty: boolean): void {
  this.loading.set(true);
  // Stands for a request to the server that may return no rows.
  setTimeout(() => {
    this.people.set(empty ? [] : PEOPLE);
    this.loading.set(false);
  }, 1500);
}`,
      keyboard: [],
    },
    {
      id: 'lazy',
      titleKey: 'components.table.examples.lazy.title',
      descriptionKey: 'components.table.examples.lazy.description',
      usageHtml: `<cyr-table
  lazy
  paginator
  [columns]="columns"
  [rows]="people.value()?.items ?? []"
  [totalRecords]="people.value()?.total ?? 0"
  [loading]="people.isLoading()"
  [(sort)]="sort"
  [(page)]="page"
  [(pageSize)]="pageSize"
/>`,
      usageTs: `readonly sort = signal<CyrTableSort | null>(null);
readonly page = signal(1);
readonly pageSize = signal(10);

readonly people = httpResource<Page<Person>>(() => ({
  url: '/api/people',
  params: {
    page: this.page(),
    pageSize: this.pageSize(),
    ...(this.sort() ? { sort: this.sort()!.key, direction: this.sort()!.direction } : {}),
  },
}));`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.table.examples.filter.title',
      descriptionKey: 'components.table.examples.filter.description',
      usageHtml: `<cyr-table
  [columns]="columns"
  [rows]="people"
  searchable
  [(search)]="search"
  [(filters)]="filters"
/>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', sortable: true, filter: 'text', filterPlaceholder: 'Any name' },
  { key: 'role', header: 'Role', filter: 'select' },
  { key: 'city', header: 'City', filter: 'text' },
  { key: 'age', header: 'Age', align: 'right', width: '7rem', filter: 'number' },
];
readonly search = signal('');
readonly filters = signal<CyrTableFilters>({});`,
      keyboard: [],
    },
    {
      id: 'filter-menu',
      titleKey: 'components.table.examples.filter-menu.title',
      descriptionKey: 'components.table.examples.filter-menu.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" filterDisplay="menu" [(filters)]="filters" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', filter: 'text' },
  { key: 'role', header: 'Role', filter: 'select' },
  { key: 'age', header: 'Age', align: 'right', width: '8rem', filter: 'number' },
];
readonly filters = signal<CyrTableFilters>({ age: { value: 30, match: 'gte' } });`,
      keyboard: [],
    },
    {
      id: 'multi-sort',
      titleKey: 'components.table.examples.multi-sort.title',
      descriptionKey: 'components.table.examples.multi-sort.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" sortMode="multiple" [(sorts)]="sorts" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role', sortable: true },
  { key: 'city', header: 'City', sortable: true },
  { key: 'age', header: 'Age', sortable: true, align: 'right', width: '6rem' },
];
readonly sorts = signal<readonly CyrTableSort[]>([
  { key: 'role', direction: 'asc' },
  { key: 'age', direction: 'desc' },
]);`,
      keyboard: [],
    },
    {
      id: 'scroll',
      titleKey: 'components.table.examples.scroll.title',
      descriptionKey: 'components.table.examples.scroll.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" scrollHeight="18rem" minWidth="56rem" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', width: '9rem', fixed: 'start' },
  { key: 'role', header: 'Role', width: '10rem' },
  { key: 'city', header: 'City', width: '10rem' },
  { key: 'email', header: 'Email', width: '14rem', value: (person) => \`\${person.name.toLowerCase()}@mail.test\` },
  { key: 'age', header: 'Age', width: '6rem', align: 'right' },
  { key: 'status', header: 'Status', width: '7rem', fixed: 'end' },
];`,
      keyboard: [],
    },
    {
      id: 'expansion',
      titleKey: 'components.table.examples.expansion.title',
      descriptionKey: 'components.table.examples.expansion.description',
      usageHtml: `<cyr-table #table [columns]="columns" [rows]="people" [(expandedKeys)]="expanded">
  <ng-template cyrTableExpansion [cyrTableExpansionOf]="table" let-row>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt class="text-muted-foreground">Age</dt>
      <dd>{{ row.age }}</dd>
      <dt class="text-muted-foreground">Status</dt>
      <dd>{{ row.status }}</dd>
    </dl>
  </ng-template>
</cyr-table>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
readonly expanded = signal<readonly unknown[]>([]);`,
      keyboard: [],
    },
    {
      id: 'columns',
      titleKey: 'components.table.examples.columns.title',
      descriptionKey: 'components.table.examples.columns.description',
      usageHtml: `<cyr-table
  [columns]="columns"
  [rows]="people"
  gridlines
  [headerGroups]="groups"
  [(hiddenColumns)]="hidden"
>
  <cyr-multi-select cyrTableToolbar class="w-64" label="Hidden columns" [options]="columnOptions" [(value)]="hidden" />
</cyr-table>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', footer: 'Total' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
  { key: 'age', header: 'Age', align: 'right', footer: 'Avg 34' },
];
readonly groups: CyrTableHeaderGroup[] = [
  { header: 'Person', span: 2 },
  { header: 'Details', span: 2 },
];
readonly columnOptions = this.columns.map((column) => ({ value: column.key, label: column.header }));
readonly hidden = signal<readonly string[]>([]);`,
      keyboard: [],
    },
    {
      id: 'cell-edit',
      titleKey: 'components.table.examples.cell-edit.title',
      descriptionKey: 'components.table.examples.cell-edit.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people()" editMode="cell" (cellEdit)="onCellEdit($event)" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', editor: 'text' },
  { key: 'role', header: 'Role', editor: 'select' },
  { key: 'age', header: 'Age', align: 'right', width: '7rem', editor: 'number' },
];
readonly people = signal<Person[]>(PEOPLE);

onCellEdit({ row, key, value }: CyrTableCellEditEvent<Person>): void {
  this.people.update((people) => people.map((person) => (person === row ? { ...person, [key]: value } : person)));
}`,
      keyboard: [],
    },
    {
      id: 'row-edit',
      titleKey: 'components.table.examples.row-edit.title',
      descriptionKey: 'components.table.examples.row-edit.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people()" editMode="row" (rowEdit)="onRowEdit($event)" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', editor: 'text' },
  { key: 'role', header: 'Role', editor: 'select' },
  { key: 'age', header: 'Age', align: 'right', width: '7rem', editor: 'number' },
];
readonly people = signal<Person[]>(PEOPLE);

onRowEdit({ row, changes }: CyrTableRowEditEvent<Person>): void {
  this.people.update((people) => people.map((person) => (person === row ? { ...person, ...changes } : person)));
}`,
      keyboard: [],
    },
    {
      id: 'groups',
      titleKey: 'components.table.examples.groups.title',
      descriptionKey: 'components.table.examples.groups.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" groupBy="role" collapsibleGroups [(collapsedGroups)]="collapsed" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'city', header: 'City' },
  { key: 'age', header: 'Age', align: 'right', width: '6rem' },
];
readonly collapsed = signal<readonly unknown[]>([]);`,
      keyboard: [],
    },
    {
      id: 'export',
      titleKey: 'components.table.examples.export.title',
      descriptionKey: 'components.table.examples.export.description',
      usageHtml: `<cyr-table #table [columns]="columns" [rows]="people" searchable>
  <cyr-button cyrTableToolbar variant="outline" (pressed)="table.exportCsv({ fileName: 'people.csv' })">Export CSV</cyr-button>
</cyr-table>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];`,
      keyboard: [],
    },
    {
      id: 'virtual',
      titleKey: 'components.table.examples.virtual.title',
      descriptionKey: 'components.table.examples.virtual.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="items" scrollHeight="20rem" [virtualRowHeight]="40" />`,
      usageTs: `readonly columns: CyrTableColumn<Item>[] = [
  { key: 'id', header: '#', align: 'right', width: '6rem' },
  { key: 'name', header: 'Name', sortable: true },
  { key: 'stock', header: 'Stock', align: 'right', sortable: true },
];
readonly items = Array.from({ length: 10000 }, (_, index) => ({
  id: index + 1,
  name: \`Item \${index + 1}\`,
  stock: (index * 37) % 500,
}));`,
      keyboard: [],
    },
    {
      id: 'column-layout',
      titleKey: 'components.table.examples.column-layout.title',
      descriptionKey: 'components.table.examples.column-layout.description',
      usageHtml: `<cyr-table
  [columns]="columns"
  [rows]="people"
  resizableColumns
  reorderableColumns
  [(columnWidths)]="widths"
  [(columnOrder)]="order"
/>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
  { key: 'age', header: 'Age', align: 'right', width: '6rem' },
];
readonly widths = signal<Record<string, string>>({});
readonly order = signal<readonly string[]>([]);`,
      keyboard: [],
    },
    {
      id: 'row-reorder',
      titleKey: 'components.table.examples.row-reorder.title',
      descriptionKey: 'components.table.examples.row-reorder.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="tasks()" reorderableRows (rowReorder)="tasks.set($event.rows)" />`,
      usageTs: `readonly columns: CyrTableColumn<Task>[] = [
  { key: 'title', header: 'Task' },
  { key: 'owner', header: 'Owner' },
];
readonly tasks = signal<Task[]>(TASKS);`,
      keyboard: [],
    },
    {
      id: 'context-menu',
      titleKey: 'components.table.examples.context-menu.title',
      descriptionKey: 'components.table.examples.context-menu.description',
      usageHtml: `<cyr-context-menu [items]="actions" ariaLabel="Row actions" (itemClick)="onAction($event)">
  <cyr-table [columns]="columns" [rows]="people()" [focusableRows]="true" [(contextRow)]="target" />
</cyr-context-menu>`,
      usageTs: `readonly actions: CyrMenuItem[] = [
  { id: 'top', label: 'Move to top' },
  { id: 'remove', label: 'Remove' },
];
readonly people = signal<Person[]>(PEOPLE);
readonly target = signal<Person | null>(null);

onAction({ item }: CyrMenuItemClickEvent): void {
  const row = this.target();
  if (!row) {
    return;
  }
  const others = this.people().filter((person) => person !== row);
  this.people.set(item.id === 'top' ? [row, ...others] : others);
}`,
      keyboard: [],
    },
    {
      id: 'state',
      titleKey: 'components.table.examples.state.title',
      descriptionKey: 'components.table.examples.state.description',
      usageHtml: `<cyr-table #table [columns]="columns" [rows]="people" stateKey="people-table" searchable paginator [pageSize]="5">
  <cyr-button cyrTableToolbar variant="outline" (pressed)="table.clearState()">Forget view</cyr-button>
</cyr-table>`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role', sortable: true },
  { key: 'city', header: 'City' },
];`,
      keyboard: [],
    },
    {
      id: 'keyboard',
      titleKey: 'components.table.examples.keyboard.title',
      descriptionKey: 'components.table.examples.keyboard.description',
      usageHtml: `<cyr-table [columns]="columns" [rows]="people" selectionMode="multiple" [(selection)]="selected" />`,
      usageTs: `readonly columns: CyrTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
readonly selected = signal<readonly Person[]>([]);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.table.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowDown / ArrowUp', descriptionKey: 'components.table.accessibility.rowMove' },
      { key: 'Home / End', descriptionKey: 'components.table.accessibility.rowEnds' },
      { key: 'Space', descriptionKey: 'components.table.accessibility.rowToggle' },
      { key: 'Shift + ArrowDown / ArrowUp', descriptionKey: 'components.table.accessibility.rowRange' },
      { key: 'Ctrl + Shift + Home / End', descriptionKey: 'components.table.accessibility.rowRangeEnds' },
      { key: 'Ctrl + A', descriptionKey: 'components.table.accessibility.rowAll' },
      { key: 'ContextMenu / Shift + F10', descriptionKey: 'components.table.accessibility.rowMenu' },
      { key: 'Alt + ArrowLeft / ArrowRight', descriptionKey: 'components.table.accessibility.columnMove' },
      { key: 'ArrowLeft / ArrowRight', descriptionKey: 'components.table.accessibility.columnResize' },
    ],
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.table.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.table.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.table.accessibility.space' },
    ],
  },
};
