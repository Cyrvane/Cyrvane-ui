import { Component, computed, signal, viewChild } from '@angular/core';
import {
  LucideDynamicIcon,
  LucideBell,
  LucideClock,
  LucideLayers,
  LucideMail,
  LucidePlus,
  LucideRotateCcw,
  LucideSlidersHorizontal,
  LucideSplit,
  LucideWorkflow,
  LucideZap,
  type LucideIcon,
} from '@lucide/angular';
import { CyrDiagramComponent, CyrDiagramNodeDirective, type CyrDiagramEdge, type CyrDiagramNode } from '@ui';

type StepKind = 'Trigger' | 'Condition' | 'Action' | 'Outcome';
type Step = CyrDiagramNode<{ icon: LucideIcon; event?: string }>;

interface Journey {
  readonly id: string;
  readonly label: string;
  readonly steps: readonly string[];
}

const STEPS: readonly Step[] = [
  { id: 'opened', x: 0, y: 170, width: 260, type: 'Trigger', label: 'Ticket opened', description: 'A customer writes in', data: { icon: LucideZap, event: 'ticket.created' } },
  { id: 'priority', x: 340, y: 170, width: 260, type: 'Condition', label: 'Check the priority', description: 'Read the tags of the ticket', data: { icon: LucideSplit, event: 'ticket.priority' } },
  { id: 'page', x: 680, y: 0, width: 260, type: 'Action', label: 'Page the on-call agent', description: 'Ring the support phone', data: { icon: LucideBell } },
  { id: 'fast', x: 1020, y: 0, width: 260, type: 'Outcome', label: 'Answer within an hour', description: 'Close the urgent case', data: { icon: LucideClock } },
  { id: 'queue', x: 680, y: 340, width: 260, type: 'Action', label: 'Add to the queue', description: 'Sort by arrival time', data: { icon: LucideLayers } },
  { id: 'reply', x: 1020, y: 340, width: 260, type: 'Outcome', label: 'Reply the next day', description: 'Send a helpful answer', data: { icon: LucideMail } },
];

const LINKS: readonly CyrDiagramEdge[] = [
  { id: 'opened-priority', source: 'opened', target: 'priority' },
  { id: 'priority-page', source: 'priority', target: 'page', label: 'Urgent' },
  { id: 'priority-queue', source: 'priority', target: 'queue', label: 'Normal' },
  { id: 'page-fast', source: 'page', target: 'fast' },
  { id: 'queue-reply', source: 'queue', target: 'reply' },
];

