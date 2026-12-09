import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'pick-list',
  name: 'Pick List',
  category: 'data',
  descriptionKey: 'components.pick-list.description',
  importStatement: `import { CyrPickListComponent } from '@cyrvane/ui';`,
  selector: 'cyr-pick-list',
  usageHtml: `<cyr-pick-list [(source)]="source" [(target)]="target" />`,
  api: [
    { name: 'source', type: `ModelSignal<readonly T[]>`, defaultValue: `[]`, descriptionKey: 'components.pick-list.api.source' },
    { name: 'target', type: `ModelSignal<readonly T[]>`, defaultValue: `[]`, descriptionKey: 'components.pick-list.api.target' },
    { name: 'optionLabel', type: `string`, defaultValue: `'label'`, descriptionKey: 'components.pick-list.api.optionLabel' },
    { name: 'dataKey', type: `string | undefined`, defaultValue: `'value'`, descriptionKey: 'components.pick-list.api.dataKey' },
    { name: 'optionDisabled', type: `string`, defaultValue: `'disabled'`, descriptionKey: 'components.pick-list.api.optionDisabled' },
    { name: 'sourceHeader', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.sourceHeader' },
    { name: 'targetHeader', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.targetHeader' },
    { name: 'showReorderControls', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pick-list.api.showReorderControls' },
    { name: 'showTransferControls', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pick-list.api.showTransferControls' },
    { name: 'dragdrop', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pick-list.api.dragdrop' },
    { name: 'filter', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.pick-list.api.filter' },
    { name: 'filterBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.filterBy' },
    { name: 'filterLocale', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.filterLocale' },
    { name: 'sourceFilterPlaceholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.sourceFilterPlaceholder' },
    { name: 'targetFilterPlaceholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.targetFilterPlaceholder' },
    { name: 'sourceEmptyMessage', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.sourceEmptyMessage' },
    { name: 'targetEmptyMessage', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.targetEmptyMessage' },
    { name: 'emptyFilterMessage', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.emptyFilterMessage' },
    { name: 'scrollHeight', type: `string`, defaultValue: `'18rem'`, descriptionKey: 'components.pick-list.api.scrollHeight' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.pick-list.api.disabled' },
    { name: 'sourceAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.sourceAriaLabel' },
    { name: 'targetAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.targetAriaLabel' },
    { name: 'sourceAriaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.sourceAriaLabelledBy' },
    { name: 'targetAriaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pick-list.api.targetAriaLabelledBy' },
  ],
  emitters: [
    { name: 'moved', parameters: 'event: CyrPickListMoveEvent<T>', descriptionKey: 'components.pick-list.emitters.moved' },
    { name: 'reordered', parameters: 'event: CyrPickListReorderEvent<T>', descriptionKey: 'components.pick-list.emitters.reordered' },
    { name: 'selectionChange', parameters: 'event: CyrPickListSelectionEvent<T>', descriptionKey: 'components.pick-list.emitters.selectionChange' },
  ],
  templates: [
    { name: 'item', type: 'TemplateRef<CyrPickListItemContext<T>>', descriptionKey: 'components.pick-list.templates.item' },
    { name: 'sourceHeader', type: 'TemplateRef<void>', descriptionKey: 'components.pick-list.templates.sourceHeader' },
    { name: 'targetHeader', type: 'TemplateRef<void>', descriptionKey: 'components.pick-list.templates.targetHeader' },
    { name: 'sourceEmpty', type: 'TemplateRef<void>', descriptionKey: 'components.pick-list.templates.sourceEmpty' },
    { name: 'targetEmpty', type: 'TemplateRef<void>', descriptionKey: 'components.pick-list.templates.targetEmpty' },
  ],
  interfaces: [
    {
      name: 'CyrPickListItemContext<T>',
      descriptionKey: 'components.pick-list.interfaces.context.description',
      props: [
        { name: '$implicit', type: 'T', descriptionKey: 'components.pick-list.interfaces.context.implicit' },
        { name: 'index', type: 'number', descriptionKey: 'components.pick-list.interfaces.context.index' },
        { name: 'selected', type: 'boolean', descriptionKey: 'components.pick-list.interfaces.context.selected' },
        { name: 'side', type: `'source' | 'target'`, descriptionKey: 'components.pick-list.interfaces.context.side' },
      ],
    },
    {
      name: 'CyrPickListMoveEvent<T>',
      descriptionKey: 'components.pick-list.interfaces.move.description',
      props: [
        { name: 'items', type: 'readonly T[]', descriptionKey: 'components.pick-list.interfaces.move.items' },
        { name: 'from', type: `'source' | 'target'`, descriptionKey: 'components.pick-list.interfaces.move.from' },
        { name: 'to', type: `'source' | 'target'`, descriptionKey: 'components.pick-list.interfaces.move.to' },
      ],
    },
    {
      name: 'CyrPickListReorderEvent<T>',
      descriptionKey: 'components.pick-list.interfaces.reorder.description',
      props: [
        { name: 'items', type: 'readonly T[]', descriptionKey: 'components.pick-list.interfaces.reorder.items' },
        { name: 'side', type: `'source' | 'target'`, descriptionKey: 'components.pick-list.interfaces.reorder.side' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.pick-list.examples.basic.title',
      descriptionKey: 'components.pick-list.examples.basic.description',
      usageHtml: `<cyr-pick-list [(source)]="source" [(target)]="target" sourceHeader="Available" targetHeader="Selected" />`,
      usageTs: `readonly source = signal<readonly CyrOption[]>([
  { value: 'bue', label: 'Buenos Aires' },
  { value: 'bcn', label: 'Barcelona' },
  { value: 'lis', label: 'Lisbon' },
  { value: 'mex', label: 'Mexico City' },
  { value: 'mvd', label: 'Montevideo' },
  { value: 'scl', label: 'Santiago', disabled: true },
]);
readonly target = signal<readonly CyrOption[]>([{ value: 'nyc', label: 'New York' }]);`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.pick-list.examples.template.title',
      descriptionKey: 'components.pick-list.examples.template.description',
      usageHtml: `<cyr-pick-list [(source)]="source" [(target)]="target" sourceHeader="Available Members" targetHeader="Team Members">
  <ng-template #item let-member>
    <cyr-avatar [initials]="member.initials" shape="circle" />
    <span class="flex flex-col">
      <span class="font-medium">{{ member.label }}</span>
      <span class="text-xs text-muted-foreground">{{ member.role }}</span>
    </span>
  </ng-template>
</cyr-pick-list>`,
      usageTs: `readonly source = signal<readonly Member[]>([
  { value: 'lucia', label: 'Lucía Ferreyra', role: 'Product Manager', initials: 'LF' },
  { value: 'tomas', label: 'Tomás Rivero', role: 'Engineer', initials: 'TR' },
  { value: 'carla', label: 'Carla Méndez', role: 'Designer', initials: 'CM' },
  { value: 'diego', label: 'Diego Paz', role: 'Engineer', initials: 'DP' },
  { value: 'sofia', label: 'Sofía Luna', role: 'QA', initials: 'SL' },
]);
readonly target = signal<readonly Member[]>([
  { value: 'martin', label: 'Martín Acosta', role: 'Engineer', initials: 'MA' },
  { value: 'valeria', label: 'Valeria Ortiz', role: 'Designer', initials: 'VO' },
]);`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.pick-list.examples.filter.title',
      descriptionKey: 'components.pick-list.examples.filter.description',
      usageHtml: `<cyr-pick-list
  [(source)]="source"
  [(target)]="target"
  optionLabel="name"
  dataKey="id"
  filter
  filterBy="name"
  sourceFilterPlaceholder="Search by name"
  targetFilterPlaceholder="Search by name"
  targetEmptyMessage="Drag products here"
/>`,
      usageTs: `readonly source = signal<readonly Product[]>(
  ['Desk Lamp', 'Notebook', 'Backpack', 'Headphones', 'Water Bottle', 'Keyboard', 'Coffee Mug', 'Sunglasses', 'Umbrella'].map(
    (name, index) => ({ id: index + 1, name }),
  ),
);
readonly target = signal<readonly Product[]>([]);`,
      keyboard: [],
    },
    {
      id: 'controls',
      titleKey: 'components.pick-list.examples.controls.title',
      descriptionKey: 'components.pick-list.examples.controls.description',
      usageHtml: `<cyr-pick-list [(source)]="source" [(target)]="target" [showReorderControls]="false" />
<cyr-pick-list [(source)]="source" [(target)]="target" [showTransferControls]="false" />`,
      usageTs: `readonly source = signal<readonly CyrOption[]>([
  { value: 'bue', label: 'Buenos Aires' },
  { value: 'bcn', label: 'Barcelona' },
  { value: 'lis', label: 'Lisbon' },
  { value: 'mex', label: 'Mexico City' },
  { value: 'mvd', label: 'Montevideo' },
  { value: 'scl', label: 'Santiago', disabled: true },
]);
readonly target = signal<readonly CyrOption[]>([{ value: 'nyc', label: 'New York' }]);`,
      keyboard: [],
    },
    {
      id: 'dragOnly',
      titleKey: 'components.pick-list.examples.dragOnly.title',
      descriptionKey: 'components.pick-list.examples.dragOnly.description',
      usageHtml: `<cyr-pick-list
  [(source)]="source"
  [(target)]="target"
  sourceHeader="Available Members"
  targetHeader="Team Members"
  [showReorderControls]="false"
  [showTransferControls]="false"
>
  <ng-template #item let-member>
    <cyr-avatar [initials]="member.initials" shape="circle" />
    <span class="flex flex-col">
      <span class="font-medium">{{ member.label }}</span>
      <span class="text-xs text-muted-foreground">{{ member.role }}</span>
    </span>
  </ng-template>
</cyr-pick-list>`,
      usageTs: `readonly source = signal<readonly Member[]>([
  { value: 'lucia', label: 'Lucía Ferreyra', role: 'Product Manager', initials: 'LF' },
  { value: 'tomas', label: 'Tomás Rivero', role: 'Engineer', initials: 'TR' },
  { value: 'carla', label: 'Carla Méndez', role: 'Designer', initials: 'CM' },
  { value: 'diego', label: 'Diego Paz', role: 'Engineer', initials: 'DP' },
  { value: 'sofia', label: 'Sofía Luna', role: 'QA', initials: 'SL' },
]);
readonly target = signal<readonly Member[]>([
  { value: 'martin', label: 'Martín Acosta', role: 'Engineer', initials: 'MA' },
  { value: 'valeria', label: 'Valeria Ortiz', role: 'Designer', initials: 'VO' },
]);`,
      keyboard: [],
    },
    {
      id: 'noDrag',
      titleKey: 'components.pick-list.examples.noDrag.title',
      descriptionKey: 'components.pick-list.examples.noDrag.description',
      usageHtml: `<cyr-pick-list [(source)]="source" [(target)]="target" [dragdrop]="false" />`,
      usageTs: `readonly source = signal<readonly CyrOption[]>([
  { value: 'bue', label: 'Buenos Aires' },
  { value: 'bcn', label: 'Barcelona' },
  { value: 'lis', label: 'Lisbon' },
  { value: 'mex', label: 'Mexico City' },
  { value: 'mvd', label: 'Montevideo' },
  { value: 'scl', label: 'Santiago', disabled: true },
]);
readonly target = signal<readonly CyrOption[]>([{ value: 'nyc', label: 'New York' }]);`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.pick-list.examples.disabled.title',
      descriptionKey: 'components.pick-list.examples.disabled.description',
      usageHtml: `<cyr-pick-list [(source)]="source" [(target)]="target" disabled />`,
      usageTs: `readonly source = signal<readonly CyrOption[]>([
  { value: 'bue', label: 'Buenos Aires' },
  { value: 'bcn', label: 'Barcelona' },
  { value: 'lis', label: 'Lisbon' },
  { value: 'mex', label: 'Mexico City' },
  { value: 'mvd', label: 'Montevideo' },
  { value: 'scl', label: 'Santiago', disabled: true },
]);
readonly target = signal<readonly CyrOption[]>([{ value: 'nyc', label: 'New York' }]);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.pick-list.accessibility.screenReader',
    snippet: `<span id="available">Available cities</span>
<cyr-pick-list [(source)]="source" [(target)]="target" sourceAriaLabelledBy="available" targetAriaLabel="Selected cities" />`,
    keyboardTitleKey: 'components.pick-list.accessibility.listTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.pick-list.accessibility.tab' },
      { key: 'up arrow', descriptionKey: 'components.pick-list.accessibility.up' },
      { key: 'down arrow', descriptionKey: 'components.pick-list.accessibility.down' },
      { key: 'enter', descriptionKey: 'components.pick-list.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.pick-list.accessibility.space' },
      { key: 'home', descriptionKey: 'components.pick-list.accessibility.home' },
      { key: 'end', descriptionKey: 'components.pick-list.accessibility.end' },
      { key: 'shift + down arrow', descriptionKey: 'components.pick-list.accessibility.shiftDown' },
      { key: 'shift + up arrow', descriptionKey: 'components.pick-list.accessibility.shiftUp' },
      { key: 'shift + space', descriptionKey: 'components.pick-list.accessibility.shiftSpace' },
      { key: 'control + shift + home', descriptionKey: 'components.pick-list.accessibility.ctrlShiftHome' },
      { key: 'control + shift + end', descriptionKey: 'components.pick-list.accessibility.ctrlShiftEnd' },
      { key: 'control + a', descriptionKey: 'components.pick-list.accessibility.ctrlA' },
    ],
    buttonKeyboard: [
      { key: 'enter', descriptionKey: 'components.pick-list.accessibility.buttonEnter' },
      { key: 'space', descriptionKey: 'components.pick-list.accessibility.buttonSpace' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.pick-list.accessibility.moveTitle',
        keys: [
          { key: 'alt + right arrow', descriptionKey: 'components.pick-list.accessibility.altRight' },
          { key: 'alt + left arrow', descriptionKey: 'components.pick-list.accessibility.altLeft' },
          { key: 'alt + up arrow', descriptionKey: 'components.pick-list.accessibility.altUp' },
          { key: 'alt + down arrow', descriptionKey: 'components.pick-list.accessibility.altDown' },
          { key: 'alt + shift + up arrow', descriptionKey: 'components.pick-list.accessibility.altShiftUp' },
          { key: 'alt + shift + down arrow', descriptionKey: 'components.pick-list.accessibility.altShiftDown' },
          { key: 'double click', descriptionKey: 'components.pick-list.accessibility.doubleClick' },
        ],
      },
    ],
  },
};
