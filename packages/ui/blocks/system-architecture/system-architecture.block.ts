import { Component, ElementRef, computed, signal, viewChild } from '@angular/core';
import {
  LucideDynamicIcon,
  LucideDatabase,
  LucideGlobe,
  LucideLayers,
  LucideMail,
  LucideNetwork,
  LucideRotateCcw,
  LucideServer,
  LucideShield,
  LucideSlidersHorizontal,
  LucideTable,
  LucideUsers,
  LucideWorkflow,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrDiagramComponent,
  CyrDiagramNodeDirective,
  cyrDiagramReach,
  type CyrDiagramEdge,
  type CyrDiagramNode,
  type CyrDiagramViewport,
} from '@ui';

interface ServiceInfo {
  readonly kind: 'Edge' | 'Service' | 'Data' | 'Messaging' | 'Worker';
  readonly team: string;
  readonly icon: LucideIcon;
}

type Service = CyrDiagramNode<ServiceInfo>;

function service(id: string, label: string, x: number, y: number, info: ServiceInfo): Service {
  return { id, label, x, y, width: 220, data: info };
}

const SERVICES: readonly Service[] = [
  service('storefront', 'Storefront', 0, 40, { kind: 'Edge', team: 'Shop', icon: LucideGlobe }),
  service('backoffice', 'Back office', 0, 220, { kind: 'Edge', team: 'Operations', icon: LucideUsers }),
  service('router', 'Edge router', 300, 130, { kind: 'Edge', team: 'Platform', icon: LucideNetwork }),
  service('signin', 'Sign-in', 600, -100, { kind: 'Service', team: 'Platform', icon: LucideShield }),
  service('inventory', 'Inventory', 600, 60, { kind: 'Service', team: 'Shop', icon: LucideLayers }),
  service('pricing', 'Pricing', 600, 220, { kind: 'Service', team: 'Shop', icon: LucideSlidersHorizontal }),
  service('fulfilment', 'Fulfilment', 600, 380, { kind: 'Service', team: 'Operations', icon: LucideServer }),
  service('accounts', 'Account store', 900, -100, { kind: 'Data', team: 'Platform', icon: LucideDatabase }),
  service('stock', 'Stock ledger', 900, 140, { kind: 'Data', team: 'Shop', icon: LucideDatabase }),
  service('jobs', 'Job queue', 900, 380, { kind: 'Messaging', team: 'Platform', icon: LucideWorkflow }),
  service('reports', 'Reports', 1200, 20, { kind: 'Worker', team: 'Finance', icon: LucideTable }),
  service('mailer', 'Mailer', 1200, 380, { kind: 'Worker', team: 'Operations', icon: LucideMail }),
];

/** Each connection points from a service to one it depends on. */
const DEPENDENCIES: readonly CyrDiagramEdge[] = [
  ['storefront', 'router'],
  ['backoffice', 'router'],
  ['router', 'signin'],
  ['router', 'inventory'],
  ['router', 'pricing'],
  ['router', 'fulfilment'],
  ['signin', 'accounts'],
  ['inventory', 'stock'],
  ['pricing', 'stock'],
  ['fulfilment', 'stock'],
  ['fulfilment', 'jobs'],
  ['reports', 'stock'],
  ['reports', 'accounts'],
  ['mailer', 'jobs'],
].map(([source, target]) => ({ id: `${source}-${target}`, source, target }));

