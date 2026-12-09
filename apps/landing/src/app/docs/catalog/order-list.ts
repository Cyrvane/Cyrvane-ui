import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'order-list',
  name: 'Order List',
  category: 'data',
  descriptionKey: 'components.order-list.description',
  importStatement: `import { CyrOrderListComponent } from '@cyrvane/ui';`,
  selector: 'cyr-order-list',
  usageHtml: `<cyr-order-list [(value)]="items" />`,
  api: [
    { name: 'value', type: `readonly T[]`, defaultValue: `[]`, descriptionKey: 'components.order-list.api.value' },
    { name: 'selection', type: `readonly T[]`, defaultValue: `[]`, descriptionKey: 'components.order-list.api.selection' },
    { name: 'optionLabel', type: `string`, defaultValue: `'label'`, descriptionKey: 'components.order-list.api.optionLabel' },
    { name: 'dataKey', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.order-list.api.dataKey' },
    { name: 'header', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.order-list.api.header' },
    { name: 'filter', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.order-list.api.filter' },
    { name: 'filterPlaceholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.order-list.api.filterPlaceholder' },
    { name: 'dragDrop', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.order-list.api.dragDrop' },
    { name: 'controls', type: `'start' | 'end' | 'none'`, defaultValue: `'start'`, descriptionKey: 'components.order-list.api.controls' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.order-list.api.disabled' },
    { name: 'scrollHeight', type: `string`, defaultValue: `'16rem'`, descriptionKey: 'components.order-list.api.scrollHeight' },
    { name: 'emptyMessage', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.order-list.api.emptyMessage' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.order-list.api.ariaLabel' },
    { name: 'listClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.order-list.api.listClass' },
  ],
  emitters: [
    { name: 'valueChange', parameters: 'readonly T[]', descriptionKey: 'components.order-list.emitters.valueChange' },
    { name: 'selectionChange', parameters: 'readonly T[]', descriptionKey: 'components.order-list.emitters.selectionChange' },
    { name: 'reorder', parameters: 'CyrOrderListReorderEvent<T>', descriptionKey: 'components.order-list.emitters.reorder' },
  ],
  methods: [
    { name: 'move', parameters: `action: 'moveTop' | 'moveUp' | 'moveDown' | 'moveBottom'`, descriptionKey: 'components.order-list.methods.move' },
  ],
  templates: [
    { name: 'cyrOrderListItem', type: 'CyrOrderListItemContext<T>', descriptionKey: 'components.order-list.templates.cyrOrderListItem' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.order-list.examples.basic.title',
      descriptionKey: 'components.order-list.examples.basic.description',
      usageHtml: `<cyr-order-list header="Trip checklist" dataKey="id" [(value)]="orderItems" [(selection)]="orderSelection" class="w-full max-w-md" />`,
      keyboard: [],
    },
    {
      id: 'drag',
      titleKey: 'components.order-list.examples.drag.title',
      descriptionKey: 'components.order-list.examples.drag.description',
      usageHtml: `<cyr-order-list header="Trip checklist" dataKey="id" dragDrop [(value)]="orderItems" class="w-full max-w-md" />`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.order-list.examples.filter.title',
      descriptionKey: 'components.order-list.examples.filter.description',
      usageHtml: `<cyr-order-list header="Trip checklist" dataKey="id" filter controls="end" [(value)]="orderItems" class="w-full max-w-md" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.order-list.examples.template.title',
      descriptionKey: 'components.order-list.examples.template.description',
      usageHtml: `<cyr-order-list header="Trip checklist" dataKey="id" [(value)]="orderItems" class="w-full max-w-md">
  <ng-template cyrOrderListItem let-item let-index="index">
    <span class="w-6 text-muted-foreground tabular-nums">{{ index + 1 }}.</span>
    <span>{{ item.label }}</span>
  </ng-template>
</cyr-order-list>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.order-list.accessibility.screenReader',
    snippet: `<cyr-order-list header="Trip checklist" [(value)]="items" />`,
    keyboard: [
      { key: 'ArrowDown / ArrowUp', descriptionKey: 'components.order-list.accessibility.arrows' },
      { key: 'Space / Enter', descriptionKey: 'components.order-list.accessibility.select' },
      { key: 'Shift + ArrowDown / ArrowUp', descriptionKey: 'components.order-list.accessibility.extend' },
      { key: 'Alt + ArrowDown / ArrowUp', descriptionKey: 'components.order-list.accessibility.move' },
      { key: 'Ctrl + A', descriptionKey: 'components.order-list.accessibility.all' },
      { key: 'Home / End', descriptionKey: 'components.order-list.accessibility.homeEnd' },
    ],
    buttonKeyboard: [],
  },
};
