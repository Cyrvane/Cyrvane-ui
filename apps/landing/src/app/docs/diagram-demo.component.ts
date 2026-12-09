// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, computed, input, signal } from '@angular/core';
import {
  CyrDiagramComponent,
  CyrDiagramNodeDirective,
  type CyrDiagramEdge,
  type CyrDiagramEdgeType,
  type CyrDiagramLane,
  type CyrDiagramMarker,
  type CyrDiagramNode,
  cyrDiagramReach,
} from '@cyrvane/ui';

@Component({
  selector: 'app-diagram-flow-demo',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective],
  template: `
    <div class="mb-3 flex flex-wrap gap-2">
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
    </p>
  `,
})
export class DiagramFlowDemo {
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

@Component({
  selector: 'app-diagram-process-demo',
  imports: [CyrDiagramComponent],
  template: `
    <div class="mb-3 flex flex-wrap gap-2">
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
    />
  `,
})
export class DiagramProcessDemo {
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

@Component({
  selector: 'app-diagram-data-model-demo',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective],
  template: `
    <cyr-diagram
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
    </cyr-diagram>
  `,
})
export class DiagramDataModelDemo {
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
      (['left', 'right'] as const).map((side) => ({ id: `${column.name}-${side}`, side, offset: (64 + i * 32) / height })),
    );
    return { id, x, y, label: id, type: 'table', width: 240, height, ports };
  }

  /** From the primary key of one table to the foreign key of another. */
  private relation(from: string, to: string, column: string, many: CyrDiagramMarker): CyrDiagramEdge {
    return { id: `${from}-${to}`, source: from, target: to, sourcePort: 'id-right', targetPort: `${column}-left`, startMarker: 'only-one', endMarker: many };
  }
}

@Component({
  selector: 'app-diagram-dependencies-demo',
  imports: [CyrDiagramComponent],
  template: `
    <div class="mb-3 flex flex-wrap items-center gap-2 text-sm">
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
    />
  `,
})
export class DiagramDependenciesDemo {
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

@Component({
  selector: 'app-diagram-demo',
  imports: [DiagramFlowDemo, DiagramProcessDemo, DiagramDataModelDemo, DiagramDependenciesDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('process') {
        <app-diagram-process-demo />
      }
      @case ('data-model') {
        <app-diagram-data-model-demo />
      }
      @case ('dependencies') {
        <app-diagram-dependencies-demo />
      }
      @default {
        <app-diagram-flow-demo />
      }
    }
  `,
})
export class DiagramDemoComponent {
  readonly example = input('preview');
}