/** Explores the services of a platform: what each one needs, and what breaks when one fails. */
@Component({
  selector: 'app-system-architecture-block',
  imports: [
    CyrDiagramComponent,
    CyrDiagramNodeDirective,
    LucideDynamicIcon,
    LucideLayers,
    LucideNetwork,
    LucideRotateCcw,
    LucideSlidersHorizontal,
  ],
  host: { class: 'block overflow-hidden rounded-xl border border-border bg-card text-card-foreground' },
  template: `
    <header class="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4">
      <span class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><svg lucideNetwork size="20" /></span>
      <div class="me-auto">
        <h3 class="text-lg font-semibold">System Architecture</h3>
        <p class="text-sm text-muted-foreground">Online shop / dependency explorer</p>
      </div>
      <button type="button" [class]="secondary" aria-label="Reset the layout" (click)="reset()"><svg lucideRotateCcw size="16" /></button>
      <button type="button" [class]="primary" (click)="diagram.arrange()"><svg lucideLayers size="16" /> Auto arrange</button>
    </header>

    <div class="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3 text-sm">
      <label class="font-medium" for="architecture-find">Find a service</label>
      <select id="architecture-find" [class]="field" (change)="find($event)">
        <option value="">Choose…</option>
        @for (item of services(); track item.id) {
          <option [value]="item.id" [selected]="current()?.id === item.id">{{ item.label }}</option>
        }
      </select>
      <span class="ms-2 font-medium">What depends on…</span>
      @for (option of failures; track option) {
        <button type="button" [class]="chip" [attr.aria-pressed]="failing() === option" (click)="failing.set(failing() === option ? null : option)">
          {{ labelOf(option) }}
        </button>
      }
      <button type="button" class="px-2 py-1 text-muted-foreground underline-offset-4 hover:underline disabled:no-underline disabled:opacity-60" [disabled]="!failing()" (click)="failing.set(null)">
        Clear highlight
      </button>
    </div>

    <div class="grid lg:grid-cols-[1fr_16rem]">
      <cyr-diagram
        #diagram
        ariaLabel="Online shop services"
        height="34rem"
        class="rounded-none border-0"
        [edgeToolbar]="false"
        [(nodes)]="services"
        [(edges)]="dependencies"
        [(selectedNodes)]="selected"
        [(viewport)]="viewport"
        [highlight]="highlight()"
        (nodeActivate)="selected.set([$event.id])"
      >
        <ng-template cyrDiagramNode let-node let-selected="selected">
          <div class="h-full overflow-hidden rounded-lg border bg-card text-xs shadow-sm" [class]="selected ? 'border-primary' : 'border-border'">
            <p class="flex justify-between px-3 pt-2 text-[11px]">
              <span class="font-semibold text-primary">{{ info(node).kind }}</span>
              <span class="text-muted-foreground">{{ info(node).team }}</span>
            </p>
            <p class="flex items-center gap-2 px-3 py-2 text-sm font-semibold">
              <svg [lucideIcon]="info(node).icon" size="16" /> {{ node.label }}
            </p>
            <p class="flex justify-between border-t border-border px-3 py-1.5 text-muted-foreground">
              <span>{{ needs(node.id).length }} {{ needs(node.id).length === 1 ? 'dependency' : 'dependencies' }}</span>
              <span>{{ usedBy(node.id).length }} {{ usedBy(node.id).length === 1 ? 'user' : 'users' }}</span>
            </p>
          </div>
        </ng-template>
      </cyr-diagram>

      <aside class="border-t border-border p-5 text-sm lg:border-s lg:border-t-0" aria-labelledby="architecture-details">
        <h4 id="architecture-details" class="flex items-center gap-2 font-semibold"><svg lucideSlidersHorizontal size="16" /> Details</h4>
        @if (current(); as item) {
          <p class="mt-3 text-base font-semibold">{{ item.label }}</p>
          <p class="text-xs text-muted-foreground">{{ info(item).kind }} · {{ info(item).team }}</p>
          <p class="mt-4 text-xs font-medium">Depends on</p>
          <ul class="mt-1 space-y-1">
            @for (id of needs(item.id); track id) {
              <li>{{ labelOf(id) }}</li>
            } @empty {
              <li class="text-muted-foreground">Nothing</li>
            }
          </ul>
          <p class="mt-4 text-xs font-medium">Used by</p>
          <ul class="mt-1 space-y-1">
            @for (id of usedBy(item.id); track id) {
              <li>{{ labelOf(id) }}</li>
            } @empty {
              <li class="text-muted-foreground">Nothing</li>
            }
          </ul>
          <button type="button" [class]="secondary + ' mt-4'" [attr.aria-pressed]="failing() === item.id" (click)="failing.set(failing() === item.id ? null : item.id)">
            Highlight dependents
          </button>
        } @else {
          <p class="mt-3 text-muted-foreground">Select a service, or find it in the list. Arrows point to dependencies.</p>
        }
      </aside>
    </div>

    <footer class="flex flex-wrap justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
      <span>Sample workspace · Changes stay in this demo.</span>
      <span>Sample topology · {{ services().length }} services</span>
    </footer>
  `,
})
export class SystemArchitectureBlock {
  protected readonly diagram = viewChild.required<CyrDiagramComponent>('diagram');
  private readonly element = viewChild.required('diagram', { read: ElementRef<HTMLElement> });
  protected readonly services = signal<readonly CyrDiagramNode[]>(SERVICES);
  protected readonly dependencies = signal<readonly CyrDiagramEdge[]>(DEPENDENCIES);
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly viewport = signal<CyrDiagramViewport>({ x: 0, y: 0, zoom: 1 });
  protected readonly failing = signal<string | null>(null);
  protected readonly failures = ['stock', 'jobs', 'accounts'];

  /** The failing service and everything that depends on it, directly or not. */
  protected readonly highlight = computed(() => {
    const id = this.failing();
    return id ? cyrDiagramReach(this.dependencies(), id, 'backward') : null;
  });

  protected readonly current = computed(() => {
    const ids = this.selected();
    return ids.length === 1 ? (this.services().find((item) => item.id === ids[0]) ?? null) : null;
  });

  protected readonly secondary =
    'inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly primary =
    'inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly chip =
    'rounded-md border border-border px-2.5 py-1 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  protected readonly field =
    'h-9 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring';

  protected info(node: CyrDiagramNode): ServiceInfo {
    return (node as Service).data ?? { kind: 'Service', team: 'Unknown', icon: LucideServer };
  }

  protected labelOf(id: string): string {
    return this.services().find((item) => item.id === id)?.label ?? id;
  }

  protected needs(id: string): string[] {
    return this.dependencies()
      .filter((item) => item.source === id)
      .map((item) => item.target);
  }

  protected usedBy(id: string): string[] {
    return this.dependencies()
      .filter((item) => item.target === id)
      .map((item) => item.source);
  }

  /** Selects the chosen service and centers the view on it. */
  protected find(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const item = this.services().find((node) => node.id === id);
    if (!item) {
      this.selected.set([]);
      return;
    }
    this.selected.set([id]);
    const { clientWidth, clientHeight } = this.element().nativeElement;
    const zoom = this.viewport().zoom;
    this.viewport.set({ x: clientWidth / 2 - (item.x + (item.width ?? 220) / 2) * zoom, y: clientHeight / 2 - (item.y + 45) * zoom, zoom });
  }

  protected reset(): void {
    this.services.set(SERVICES);
    this.dependencies.set(DEPENDENCIES);
    this.selected.set([]);
    this.failing.set(null);
    this.diagram().clearHistory();
    this.diagram().fitView();
  }
}
