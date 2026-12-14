import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import {
  LucideArrowRight,
  LucideEllipsis,
  LucideMail,
  LucidePlus,
  LucideStar,
  LucideUserX,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrKanbanColumnActionsDirective,
  CyrKanbanComponent,
  CyrKanbanItemDirective,
  CyrMenuComponent,
  CyrRatingComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  type CyrKanbanColumn,
  type CyrKanbanMoveEvent,
  type CyrKanbanOpenEvent,
} from '@ui';

type Source = 'Referral' | 'Applied' | 'Sourced';

interface Scorecard {
  interviewer: string;
  topic: string;
  score: number;
}

interface Candidate {
  id: number;
  name: string;
  initials: string;
  email: string;
  role: string;
  source: Source;
  since: string;
  scorecards: readonly Scorecard[];
  notes: string;
}

const STAGES = ['applied', 'screen', 'interview', 'offer', 'hired'];
const REASONS = [
  'Not enough experience',
  'Took another offer',
  'Salary does not match',
  'Did not show up',
];

let nextId = 1;

function person(
  name: string,
  email: string,
  role: string,
  source: Source,
  since: string,
  scorecards: Scorecard[] = [],
): Candidate {
  const initials = name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return { id: nextId++, name, initials, email, role, source, since, scorecards, notes: '' };
}

/**
 * A hiring pipeline: candidates with their score and source, new candidates that need a name, an email and their
 * current role, stages that sort by score, and the profile, interview scorecards and notes of each candidate in a
 * dialog, where they move to the next stage or are turned down with a reason.
 */
