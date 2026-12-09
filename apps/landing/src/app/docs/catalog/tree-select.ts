import type { ComponentDoc } from './types';
import { treeSelectApi, treeSelectEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'tree-select',
  name: 'Tree Select',
  category: 'form',
  descriptionKey: 'components.tree-select.description',
  importStatement: `import { CyrTreeSelectComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tree-select',
  usageHtml: `<cyr-tree-select [(value)]="node" [options]="nodes" label="Node" [filter]="true" />`,
  api: treeSelectApi,
  emitters: treeSelectEmitters,
  templates: [
    { name: 'value', type: 'TemplateRef<TreeSelectValueTemplateContext<TData>>', descriptionKey: 'components.tree-select.templates.value' },
    { name: 'node', type: 'TemplateRef<TreeSelectNodeTemplateContext<TData>>', descriptionKey: 'components.tree-select.templates.node' },
    { name: 'header', type: 'TemplateRef<TreeSelectHeaderTemplateContext<TData>>', descriptionKey: 'components.tree-select.templates.header' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.tree-select.templates.footer' },
    { name: 'empty', type: 'TemplateRef<void>', descriptionKey: 'components.tree-select.templates.empty' },
    { name: 'triggericon', type: 'TemplateRef<void>', descriptionKey: 'components.tree-select.templates.triggericon' },
    { name: 'clearicon', type: 'TemplateRef<void>', descriptionKey: 'components.tree-select.templates.clearicon' },
    { name: 'filtericon', type: 'TemplateRef<void>', descriptionKey: 'components.tree-select.templates.filtericon' },
    { name: 'itemtogglericon', type: 'TemplateRef<TreeSelectTogglerIconTemplateContext>', descriptionKey: 'components.tree-select.templates.itemtogglericon' },
    { name: 'itemcheckboxicon', type: 'TemplateRef<TreeSelectCheckboxIconTemplateContext>', descriptionKey: 'components.tree-select.templates.itemcheckboxicon' },
  ],
  interfaces: [
    {
      name: 'CyrTreeSelectNode',
      descriptionKey: 'components.tree-select.interfaces.node.description',
      props: [
        { name: 'key', type: 'string', descriptionKey: 'components.tree-select.interfaces.node.key' },
        { name: 'label', type: 'string', descriptionKey: 'components.tree-select.interfaces.node.label' },
        { name: 'children', type: 'readonly CyrTreeSelectNode<TData>[]', descriptionKey: 'components.tree-select.interfaces.node.children' },
        { name: 'selectable', type: 'boolean', descriptionKey: 'components.tree-select.interfaces.node.selectable' },
        { name: 'disabled', type: 'boolean', descriptionKey: 'components.tree-select.interfaces.node.disabled' },
        { name: 'leaf', type: 'boolean', descriptionKey: 'components.tree-select.interfaces.node.leaf' },
        { name: 'icon', type: 'string', descriptionKey: 'components.tree-select.interfaces.node.icon' },
        { name: 'data', type: 'TData', descriptionKey: 'components.tree-select.interfaces.node.data' },
      ],
    },
    {
      name: 'TreeSelectNodeTemplateContext',
      descriptionKey: 'components.tree-select.interfaces.nodeContext.description',
      props: [
        { name: '$implicit', type: 'CyrTreeSelectNode<TData>', descriptionKey: 'components.tree-select.interfaces.nodeContext.$implicit' },
        { name: 'selected', type: 'boolean', descriptionKey: 'components.tree-select.interfaces.nodeContext.selected' },
        { name: 'expanded', type: 'boolean', descriptionKey: 'components.tree-select.interfaces.nodeContext.expanded' },
        { name: 'level', type: 'number', descriptionKey: 'components.tree-select.interfaces.nodeContext.level' },
      ],
    },
    {
      name: 'TreeSelectChangeEvent',
      descriptionKey: 'components.tree-select.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.tree-select.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'TreeSelectValue<TData>', descriptionKey: 'components.tree-select.interfaces.changeEvent.value' },
      ],
    },
    {
      name: 'TreeSelectNodeEvent',
      descriptionKey: 'components.tree-select.interfaces.nodeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.tree-select.interfaces.nodeEvent.originalEvent' },
        { name: 'node', type: 'CyrTreeSelectNode<TData>', descriptionKey: 'components.tree-select.interfaces.nodeEvent.node' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-tree-select [(value)]="selectedNode" [options]="nodes" label="Item" />`,
      usageTs: `readonly selectedNode = signal<TreeSelectValue>(null);`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.tree-select.examples.multiple.title',
      descriptionKey: 'components.tree-select.examples.multiple.description',
      usageHtml: `<cyr-tree-select [(value)]="selectedNodes" [options]="nodes" label="Items" selectionMode="multiple" display="chip" />`,
      usageTs: `readonly selectedNodes = signal<TreeSelectValue>([]);`,
      keyboard: [],
    },
    {
      id: 'checkbox',
      titleKey: 'components.tree-select.examples.checkbox.title',
      descriptionKey: 'components.tree-select.examples.checkbox.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Items" selectionMode="checkbox" display="chip" />`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.tree-select.examples.filter.title',
      descriptionKey: 'components.tree-select.examples.filter.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Item" filter filterMode="lenient" />`,
      keyboard: [],
    },
    {
      id: 'expanded',
      titleKey: 'components.tree-select.examples.expanded.title',
      descriptionKey: 'components.tree-select.examples.expanded.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Item" [(expandedKeys)]="expandedKeys" />`,
      usageTs: `readonly expandedKeys = signal<Record<string, boolean>>({ garden: true, beds: true });`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.tree-select.examples.template.title',
      descriptionKey: 'components.tree-select.examples.template.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Item">
  <ng-template #node let-node>
    <span class="flex items-center gap-2">
      <cyr-builtin-icon [fallback]="node.children ? 'map' : 'map-pin'" />
      {{ node.label }}
    </span>
  </ng-template>
  <ng-template #footer>
    <p class="px-3 py-2 text-sm text-muted-foreground">Folders expand with the right arrow.</p>
  </ng-template>
</cyr-tree-select>`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.tree-select.examples.clearIcon.title',
      descriptionKey: 'components.tree-select.examples.clearIcon.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Item" showClear />`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.tree-select.examples.loading.title',
      descriptionKey: 'components.tree-select.examples.loading.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Item" loading />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-tree-select size="small" [options]="nodes" placeholder="Small" />
<cyr-tree-select [options]="nodes" placeholder="Normal" />
<cyr-tree-select size="large" [options]="nodes" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-tree-select variant="filled" [options]="nodes" label="Item" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-tree-select invalid invalidText="Select an item." [options]="nodes" label="Item" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-tree-select disabled [options]="nodes" label="Item" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-tree-select label="Static" labelType="static" [options]="nodes" />
<cyr-tree-select label="Over" labelType="over" [options]="nodes" />
<cyr-tree-select label="In" labelType="in" [options]="nodes" />
<cyr-tree-select label="On" labelType="on" [options]="nodes" />
<cyr-tree-select label="Inset" labelType="inset" [options]="nodes" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-tree-select [options]="nodes" label="Item" helpText="Expand a folder to see its items." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tree-select.accessibility.screenReader',
    snippet: `<cyr-tree-select label="Item" [options]="nodes" />

<cyr-tree-select ariaLabel="Item" [options]="nodes" filter ariaFilterLabel="Search items" />`,
    keyboardTitleKey: 'components.tree-select.accessibility.fieldTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.tree-select.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.tree-select.accessibility.fieldEnter' },
      { key: 'space', descriptionKey: 'components.tree-select.accessibility.fieldSpace' },
      { key: 'down arrow', descriptionKey: 'components.tree-select.accessibility.fieldDown' },
      { key: 'backspace', descriptionKey: 'components.tree-select.accessibility.fieldBackspace' },
    ],
    buttonKeyboardTitleKey: 'components.tree-select.accessibility.treeTitle',
    buttonKeyboard: [
      { key: 'down arrow', descriptionKey: 'components.tree-select.accessibility.down' },
      { key: 'up arrow', descriptionKey: 'components.tree-select.accessibility.up' },
      { key: 'right arrow', descriptionKey: 'components.tree-select.accessibility.right' },
      { key: 'left arrow', descriptionKey: 'components.tree-select.accessibility.left' },
      { key: 'home', descriptionKey: 'components.tree-select.accessibility.home' },
      { key: 'end', descriptionKey: 'components.tree-select.accessibility.end' },
      { key: 'enter', descriptionKey: 'components.tree-select.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.tree-select.accessibility.space' },
      { key: '*', descriptionKey: 'components.tree-select.accessibility.asterisk' },
      { key: 'any printable character', descriptionKey: 'components.tree-select.accessibility.printable' },
      { key: 'escape', descriptionKey: 'components.tree-select.accessibility.escape' },
      { key: 'tab', descriptionKey: 'components.tree-select.accessibility.treeTab' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.tree-select.accessibility.filterTitle',
        keys: [
          { key: 'down arrow', descriptionKey: 'components.tree-select.accessibility.filterDown' },
          { key: 'tab', descriptionKey: 'components.tree-select.accessibility.filterTab' },
          { key: 'escape', descriptionKey: 'components.tree-select.accessibility.filterEscape' },
        ],
      },
    ],
  },
};
