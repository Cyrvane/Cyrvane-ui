import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { LucideDownload, LucideRotateCcw, LucideWorkflow } from '@lucide/angular';
import {
  CyrDiagramComponent,
  CyrDiagramNodeDirective,
  type CyrDiagramEdge,
  type CyrDiagramLane,
  type CyrDiagramNode,
  type CyrDiagramViewport,
} from '@ui';

type ShapeKind = 'process' | 'decision' | 'terminal' | 'document';

interface Shape {
  readonly kind: ShapeKind;
  readonly name: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
}

const SHAPES: readonly Shape[] = [
  { kind: 'process', name: 'Process', label: 'New step', width: 160, height: 64 },
  { kind: 'decision', name: 'Decision', label: 'Question?', width: 160, height: 96 },
  { kind: 'terminal', name: 'Start / end', label: 'End', width: 140, height: 56 },
  { kind: 'document', name: 'Document', label: 'Record', width: 160, height: 72 },
];

const LANES: readonly CyrDiagramLane[] = [
  { id: 'customer', label: 'Customer', y: 0, height: 200 },
  { id: 'desk', label: 'Support desk', y: 200, height: 200 },
];

/** A shape of the palette placed at a point of the diagram. */
function place(kind: ShapeKind, id: string, x: number, y: number, label?: string): CyrDiagramNode {
  const shape = SHAPES.find((item) => item.kind === kind)!;
  return { id, x, y, type: kind, label: label ?? shape.label, width: shape.width, height: shape.height };
}

const START: readonly CyrDiagramNode[] = [
  place('terminal', 'start', 40, 72, 'Start'),
  place('process', 'describe', 240, 68, 'Describe the issue'),
  place('decision', 'known', 460, 52, 'Known issue?'),
  place('terminal', 'done', 900, 72, 'Done'),
  place('document', 'record', 240, 264, 'Ticket record'),
  place('process', 'fix', 680, 268, 'Fix and reply'),
];

const FLOW: readonly CyrDiagramEdge[] = [
  { id: 'start-describe', source: 'start', target: 'describe' },
  { id: 'describe-known', source: 'describe', target: 'known' },
  { id: 'known-done', source: 'known', target: 'done', label: 'Yes' },
  { id: 'known-fix', source: 'known', target: 'fix', label: 'No' },
  { id: 'describe-record', source: 'describe', target: 'record', dashed: true },
  { id: 'fix-done', source: 'fix', target: 'done' },
];

/** Builds a flowchart in lanes: shapes come from a palette, by dragging or with a click. */
@Component({
  selector: 'app-flowchart-builder-block',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective, LucideDownload, LucideRotateCcw, LucideWorkflow],
  host: { class: 'block overflow-hidden rounded-xl border border-border bg-card text-card-foreground' },
  template: `
    <header class="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
      <span class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><svg lucideWorkflow size="20" /></span>
      <div class="me-auto">
        <h3 class="text-lg font-semibold">Flowchart Builder</h3>
        <p class="text-sm text-muted-foreground">Turn a support request into a clear flow</p>
      </div>
      <button type="button" [class]="secondary" (click)="reset()"><svg lucideRotateCcw size="16" /> Reset</button>
      <button type="button" [class]="secondary" (click)="diagram.exportSvg('support-flow.svg')"><svg lucideDownload size="16" /> SVG</button>
      <button type="button" [class]="secondary" (click)="diagram.exportPng('support-flow.png')"><svg lucideDownload size="16" /> PNG</button>
    </header>

    <div class="grid md:grid-cols-[12rem_1fr]">
      <aside class="border-b border-border p-4 md:border-e md:border-b-0" aria-labelledby="flowchart-shapes">
        <h4 id="flowchart-shapes" class="text-sm font-semibold">Shapes</h4>
        <p class="mt-1 text-xs text-muted-foreground">Drag onto a lane, or click to add.</p>
        <ul class="mt-3 grid grid-cols-2 gap-2 md:grid-cols-1">
          @for (shape of shapes; track shape.kind) {
            <li>
              <button
                type="button"
                draggable="true"
                class="flex w-full flex-col items-center gap-2 rounded-lg border border-border p-3 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                [attr.aria-label]="'Add ' + shape.name"
                (dragstart)="drag($event, shape.kind)"
                (click)="add(shape.kind)"
              >
                <svg class="h-9 w-20" viewBox="0 0 80 36" aria-hidden="true">
                  <path [attr.d]="outline(shape.kind, 80, 36)" fill="none" stroke="currentColor" stroke-width="1.5" />
                </svg>
                {{ shape.name }}
              </button>
            </li>
          }
        </ul>
        <p class="mt-4 text-xs text-muted-foreground">Double-click a shape to rename it. Join two shapes from their ports.</p>
      </aside>

      <div>
        <div class="flex items-center justify-between gap-2 border-b border-border px-4 py-2 text-sm">
          <span class="font-medium">Request support</span>
          <button type="button" [class]="chip" [attr.aria-pressed]="snap()" (click)="snap.set(!snap())">Snap and guides</button>
        </div>
        <div #canvas (dragover)="$event.preventDefault()" (drop)="drop($event)">
          <cyr-diagram
            #diagram
            ariaLabel="Support request flowchart"
            height="30rem"
            class="rounded-none border-0"
            [snap]="snap()"
            [guides]="snap()"
            [lanes]="lanes"
            [(nodes)]="nodes"
            [(edges)]="edges"
            [(viewport)]="viewport"
            [edgeDefaults]="{ kind: 'step' }"
          >
            @for (shape of shapes; track shape.kind) {
              <ng-template [cyrDiagramNode]="shape.kind" let-node let-selected="selected">
                <div class="relative grid h-full w-full place-items-center px-4 text-center text-sm font-medium">
                  <svg class="absolute inset-0 size-full overflow-visible" [attr.viewBox]="'0 0 ' + (node.width ?? shape.width) + ' ' + (node.height ?? shape.height)" aria-hidden="true">
                    <path
                      [attr.d]="outline(shape.kind, node.width ?? shape.width, node.height ?? shape.height)"
                      fill="var(--color-card)"
                      [attr.stroke]="selected ? 'var(--color-primary)' : 'var(--color-foreground)'"
                      stroke-width="1.5"
                    />
                  </svg>
                  <span class="relative">{{ node.label }}</span>
                </div>
              </ng-template>
            }
          </cyr-diagram>
        </div>
      </div>
    </div>

    <footer class="flex flex-wrap justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
      <span>Drag a shape, move a step, or edit a label.</span>
      <span>{{ nodes().length }} shapes · {{ edges().length }} connections</span>
    </footer>
  `,
})
export class FlowchartBuilderBlock {
  protected readonly diagram = viewChild.required<CyrDiagramComponent>('diagram');
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  protected readonly shapes = SHAPES;
  protected readonly lanes = LANES;
  protected readonly nodes = signal<readonly CyrDiagramNode[]>(START);
  protected readonly edges = signal<readonly CyrDiagramEdge[]>(FLOW);
  protected readonly viewport = signal<CyrDiagramViewport>({ x: 0, y: 0, zoom: 1 });
  protected readonly snap = signal(true);
  private count = 0;

