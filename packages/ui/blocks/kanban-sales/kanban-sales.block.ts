import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, form, min, required, submit } from '@angular/forms/signals';
import {
  LucideBan,
  LucideCalendar,
  LucideEllipsis,
  LucidePlus,
  LucideTrophy,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrKanbanColumnActionsDirective,
  CyrKanbanColumnHeaderDirective,
  CyrKanbanComponent,
  CyrKanbanItemDirective,
  CyrMenuComponent,
  CyrSelectComponent,
  CyrSliderComponent,
  CyrTextareaComponent,
  type CyrKanbanColumn,
  type CyrKanbanMoveEvent,
  type CyrKanbanOpenEvent,
} from '@ui';

interface Activity {
  id: number;
  text: string;
  when: string;
}

interface Deal {
  id: number;
  company: string;
  initials: string;
  name: string;
  value: number;
  close: Date;
  chance: number;
  owner: string;
  nextStep: string;
  activity: readonly Activity[];
}

/** The chance each stage gives a deal when it arrives there. */
const STAGE_CHANCE: Record<string, number> = {
  lead: 10,
  qualified: 30,
  proposal: 60,
  negotiation: 80,
  won: 100,
};

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

let nextId = 50;
const id = () => nextId++;

function deal(
  company: string,
  name: string,
  value: number,
  close: Date,
  stage: string,
  extra: Partial<Deal> = {},
): Deal {
  const initials = company
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return {
    id: id(),
    company,
    initials,
    name,
    value,
    close,
    chance: STAGE_CHANCE[stage],
    owner: 'AO',
    nextStep: '',
    activity: [],
    ...extra,
  };
}

/**
 * A sales pipeline: the value of each stage at its top and of the quarter above the board, new deals that need a
 * company, a name and a value, stages that sort by value or date, and the next step, chance and history of each
 * deal in a dialog, where it can be marked as won or lost.
 */
