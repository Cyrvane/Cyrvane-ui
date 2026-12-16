import { Component, computed, inject, signal } from '@angular/core';
import { LucideDownload } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrSelectComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrTableColumn,
} from '@ui';

type Category = 'Security' | 'Members' | 'Billing' | 'Content' | 'Settings';

interface Change {
  field: string;
  before: string;
  after: string;
}

interface Entry {
  id: number;
  when: Date;
  actor: string;
  action: string;
  target: string;
  category: Category;
  ip: string;
  place: string;
  risky?: boolean;
  changes?: readonly Change[];
}

const KEY = 'activity-log';
const ACTORS = ['Avery Chen', 'Jordan Blake', 'Priya Nair', 'Tomás Ortega', 'API key “Production sync”'];
const PLACES: [string, string][] = [['203.0.113.24', 'Portland, US'], ['198.51.100.7', 'Seattle, US'], ['192.0.2.181', 'Lisbon, PT'], ['203.0.113.90', 'Austin, US']];

const TEMPLATES: { action: string; target: string; category: Category; risky?: boolean; changes?: Change[] }[] = [
  { action: 'Signed in', target: 'Web app', category: 'Security' },
  { action: 'Changed the role of', target: 'Mei Tanaka', category: 'Members', changes: [{ field: 'Role', before: 'Member', after: 'Admin' }] },
  { action: 'Exported', target: 'Customers report (2,410 rows)', category: 'Content', risky: true },
  { action: 'Updated', target: 'Payment card', category: 'Billing', changes: [{ field: 'Default card', before: 'Visa ending 4242', after: 'Mastercard ending 5100' }] },
  { action: 'Turned off two-factor for', target: 'their account', category: 'Security', risky: true, changes: [{ field: 'Two-factor', before: 'Authenticator app', after: 'Off' }] },
  { action: 'Invited', target: 'lena@example.com', category: 'Members' },
  { action: 'Deleted', target: 'Project “Spring campaign”', category: 'Content', risky: true },
  { action: 'Changed', target: 'Workspace name', category: 'Settings', changes: [{ field: 'Name', before: 'Acme', after: 'Acme Design Co.' }] },
  { action: 'Created an API key', target: '“Reporting”', category: 'Security', changes: [{ field: 'Access', before: '—', after: 'Read only' }] },
  { action: 'Upgraded the plan to', target: 'Pro', category: 'Billing', changes: [{ field: 'Plan', before: 'Free', after: 'Pro, monthly' }] },
  { action: 'Failed to sign in', target: 'Web app (wrong password)', category: 'Security', risky: true },
  { action: 'Shared', target: 'Board “Q1 roadmap” with a guest', category: 'Content' },
];

const seed = (): Entry[] => {
  const now = Date.now();
  return Array.from({ length: 46 }, (_, i) => {
    const template = TEMPLATES[(i * 7) % TEMPLATES.length];
    const [ip, place] = template.action === 'Failed to sign in' ? ['185.220.101.4', 'Frankfurt, DE'] : PLACES[(i * 3) % PLACES.length];
    return { id: i + 1, when: new Date(now - (i * 97 + (i % 5) * 13) * 60_000), actor: template.action === 'Failed to sign in' ? 'Unknown' : ACTORS[(i * 3 + Math.floor(i / 4)) % ACTORS.length], ip, place, ...template };
  });
};

const PERIODS = [
  { label: 'Last 24 hours', hours: 24 },
  { label: 'Last 7 days', hours: 168 },
  { label: 'Last 30 days', hours: 720 },
];

const SEVERITY: Record<Category, 'danger' | 'info' | 'warn' | 'secondary' | 'success'> = {
  Security: 'danger',
  Members: 'info',
  Billing: 'warn',
  Content: 'secondary',
  Settings: 'success',
};

/**
 * An audit log: who did what, to what, when and from where, filtered by person, kind and period and
 * searched by text, risky actions marked, each entry opened to see what changed before and after, and
 * the filtered list exported as a file.
 */