  protected readonly secondary =
    'inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly chip =
    'rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  /** The outline of a shape in a box of the given size. */
  protected outline(kind: ShapeKind, width: number, height: number): string {
    const w = width - 1;
    const h = height - 1;
    switch (kind) {
      case 'decision':
        return `M${width / 2} 1 L${w} ${height / 2} L${width / 2} ${h} L1 ${height / 2} Z`;
      case 'terminal': {
        const r = (h - 1) / 2;
        return `M${1 + r} 1 H${w - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${1 + r} A${r} ${r} 0 0 1 ${1 + r} 1 Z`;
      }
      case 'document': {
        const wave = height * 0.16;
        return `M1 1 H${w} V${h - wave} C${w * 0.75} ${h - wave * 2.2} ${w * 0.5} ${h + wave * 0.6} ${w * 0.25} ${h - wave * 0.4} C${w * 0.15} ${h - wave} ${w * 0.08} ${h - wave} 1 ${h - wave * 0.6} Z`;
      }
      default:
        return `M1 1 H${w} V${h} H1 Z`;
    }
  }

  protected drag(event: DragEvent, kind: ShapeKind): void {
    event.dataTransfer?.setData('text/plain', kind);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  /** Drops a shape where the pointer is, in diagram units. */
  protected drop(event: DragEvent): void {
    const kind = event.dataTransfer?.getData('text/plain') as ShapeKind | undefined;
    const shape = SHAPES.find((item) => item.kind === kind);
    if (!shape) {
      return;
    }
    event.preventDefault();
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    const { x, y, zoom } = this.viewport();
    this.insert(shape, (event.clientX - rect.left - x) / zoom - shape.width / 2, (event.clientY - rect.top - y) / zoom - shape.height / 2);
  }

  /** Adds a shape in the middle of the view. */
  protected add(kind: ShapeKind): void {
    const shape = SHAPES.find((item) => item.kind === kind)!;
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    const { x, y, zoom } = this.viewport();
    this.insert(shape, (rect.width / 2 - x) / zoom - shape.width / 2, (rect.height / 2 - y) / zoom - shape.height / 2);
  }

  private insert(shape: Shape, x: number, y: number): void {
    const id = `${shape.kind}-${++this.count}`;
    const grid = (value: number) => Math.round(value / 20) * 20;
    this.nodes.update((nodes) => [...nodes, place(shape.kind, id, grid(x), grid(y))]);
    this.diagram().selectedNodes.set([id]);
  }

  protected reset(): void {
    this.nodes.set(START);
    this.edges.set(FLOW);
    this.diagram().clearHistory();
    this.diagram().fitView();
  }
}
