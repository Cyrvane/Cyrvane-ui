import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'paginator',
  name: 'Paginator',
  category: 'navigation',
  descriptionKey: 'components.paginator.description',
  importStatement: `import { CyrPaginatorComponent } from '@cyrvane/ui';`,
  selector: 'cyr-paginator',
  usageHtml: `<cyr-paginator [(page)]="page" [total]="120" />`,
  api: [
    { name: 'page', type: `ModelSignal<number>`, defaultValue: `1`, descriptionKey: 'components.paginator.api.page' },
    { name: 'pageSize', type: `ModelSignal<number>`, defaultValue: `10`, descriptionKey: 'components.paginator.api.pageSize' },
    { name: 'total', type: `number`, defaultValue: `—`, descriptionKey: 'components.paginator.api.total' },
    { name: 'variant', type: `'chevron' | 'label' | 'text'`, defaultValue: `'chevron'`, descriptionKey: 'components.paginator.api.variant' },
    { name: 'size', type: `'sm' | 'md' | 'lg'`, defaultValue: `'md'`, descriptionKey: 'components.paginator.api.size' },
    { name: 'pageLinks', type: `number`, defaultValue: `5`, descriptionKey: 'components.paginator.api.pageLinks' },
    { name: 'showPageLinks', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.paginator.api.showPageLinks' },
    { name: 'showFirstLast', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.paginator.api.showFirstLast' },
    { name: 'showRange', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.paginator.api.showRange' },
    { name: 'pageSizeOptions', type: `readonly number[]`, defaultValue: `[]`, descriptionKey: 'components.paginator.api.pageSizeOptions' },
    { name: 'showRowsPerPageLabel', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.paginator.api.showRowsPerPageLabel' },
    { name: 'alwaysShow', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.paginator.api.alwaysShow' },
    { name: 'align', type: `'start' | 'center' | 'end' | 'between'`, defaultValue: `'center'`, descriptionKey: 'components.paginator.api.align' },
    { name: 'previousLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.previousLabel' },
    { name: 'nextLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.nextLabel' },
    { name: 'firstLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.firstLabel' },
    { name: 'lastLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.lastLabel' },
    { name: 'rowsPerPageLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.rowsPerPageLabel' },
    { name: 'rangeTemplate', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.rangeTemplate' },
    { name: 'pageLabelTemplate', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.pageLabelTemplate' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.paginator.api.ariaLabel' },
  ],
  emitters: [
    { name: 'changed', parameters: 'state: CyrPaginatorState', descriptionKey: 'components.paginator.emitters.changed' },
    { name: 'pageChange', parameters: 'page: number', descriptionKey: 'components.paginator.emitters.pageChange' },
    { name: 'pageSizeChange', parameters: 'pageSize: number', descriptionKey: 'components.paginator.emitters.pageSizeChange' },
  ],
  templates: [
    { name: 'start', type: 'TemplateRef<{ $implicit: CyrPaginatorState }>', descriptionKey: 'components.paginator.templates.start' },
    { name: 'end', type: 'TemplateRef<{ $implicit: CyrPaginatorState }>', descriptionKey: 'components.paginator.templates.end' },
    { name: 'firsticon', type: 'TemplateRef<void>', descriptionKey: 'components.paginator.templates.firsticon' },
    { name: 'previousicon', type: 'TemplateRef<void>', descriptionKey: 'components.paginator.templates.previousicon' },
    { name: 'nexticon', type: 'TemplateRef<void>', descriptionKey: 'components.paginator.templates.nexticon' },
    { name: 'lasticon', type: 'TemplateRef<void>', descriptionKey: 'components.paginator.templates.lasticon' },
  ],
  interfaces: [
    {
      name: 'CyrPaginatorState',
      descriptionKey: 'components.paginator.interfaces.state.description',
      props: [
        { name: 'page', type: 'number', descriptionKey: 'components.paginator.interfaces.state.page' },
        { name: 'pageSize', type: 'number', descriptionKey: 'components.paginator.interfaces.state.pageSize' },
        { name: 'pageCount', type: 'number', descriptionKey: 'components.paginator.interfaces.state.pageCount' },
        { name: 'total', type: 'number', descriptionKey: 'components.paginator.interfaces.state.total' },
        { name: 'first', type: 'number', descriptionKey: 'components.paginator.interfaces.state.first' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.paginator.examples.basic.title',
      descriptionKey: 'components.paginator.examples.basic.description',
      usageHtml: `<cyr-paginator [(page)]="page" [total]="120" />`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
    {
      id: 'variants',
      titleKey: 'components.paginator.examples.variants.title',
      descriptionKey: 'components.paginator.examples.variants.description',
      usageHtml: `<cyr-paginator [(page)]="page" [total]="120" />
<cyr-paginator [(page)]="page" [total]="120" variant="label" />
<cyr-paginator [(page)]="page" [total]="120" variant="text" />`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
    {
      id: 'firstLast',
      titleKey: 'components.paginator.examples.firstLast.title',
      descriptionKey: 'components.paginator.examples.firstLast.description',
      usageHtml: `<cyr-paginator [(page)]="page" [total]="120" showFirstLast />
<cyr-paginator [(page)]="page" [total]="120" variant="label" showFirstLast />
<cyr-paginator [(page)]="page" [total]="120" variant="text" showFirstLast />`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
    {
      id: 'rowsPerPage',
      titleKey: 'components.paginator.examples.rowsPerPage.title',
      descriptionKey: 'components.paginator.examples.rowsPerPage.description',
      usageHtml: `<cyr-paginator
  [(page)]="page"
  [(pageSize)]="pageSize"
  [total]="120"
  variant="text"
  showFirstLast
  [pageSizeOptions]="[10, 25, 50]"
/>`,
      usageTs: `readonly page = signal(1);
readonly pageSize = signal(10);`,
      keyboard: [],
    },
    {
      id: 'range',
      titleKey: 'components.paginator.examples.range.title',
      descriptionKey: 'components.paginator.examples.range.description',
      usageHtml: `<cyr-paginator
  [(page)]="page"
  [(pageSize)]="pageSize"
  [total]="120"
 
  align="between"
  showRange
  showRowsPerPageLabel
  [pageSizeOptions]="[10, 25, 50]"
/>`,
      usageTs: `readonly page = signal(1);
readonly pageSize = signal(10);`,
      keyboard: [],
    },
    {
      id: 'sizes',
      titleKey: 'components.paginator.examples.sizes.title',
      descriptionKey: 'components.paginator.examples.sizes.description',
      usageHtml: `<cyr-paginator [(page)]="page" [total]="120" size="sm" />
<cyr-paginator [(page)]="page" [total]="120" />
<cyr-paginator [(page)]="page" [total]="120" size="lg" />`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
    {
      id: 'pageLinks',
      titleKey: 'components.paginator.examples.pageLinks.title',
      descriptionKey: 'components.paginator.examples.pageLinks.description',
      usageHtml: `<cyr-paginator [(page)]="page" [total]="120" variant="text" [pageLinks]="3" />
<cyr-paginator [(page)]="page" [total]="120" showFirstLast [showPageLinks]="false" />`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
    {
      id: 'texts',
      titleKey: 'components.paginator.examples.texts.title',
      descriptionKey: 'components.paginator.examples.texts.description',
      usageHtml: `<cyr-paginator
  [(page)]="page"
  [total]="120"
  variant="label"
  showFirstLast
  showRange
  firstLabel="Start"
  previousLabel="Back"
  nextLabel="Forward"
  lastLabel="End"
  rangeTemplate="Page {page} of {pageCount} ({total} results)"
  pageLabelTemplate="Results page {page}"
/>`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.paginator.examples.template.title',
      descriptionKey: 'components.paginator.examples.template.description',
      usageHtml: `<cyr-paginator [(page)]="page" [total]="120" variant="text" align="between">
  <ng-template #start let-state>
    <cyr-button icon="refresh" variant="ghost" size="sm" ariaLabel="Reload" />
  </ng-template>
  <ng-template #end let-state>
    <span class="text-sm text-muted-foreground">{{ state.first + 1 }} – {{ state.first + 10 }}</span>
  </ng-template>
</cyr-paginator>`,
      usageTs: `readonly page = signal(1);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.paginator.accessibility.screenReader',
    snippet: `<cyr-paginator [(page)]="page" [total]="120" ariaLabel="Search results pages" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.paginator.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.paginator.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.paginator.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