@Component({
  selector: 'app-activity-log-block',
  imports: [
    LucideDownload,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrSelectComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-4">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-2xl font-semibold tracking-tight">Audit log</h2>
          <p class="mt-1 text-sm text-muted-foreground">Every change in the workspace, kept for 1 year.</p>
        </div>
        <cyr-button variant="outline" (pressed)="exportCsv()"><svg lucideDownload size="16" aria-hidden="true" />Export {{ visible().length }} entries</cyr-button>
      </header>

      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_10rem_11rem]">
        <cyr-input-text icon="search" ariaLabel="Search the log" placeholder="Search an action, a person or an address" [(value)]="query" />
        <cyr-select ariaLabel="Person" [options]="actorOptions" [(value)]="actor" />
        <cyr-select ariaLabel="Kind" [options]="categoryOptions" [(value)]="category" />
        <cyr-select ariaLabel="Period" optionLabel="label" optionValue="hours" [options]="periods" [(value)]="hours" />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
        <cyr-checkbox [label]="'Only actions to review (' + riskyCount() + ')'" [(value)]="onlyRisky" />
        <span class="text-muted-foreground">Times in your time zone</span>
      </div>

      <cyr-table
        #table
        caption="Audit log"
        size="sm"
        minWidth="52rem"
        [paginator]="true"
        [pageSize]="10"
        emptyMessage="Nothing matches these filters."
        [columns]="columns"
        [rows]="visible()"
      >
        <ng-template cyrTableCell="when" [cyrTableCellOf]="table" let-entry>
          <span class="block tabular-nums">{{ time(entry.when) }}</span>
          <span class="block text-xs text-muted-foreground">{{ day(entry.when) }}</span>
        </ng-template>
        <ng-template cyrTableCell="actor" [cyrTableCellOf]="table" let-entry>
          <span class="flex items-center gap-2">
            <cyr-avatar size="sm" [initials]="initials(entry.actor)" />
            <span class="truncate">{{ entry.actor }}</span>
          </span>
        </ng-template>
        <ng-template cyrTableCell="action" [cyrTableCellOf]="table" let-entry>
          <cyr-button variant="link" buttonClass="!h-auto !px-0 !py-0 !text-left !whitespace-normal !font-normal !text-foreground" [ariaLabel]="'Details: ' + entry.actor + ' ' + entry.action + ' ' + entry.target" (pressed)="open(entry)">
            {{ entry.action }} <span class="font-medium">{{ entry.target }}</span>
          </cyr-button>
          @if (entry.risky) {
            <span class="ml-2 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-950 dark:text-red-300">Review</span>
          }
        </ng-template>
        <ng-template cyrTableCell="category" [cyrTableCellOf]="table" let-entry>
          <cyr-badge size="sm" [severity]="severity[entry.category]" [value]="entry.category" />
        </ng-template>
        <ng-template cyrTableCell="place" [cyrTableCellOf]="table" let-entry>
          <span class="block">{{ entry.place }}</span>
          <span class="block font-mono text-xs text-muted-foreground">{{ entry.ip }}</span>
        </ng-template>
      </cyr-table>
    </div>

    <cyr-dialog width="34rem" header="Entry details" [(visible)]="detailOpen">
      @if (selected(); as entry) {
        <div class="grid gap-4 text-sm">
          <p><span class="font-medium">{{ entry.actor }}</span> {{ entry.action }} <span class="font-medium">{{ entry.target }}</span></p>
          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
            <dt class="text-muted-foreground">When</dt><dd>{{ day(entry.when) }}, {{ time(entry.when) }}</dd>
            <dt class="text-muted-foreground">From</dt><dd>{{ entry.place }} · <span class="font-mono">{{ entry.ip }}</span></dd>
            <dt class="text-muted-foreground">Kind</dt><dd>{{ entry.category }}</dd>
            <dt class="text-muted-foreground">Entry</dt><dd class="font-mono">evt_{{ 90000 + entry.id }}</dd>
          </dl>
          @if (entry.changes?.length) {
            <table class="w-full overflow-hidden rounded-md border border-border">
              <caption class="sr-only">What changed</caption>
              <thead><tr class="bg-muted/50 text-left"><th scope="col" class="px-3 py-1.5 font-medium">Field</th><th scope="col" class="px-3 py-1.5 font-medium">Before</th><th scope="col" class="px-3 py-1.5 font-medium">After</th></tr></thead>
              <tbody>
                @for (change of entry.changes; track change.field) {
                  <tr class="border-t border-border">
                    <th scope="row" class="px-3 py-1.5 text-left font-normal">{{ change.field }}</th>
                    <td class="px-3 py-1.5"><span class="rounded bg-red-50 px-1 text-red-800 line-through dark:bg-red-950/40 dark:text-red-300">{{ change.before }}</span></td>
                    <td class="px-3 py-1.5"><span class="rounded bg-green-50 px-1 text-green-800 dark:bg-green-950/40 dark:text-green-300">{{ change.after }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="text-muted-foreground">No fields changed.</p>
          }
        </div>
      }
    </cyr-dialog>

    <cyr-toast [key]="key" />
  `,
})
export class ActivityLogBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly key = KEY;
  protected readonly severity = SEVERITY;
  protected readonly periods = PERIODS;
  protected readonly actorOptions = ['Everyone', ...ACTORS];
  protected readonly categoryOptions = ['All kinds', 'Security', 'Members', 'Billing', 'Content', 'Settings'];
  protected readonly columns: CyrTableColumn<Entry>[] = [
    { key: 'when', header: 'When', width: '8rem' },
    { key: 'actor', header: 'Who', width: '13rem' },
    { key: 'action', header: 'What' },
    { key: 'category', header: 'Kind', width: '7rem' },
    { key: 'place', header: 'From', width: '10rem' },
  ];

  private readonly entries = signal(seed());
  protected readonly query = signal('');
  protected readonly actor = signal('Everyone');
  protected readonly category = signal('All kinds');
  protected readonly hours = signal(168);
  protected readonly onlyRisky = signal(false);
  protected readonly riskyCount = computed(() => this.inPeriod().filter((entry) => entry.risky).length);
  private readonly inPeriod = computed(() => this.entries().filter((entry) => entry.when.getTime() >= Date.now() - this.hours() * 3_600_000));
  protected readonly detailOpen = signal(false);
  protected readonly selected = signal<Entry | null>(null);

  protected readonly visible = computed(() => {
    const query = this.query().trim().toLowerCase();
    const since = Date.now() - this.hours() * 3_600_000;
    return this.entries().filter(
      (entry) =>
        entry.when.getTime() >= since &&
        (!this.onlyRisky() || entry.risky) &&
        (this.actor() === 'Everyone' || entry.actor === this.actor()) &&
        (this.category() === 'All kinds' || entry.category === this.category()) &&
        (!query || `${entry.actor} ${entry.action} ${entry.target} ${entry.ip} ${entry.place}`.toLowerCase().includes(query)),
    );
  });

  protected initials(name: string): string {
    return name === 'Unknown' ? '?' : name.startsWith('API') ? 'API' : name.split(' ').map((part) => part[0]).join('');
  }

  protected time(date: Date): string {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  protected day(date: Date): string {
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  protected open(entry: Entry): void {
    this.selected.set(entry);
    this.detailOpen.set(true);
  }

  protected exportCsv(): void {
    this.toasts.show({ key: KEY, title: 'Export started', description: `audit-log.csv with ${this.visible().length} entries. It downloads in a moment.`, severity: 'success', life: 4000 });
  }
}