/** Designs an automation: steps joined by conditions, with journeys to trace and a panel to edit a step. */
@Component({
  selector: 'app-automation-studio-block',
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective, LucideDynamicIcon, LucidePlus, LucideRotateCcw, LucideSlidersHorizontal, LucideZap],
  host: { class: 'block overflow-hidden rounded-xl border border-border bg-card text-card-foreground' },
  template: `
    <header class="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4">
      <span class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><svg lucideZap size="20" /></span>
      <div class="me-auto">
        <h3 class="text-lg font-semibold">Automation Studio</h3>
        <p class="text-sm text-muted-foreground">Route every support ticket by its priority</p>
      </div>
      <button type="button" [class]="secondary" aria-label="Reset the automation" (click)="reset()"><svg lucideRotateCcw size="16" /></button>
      <button type="button" [class]="primary" (click)="addStep()"><svg lucidePlus size="16" /> Add step</button>
    </header>

    <div class="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3 text-sm">
      <span class="font-medium">Trace a journey</span>
      @for (journey of journeys; track journey.id) {
        <button type="button" [class]="chip" [attr.aria-pressed]="traced() === journey.id" (click)="trace(journey.id)">{{ journey.label }}</button>
      }
      <span class="ms-auto text-muted-foreground">Highlight a path, then edit the design.</span>
    </div>

    <div class="grid lg:grid-cols-[1fr_17rem]">
      <cyr-diagram
        #diagram
        ariaLabel="Support ticket automation"
        height="30rem"
        background="lines"
        class="rounded-none border-0"
        [(nodes)]="steps"
        [(edges)]="links"
        [(selectedNodes)]="selected"
        [highlight]="highlight()"
      >
        <ng-template cyrDiagramNode let-node let-selected="selected">
          <div class="h-full overflow-hidden rounded-xl border bg-card shadow-sm" [class]="selected ? 'border-primary' : 'border-border'">
            <p class="flex items-center justify-between border-b border-border px-4 py-2 text-xs font-semibold" [class]="node.type === 'Condition' ? 'bg-muted text-foreground' : 'bg-primary/10 text-primary'">
              {{ node.type }}
              <svg [lucideIcon]="meta(node).icon" size="16" />
            </p>
            <div class="px-4 py-3">
              <p class="font-semibold">{{ node.label }}</p>
              <p class="mt-1 text-xs text-muted-foreground">{{ node.description }}</p>
              @if (meta(node).event; as event) {
                <p class="mt-2 font-mono text-xs text-muted-foreground">{{ event }}</p>
              }
            </div>
          </div>
        </ng-template>
      </cyr-diagram>

      <aside class="border-t border-border p-5 lg:border-s lg:border-t-0" aria-labelledby="automation-configure">
        <h4 id="automation-configure" class="flex items-center gap-2 text-sm font-semibold"><svg lucideSlidersHorizontal size="16" /> Configure</h4>
        @if (current(); as step) {
          <label class="mt-4 block text-xs font-medium" for="automation-name">Name</label>
          <input id="automation-name" [class]="field" [value]="step.label" (input)="edit(step.id, { label: value($event) })" />
          <label class="mt-3 block text-xs font-medium" for="automation-detail">Description</label>
          <input id="automation-detail" [class]="field" [value]="step.description ?? ''" (input)="edit(step.id, { description: value($event) })" />
          <label class="mt-3 block text-xs font-medium" for="automation-kind">Kind</label>
          <select id="automation-kind" [class]="field" (change)="edit(step.id, { type: value($event) })">
            @for (kind of kinds; track kind) {
              <option [value]="kind" [selected]="kind === step.type">{{ kind }}</option>
            }
          </select>
          <p class="mt-4 text-xs text-muted-foreground">{{ incoming(step.id) }} in · {{ outgoing(step.id) }} out</p>
        } @else {
          <p class="mt-3 text-sm text-muted-foreground">Select a step to configure it. Drag the steps to arrange them, and join two steps from their ports.</p>
        }
      </aside>
    </div>

    <footer class="flex flex-wrap justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
      <span>Sample workspace · Changes stay in this demo.</span>
      <span>{{ steps().length }} steps · {{ links().length }} connections</span>
    </footer>
  `,
})
export class AutomationStudioBlock {
  protected readonly diagram = viewChild.required<CyrDiagramComponent>('diagram');
  protected readonly steps = signal<readonly Step[]>(STEPS);
  protected readonly links = signal<readonly CyrDiagramEdge[]>(LINKS);
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly traced = signal<string | null>(null);
  protected readonly kinds: readonly StepKind[] = ['Trigger', 'Condition', 'Action', 'Outcome'];
  protected readonly journeys: readonly Journey[] = [
    { id: 'urgent', label: 'Urgent ticket', steps: ['opened', 'priority', 'page', 'fast'] },
    { id: 'normal', label: 'Normal ticket', steps: ['opened', 'priority', 'queue', 'reply'] },
  ];

  /** The steps of the traced journey and the connections between them. */
  protected readonly highlight = computed(() => {
    const journey = this.journeys.find((item) => item.id === this.traced());
    if (!journey) {
      return null;
    }
    const steps = new Set(journey.steps);
    const links = this.links().filter((link) => steps.has(link.source) && steps.has(link.target));
    return [...steps, ...links.map((link) => link.id)];
  });

  /** The step the panel edits: the only selected one. */
  protected readonly current = computed(() => {
    const ids = this.selected();
    return ids.length === 1 ? (this.steps().find((step) => step.id === ids[0]) ?? null) : null;
  });

  protected readonly secondary =
    'inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly primary =
    'inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly chip =
    'rounded-md border border-border px-2.5 py-1 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly field =
    'mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring';

  protected trace(id: string): void {
    this.traced.update((current) => (current === id ? null : id));
  }

  /** Adds an action after the selected step, joined to it, or at the end of the flow. */
  protected addStep(): void {
    const steps = this.steps();
    const after = this.current();
    const id = `step-${steps.length + 1}-${Date.now().toString(36)}`;
    const x = after ? after.x + 340 : Math.max(...steps.map((step) => step.x)) + 340;
    const y = after ? after.y + 60 : 170;
    this.steps.set([...steps, { id, x, y, width: 260, type: 'Action', label: 'New action', description: 'Describe what happens', data: { icon: LucideWorkflow } }]);
    if (after) {
      this.links.update((links) => [...links, { id: `${after.id}-${id}`, source: after.id, target: id }]);
    }
    this.selected.set([id]);
  }

  protected edit(id: string, patch: Partial<Pick<Step, 'label' | 'description' | 'type'>>): void {
    this.steps.update((steps) => steps.map((step) => (step.id === id ? { ...step, ...patch } : step)));
  }

  /** The icon and event of a step. */
  protected meta(node: CyrDiagramNode): { icon: LucideIcon; event?: string } {
    return (node as Step).data ?? { icon: LucideWorkflow };
  }

  protected incoming(id: string): number {
    return this.links().filter((link) => link.target === id).length;
  }

  protected outgoing(id: string): number {
    return this.links().filter((link) => link.source === id).length;
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected reset(): void {
    this.steps.set(STEPS);
    this.links.set(LINKS);
    this.selected.set([]);
    this.traced.set(null);
    this.diagram().clearHistory();
    this.diagram().fitView();
  }
}
