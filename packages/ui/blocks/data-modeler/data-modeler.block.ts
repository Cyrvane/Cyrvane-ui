import { Component, computed, signal, viewChild } from '@angular/core';
import { LucideDatabase, LucideRotateCcw, LucideTable } from '@lucide/angular';
import { CyrDiagramComponent, CyrDiagramNodeDirective, type CyrDiagramEdge, type CyrDiagramMarker, type CyrDiagramNode } from '@ui';

interface Column {
  readonly name: string;
  readonly type: string;
  readonly key?: 'PK' | 'FK' | 'UQ';
}

interface View {
  readonly id: string;
  readonly label: string;
  readonly tables: readonly string[] | null;
}

const COLUMNS: Readonly<Record<string, readonly Column[]>> = {
  patients: [
    { name: 'id', type: 'uuid', key: 'PK' },
    { name: 'full_name', type: 'text' },
    { name: 'birth_date', type: 'date' },
    { name: 'email', type: 'text', key: 'UQ' },
  ],
  doctors: [
    { name: 'id', type: 'uuid', key: 'PK' },
    { name: 'full_name', type: 'text' },
    { name: 'specialty', type: 'text' },
  ],
  appointments: [
    { name: 'id', type: 'uuid', key: 'PK' },
    { name: 'patient_id', type: 'uuid', key: 'FK' },
    { name: 'doctor_id', type: 'uuid', key: 'FK' },
    { name: 'starts_at', type: 'timestamp' },
    { name: 'status', type: 'text' },
  ],
  prescriptions: [
    { name: 'id', type: 'uuid', key: 'PK' },
    { name: 'appointment_id', type: 'uuid', key: 'FK' },
    { name: 'medicine_id', type: 'uuid', key: 'FK' },
    { name: 'dose', type: 'text' },
  ],
  medicines: [
    { name: 'id', type: 'uuid', key: 'PK' },
    { name: 'name', type: 'text', key: 'UQ' },
    { name: 'unit', type: 'text' },
  ],
  invoices: [
    { name: 'id', type: 'uuid', key: 'PK' },
    { name: 'appointment_id', type: 'uuid', key: 'FK' },
    { name: 'total', type: 'numeric' },
    { name: 'paid_at', type: 'timestamp' },
  ],
};

const ROW = 30;
const HEAD = 76;
const FOOT = 32;

/** A table node: one port on each side of every column, at the height of its row. */
function table(id: string, x: number, y: number, columns: readonly Column[]): CyrDiagramNode {
  const height = HEAD + columns.length * ROW + FOOT;
  const ports = columns.flatMap((column, i) =>
    (['left', 'right'] as const).map((side) => ({ id: `${column.name}-${side}`, side, offset: (HEAD + i * ROW + ROW / 2) / height })),
  );
  return { id, x, y, label: id, type: 'table', width: 260, height, ports };
}

/** From the primary key of one table to the foreign key of another. */
function relation(from: string, to: string, column: string, many: CyrDiagramMarker = 'zero-or-many'): CyrDiagramEdge {
  return { id: `${from}-${to}`, source: from, target: to, sourcePort: 'id-right', targetPort: `${column}-left`, startMarker: 'only-one', endMarker: many };
}

const TABLES: readonly CyrDiagramNode[] = [
  table('patients', 0, 0, COLUMNS['patients']),
  table('doctors', 0, 280, COLUMNS['doctors']),
  table('appointments', 360, 100, COLUMNS['appointments']),
  table('medicines', 360, 420, COLUMNS['medicines']),
  table('prescriptions', 720, 0, COLUMNS['prescriptions']),
  table('invoices', 720, 300, COLUMNS['invoices']),
];

const RELATIONS: readonly CyrDiagramEdge[] = [
  relation('patients', 'appointments', 'patient_id'),
  relation('doctors', 'appointments', 'doctor_id'),
  relation('appointments', 'prescriptions', 'appointment_id'),
  relation('medicines', 'prescriptions', 'medicine_id'),
  relation('appointments', 'invoices', 'appointment_id', 'zero-or-one'),
];