@Component({
  selector: 'app-kanban-recruiting-block',
  imports: [
    FormField,
    LucideArrowRight,
    LucideEllipsis,
    LucideMail,
    LucidePlus,
    LucideStar,
    LucideUserX,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrKanbanColumnActionsDirective,
    CyrKanbanComponent,
    CyrKanbanItemDirective,
    CyrMenuComponent,
    CyrRatingComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Product designer</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Remote, full time. {{ inProcess() }} candidates in the process,
          {{ rejected().length }} turned down.
        </p>
      </div>
      <cyr-button (click)="startCandidate()"><svg lucidePlus size="16" /> Add candidate</cyr-button>
    </div>
    <p class="sr-only" aria-live="polite">{{ status() }}</p>

    <cyr-kanban
      class="mt-6"
      ariaLabel="Hiring pipeline"
      [(columns)]="columns"
      [itemLabel]="label"
      [trackBy]="key"
      (moved)="moved($event)"
      (itemOpen)="open($event)"
    >
      <ng-template cyrKanbanItem let-person>
        <div class="flex items-center gap-3">
          <cyr-avatar [initials]="person.initials" class="shrink-0" />
          <div class="min-w-0">
            <p class="truncate text-sm font-medium">{{ person.name }}</p>
            <p class="truncate text-xs text-muted-foreground">{{ person.role }}</p>
          </div>
        </div>
        <div class="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          @if (average(person); as score) {
            <span class="flex items-center gap-1 font-medium text-foreground tabular-nums">
              <svg lucideStar size="14" class="fill-current text-amber-500" />{{ score.toFixed(1) }}
              <span class="sr-only">out of 5</span>
            </span>
          } @else {
            <span>Not scored</span>
          }
          <cyr-badge [value]="person.source" severity="secondary" size="sm" />
          <span class="ms-auto">{{ person.since }}</span>
        </div>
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
    </cyr-kanban>

    <cyr-menu #stageMenu popup ariaLabel="Sort the stage" [items]="sortItems" />

    <cyr-dialog width="30rem" header="Add candidate" [(visible)]="creating">
      <form class="grid gap-4" novalidate (submit)="addCandidate($event)">
        <cyr-input-text label="Full name" fluid [formField]="draft.name" />
        <cyr-input-text label="Email" type="email" fluid [formField]="draft.email" />
        <cyr-input-text
          label="Current role"
          fluid
          placeholder="For example, designer at a travel app"
          [formField]="draft.role"
        />
        <cyr-select label="Source" fluid [options]="sources" [formField]="draft.source" />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="creating.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Add to Applied</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog width="40rem" [header]="selected()?.name ?? ''" [(visible)]="detailsOpen">
      @if (selected(); as candidate) {
        <div class="flex flex-wrap items-center gap-4">
          <cyr-avatar [initials]="candidate.initials" size="lg" />
          <div class="min-w-0 flex-1">
            <p class="text-sm">{{ candidate.role }}</p>
            <p class="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <svg lucideMail size="14" />{{ candidate.email }}
            </p>
          </div>
          <div class="text-end text-sm">
            <p class="font-medium">{{ stageOf(candidate.id) }}</p>
            <p class="text-xs text-muted-foreground">
              {{ candidate.source }}, {{ candidate.since }}
            </p>
          </div>
        </div>

        @if (rejecting()) {
          <form
            class="mt-6 grid gap-4 rounded-lg border border-border p-4"
            novalidate
            (submit)="reject($event)"
          >
            <cyr-select
              label="Why is the candidate turned down?"
              fluid
              [options]="reasons"
              [formField]="rejection.reason"
            />
            <div class="flex justify-end gap-2">
              <cyr-button text (click)="rejecting.set(false)">Cancel</cyr-button>
              <cyr-button type="submit" severity="danger">Turn down</cyr-button>
            </div>
          </form>
        } @else {
          <section class="mt-6" aria-labelledby="scorecards-title">
            <h3 id="scorecards-title" class="text-sm font-medium">Scorecards</h3>
            <ul class="mt-2 grid gap-2">
              @for (card of candidate.scorecards; track card.interviewer + card.topic) {
                <li
                  class="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <cyr-avatar [initials]="card.interviewer" size="sm" />
                  <span class="flex-1">{{ card.topic }}</span>
                  <cyr-rating readonly [value]="card.score" [ariaLabel]="card.topic + ' score'" />
                </li>
              } @empty {
                <li
                  class="rounded-md border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground"
                >
                  No interviews yet.
                </li>
              }
            </ul>
          </section>
          <cyr-textarea
            class="mt-5"
            label="Notes"
            fluid
            [rows]="3"
            placeholder="What stood out?"
            [value]="candidate.notes"
            (valueChange)="patch({ notes: $event })"
          />
          <div class="mt-6 flex flex-wrap justify-end gap-2">
            <cyr-button severity="danger" outlined (click)="rejecting.set(true)"
              ><svg lucideUserX size="16" /> Turn down</cyr-button
            >
            @if (nextStage(candidate.id); as next) {
              <cyr-button (click)="advance()"
                >Move to {{ next }} <svg lucideArrowRight size="16"
              /></cyr-button>
            }
          </div>
        }
      }
    </cyr-dialog>
  `,
})
export class KanbanRecruitingBlock {
  private readonly stageMenu = viewChild.required<CyrMenuComponent>('stageMenu');

  readonly sources: Source[] = ['Applied', 'Referral', 'Sourced'];
  readonly reasons = REASONS;

  readonly columns = signal<CyrKanbanColumn<Candidate>[]>([
    {
      id: 'applied',
      title: 'Applied',
      items: [
        person(
          'Sofía Herrera',
          'sofia.herrera@example.com',
          'Designer at a travel app',
          'Applied',
          '2 d',
        ),
        person('Kenji Mori', 'kenji.mori@example.com', 'Freelance designer', 'Sourced', '4 d'),
        person('Amara Diallo', 'amara.diallo@example.com', 'Design student', 'Applied', '5 d'),
      ],
    },
    {
      id: 'screen',
      title: 'Phone screen',
      items: [
        person(
          'Lena Fischer',
          'lena.fischer@example.com',
          'Senior designer, fintech',
          'Referral',
          '1 d',
          [{ interviewer: 'AO', topic: 'Screening call', score: 4 }],
        ),
        person('Mateo Rossi', 'mateo.rossi@example.com', 'UX designer, retail', 'Applied', '3 d', [
          { interviewer: 'LM', topic: 'Screening call', score: 4 },
        ]),
      ],
    },
    {
      id: 'interview',
      title: 'Interviews',
      items: [
        person(
          'Nadia Haddad',
          'nadia.haddad@example.com',
          'Lead designer, health',
          'Referral',
          '6 h',
          [
            { interviewer: 'AO', topic: 'Portfolio review', score: 5 },
            { interviewer: 'TK', topic: 'Design exercise', score: 4 },
          ],
        ),
        person(
          'Owen Clarke',
          'owen.clarke@example.com',
          'Product designer, SaaS',
          'Sourced',
          '2 d',
          [{ interviewer: 'LM', topic: 'Portfolio review', score: 4 }],
        ),
      ],
    },
    {
      id: 'offer',
      title: 'Offer',
      items: [
        person(
          'Iris Novak',
          'iris.novak@example.com',
          'Product designer, media',
          'Referral',
          '1 d',
          [
            { interviewer: 'AO', topic: 'Portfolio review', score: 5 },
            { interviewer: 'TK', topic: 'Design exercise', score: 5 },
            { interviewer: 'PN', topic: 'Team fit', score: 4 },
          ],
        ),
      ],
    },
    { id: 'hired', title: 'Hired', items: [] },
  ]);
  readonly rejected = signal<readonly { candidate: Candidate; reason: string }[]>([]);
  readonly status = signal('');
  readonly inProcess = computed(() =>
    this.columns()
      .filter((column) => column.id !== 'hired')
      .reduce((sum, column) => sum + column.items.length, 0),
  );

  readonly label = (candidate: Candidate) => candidate.name;
  readonly key = (candidate: Candidate) => candidate.id;

  average(candidate: Candidate): number | null {
    if (candidate.scorecards.length === 0) return null;
    return (
      candidate.scorecards.reduce((sum, card) => sum + card.score, 0) / candidate.scorecards.length
    );
  }

  private titleOf(stage: string | null): string {
    return this.columns().find((column) => column.id === stage)?.title ?? '';
  }

  moved(event: CyrKanbanMoveEvent<Candidate>): void {
    if (event.from.column !== event.to.column)
      this.status.set(`${event.item.name} moved to ${this.titleOf(event.to.column)}.`);
  }

  // Sorting ---------------------------------------------------------------------

  private readonly menuStage = signal<string | null>(null);
  readonly sortItems = [
    {
      label: 'Highest score first',
      command: () => this.sortStage((a, b) => (this.average(b) ?? 0) - (this.average(a) ?? 0)),
    },
    { label: 'Name', command: () => this.sortStage((a, b) => a.name.localeCompare(b.name)) },
  ];

  openMenu(event: Event, stage: string): void {
    this.menuStage.set(stage);
    this.stageMenu().toggle(event);
  }

  private sortStage(compare: (a: Candidate, b: Candidate) => number): void {
    const stage = this.menuStage();
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === stage ? { ...column, items: [...column.items].sort(compare) } : column,
      ),
    );
    this.status.set(`${this.titleOf(stage)} sorted.`);
  }

  // New candidate -----------------------------------------------------------------

  readonly creating = signal(false);
  private readonly model = signal({ name: '', email: '', role: '', source: 'Applied' as Source });
  readonly draft = form(this.model, (path) => {
    required(path.name, { message: 'Enter the full name.' });
    required(path.email, { message: 'Enter the email.' });
    email(path.email, { message: 'Enter a valid email.' });
    required(path.role, { message: 'Enter the current role.' });
  });

  startCandidate(): void {
    this.model.set({ name: '', email: '', role: '', source: 'Applied' });
    this.draft().reset();
    this.creating.set(true);
  }

  addCandidate(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const { name, email: address, role, source } = this.model();
      const candidate = person(name.trim(), address.trim(), role.trim(), source, 'Just now');
      this.columns.update((columns) =>
        columns.map((column) =>
          column.id === 'applied' ? { ...column, items: [candidate, ...column.items] } : column,
        ),
      );
      this.creating.set(false);
      this.status.set(`${candidate.name} added to Applied.`);
      return undefined;
    });
  }

  // Details ---------------------------------------------------------------------

  private readonly openId = signal<number | null>(null);
  readonly detailsOpen = signal(false);
  readonly rejecting = signal(false);
  readonly selected = computed(() =>
    this.columns()
      .flatMap((column) => column.items)
      .find((candidate) => candidate.id === this.openId()),
  );

  open(event: CyrKanbanOpenEvent<Candidate>): void {
    this.openId.set(event.item.id);
    this.rejecting.set(false);
    this.rejectionModel.set({ reason: '' });
    this.rejection().reset();
    this.detailsOpen.set(true);
  }

  private stageIdOf(candidateId: number): string {
    return (
      this.columns().find((column) =>
        column.items.some((candidate) => candidate.id === candidateId),
      )?.id ?? ''
    );
  }

  stageOf(candidateId: number): string {
    return this.titleOf(this.stageIdOf(candidateId));
  }

  nextStage(candidateId: number): string | null {
    const next = STAGES[STAGES.indexOf(this.stageIdOf(candidateId)) + 1];
    return next ? this.titleOf(next) : null;
  }

  patch(values: Partial<Candidate>): void {
    const candidateId = this.openId();
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        items: column.items.map((candidate) =>
          candidate.id === candidateId ? { ...candidate, ...values } : candidate,
        ),
      })),
    );
  }

  advance(): void {
    const candidate = this.selected();
    if (!candidate) return;
    const from = this.stageIdOf(candidate.id);
    const to = STAGES[STAGES.indexOf(from) + 1];
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === from
          ? { ...column, items: column.items.filter((item) => item.id !== candidate.id) }
          : column.id === to
            ? { ...column, items: [...column.items, candidate] }
            : column,
      ),
    );
    this.status.set(`${candidate.name} moved to ${this.titleOf(to)}.`);
  }

  private readonly rejectionModel = signal({ reason: '' });
  readonly rejection = form(this.rejectionModel, (path) =>
    required(path.reason, { message: 'Choose a reason.' }),
  );

  reject(event: Event): void {
    event.preventDefault();
    void submit(this.rejection, async () => {
      const candidate = this.selected();
      if (!candidate) return undefined;
      this.columns.update((columns) =>
        columns.map((column) => ({
          ...column,
          items: column.items.filter((item) => item.id !== candidate.id),
        })),
      );
      this.rejected.update((list) => [
        { candidate, reason: this.rejectionModel().reason },
        ...list,
      ]);
      this.detailsOpen.set(false);
      this.status.set(`${candidate.name} turned down.`);
      return undefined;
    });
  }
}