@Component({
  selector: 'app-kanban-sales-block',
  imports: [
    FormField,
    LucideBan,
    LucideCalendar,
    LucideEllipsis,
    LucidePlus,
    LucideTrophy,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrKanbanColumnActionsDirective,
    CyrKanbanColumnHeaderDirective,
    CyrKanbanComponent,
    CyrKanbanItemDirective,
    CyrMenuComponent,
    CyrSelectComponent,
    CyrSliderComponent,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-xl font-semibold">Pipeline</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Deals for the third quarter, by stage. Open a deal to plan its next step.
        </p>
      </div>
      <div class="flex flex-wrap items-end gap-6">
        <dl class="flex gap-6 text-sm">
          <div>
            <dt class="text-muted-foreground">Open value</dt>
            <dd class="text-lg font-semibold tabular-nums">{{ format(openValue()) }}</dd>
          </div>
          <div>
            <dt class="text-muted-foreground">Weighted</dt>
            <dd class="text-lg font-semibold tabular-nums">{{ format(weighted()) }}</dd>
          </div>
          <div>
            <dt class="text-muted-foreground">Won</dt>
            <dd class="text-lg font-semibold tabular-nums">{{ format(won()) }}</dd>
          </div>
          <div>
            <dt class="text-muted-foreground">Lost</dt>
            <dd class="text-lg font-semibold tabular-nums">{{ lost().length }}</dd>
          </div>
        </dl>
        <cyr-button (click)="startDeal()"><svg lucidePlus size="16" /> New deal</cyr-button>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{{ status() }}</p>

    <cyr-kanban
      class="mt-6"
      ariaLabel="Pipeline"
      [(columns)]="columns"
      [itemLabel]="label"
      [trackBy]="key"
      (moved)="moved($event)"
      (itemOpen)="open($event)"
    >
      <ng-template cyrKanbanColumnHeader let-column>
        <span class="block truncate">{{ column.title }}</span>
        <span class="block text-xs font-normal tabular-nums text-muted-foreground">{{
          format(total(column))
        }}</span>
      </ng-template>
      <ng-template cyrKanbanColumnActions let-column>
        <cyr-button
          variant="ghost"
          size="icon"
          buttonClass="size-7 text-muted-foreground"
          ariaHaspopup="menu"
          [ariaLabel]="'Sort ' + column.title"
          (pressed)="openMenu($event, column.id)"
        >
          <svg lucideEllipsis size="16" />
        </cyr-button>
      </ng-template>
      <ng-template cyrKanbanItem let-deal>
        <div class="flex items-center gap-2">
          <cyr-avatar [initials]="deal.initials" size="sm" shape="square" class="shrink-0" />
          <span class="truncate text-xs text-muted-foreground">{{ deal.company }}</span>
          <cyr-avatar [initials]="deal.owner" size="sm" class="ms-auto shrink-0" />
        </div>
        <p class="mt-2 text-sm font-medium">{{ deal.name }}</p>
        <p class="mt-1 text-lg font-semibold tabular-nums">{{ format(deal.value) }}</p>
        @if (deal.nextStep) {
          <p class="mt-1 truncate text-xs text-muted-foreground">Next: {{ deal.nextStep }}</p>
        }
        <div class="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span class="flex items-center gap-1"
            ><svg lucideCalendar size="14" />{{ dateText(deal.close) }}</span
          >
          <span class="tabular-nums">{{ deal.chance }}% chance</span>
        </div>
      </ng-template>
    </cyr-kanban>

    <cyr-menu #stageMenu popup ariaLabel="Sort the stage" [items]="sortItems" />

    <cyr-dialog width="32rem" header="New deal" [(visible)]="creating">
      <form class="grid gap-4 sm:grid-cols-2" novalidate (submit)="addDeal($event)">
        <cyr-input-text class="sm:col-span-2" label="Company" fluid [formField]="draft.company" />
        <cyr-input-text
          class="sm:col-span-2"
          label="Deal"
          fluid
          placeholder="For example, 25 seats, annual"
          [formField]="draft.name"
        />
        <cyr-input-number label="Value in dollars" fluid [formField]="draft.value" />
        <cyr-datepicker label="Expected close" fluid [formField]="draft.close" />
        <cyr-select
          class="sm:col-span-2"
          label="Stage"
          fluid
          [options]="stageOptions()"
          optionLabel="title"
          optionValue="id"
          [formField]="draft.stage"
        />
        <div class="flex justify-end gap-2 sm:col-span-2">
          <cyr-button text (click)="creating.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Add deal</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog
      width="36rem"
      [header]="selected() ? selected()!.company + ', ' + selected()!.name : ''"
      [(visible)]="detailsOpen"
    >
      @if (selected(); as deal) {
        <dl class="grid grid-cols-3 gap-3 text-sm">
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-foreground">Value</dt>
            <dd class="mt-1 font-semibold tabular-nums">{{ format(deal.value) }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-foreground">Stage</dt>
            <dd class="mt-1 font-semibold">{{ stageOf(deal.id) }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-foreground">Closes</dt>
            <dd class="mt-1 font-semibold">{{ dateText(deal.close) }}</dd>
          </div>
        </dl>
        <div class="mt-5 grid gap-5">
          <cyr-slider
            label="Chance to close"
            [min]="0"
            [max]="100"
            [step]="5"
            [value]="deal.chance"
            (valueChange)="setChance($event)"
          />
          <p class="-mt-3 text-xs text-muted-foreground tabular-nums">
            {{ deal.chance }}%, weighted {{ format((deal.value * deal.chance) / 100) }}
          </p>
          <cyr-textarea
            label="Next step"
            fluid
            [rows]="2"
            placeholder="What has to happen next?"
            [value]="deal.nextStep"
            (valueChange)="patch({ nextStep: $event })"
          />
          <section aria-labelledby="deal-history">
            <h3 id="deal-history" class="text-sm font-medium">History</h3>
            <ol class="mt-2 grid gap-2 border-s border-border ps-4 text-sm">
              @for (entry of deal.activity; track entry.id) {
                <li>
                  {{ entry.text }}
                  <span class="text-xs text-muted-foreground">{{ entry.when }}</span>
                </li>
              } @empty {
                <li class="text-muted-foreground">No changes yet.</li>
              }
            </ol>
          </section>
        </div>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          <cyr-button severity="danger" outlined (click)="lose()"
            ><svg lucideBan size="16" /> Mark as lost</cyr-button
          >
          @if (stageIdOf(deal.id) !== 'won') {
            <cyr-button (click)="win()"><svg lucideTrophy size="16" /> Mark as won</cyr-button>
          }
        </div>
      }
    </cyr-dialog>
  `,
})
export class KanbanSalesBlock {
  private readonly stageMenu = viewChild.required<CyrMenuComponent>('stageMenu');

  readonly columns = signal<CyrKanbanColumn<Deal>[]>([
    {
      id: 'lead',
      title: 'Lead',
      items: [
        deal('Harbor Freight Co.', '40 seats, annual', 19200, new Date(2026, 6, 30), 'lead', {
          owner: 'TK',
        }),
        deal('Pine & Oak', 'Starter plan', 2400, new Date(2026, 6, 12), 'lead'),
      ],
    },
    {
      id: 'qualified',
      title: 'Qualified',
      items: [
        deal('Bluepeak Labs', 'Team plan, 25 seats', 12000, new Date(2026, 6, 2), 'qualified', {
          owner: 'LM',
          nextStep: 'Demo for the design team',
        }),
      ],
    },
    {
      id: 'proposal',
      title: 'Proposal',
      items: [
        deal('Marlow Health', 'Enterprise pilot', 48000, new Date(2026, 5, 28), 'proposal', {
          nextStep: 'Security review with their IT team',
          activity: [{ id: id(), text: 'Proposal sent', when: '3 days ago' }],
        }),
        deal('Tidewater Store', 'Add 10 seats', 4800, new Date(2026, 5, 21), 'proposal', {
          owner: 'PN',
        }),
      ],
    },
    {
      id: 'negotiation',
      title: 'Negotiation',
      items: [
        deal('Lumen Studio', 'Agency plan, 3 years', 27000, new Date(2026, 5, 19), 'negotiation', {
          owner: 'TK',
          nextStep: 'Agree on the discount',
        }),
      ],
    },
    {
      id: 'won',
      title: 'Won',
      items: [deal('Northwind', 'Renewal, 2 years', 36000, new Date(2026, 5, 5), 'won')],
    },
  ]);
  readonly lost = signal<readonly Deal[]>([]);
  readonly status = signal('');

  readonly label = (deal: Deal) => `${deal.company}, ${deal.name}`;
  readonly key = (deal: Deal) => deal.id;

  /** Every deal still open: the ones not won. */
  private readonly openDeals = computed(() =>
    this.columns()
      .filter((column) => column.id !== 'won')
      .flatMap((column) => column.items),
  );
  readonly openValue = computed(() => this.openDeals().reduce((sum, deal) => sum + deal.value, 0));
  readonly weighted = computed(() =>
    this.openDeals().reduce((sum, deal) => sum + (deal.value * deal.chance) / 100, 0),
  );
  readonly won = computed(() => this.total(this.columns().find((column) => column.id === 'won')));
  readonly stageOptions = computed(() =>
    this.columns()
      .filter((column) => column.id !== 'won')
      .map(({ id, title }) => ({ id, title })),
  );

  total(column: CyrKanbanColumn<Deal> | undefined): number {
    return column?.items.reduce((sum, deal) => sum + deal.value, 0) ?? 0;
  }

  format(value: number): string {
    return money.format(value);
  }

  dateText(date: Date): string {
    return shortDate.format(date);
  }

  // Sorting ---------------------------------------------------------------------

  private readonly menuStage = signal<string | null>(null);
  readonly sortItems = [
    { label: 'Highest value first', command: () => this.sortStage((a, b) => b.value - a.value) },
    {
      label: 'Closest close date first',
      command: () => this.sortStage((a, b) => a.close.getTime() - b.close.getTime()),
    },
    { label: 'Highest chance first', command: () => this.sortStage((a, b) => b.chance - a.chance) },
  ];

  openMenu(event: Event, stage: string): void {
    this.menuStage.set(stage);
    this.stageMenu().toggle(event);
  }

  private sortStage(compare: (a: Deal, b: Deal) => number): void {
    const stage = this.menuStage();
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === stage ? { ...column, items: [...column.items].sort(compare) } : column,
      ),
    );
    this.status.set(`${this.titleOf(stage)} sorted.`);
  }

  private titleOf(stage: string | null): string {
    return this.columns().find((column) => column.id === stage)?.title ?? '';
  }

  /** A deal that changes stage takes the chance of its new stage and records it. */
  moved(event: CyrKanbanMoveEvent<Deal>): void {
    if (event.from.column === event.to.column) return;
    const text = `Moved from ${this.titleOf(event.from.column)} to ${this.titleOf(event.to.column)}`;
    this.update(event.item.id, (deal) => ({
      ...deal,
      chance: STAGE_CHANCE[event.to.column] ?? deal.chance,
      activity: [{ id: id(), text, when: 'Just now' }, ...deal.activity],
    }));
    this.status.set(`${event.item.company} moved to ${this.titleOf(event.to.column)}.`);
  }

  // New deal --------------------------------------------------------------------

  readonly creating = signal(false);
  private readonly model = signal({
    company: '',
    name: '',
    value: null as number | null,
    close: null as Date | null,
    stage: 'lead',
  });
  readonly draft = form(this.model, (path) => {
    required(path.company, { message: 'Enter the company.' });
    required(path.name, { message: 'Describe the deal.' });
    required(path.value, { message: 'Enter the value.' });
    min(path.value, 1, { message: 'The value has to be above zero.' });
    required(path.close, { message: 'Pick the expected close date.' });
  });

  startDeal(): void {
    this.model.set({ company: '', name: '', value: null, close: null, stage: 'lead' });
    this.draft().reset();
    this.creating.set(true);
  }

  addDeal(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const { company, name, value, close, stage } = this.model();
      const created = deal(company.trim(), name.trim(), value ?? 0, close ?? new Date(), stage, {
        activity: [{ id: id(), text: 'Deal created', when: 'Just now' }],
      });
      this.columns.update((columns) =>
        columns.map((column) =>
          column.id === stage ? { ...column, items: [created, ...column.items] } : column,
        ),
      );
      this.creating.set(false);
      this.status.set(`${created.company} added to ${this.titleOf(stage)}.`);
      return undefined;
    });
  }

  // Details ---------------------------------------------------------------------

  private readonly openId = signal<number | null>(null);
  readonly detailsOpen = signal(false);
  readonly selected = computed(() =>
    this.columns()
      .flatMap((column) => column.items)
      .find((deal) => deal.id === this.openId()),
  );

  open(event: CyrKanbanOpenEvent<Deal>): void {
    this.openId.set(event.item.id);
    this.detailsOpen.set(true);
  }

  stageIdOf(dealId: number): string {
    return (
      this.columns().find((column) => column.items.some((deal) => deal.id === dealId))?.id ?? ''
    );
  }

  stageOf(dealId: number): string {
    return this.titleOf(this.stageIdOf(dealId));
  }

  private update(dealId: number, change: (deal: Deal) => Deal): void {
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        items: column.items.map((deal) => (deal.id === dealId ? change(deal) : deal)),
      })),
    );
  }

  patch(values: Partial<Deal>): void {
    const dealId = this.openId();
    if (dealId !== null) this.update(dealId, (deal) => ({ ...deal, ...values }));
  }

  /** The slider gives one number, as it has a single handle. */
  setChance(value: number | readonly number[]): void {
    if (typeof value === 'number') this.patch({ chance: value });
  }

  win(): void {
    const deal = this.selected();
    if (!deal) return;
    const from = this.stageIdOf(deal.id);
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === from
          ? { ...column, items: column.items.filter((item) => item.id !== deal.id) }
          : column.id === 'won'
            ? { ...column, items: [deal, ...column.items] }
            : column,
      ),
    );
    this.moved({ item: deal, from: { column: from, index: 0 }, to: { column: 'won', index: 0 } });
    this.detailsOpen.set(false);
  }

  lose(): void {
    const deal = this.selected();
    if (!deal) return;
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        items: column.items.filter((item) => item.id !== deal.id),
      })),
    );
    this.lost.update((deals) => [deal, ...deals]);
    this.detailsOpen.set(false);
    this.status.set(`${deal.company} marked as lost.`);
  }
}
