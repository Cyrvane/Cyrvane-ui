import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tree',
  name: 'Tree',
  category: 'data',
  descriptionKey: 'components.tree.description',
  importStatement: `import { CyrTreeComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tree',
  usageHtml: `<cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files" />`,
  api: [
    { name: 'nodes', type: `readonly CyrTreeNode[]`, defaultValue: `—`, descriptionKey: 'components.tree.api.nodes' },
    { name: 'dragDrop', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tree.api.dragDrop' },
    { name: 'canDrop', type: `((dragNode: CyrTreeNode, dropNode: CyrTreeNode, position: CyrTreeDropPosition) => boolean) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree.api.canDrop' },
    { name: 'expandedKeys', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.tree.api.expandedKeys' },
    { name: 'selectionMode', type: `'none' | 'single' | 'multiple'`, defaultValue: `'none'`, descriptionKey: 'components.tree.api.selectionMode' },
    { name: 'selection', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.tree.api.selection' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tree.api.ariaLabelledBy' },
  ],
  emitters: [
    { name: 'nodeExpand', parameters: 'event: CyrTreeNodeEvent', descriptionKey: 'components.tree.emitters.nodeExpand' },
    { name: 'nodeCollapse', parameters: 'event: CyrTreeNodeEvent', descriptionKey: 'components.tree.emitters.nodeCollapse' },
    { name: 'nodeSelect', parameters: 'event: CyrTreeNodeEvent', descriptionKey: 'components.tree.emitters.nodeSelect' },
    { name: 'nodeUnselect', parameters: 'event: CyrTreeNodeEvent', descriptionKey: 'components.tree.emitters.nodeUnselect' },
    { name: 'nodeDrop', parameters: 'event: CyrTreeNodeDropEvent', descriptionKey: 'components.tree.emitters.nodeDrop' },
  ],
  methods: [
    { name: 'expandAll', parameters: '', descriptionKey: 'components.tree.methods.expandAll' },
    { name: 'collapseAll', parameters: '', descriptionKey: 'components.tree.methods.collapseAll' },
  ],
  templates: [
    { name: 'node', type: 'TemplateRef<CyrTreeNodeContext>', descriptionKey: 'components.tree.templates.node' },
  ],
  interfaces: [
    {
      name: 'CyrTreeNode',
      descriptionKey: 'components.tree.interfaces.node.description',
      props: [
        { name: 'key', type: `string`, descriptionKey: 'components.tree.interfaces.node.key' },
        { name: 'label', type: `string`, descriptionKey: 'components.tree.interfaces.node.label' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.tree.interfaces.node.icon' },
        { name: 'children?', type: `readonly CyrTreeNode[]`, descriptionKey: 'components.tree.interfaces.node.children' },
        { name: 'disabled?', type: `boolean`, descriptionKey: 'components.tree.interfaces.node.disabled' },
        { name: 'data?', type: `unknown`, descriptionKey: 'components.tree.interfaces.node.data' },
      ],
    },
    {
      name: 'CyrTreeNodeContext',
      descriptionKey: 'components.tree.interfaces.context.description',
      props: [
        { name: '$implicit', type: `CyrTreeNode`, descriptionKey: 'components.tree.interfaces.context.implicit' },
        { name: 'expanded', type: `boolean`, descriptionKey: 'components.tree.interfaces.context.expanded' },
        { name: 'selected', type: `boolean`, descriptionKey: 'components.tree.interfaces.context.selected' },
        { name: 'level', type: `number`, descriptionKey: 'components.tree.interfaces.context.level' },
      ],
    },
    {
      name: 'CyrTreeNodeDropEvent',
      descriptionKey: 'components.tree.interfaces.drop.description',
      props: [
        { name: 'originalEvent', type: `Event`, descriptionKey: 'components.tree.interfaces.drop.originalEvent' },
        { name: 'dragNode', type: `CyrTreeNode`, descriptionKey: 'components.tree.interfaces.drop.dragNode' },
        { name: 'dropNode', type: `CyrTreeNode`, descriptionKey: 'components.tree.interfaces.drop.dropNode' },
        { name: 'position', type: `'before' | 'after' | 'inside'`, descriptionKey: 'components.tree.interfaces.drop.position' },
        { name: 'nodes', type: `readonly CyrTreeNode[]`, descriptionKey: 'components.tree.interfaces.drop.nodes' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tree.examples.basic.title',
      descriptionKey: 'components.tree.examples.basic.description',
      usageHtml: `<cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files" />`,
      keyboard: [],
    },
    {
      id: 'single',
      titleKey: 'components.tree.examples.single.title',
      descriptionKey: 'components.tree.examples.single.description',
      usageHtml: `<cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" selectionMode="single" [(selection)]="treeSelection" ariaLabel="Files" />
<p class="text-sm text-muted-foreground">Selected: {{ treeSelection().join(', ') || '—' }}</p>`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.tree.examples.multiple.title',
      descriptionKey: 'components.tree.examples.multiple.description',
      usageHtml: `<cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" selectionMode="multiple" [(selection)]="treeMultiple" ariaLabel="Files" />
<p class="text-sm text-muted-foreground">Selected: {{ treeMultiple().join(', ') || '—' }}</p>`,
      keyboard: [],
    },
    {
      id: 'controlled',
      titleKey: 'components.tree.examples.controlled.title',
      descriptionKey: 'components.tree.examples.controlled.description',
      usageHtml: `<div class="flex gap-2">
  <cyr-button size="sm" variant="outline" (pressed)="filesTree.expandAll()">Expand all</cyr-button>
  <cyr-button size="sm" variant="outline" (pressed)="filesTree.collapseAll()">Collapse all</cyr-button>
</div>
<cyr-tree #filesTree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files" />`,
      keyboard: [],
    },
    {
      id: 'dragdrop',
      titleKey: 'components.tree.examples.dragdrop.title',
      descriptionKey: 'components.tree.examples.dragdrop.description',
      usageHtml: `<cyr-tree [(nodes)]="dndTree" [(expandedKeys)]="dndExpanded" dragDrop ariaLabel="Files" (nodeDrop)="onTreeDrop($event)" />
<p class="text-sm text-muted-foreground">Last move: {{ treeMove() }}</p>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.tree.examples.template.title',
      descriptionKey: 'components.tree.examples.template.description',
      usageHtml: `<cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files">
  <ng-template #node let-node let-expanded="expanded">
    <cyr-builtin-icon [icon]="node.children ? 'folder' : 'file'" sizeClass="size-4" />
    <span class="flex-1 truncate">{{ node.label }}</span>
    @if (node.children) {
      <cyr-badge [value]="node.children.length" severity="secondary" />
    }
  </ng-template>
</cyr-tree>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tree.accessibility.screenReader',
    snippet: `<h3 id="files-title">Files</h3>
<cyr-tree [nodes]="fileTree" ariaLabelledBy="files-title" />`,
    keyboard: [
      { key: 'down arrow', descriptionKey: 'components.tree.accessibility.down' },
      { key: 'up arrow', descriptionKey: 'components.tree.accessibility.up' },
      { key: 'right arrow', descriptionKey: 'components.tree.accessibility.right' },
      { key: 'left arrow', descriptionKey: 'components.tree.accessibility.left' },
      { key: 'home', descriptionKey: 'components.tree.accessibility.home' },
      { key: 'end', descriptionKey: 'components.tree.accessibility.end' },
      { key: 'enter', descriptionKey: 'components.tree.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.tree.accessibility.space' },
      { key: '*', descriptionKey: 'components.tree.accessibility.asterisk' },
      { key: 'alt + arrows', descriptionKey: 'components.tree.accessibility.altArrows' },
      { key: 'letter', descriptionKey: 'components.tree.accessibility.letter' },
    ],
    buttonKeyboard: [],
  },
};