/** Models a database: tables with typed columns joined by relations with their cardinality. */
@Component({
  selector: 'app-data-modeler-block',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective, LucideDatabase, LucideRotateCcw, LucideTable],
  host: { class: 'block overflow-hidden bg-card text-card-foreground' },
  template: `
    <header class="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4">
      <span class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><svg lucideDatabase size="20" /></span>
      <div class="me-auto">
        <h3 class="text-lg font-semibold">Clinic / Data Modeler</h3>
        <p class="text-sm text-muted-foreground">Sample schema · {{ tables().length }} tables</p>
      </div>
      <button type="button" [class]="secondary" aria-label="Reset the schema" (click)="reset()"><svg lucideRotateCcw size="16" /></button>
      <button type="button" [class]="primary" (click)="addTable()"><svg lucideTable size="16" /> Add table</button>
    </header>

    <div class="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3 text-sm">
      <span class="font-medium">Follow the data</span>
      @for (view of views; track view.id) {
        <button type="button" [class]="chip" [attr.aria-pressed]="shown() === view.id" (click)="shown.set(view.id)">{{ view.label }}</button>
      }
      <span class="ms-auto text-muted-foreground">Column to column, from a visit to its invoice.</span>
    </div>

    <cyr-diagram
      #diagram
      ariaLabel="Clinic database"
      height="32rem"
      background="lines"
      notation="erd"
      class="rounded-none border-0"
      [(nodes)]="tables"
      [(edges)]="relations"
      [highlight]="highlight()"
      [edgeDefaults]="{ kind: 'step', startMarker: 'only-one', endMarker: 'zero-or-many' }"
    >
      <ng-template cyrDiagramNode="table" let-node let-selected="selected">
        <div class="flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm" [class]="selected ? 'border-primary' : 'border-border'">
          <p class="flex h-11 items-center gap-2 border-b border-border bg-primary/10 px-4 font-mono text-sm font-semibold text-primary">
            <svg lucideTable size="16" /> {{ node.label }}
          </p>
          <p class="flex h-8 items-center justify-between border-b border-border px-4 text-xs text-muted-foreground">
            <span>Column</span><span>Type</span>
          </p>
          <ul class="flex-1">
            @for (column of columnsOf(node.id); track column.name) {
              <li class="flex h-[30px] items-center gap-2 px-4 text-xs">
                <span class="w-6 font-semibold text-primary">{{ column.key }}</span>
                <span class="me-auto font-mono">{{ column.name }}</span>
                <span class="text-muted-foreground">{{ column.type }}</span>
              </li>
            }
          </ul>
          <p class="flex h-8 items-center justify-between border-t border-border px-4 text-xs text-muted-foreground">
            <span>public.{{ node.label }}</span><span>{{ columnsOf(node.id).length }} fields</span>
          </p>
        </div>
      </ng-template>
    </cyr-diagram>

    <footer class="flex flex-wrap justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
      <span>Sample workspace · Changes stay in this demo.</span>
      <span>{{ tables().length }} tables · {{ relations().length }} relationships</span>
    </footer>
  `,
})
export class DataModelerBlock {
  protected readonly diagram = viewChild.required<CyrDiagramComponent>('diagram');
  protected readonly columns = signal<Readonly<Record<string, readonly Column[]>>>(COLUMNS);
  protected readonly tables = signal<readonly CyrDiagramNode[]>(TABLES);
  protected readonly relations = signal<readonly CyrDiagramEdge[]>(RELATIONS);
  protected readonly shown = signal('all');
  /** Number of the last table added: it only grows, so the name of a deleted table is not used again. */
  private sequence = TABLES.length;
  protected readonly views: readonly View[] = [
    { id: 'all', label: 'Full schema', tables: null },
    { id: 'visits', label: 'Visits', tables: ['patients', 'doctors', 'appointments'] },
    { id: 'pharmacy', label: 'Pharmacy', tables: ['appointments', 'prescriptions', 'medicines'] },
    { id: 'billing', label: 'Billing', tables: ['patients', 'appointments', 'invoices'] },
  ];

  /** The tables of the chosen view and the relations between them. */
  protected readonly highlight = computed(() => {
    const tables = this.views.find((view) => view.id === this.shown())?.tables;
    if (!tables) {
      return null;
    }
    const set = new Set(tables);
    return [...tables, ...this.relations().filter((item) => set.has(item.source) && set.has(item.target)).map((item) => item.id)];
  });

  protected readonly secondary =
    'inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly primary =
    'inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly chip =
    'rounded-md border border-border px-2.5 py-1 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  protected columnsOf(id: string): readonly Column[] {
    return this.columns()[id] ?? [];
  }

  /** Adds an empty table to the right of the others; join it from the port of a column. */
  protected addTable(): void {
    const tables = this.tables();
    const name = `table_${++this.sequence}`;
    const columns: Column[] = [
      { name: 'id', type: 'uuid', key: 'PK' },
      { name: 'name', type: 'text' },
      { name: 'created_at', type: 'timestamp' },
    ];
    this.columns.update((all) => ({ ...all, [name]: columns }));
    this.tables.set([...tables, table(name, Math.max(-360, ...tables.map((item) => item.x)) + 360, 0, columns)]);
    this.shown.set('all');
  }

  protected reset(): void {
    this.columns.set(COLUMNS);
    this.tables.set(TABLES);
    this.relations.set(RELATIONS);
    this.sequence = TABLES.length;
    this.shown.set('all');
    this.diagram().clearHistory();
    this.diagram().fitView();
  }
}
