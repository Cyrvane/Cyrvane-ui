import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'description-list',
  name: 'Description List',
  category: 'data',
  descriptionKey: 'components.description-list.description',
  importStatement: `import { CyrDescriptionListComponent, type CyrDescriptionItem } from '@cyrvane/ui';`,
  selector: 'cyr-description-list',
  usageHtml: `<cyr-description-list [items]="order" />`,
  api: [
    { name: 'items', type: `readonly CyrDescriptionItem[]`, defaultValue: `—`, descriptionKey: 'components.description-list.api.items' },
    { name: 'layout', type: `'stacked' | 'horizontal' | 'grid'`, defaultValue: `'stacked'`, descriptionKey: 'components.description-list.api.layout' },
    { name: 'columns', type: `number`, defaultValue: `2`, descriptionKey: 'components.description-list.api.columns' },
    { name: 'divided', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.description-list.api.divided' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.description-list.api.class' },
  ],
  templates: [
    { name: 'description', type: `TemplateRef<CyrDescriptionItemContext>`, descriptionKey: 'components.description-list.templates.description' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.description-list.examples.basic.title',
      descriptionKey: 'components.description-list.examples.basic.description',
      usageHtml: `<cyr-description-list class="max-w-sm" [items]="order" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDescriptionListComponent, type CyrDescriptionItem } from '@cyrvane/ui';

@Component({
  selector: 'app-description-list-basic-example',
  imports: [CyrDescriptionListComponent],
  templateUrl: './description-list-basic-example.html',
})
export class DescriptionListBasicExample {
  readonly order: CyrDescriptionItem[] = [
    { term: 'Order', description: '#48213' },
    { term: 'Customer', description: 'Lucia Romero' },
    { term: 'Status', description: 'Shipped' },
    { term: 'Total', description: '$184.50' },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'horizontal',
      titleKey: 'components.description-list.examples.horizontal.title',
      descriptionKey: 'components.description-list.examples.horizontal.description',
      usageHtml: `<cyr-description-list layout="horizontal" [items]="order" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDescriptionListComponent, type CyrDescriptionItem } from '@cyrvane/ui';

@Component({
  selector: 'app-description-list-horizontal-example',
  imports: [CyrDescriptionListComponent],
  templateUrl: './description-list-horizontal-example.html',
})
export class DescriptionListHorizontalExample {
  readonly order: CyrDescriptionItem[] = [
    { term: 'Order', description: '#48213' },
    { term: 'Customer', description: 'Lucia Romero' },
    { term: 'Status', description: 'Shipped' },
    { term: 'Total', description: '$184.50' },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'grid',
      titleKey: 'components.description-list.examples.grid.title',
      descriptionKey: 'components.description-list.examples.grid.description',
      usageHtml: `<cyr-description-list layout="grid" [columns]="3" [items]="order">
  <ng-template #description let-item>
    <span [class.font-semibold]="item.term === 'Total'">{{ item.description }}</span>
  </ng-template>
</cyr-description-list>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDescriptionListComponent, type CyrDescriptionItem } from '@cyrvane/ui';

@Component({
  selector: 'app-description-list-grid-example',
  imports: [CyrDescriptionListComponent],
  templateUrl: './description-list-grid-example.html',
})
export class DescriptionListGridExample {
  readonly order: CyrDescriptionItem[] = [
    { term: 'Order', description: '#48213' },
    { term: 'Customer', description: 'Lucia Romero' },
    { term: 'Status', description: 'Shipped' },
    { term: 'Total', description: '$184.50' },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.description-list.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
