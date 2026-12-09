import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tree-table',
  name: 'Tree Table',
  category: 'data',
  descriptionKey: 'components.tree-table.description',
  importStatement: `import { CyrTreeTableComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tree-table',
  usageHtml: `<cyr-tree-table [value]="nodes" [columns]="columns" />`,
  api: [
    { name: 'value', type: `readonly CyrTreeTableNode<T>[]`, defaultValue: `—`, descriptionKey: 'components.tree-table.api.value' },
    { name: 'columns', type: `readonly CyrTableColumn<T>[]`, defaultValue: `—`, descriptionKey: 'components.tree-table.api.columns' },
    { name: 'selectionMode', type: `'none' | 'single' | 'multiple' | 'checkbox'`, defaultValue: `'none'`, descriptionKey: 'components.tree-table.api.selectionMode' },
    { name: 'selection', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.selection' },
    { name: 'expandedKeys', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.expandedKeys' },
    { name: 'sort', type: `CyrTableSort | null`, defaultValue: `null`, descriptionKey: 'components.tree-table.api.sort' },
    { name: 'sortMode', type: `'single' | 'multiple'`, defaultValue: `'single'`, descriptionKey: 'components.tree-table.api.sortMode' },
    { name: 'sorts', type: `CyrTableSort[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.sorts' },
    { name: 'filters', type: `CyrTableFilters`, defaultValue: `{}`, descriptionKey: 'components.tree-table.api.filters' },
    { name: 'filterDisplay', type: `'row' | 'menu'`, defaultValue: `'row'`, descriptionKey: 'components.tree-table.api.filterDisplay' },
    { name: 'filterScope', type: `'branch' | 'node'`, defaultValue: `'branch'`, descriptionKey: 'components.tree-table.api.filterScope' },
    { name: 'hiddenColumns', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.hiddenColumns' },
    { name: 'headerGroups', type: `CyrTableHeaderGroup[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.headerGroups' },
    { name: 'minWidth', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.minWidth' },
    { name: 'scrollHeight', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.scrollHeight' },
    { name: 'emptyMessage', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.emptyMessage' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.ariaLabel' },
    { name: 'caption', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.caption' },
    { name: 'size', type: `'sm' | 'md'`, defaultValue: `'md'`, descriptionKey: 'components.tree-table.api.size' },
    { name: 'striped', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.striped' },
    { name: 'gridlines', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.gridlines' },
    { name: 'searchable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.searchable' },
    { name: 'searchPlaceholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.searchPlaceholder' },
    { name: 'search', type: `string`, defaultValue: `''`, descriptionKey: 'components.tree-table.api.search' },
    { name: 'searchKeys', type: `string[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.searchKeys' },
    { name: 'paginator', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.paginator' },
    { name: 'page', type: `number`, defaultValue: `1`, descriptionKey: 'components.tree-table.api.page' },
    { name: 'pageSize', type: `number`, defaultValue: `10`, descriptionKey: 'components.tree-table.api.pageSize' },
    { name: 'pageSizeOptions', type: `number[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.pageSizeOptions' },
    { name: 'loading', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.loading' },
    { name: 'loadingMode', type: `'overlay' | 'skeleton'`, defaultValue: `'overlay'`, descriptionKey: 'components.tree-table.api.loadingMode' },
    { name: 'loadingRows', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.loadingRows' },
    { name: 'loadingKeys', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.loadingKeys' },
    { name: 'editMode', type: `'none' | 'cell' | 'row'`, defaultValue: `'none'`, descriptionKey: 'components.tree-table.api.editMode' },
    { name: 'resizableColumns', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.resizableColumns' },
    { name: 'columnWidths', type: `Record<string, string>`, defaultValue: `{}`, descriptionKey: 'components.tree-table.api.columnWidths' },
    { name: 'reorderableColumns', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree-table.api.reorderableColumns' },
    { name: 'columnOrder', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.tree-table.api.columnOrder' },
    { name: 'contextNode', type: `CyrTreeTableNode<T> | null`, defaultValue: `null`, descriptionKey: 'components.tree-table.api.contextNode' },
    { name: 'stateKey', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree-table.api.stateKey' },
    { name: 'stateStorage', type: `'local' | 'session'`, defaultValue: `'local'`, descriptionKey: 'components.tree-table.api.stateStorage' },
  ],
  emitters: [
    { name: 'selectionChange', parameters: 'readonly string[]', descriptionKey: 'components.tree-table.emitters.selectionChange' },
    { name: 'expandedKeysChange', parameters: 'readonly string[]', descriptionKey: 'components.tree-table.emitters.expandedKeysChange' },
    { name: 'sortChange', parameters: 'CyrTableSort | null', descriptionKey: 'components.tree-table.emitters.sortChange' },
    { name: 'nodeExpand', parameters: 'CyrTreeTableNodeEvent<T>', descriptionKey: 'components.tree-table.emitters.nodeExpand' },
    { name: 'nodeCollapse', parameters: 'CyrTreeTableNodeEvent<T>', descriptionKey: 'components.tree-table.emitters.nodeCollapse' },
    { name: 'nodeSelect', parameters: 'CyrTreeTableNodeEvent<T>', descriptionKey: 'components.tree-table.emitters.nodeSelect' },
    { name: 'nodeUnselect', parameters: 'CyrTreeTableNodeEvent<T>', descriptionKey: 'components.tree-table.emitters.nodeUnselect' },
    { name: 'cellEdit', parameters: 'CyrTreeTableCellEditEvent<T>', descriptionKey: 'components.tree-table.emitters.cellEdit' },
    { name: 'rowEdit', parameters: 'CyrTreeTableRowEditEvent<T>', descriptionKey: 'components.tree-table.emitters.rowEdit' },
    { name: 'nodeContextMenu', parameters: 'CyrTreeTableContextMenuEvent<T>', descriptionKey: 'components.tree-table.emitters.nodeContextMenu' },
  ],
  methods: [
    { name: 'setExpanded', parameters: 'node: CyrTreeTableNode<T>, expanded: boolean', descriptionKey: 'components.tree-table.methods.setExpanded' },
    { name: 'expandAll', parameters: '', descriptionKey: 'components.tree-table.methods.expandAll' },
    { name: 'collapseAll', parameters: '', descriptionKey: 'components.tree-table.methods.collapseAll' },
    { name: 'setFilter', parameters: 'key: string, value: string | number | null, match?: CyrTableMatch', descriptionKey: 'components.tree-table.methods.setFilter' },
    { name: 'clearFilters', parameters: '', descriptionKey: 'components.tree-table.methods.clearFilters' },
    { name: 'editCell', parameters: 'node: CyrTreeTableNode<T>, key: string', descriptionKey: 'components.tree-table.methods.editCell' },
    { name: 'startRowEdit', parameters: 'node: CyrTreeTableNode<T>', descriptionKey: 'components.tree-table.methods.startRowEdit' },
    { name: 'saveRow', parameters: 'node: CyrTreeTableNode<T>', descriptionKey: 'components.tree-table.methods.saveRow' },
    { name: 'cancelRow', parameters: 'node: CyrTreeTableNode<T>', descriptionKey: 'components.tree-table.methods.cancelRow' },
    { name: 'setColumnWidth', parameters: 'key: string, width: number', descriptionKey: 'components.tree-table.methods.setColumnWidth' },
    { name: 'moveColumn', parameters: 'key: string, delta: number', descriptionKey: 'components.tree-table.methods.moveColumn' },
    { name: 'clearState', parameters: '', descriptionKey: 'components.tree-table.methods.clearState' },
  ],
  templates: [
    { name: 'cyrTreeTableCell', type: 'CyrTreeTableCellContext<T>', descriptionKey: 'components.tree-table.templates.cyrTreeTableCell' },
    { name: 'cyrTreeTableEmpty', type: 'TemplateRef<void>', descriptionKey: 'components.tree-table.templates.cyrTreeTableEmpty' },
    { name: 'cyrTreeTableLoading', type: 'TemplateRef<void>', descriptionKey: 'components.tree-table.templates.cyrTreeTableLoading' },
    { name: 'cyrTreeTableToolbar', type: 'attribute', descriptionKey: 'components.tree-table.templates.cyrTreeTableToolbar' },
  ],
  interfaces: [
    {
      name: 'CyrTreeTableNode<T>',
      descriptionKey: 'components.tree-table.interfaces.node.description',
      props: [
        { name: 'key', type: `string`, descriptionKey: 'components.tree-table.interfaces.node.key' },
        { name: 'data', type: `T`, descriptionKey: 'components.tree-table.interfaces.node.data' },
        { name: 'children?', type: `readonly CyrTreeTableNode<T>[]`, descriptionKey: 'components.tree-table.interfaces.node.children' },
        { name: 'leaf?', type: `boolean`, descriptionKey: 'components.tree-table.interfaces.node.leaf' },
        { name: 'selectable?', type: `boolean`, descriptionKey: 'components.tree-table.interfaces.node.selectable' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tree-table.examples.basic.title',
      descriptionKey: 'components.tree-table.examples.basic.description',
      usageHtml: `<cyr-tree-table ariaLabel="Files" [value]="treeNodes" [columns]="treeColumns" [(expandedKeys)]="ttExpanded" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
    {
      id: 'selection',
      titleKey: 'components.tree-table.examples.selection.title',
      descriptionKey: 'components.tree-table.examples.selection.description',
      usageHtml: `<cyr-tree-table ariaLabel="Files" selectionMode="checkbox" [(selection)]="ttSelection" [value]="treeNodes" [columns]="treeColumns" [(expandedKeys)]="ttExpanded" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.tree-table.examples.template.title',
      descriptionKey: 'components.tree-table.examples.template.description',
      usageHtml: `<cyr-tree-table ariaLabel="Files" [value]="treeNodes" [columns]="treeColumns" [(expandedKeys)]="ttExpanded" class="w-full max-w-2xl">
  <ng-template cyrTreeTableCell="kind" let-data>
    <cyr-tag [label]="data.kind" />
  </ng-template>
</cyr-tree-table>`,
      keyboard: [],
    },
    {
      id: 'search',
      titleKey: 'components.tree-table.examples.search.title',
      descriptionKey: 'components.tree-table.examples.search.description',
      usageHtml: `<cyr-tree-table [value]="teams" [columns]="columns" searchable caption="Teams" />`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
// Teams with their members as children.
readonly teams: CyrTreeTableNode<Member>[] = TEAMS;`,
      keyboard: [],
    },
    {
      id: 'paginator',
      titleKey: 'components.tree-table.examples.paginator.title',
      descriptionKey: 'components.tree-table.examples.paginator.description',
      usageHtml: `<cyr-tree-table [value]="teams" [columns]="columns" paginator [pageSize]="3" [pageSizeOptions]="[3, 5, 10]" caption="Teams" />`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
// Teams with their members as children.
readonly teams: CyrTreeTableNode<Member>[] = TEAMS;`,
      keyboard: [],
    },
    {
      id: 'look',
      titleKey: 'components.tree-table.examples.look.title',
      descriptionKey: 'components.tree-table.examples.look.description',
      usageHtml: `<cyr-tree-table [value]="teams" [columns]="columns" size="sm" gridlines striped [(expandedKeys)]="expanded" caption="Teams" />`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
// Teams with their members as children.
readonly teams: CyrTreeTableNode<Member>[] = TEAMS;
readonly expanded = signal<readonly string[]>(['design', 'platform']);`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.tree-table.examples.loading.title',
      descriptionKey: 'components.tree-table.examples.loading.description',
      usageHtml: `<cyr-tree-table [value]="teams()" [columns]="columns" [loading]="loading()" caption="Teams">
  <cyr-button cyrTreeTableToolbar icon="refresh" label="Refresh" [disabled]="loading()" (pressed)="refresh()" />
</cyr-tree-table>`,
      usageTs: `readonly teams = signal<CyrTreeTableNode<Member>[]>(TEAMS);
readonly loading = signal(false);

refresh(): void {
  this.loading.set(true);
  // Stands for a request to the server.
  setTimeout(() => {
    this.teams.set(TEAMS);
    this.loading.set(false);
  }, 1500);
}`,
      keyboard: [],
    },
    {
      id: 'loading-skeleton',
      titleKey: 'components.tree-table.examples.loading-skeleton.title',
      descriptionKey: 'components.tree-table.examples.loading-skeleton.description',
      usageHtml: `<cyr-tree-table [value]="teams()" [columns]="columns" [loading]="loading()" loadingMode="skeleton" caption="Teams">
  <cyr-button cyrTreeTableToolbar icon="refresh" label="Refresh" [disabled]="loading()" (pressed)="refresh()" />
</cyr-tree-table>`,
      usageTs: `readonly teams = signal<CyrTreeTableNode<Member>[]>(TEAMS);
readonly loading = signal(false);

refresh(): void {
  this.loading.set(true);
  // Stands for a request to the server.
  setTimeout(() => {
    this.teams.set(TEAMS);
    this.loading.set(false);
  }, 1500);
}`,
      keyboard: [],
    },
    {
      id: 'empty',
      titleKey: 'components.tree-table.examples.empty.title',
      descriptionKey: 'components.tree-table.examples.empty.description',
      usageHtml: `<cyr-tree-table [value]="teams()" [columns]="columns" [loading]="loading()" caption="Teams">
  <cyr-button cyrTreeTableToolbar variant="outline" [disabled]="loading()" (pressed)="load(false)">Load teams</cyr-button>
  <cyr-button cyrTreeTableToolbar variant="outline" [disabled]="loading()" (pressed)="load(true)">Load nothing</cyr-button>
  <ng-template cyrTreeTableEmpty>No teams match this request.</ng-template>
</cyr-tree-table>`,
      usageTs: `readonly teams = signal<CyrTreeTableNode<Member>[]>(TEAMS);
readonly loading = signal(false);

load(empty: boolean): void {
  this.loading.set(true);
  // Stands for a request to the server that may return no rows.
  setTimeout(() => {
    this.teams.set(empty ? [] : TEAMS);
    this.loading.set(false);
  }, 1500);
}`,
      keyboard: [],
    },
    {
      id: 'lazy',
      titleKey: 'components.tree-table.examples.lazy.title',
      descriptionKey: 'components.tree-table.examples.lazy.description',
      usageHtml: `<cyr-tree-table [value]="folders()" [columns]="columns" [loadingKeys]="loadingKeys()" (nodeExpand)="loadChildren($event.node)" caption="Folders" />`,
      usageTs: `readonly columns: CyrTableColumn<Entry>[] = [
  { key: 'name', header: 'Name' },
  { key: 'kind', header: 'Kind' },
];
// leaf: false marks folders whose content is not loaded yet.
readonly folders = signal<CyrTreeTableNode<Entry>[]>([
  { key: 'reports', data: { name: 'Reports', kind: 'Folder' }, leaf: false },
  { key: 'invoices', data: { name: 'Invoices', kind: 'Folder' }, leaf: false },
]);
readonly loadingKeys = signal<readonly string[]>([]);

loadChildren(node: CyrTreeTableNode<Entry>): void {
  if (node.children) {
    return;
  }
  this.loadingKeys.update((keys) => [...keys, node.key]);
  // Stands for a request to the server.
  setTimeout(() => {
    const children = [1, 2, 3].map((n) => ({
      key: \`\${node.key}-\${n}\`,
      data: { name: \`\${node.data.name} \${n}.pdf\`, kind: 'Document' },
    }));
    this.folders.update((nodes) => nodes.map((item) => (item === node ? { ...item, children } : item)));
    this.loadingKeys.update((keys) => keys.filter((key) => key !== node.key));
  }, 1200);
}`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.tree-table.examples.filter.title',
      descriptionKey: 'components.tree-table.examples.filter.description',
      usageHtml: `<cyr-tree-table [value]="teams" [columns]="columns" [(filters)]="filters" caption="Teams" />`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', filter: 'text', filterPlaceholder: 'Name' },
  { key: 'role', header: 'Role', filter: 'text', filterPlaceholder: 'Role' },
  { key: 'city', header: 'City', filter: 'select' },
];
readonly filters = signal<CyrTableFilters>({});`,
      keyboard: [],
    },
    {
      id: 'filter-menu',
      titleKey: 'components.tree-table.examples.filter-menu.title',
      descriptionKey: 'components.tree-table.examples.filter-menu.description',
      usageHtml: `<cyr-tree-table
  [value]="teams"
  [columns]="columns"
  filterDisplay="menu"
  filterScope="node"
  [(filters)]="filters"
  caption="Teams"
/>`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', filter: 'text' },
  { key: 'role', header: 'Role', filter: 'text' },
  { key: 'city', header: 'City', filter: 'select' },
];
readonly filters = signal<CyrTableFilters>({ role: { value: 'engineer' } });`,
      keyboard: [],
    },
    {
      id: 'multi-sort',
      titleKey: 'components.tree-table.examples.multi-sort.title',
      descriptionKey: 'components.tree-table.examples.multi-sort.description',
      usageHtml: `<cyr-tree-table [value]="files" [columns]="columns" sortMode="multiple" [(sorts)]="sorts" [(expandedKeys)]="expanded" caption="Files" />`,
      usageTs: `readonly columns: CyrTableColumn<FileEntry>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'kind', header: 'Kind', sortable: true },
  { key: 'size', header: 'Size (KB)', sortable: true, align: 'right' },
];
// Kind first, then the largest size inside each kind.
readonly sorts = signal<readonly CyrTableSort[]>([
  { key: 'kind', direction: 'asc' },
  { key: 'size', direction: 'desc' },
]);
readonly expanded = signal<readonly string[]>(['photos', 'trips']);`,
      keyboard: [],
    },
    {
      id: 'columns',
      titleKey: 'components.tree-table.examples.columns.title',
      descriptionKey: 'components.tree-table.examples.columns.description',
      usageHtml: `<cyr-tree-table [value]="teams" [columns]="columns" gridlines [headerGroups]="groups" [(hiddenColumns)]="hidden" caption="Teams">
  <cyr-multi-select cyrTreeTableToolbar class="w-64" label="Hidden columns" [options]="columnOptions" [(value)]="hidden" />
</cyr-tree-table>`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
readonly groups: CyrTableHeaderGroup[] = [
  { header: 'Person', span: 2 },
  { header: 'Place', span: 1 },
];
readonly columnOptions = this.columns.map((column) => ({ value: column.key, label: column.header }));
readonly hidden = signal<readonly string[]>([]);`,
      keyboard: [],
    },
    {
      id: 'scroll',
      titleKey: 'components.tree-table.examples.scroll.title',
      descriptionKey: 'components.tree-table.examples.scroll.description',
      usageHtml: `<cyr-tree-table [value]="teams" [columns]="columns" minWidth="56rem" scrollHeight="18rem" [(expandedKeys)]="expanded" caption="Teams" />`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', width: '12rem', fixed: 'start' },
  { key: 'role', header: 'Role', width: '12rem' },
  { key: 'city', header: 'City', width: '10rem' },
  { key: 'email', header: 'Email', width: '16rem', value: (member) => member.email },
  { key: 'status', header: 'Status', width: '8rem', fixed: 'end' },
];
readonly expanded = signal<readonly string[]>(['design', 'platform', 'support']);`,
      keyboard: [],
    },
    {
      id: 'selection-rows',
      titleKey: 'components.tree-table.examples.selection-rows.title',
      descriptionKey: 'components.tree-table.examples.selection-rows.description',
      usageHtml: `<cyr-tree-table [value]="files" [columns]="columns" selectionMode="multiple" [(selection)]="selected" [(expandedKeys)]="expanded" caption="Files" />`,
      usageTs: `readonly selected = signal<readonly string[]>([]);
readonly expanded = signal<readonly string[]>(['photos']);`,
      keyboard: [],
    },
    {
      id: 'edit-cell',
      titleKey: 'components.tree-table.examples.edit-cell.title',
      descriptionKey: 'components.tree-table.examples.edit-cell.description',
      usageHtml: `<cyr-tree-table [value]="tasks()" [columns]="columns" editMode="cell" [(expandedKeys)]="expanded" (cellEdit)="onCellEdit($event)" caption="Project plan" />`,
      usageTs: `readonly columns: CyrTableColumn<Task>[] = [
  { key: 'name', header: 'Task', editor: 'text' },
  { key: 'hours', header: 'Hours', align: 'right', width: '7rem', editor: 'number' },
  { key: 'status', header: 'Status', width: '10rem', editor: 'select', editorOptions: STATUSES },
];
readonly tasks = signal<CyrTreeTableNode<Task>[]>(TASKS);
readonly expanded = signal<readonly string[]>(['website', 'mobile']);

onCellEdit({ node, key, value }: CyrTreeTableCellEditEvent<Task>): void {
  this.tasks.update((tasks) => this.update(tasks, node.key, { [key]: value }));
}
/** Copy of the tree with new values in one node. */
private update(nodes: CyrTreeTableNode<Task>[], key: string, changes: Partial<Task>): CyrTreeTableNode<Task>[] {
  return nodes.map((node) =>
    node.key === key
      ? { ...node, data: { ...node.data, ...changes } }
      : { ...node, children: node.children && this.update([...node.children], key, changes) },
  );
}`,
      keyboard: [],
    },
    {
      id: 'edit-row',
      titleKey: 'components.tree-table.examples.edit-row.title',
      descriptionKey: 'components.tree-table.examples.edit-row.description',
      usageHtml: `<cyr-tree-table [value]="tasks()" [columns]="columns" editMode="row" [(expandedKeys)]="expanded" (rowEdit)="onRowEdit($event)" caption="Project plan" />`,
      usageTs: `readonly columns: CyrTableColumn<Task>[] = [
  { key: 'name', header: 'Task', editor: 'text' },
  { key: 'hours', header: 'Hours', align: 'right', width: '7rem', editor: 'number' },
  { key: 'status', header: 'Status', width: '10rem', editor: 'select', editorOptions: STATUSES },
];
readonly tasks = signal<CyrTreeTableNode<Task>[]>(TASKS);
readonly expanded = signal<readonly string[]>(['website', 'mobile']);

onRowEdit({ node, changes }: CyrTreeTableRowEditEvent<Task>): void {
  this.tasks.update((tasks) => this.update(tasks, node.key, changes));
}
/** Copy of the tree with new values in one node. */
private update(nodes: CyrTreeTableNode<Task>[], key: string, changes: Partial<Task>): CyrTreeTableNode<Task>[] {
  return nodes.map((node) =>
    node.key === key
      ? { ...node, data: { ...node.data, ...changes } }
      : { ...node, children: node.children && this.update([...node.children], key, changes) },
  );
}`,
      keyboard: [],
    },
    {
      id: 'column-layout',
      titleKey: 'components.tree-table.examples.column-layout.title',
      descriptionKey: 'components.tree-table.examples.column-layout.description',
      usageHtml: `<cyr-tree-table
  [value]="teams"
  [columns]="columns"
  resizableColumns
  reorderableColumns
  [(columnWidths)]="widths"
  [(columnOrder)]="order"
  [(expandedKeys)]="expanded"
  caption="Teams"
/>`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];
readonly widths = signal<Record<string, string>>({});
readonly order = signal<readonly string[]>([]);
readonly expanded = signal<readonly string[]>(['design']);`,
      keyboard: [],
    },
    {
      id: 'context-menu',
      titleKey: 'components.tree-table.examples.context-menu.title',
      descriptionKey: 'components.tree-table.examples.context-menu.description',
      usageHtml: `<cyr-context-menu [items]="actions" ariaLabel="Row actions" (itemClick)="onAction($event)">
  <cyr-tree-table [value]="files()" [columns]="columns" [(contextNode)]="target" [(expandedKeys)]="expanded" caption="Files" />
</cyr-context-menu>`,
      usageTs: `readonly actions: CyrMenuItem[] = [
  { id: 'top', label: 'Move to top' },
  { id: 'remove', label: 'Remove' },
];
readonly files = signal<CyrTreeTableNode<FileEntry>[]>(FILES);
readonly target = signal<CyrTreeTableNode<FileEntry> | null>(null);
readonly expanded = signal<readonly string[]>(['photos']);

onAction({ item }: CyrMenuItemClickEvent): void {
  const node = this.target();
  if (node) {
    this.files.update((files) => this.change(files, node.key, item.id === 'top'));
  }
}

/** Moves a node first among its siblings, or removes it. */
private change(nodes: CyrTreeTableNode<FileEntry>[], key: string, top: boolean): CyrTreeTableNode<FileEntry>[] {
  const node = nodes.find((item) => item.key === key);
  if (node) {
    const others = nodes.filter((item) => item !== node);
    return top ? [node, ...others] : others;
  }
  return nodes.map((item) => ({ ...item, children: item.children && this.change([...item.children], key, top) }));
}`,
      keyboard: [],
    },
    {
      id: 'state',
      titleKey: 'components.tree-table.examples.state.title',
      descriptionKey: 'components.tree-table.examples.state.description',
      usageHtml: `<cyr-tree-table #table [value]="teams" [columns]="columns" stateKey="teams-tree" searchable paginator [pageSize]="4" caption="Teams">
  <cyr-button cyrTreeTableToolbar variant="outline" (pressed)="table.clearState()">Forget view</cyr-button>
</cyr-tree-table>`,
      usageTs: `readonly columns: CyrTableColumn<Member>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
  { key: 'city', header: 'City' },
];`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tree-table.accessibility.screenReader',
    snippet: `<cyr-tree-table ariaLabel="Files" [value]="nodes" [columns]="columns" />`,
    keyboard: [
      { key: 'ArrowDown / ArrowUp', descriptionKey: 'components.tree-table.accessibility.arrows' },
      { key: 'ArrowRight', descriptionKey: 'components.tree-table.accessibility.right' },
      { key: 'ArrowLeft', descriptionKey: 'components.tree-table.accessibility.left' },
      { key: 'Enter / Space', descriptionKey: 'components.tree-table.accessibility.enter' },
      { key: 'Home / End', descriptionKey: 'components.tree-table.accessibility.homeEnd' },
      { key: 'Enter / F2', descriptionKey: 'components.tree-table.accessibility.edit' },
      { key: 'Escape', descriptionKey: 'components.tree-table.accessibility.cancelEdit' },
      { key: 'Alt + ArrowLeft / ArrowRight', descriptionKey: 'components.tree-table.accessibility.moveColumn' },
      { key: 'ArrowLeft / ArrowRight', descriptionKey: 'components.tree-table.accessibility.resize' },
      { key: 'Shift + F10 / ContextMenu', descriptionKey: 'components.tree-table.accessibility.menu' },
    ],
    buttonKeyboard: [],
  },
};
