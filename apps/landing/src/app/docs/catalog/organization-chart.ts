import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'organization-chart',
  name: 'Organization Chart',
  category: 'data',
  descriptionKey: 'components.organization-chart.description',
  importStatement: `import { CyrOrganizationChartComponent } from '@cyrvane/ui';`,
  selector: 'cyr-organization-chart',
  usageHtml: `<cyr-organization-chart [value]="root" />`,
  api: [
    { name: 'value', type: `CyrOrganizationChartNode | readonly CyrOrganizationChartNode[]`, defaultValue: `—`, descriptionKey: 'components.organization-chart.api.value' },
    { name: 'collapsible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.organization-chart.api.collapsible' },
    { name: 'selectionMode', type: `'none' | 'single' | 'multiple'`, defaultValue: `'none'`, descriptionKey: 'components.organization-chart.api.selectionMode' },
    { name: 'selection', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.organization-chart.api.selection' },
    { name: 'collapsedKeys', type: `readonly string[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.organization-chart.api.collapsedKeys' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.organization-chart.api.ariaLabel' },
  ],
  emitters: [
    { name: 'selectionChange', parameters: 'readonly string[]', descriptionKey: 'components.organization-chart.emitters.selectionChange' },
    { name: 'collapsedKeysChange', parameters: 'readonly string[]', descriptionKey: 'components.organization-chart.emitters.collapsedKeysChange' },
    { name: 'nodeSelect', parameters: 'CyrOrganizationChartNodeEvent', descriptionKey: 'components.organization-chart.emitters.nodeSelect' },
    { name: 'nodeUnselect', parameters: 'CyrOrganizationChartNodeEvent', descriptionKey: 'components.organization-chart.emitters.nodeUnselect' },
    { name: 'nodeExpand', parameters: 'CyrOrganizationChartNodeEvent', descriptionKey: 'components.organization-chart.emitters.nodeExpand' },
    { name: 'nodeCollapse', parameters: 'CyrOrganizationChartNodeEvent', descriptionKey: 'components.organization-chart.emitters.nodeCollapse' },
  ],
  methods: [
    { name: 'setExpanded', parameters: 'node: CyrOrganizationChartNode, expanded: boolean', descriptionKey: 'components.organization-chart.methods.setExpanded' },
  ],
  templates: [
    { name: 'cyrOrganizationChartNode', type: 'CyrOrganizationChartNodeContext', descriptionKey: 'components.organization-chart.templates.cyrOrganizationChartNode' },
  ],
  interfaces: [
    {
      name: 'CyrOrganizationChartNode',
      descriptionKey: 'components.organization-chart.interfaces.node.description',
      props: [
        { name: 'key', type: `string`, descriptionKey: 'components.organization-chart.interfaces.node.key' },
        { name: 'label?', type: `string`, descriptionKey: 'components.organization-chart.interfaces.node.label' },
        { name: 'data?', type: `unknown`, descriptionKey: 'components.organization-chart.interfaces.node.data' },
        { name: 'children?', type: `readonly CyrOrganizationChartNode[]`, descriptionKey: 'components.organization-chart.interfaces.node.children' },
        { name: 'collapsed?', type: `boolean`, descriptionKey: 'components.organization-chart.interfaces.node.collapsed' },
        { name: 'selectable?', type: `boolean`, descriptionKey: 'components.organization-chart.interfaces.node.selectable' },
        { name: 'nodeClass?', type: `string`, descriptionKey: 'components.organization-chart.interfaces.node.nodeClass' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.organization-chart.examples.basic.title',
      descriptionKey: 'components.organization-chart.examples.basic.description',
      usageHtml: `<cyr-organization-chart ariaLabel="Studio team" [value]="orgChart" />`,
      keyboard: [],
    },
    {
      id: 'collapsible',
      titleKey: 'components.organization-chart.examples.collapsible.title',
      descriptionKey: 'components.organization-chart.examples.collapsible.description',
      usageHtml: `<cyr-organization-chart ariaLabel="Studio team" collapsible [value]="orgChart" />`,
      keyboard: [],
    },
    {
      id: 'selection',
      titleKey: 'components.organization-chart.examples.selection.title',
      descriptionKey: 'components.organization-chart.examples.selection.description',
      usageHtml: `<cyr-organization-chart ariaLabel="Studio team" selectionMode="single" [(selection)]="orgSelection" [value]="orgChart" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.organization-chart.examples.template.title',
      descriptionKey: 'components.organization-chart.examples.template.description',
      usageHtml: `<cyr-organization-chart ariaLabel="Studio team" [value]="orgChart">
  <ng-template cyrOrganizationChartNode let-node>
    <cyr-avatar size="sm" [initials]="node.label?.slice(0, 1) ?? ''" />
    <span class="text-sm font-semibold">{{ node.label }}</span>
    <cyr-tag [label]="node.description" />
  </ng-template>
</cyr-organization-chart>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.organization-chart.accessibility.screenReader',
    snippet: `<cyr-organization-chart ariaLabel="Studio team" [value]="root" />`,
    keyboard: [
      { key: 'ArrowDown', descriptionKey: 'components.organization-chart.accessibility.down' },
      { key: 'ArrowUp', descriptionKey: 'components.organization-chart.accessibility.up' },
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.organization-chart.accessibility.side' },
      { key: 'Enter / Space', descriptionKey: 'components.organization-chart.accessibility.enter' },
      { key: '+ / -', descriptionKey: 'components.organization-chart.accessibility.toggle' },
      { key: 'Home', descriptionKey: 'components.organization-chart.accessibility.home' },
    ],
    buttonKeyboard: [],
  },
};
