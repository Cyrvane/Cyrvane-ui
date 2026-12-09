import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'diagram',
  name: 'Diagram',
  category: 'data',
  descriptionKey: 'components.diagram.description',
  importStatement: `import { CyrDiagramComponent, CyrDiagramNodeDirective, cyrDiagramReach, type CyrDiagramNode, type CyrDiagramEdge, type CyrDiagramMarker, type CyrDiagramLane, type CyrDiagramEdgeType } from '@cyrvane/ui';`,
  selector: 'cyr-diagram',
  usageHtml: `<cyr-diagram [(nodes)]="nodes" [(edges)]="edges" />`,
  api: [
    { name: 'nodes', type: `CyrDiagramNode[]`, defaultValue: `required`, descriptionKey: 'components.diagram.api.nodes' },
    { name: 'edges', type: `CyrDiagramEdge[]`, defaultValue: `[]`, descriptionKey: 'components.diagram.api.edges' },
    { name: 'selectedNodes', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.diagram.api.selectedNodes' },
    { name: 'selectedEdges', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.diagram.api.selectedEdges' },
    { name: 'viewport', type: `CyrDiagramViewport`, defaultValue: `{ x: 0, y: 0, zoom: 1 }`, descriptionKey: 'components.diagram.api.viewport' },
    { name: 'tool', type: `'select' | 'pan' | 'connect'`, defaultValue: `'select'`, descriptionKey: 'components.diagram.api.tool' },
    { name: 'editable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.editable' },
    { name: 'controls', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.controls' },
    { name: 'background', type: `'dots' | 'lines' | 'none'`, defaultValue: `'dots'`, descriptionKey: 'components.diagram.api.background' },
    { name: 'gridSize', type: `number`, defaultValue: `20`, descriptionKey: 'components.diagram.api.gridSize' },
    { name: 'snap', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.diagram.api.snap' },
    { name: 'minZoom', type: `number`, defaultValue: `0.25`, descriptionKey: 'components.diagram.api.minZoom' },
    { name: 'maxZoom', type: `number`, defaultValue: `2`, descriptionKey: 'components.diagram.api.maxZoom' },
    { name: 'fit', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.fit' },
    { name: 'edgeDefaults', type: `Partial<CyrDiagramEdge>`, defaultValue: `{}`, descriptionKey: 'components.diagram.api.edgeDefaults' },
    { name: 'canConnect', type: `(connection: CyrDiagramConnection) => boolean`, defaultValue: `undefined`, descriptionKey: 'components.diagram.api.canConnect' },
    { name: 'highlight', type: `string[] | null`, defaultValue: `null`, descriptionKey: 'components.diagram.api.highlight' },
    { name: 'lanes', type: `CyrDiagramLane[]`, defaultValue: `[]`, descriptionKey: 'components.diagram.api.lanes' },
    { name: 'guides', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.guides' },
    { name: 'minimap', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.diagram.api.minimap' },
    { name: 'edgeTypes', type: `CyrDiagramEdgeType[]`, defaultValue: `[]`, descriptionKey: 'components.diagram.api.edgeTypes' },
    { name: 'resizable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.resizable' },
    { name: 'route', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.route' },
    { name: 'notation', type: `'flow' | 'erd'`, defaultValue: `'flow'`, descriptionKey: 'components.diagram.api.notation' },
    { name: 'edgeToolbar', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.diagram.api.edgeToolbar' },
    { name: 'height', type: `string`, defaultValue: `'28rem'`, descriptionKey: 'components.diagram.api.height' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.diagram.api.ariaLabel' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.diagram.api.class' },
  ],
  templates: [
    { name: 'cyrDiagramNode', type: `TemplateRef<CyrDiagramNodeContext>`, descriptionKey: 'components.diagram.templates.cyrDiagramNode' },
  ],
  emitters: [
    { name: 'nodeActivate', parameters: 'CyrDiagramNode', descriptionKey: 'components.diagram.emitters.nodeActivate' },
    { name: 'edgeActivate', parameters: 'CyrDiagramEdge', descriptionKey: 'components.diagram.emitters.edgeActivate' },
    { name: 'connect', parameters: 'CyrDiagramEdge', descriptionKey: 'components.diagram.emitters.connect' },
  ],
  examples: [
    {
      id: 'flow',
      titleKey: 'components.diagram.examples.flow.title',
      descriptionKey: 'components.diagram.examples.flow.description',
      usageHtml: `<div class="mb-3 flex flex-wrap gap-2">
  <button type="button" class="rounded-md border border-border px-2.5 py-1 text-sm hover:bg-muted" (click)="diagram.arrange()">Arrange</button>
  <button type="button" class="rounded-md border border-border px-2.5 py-1 text-sm hover:bg-muted" (click)="diagram.arrange({ direction: 'down' })">Arrange downwards</button>
</div>
<cyr-diagram
  #diagram
  ariaLabel="Order fulfilment flow"
  height="30rem"
  [(nodes)]="nodes"
  [(edges)]="edges"
  [edgeTypes]="connectionTypes"
  (nodeActivate)="opened.set($event.label)"
>
  <ng-template cyrDiagramNode let-node let-selected="selected">
    <div class="h-full w-full min-w-56 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm" [class]="selected ? 'border-primary' : 'border-border'">
      <p class="border-b border-border bg-muted px-4 py-2 text-xs font-semibold text-muted-foreground">{{ node.type }}</p>
      <div class="px-4 py-3">
        <p class="text-sm font-semibold">{{ node.label }}</p>
        <p class="mt-1 text-xs text-muted-foreground">{{ node.description }}</p>
      </div>
    </div>
  </ng-template>
</cyr-diagram>
<p class="mt-3 text-sm text-muted-foreground">
  {{ nodes().length }} steps · {{ edges().length }} connections · Last opened: {{ opened() || 'none' }}
</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDiagramComponent, CyrDiagramNodeDirective, type CyrDiagramNode, type CyrDiagramEdge, type CyrDiagramEdgeType } from '@cyrvane/ui';

@Component({
  selector: 'app-diagram-flow-example',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective],
  templateUrl: './diagram-flow-example.html',
})
export class DiagramFlowExample {
  readonly opened = signal('');
  readonly connectionTypes: CyrDiagramEdgeType[] = [
    { id: 'success', name: 'Success', color: 'var(--color-chart-2)' },
    { id: 'warning', name: 'Warning', color: 'var(--color-destructive)', dashed: true },
    { id: 'async', name: 'Asynchronous', animated: true },
  ];
  readonly nodes = signal<readonly CyrDiagramNode[]>([
    { id: 'received', x: 0, y: 130, type: 'Trigger', label: 'Order received', description: 'A customer places an order.' },
    { id: 'stock', x: 320, y: 130, type: 'Condition', label: 'Check stock', description: 'Are all the items on the shelf?' },
    { id: 'pack', x: 640, y: 0, type: 'Action', label: 'Pack the order', description: 'Print the label and box it.' },
    { id: 'ship', x: 960, y: 0, type: 'Outcome', label: 'Hand over to courier', description: 'Tracking goes out by email.' },
    { id: 'notify', x: 640, y: 260, type: 'Action', label: 'Tell the customer', description: 'Offer a later delivery date.' },
    { id: 'restock', x: 960, y: 260, type: 'Outcome', label: 'Reorder from supplier', description: 'Add the items to the next order.' },
  ]);
  readonly edges = signal<readonly CyrDiagramEdge[]>([
    { id: 'received-stock', source: 'received', target: 'stock' },
    { id: 'stock-pack', source: 'stock', target: 'pack', label: 'In stock', type: 'success' },
    { id: 'stock-notify', source: 'stock', target: 'notify', label: 'Missing items', type: 'warning' },
    { id: 'pack-ship', source: 'pack', target: 'ship', type: 'async' },
    { id: 'notify-restock', source: 'notify', target: 'restock' },
  ]);
}
`,
      keyboard: [],
    },
    {
      id: 'process',
      titleKey: 'components.diagram.examples.process.title',
      descriptionKey: 'components.diagram.examples.process.description',
      usageHtml: `<div class="mb-3 flex flex-wrap gap-2">
  <button type="button" class="rounded-md border border-border px-2.5 py-1 text-sm hover:bg-muted" (click)="diagram.exportSvg('approval.svg')">Export SVG</button>
  <button type="button" class="rounded-md border border-border px-2.5 py-1 text-sm hover:bg-muted" (click)="diagram.exportPng('approval.png')">Export PNG</button>
</div>
<cyr-diagram
  #diagram
  ariaLabel="Request approval"
  height="30rem"
  minimap
  snap
  [lanes]="lanes"
  [(nodes)]="steps"
  [(edges)]="flow"
  [edgeDefaults]="{ kind: 'step' }"
/>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDiagramComponent, type CyrDiagramNode, type CyrDiagramEdge, type CyrDiagramLane } from '@cyrvane/ui';

@Component({
  selector: 'app-diagram-process-example',
  imports: [CyrDiagramComponent],
  templateUrl: './diagram-process-example.html',
})
export class DiagramProcessExample {
  readonly lanes: CyrDiagramLane[] = [
    { id: 'requester', label: 'Requester', y: 0, height: 180 },
    { id: 'review', label: 'Review team', y: 180, height: 180 },
  ];
  readonly steps = signal<readonly CyrDiagramNode[]>([
    { id: 'start', x: 0, y: 60, width: 160, label: 'Start' },
    { id: 'form', x: 220, y: 60, width: 160, label: 'Fill in the form', ports: [{ id: 'top', side: 'top' }] },
    { id: 'check', x: 440, y: 60, width: 160, label: 'Complete?', ports: [{ id: 'top', side: 'top' }] },
    { id: 'review', x: 440, y: 240, width: 160, label: 'Review the request' },
    { id: 'approve', x: 660, y: 240, width: 160, label: 'Approve' },
    { id: 'done', x: 880, y: 60, width: 160, label: 'Done' },
  ]);
  readonly flow = signal<readonly CyrDiagramEdge[]>([
    { id: 'start-form', source: 'start', target: 'form' },
    { id: 'form-check', source: 'form', target: 'check' },
    { id: 'check-review', source: 'check', target: 'review', label: 'Yes' },
    { id: 'check-form', source: 'check', target: 'form', sourcePort: 'top', targetPort: 'top', label: 'No' },
    { id: 'review-approve', source: 'review', target: 'approve' },
    { id: 'approve-done', source: 'approve', target: 'done' },
  ]);
}
`,
      keyboard: [],
    },
    {
      id: 'data-model',
      titleKey: 'components.diagram.examples.data-model.title',
      descriptionKey: 'components.diagram.examples.data-model.description',
      usageHtml: `<cyr-diagram
  ariaLabel="Library database"
  height="30rem"
  background="lines"
  notation="erd"
  [(nodes)]="tables"
  [(edges)]="relations"
  [edgeDefaults]="{ kind: 'step', startMarker: 'only-one', endMarker: 'one-or-many' }"
>
  <ng-template cyrDiagramNode="table" let-node>
    <div class="h-full overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
      <p class="flex h-11 items-center border-b border-border bg-muted px-4 font-mono text-sm font-semibold">{{ node.label }}</p>
      <ul class="py-1">
        @for (column of columns[node.id]; track column.name) {
          <li class="flex h-8 items-center gap-2 px-4 text-xs">
            <span class="w-5 font-semibold text-muted-foreground">{{ column.key }}</span>
            <span class="me-auto font-mono">{{ column.name }}</span>
            <span class="text-muted-foreground">{{ column.type }}</span>
          </li>
        }
      </ul>
    </div>
  </ng-template>
</cyr-diagram>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDiagramComponent, CyrDiagramNodeDirective, type CyrDiagramNode, type CyrDiagramEdge, type CyrDiagramMarker } from '@cyrvane/ui';

@Component({
  selector: 'app-diagram-data-model-example',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective],
  templateUrl: './diagram-data-model-example.html',
})
export class DiagramDataModelExample {
  readonly columns: Record<string, { name: string; type: string; key?: string }[]> = {
    authors: [
      { name: 'id', type: 'uuid', key: 'PK' },
      { name: 'name', type: 'text' },
      { name: 'country', type: 'text' },
    ],
    books: [
      { name: 'id', type: 'uuid', key: 'PK' },
      { name: 'title', type: 'text' },
      { name: 'isbn', type: 'text', key: 'UQ' },
      { name: 'author_id', type: 'uuid', key: 'FK' },
    ],
    copies: [
      { name: 'id', type: 'uuid', key: 'PK' },
      { name: 'book_id', type: 'uuid', key: 'FK' },
      { name: 'shelf', type: 'text' },
    ],
    members: [
      { name: 'id', type: 'uuid', key: 'PK' },
      { name: 'card_number', type: 'text', key: 'UQ' },
      { name: 'joined_on', type: 'date' },
    ],
    loans: [
      { name: 'id', type: 'uuid', key: 'PK' },
      { name: 'copy_id', type: 'uuid', key: 'FK' },
      { name: 'member_id', type: 'uuid', key: 'FK' },
      { name: 'due_on', type: 'date' },
    ],
  };
  readonly tables = signal<readonly CyrDiagramNode[]>([
    this.table('authors', 0, 0),
    this.table('books', 320, 0),
    this.table('copies', 640, 0),
    this.table('members', 640, 230),
    this.table('loans', 960, 100),
  ]);
  readonly relations = signal<readonly CyrDiagramEdge[]>([
    this.relation('authors', 'books', 'author_id', 'one-or-many'),
    this.relation('books', 'copies', 'book_id', 'one-or-many'),
    this.relation('copies', 'loans', 'copy_id', 'zero-or-many'),
    this.relation('members', 'loans', 'member_id', 'zero-or-many'),
  ]);

  /** A table node: one port on each side of every column, at the height of its row. */
  private table(id: string, x: number, y: number): CyrDiagramNode {
    const rows = this.columns[id];
    const height = 52 + rows.length * 32;
    const ports = rows.flatMap((column, i) =>
      (['left', 'right'] as const).map((side) => ({ id: \`\${column.name}-\${side}\`, side, offset: (64 + i * 32) / height })),
    );
    return { id, x, y, label: id, type: 'table', width: 240, height, ports };
  }

  /** From the primary key of one table to the foreign key of another. */
  private relation(from: string, to: string, column: string, many: CyrDiagramMarker): CyrDiagramEdge {
    return { id: \`\${from}-\${to}\`, source: from, target: to, sourcePort: 'id-right', targetPort: \`\${column}-left\`, startMarker: 'only-one', endMarker: many };
  }
}
`,
      keyboard: [],
    },
    {
      id: 'dependencies',
      titleKey: 'components.diagram.examples.dependencies.title',
      descriptionKey: 'components.diagram.examples.dependencies.description',
      usageHtml: `<div class="mb-3 flex flex-wrap items-center gap-2 text-sm">
  <span class="font-medium">What depends on…</span>
  @for (option of options; track option.id) {
    <button
      type="button"
      class="rounded-md border border-border px-2.5 py-1 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
      [attr.aria-pressed]="target() === option.id"
      (click)="target.set(target() === option.id ? null : option.id)"
    >
      {{ option.label }}
    </button>
  }
</div>
<cyr-diagram
  ariaLabel="Service dependencies"
  height="32rem"
  [editable]="false"
  [nodes]="services"
  [edges]="dependencies"
  [edgeDefaults]="{ kind: 'step' }"
  [highlight]="highlight()"
/>`,
      usageTs: `import { Component, computed, signal } from '@angular/core';
import { CyrDiagramComponent, cyrDiagramReach, type CyrDiagramNode, type CyrDiagramEdge } from '@cyrvane/ui';

@Component({
  selector: 'app-diagram-dependencies-example',
  imports: [CyrDiagramComponent],
  templateUrl: './diagram-dependencies-example.html',
})
export class DiagramDependenciesExample {
  readonly target = signal<string | null>(null);
  readonly options = [
    { id: 'ledger', label: 'Ledger' },
    { id: 'accounts', label: 'Accounts' },
    { id: 'search', label: 'Search index' },
  ];
  readonly services: CyrDiagramNode[] = [
    { id: 'web', x: 0, y: 40, label: 'Web shop', description: 'Client' },
    { id: 'mobile', x: 0, y: 220, label: 'Mobile app', description: 'Client' },
    { id: 'gateway', x: 260, y: 130, label: 'API gateway', description: 'Edge' },
    { id: 'accounts', x: 520, y: 0, label: 'Accounts', description: 'Service' },
    { id: 'catalog', x: 520, y: 130, label: 'Catalog', description: 'Service' },
    { id: 'checkout', x: 520, y: 260, label: 'Checkout', description: 'Service' },
    { id: 'people', x: 800, y: 0, label: 'People store', description: 'Database' },
    { id: 'search', x: 800, y: 130, label: 'Search index', description: 'Database' },
    { id: 'ledger', x: 800, y: 260, label: 'Ledger', description: 'Database' },
    { id: 'events', x: 800, y: 390, label: 'Event stream', description: 'Messaging' },
  ];
  readonly dependencies: CyrDiagramEdge[] = [
    { id: 'web-gateway', source: 'web', target: 'gateway' },
    { id: 'mobile-gateway', source: 'mobile', target: 'gateway' },
    { id: 'gateway-accounts', source: 'gateway', target: 'accounts' },
    { id: 'gateway-catalog', source: 'gateway', target: 'catalog' },
    { id: 'gateway-checkout', source: 'gateway', target: 'checkout' },
    { id: 'accounts-people', source: 'accounts', target: 'people' },
    { id: 'catalog-search', source: 'catalog', target: 'search' },
    { id: 'checkout-ledger', source: 'checkout', target: 'ledger' },
    { id: 'checkout-events', source: 'checkout', target: 'events', dashed: true },
    { id: 'checkout-accounts', source: 'checkout', target: 'accounts' },
  ];
  /** The chosen service and everything that depends on it, directly or not. */
  readonly highlight = computed(() => {
    const id = this.target();
    return id ? cyrDiagramReach(this.dependencies, id, 'backward') : null;
  });
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.diagram.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.diagram.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.diagram.accessibility.arrowleft' },
      { key: 'ArrowDown', descriptionKey: 'components.diagram.accessibility.arrowdown' },
      { key: 'ArrowUp', descriptionKey: 'components.diagram.accessibility.arrowup' },
      { key: 'Home', descriptionKey: 'components.diagram.accessibility.home' },
      { key: 'End', descriptionKey: 'components.diagram.accessibility.end' },
      { key: 'Space', descriptionKey: 'components.diagram.accessibility.space' },
      { key: 'Enter', descriptionKey: 'components.diagram.accessibility.enter' },
      { key: 'C', descriptionKey: 'components.diagram.accessibility.c' },
      { key: 'Ctrl+Shift+ArrowRight', descriptionKey: 'components.diagram.accessibility.ctrl+shift+arrowright' },
      { key: 'F2', descriptionKey: 'components.diagram.accessibility.f2' },
      { key: 'Delete', descriptionKey: 'components.diagram.accessibility.delete' },
      { key: 'Ctrl+Z', descriptionKey: 'components.diagram.accessibility.ctrl+z' },
      { key: 'Ctrl+D', descriptionKey: 'components.diagram.accessibility.ctrl+d' },
      { key: 'Ctrl+A', descriptionKey: 'components.diagram.accessibility.ctrl+a' },
      { key: '+', descriptionKey: 'components.diagram.accessibility.+' },
      { key: 'Escape', descriptionKey: 'components.diagram.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
