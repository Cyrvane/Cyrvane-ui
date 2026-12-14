import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, form, pattern, required, submit } from '@angular/forms/signals';
import {
  LucideCircleCheck,
  LucideCircleX,
  LucideEllipsis,
  LucideGitBranch,
  LucideLoader,
  LucidePlus,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrKanbanColumnActionsDirective,
  CyrKanbanComponent,
  CyrKanbanItemDirective,
  CyrMenuComponent,
  CyrMessageComponent,
  type CyrKanbanColumn,
  type CyrKanbanOpenEvent,
} from '@ui';

type CheckState = 'passed' | 'failed' | 'running';

interface Check {
  name: string;
  state: CheckState;
}

interface Change {
  id: string;
  title: string;
  branch: string;
  owner: string;
  reviewers: readonly string[];
  approvals: number;
  checks: readonly Check[];
}

const STAGES = ['ready', 'build', 'review', 'release', 'shipped'];

function checks(...states: CheckState[]): Check[] {
  return ['Build', 'Unit tests', 'Accessibility'].map((name, i) => ({
    name,
    state: states[i] ?? 'passed',
  }));
}

/**
 * A delivery workflow: stages with a limit of work in progress that the menu of each stage can change, a warning
 * when a stage is over it, stages that collapse, new changes that need a title and a branch, and the checks,
 * reviews and next step of each change in a dialog.
 */
@Component({
  selector: 'app-kanban-workflow-block',
  imports: [
    FormField,
    LucideCircleCheck,
    LucideCircleX,
    LucideEllipsis,
    LucideGitBranch,
    LucideLoader,
    LucidePlus,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrKanbanColumnActionsDirective,
    CyrKanbanComponent,
    CyrKanbanItemDirective,
    CyrMenuComponent,
    CyrMessageComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Delivery workflow</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Each stage has a limit of work in progress. Collapse the stages you are not looking at.
        </p>
      </div>
      <cyr-button (click)="startChange()"><svg lucidePlus size="16" /> New change</cyr-button>
    </div>

    @if (crowded().length > 0) {
      <cyr-message class="mt-4" severity="warn" size="sm" [text]="crowdedText()" />
    }
    <p class="sr-only" aria-live="polite">{{ status() }}</p>

    <cyr-kanban
      class="mt-6"
      ariaLabel="Delivery workflow"
      collapsible
      [(columns)]="columns"
      [itemLabel]="label"
      [trackBy]="key"
      (itemOpen)="open($event)"
    >
      <ng-template cyrKanbanItem let-change>
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-xs text-muted-foreground">{{ change.id }}</span>
          <span class="flex items-center gap-1 text-xs" [class]="checkTone(change)">
            @switch (summary(change)) {
              @case ('failed') {
                <svg lucideCircleX size="14" /> Checks failed
              }
              @case ('running') {
                <svg lucideLoader size="14" /> Checks running
              }
              @default {
                <svg lucideCircleCheck size="14" /> Checks passed
              }
            }
          </span>
        </div>
        <p class="mt-1 text-sm font-medium">{{ change.title }}</p>
        <div class="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <svg lucideGitBranch size="14" class="shrink-0" />
          <span class="truncate font-mono">{{ change.branch }}</span>
          <span class="ms-auto shrink-0 tabular-nums"
            >{{ change.approvals }}/{{ change.reviewers.length }} approvals</span
          >
          <cyr-avatar [initials]="change.owner" size="sm" class="shrink-0" />
        </div>
      </ng-template>
      <ng-template cyrKanbanColumnActions let-column>
        <cyr-button
          variant="ghost"
          size="icon"
          buttonClass="size-7 text-muted-foreground"
          ariaHaspopup="menu"
          [ariaLabel]="'Actions for ' + column.title"
          (pressed)="openMenu($event, column.id)"
        >
          <svg lucideEllipsis size="16" />
        </cyr-button>
      </ng-template>
    </cyr-kanban>

    <cyr-menu #stageMenu popup ariaLabel="Stage actions" [items]="menuItems()" />

    <cyr-dialog width="26rem" [header]="'Limit of ' + stageTitle()" [(visible)]="limitOpen">
      <form class="grid gap-4" novalidate (submit)="saveLimit($event)">
        <cyr-input-number
          label="Most changes at once"
          fluid
          [min]="1"
          [max]="10"
          helpText="Leave it empty for no limit."
          [(value)]="limitValue"
        />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="limitOpen.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Save</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog width="30rem" header="New change" [(visible)]="creating">
      <form class="grid gap-4" novalidate (submit)="addChange($event)">
        <cyr-input-text label="Title" fluid [formField]="draft.title" />
        <cyr-input-text
          label="Branch"
          fluid
          helpText="Lowercase words and slashes, like web/search."
          [formField]="draft.branch"
        />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="creating.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Add to Ready</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog
      width="34rem"
      [header]="selected() ? selected()!.id + ' ' + selected()!.title : ''"
      [(visible)]="detailsOpen"
    >
      @if (selected(); as change) {
        <p class="flex items-center gap-2 text-sm text-muted-foreground">
          <svg lucideGitBranch size="16" /> <span class="font-mono">{{ change.branch }}</span>, in
          {{ stageOf(change.id) }}
        </p>
        <section class="mt-5" aria-labelledby="checks-title">
          <h3 id="checks-title" class="text-sm font-medium">Checks</h3>
          <ul class="mt-2 grid gap-2">
            @for (check of change.checks; track check.name) {
              <li class="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
                @switch (check.state) {
                  @case ('failed') {
                    <svg lucideCircleX size="16" class="text-destructive" />
                  }
                  @case ('running') {
                    <svg lucideLoader size="16" class="text-muted-foreground" />
                  }
                  @default {
                    <svg lucideCircleCheck size="16" class="text-green-700 dark:text-green-500" />
                  }
                }
                <span class="flex-1">{{ check.name }}</span>
                <span class="text-xs capitalize text-muted-foreground">{{ check.state }}</span>
                @if (check.state === 'failed') {
                  <cyr-button text size="sm" (click)="rerun(check.name)">Run again</cyr-button>
                }
              </li>
            }
          </ul>
        </section>
        <section class="mt-5" aria-labelledby="reviews-title">
          <h3 id="reviews-title" class="text-sm font-medium">Reviews</h3>
          <ul class="mt-2 flex flex-wrap gap-3">
            @for (reviewer of change.reviewers; track reviewer; let i = $index) {
              <li class="flex items-center gap-2 text-sm">
                <cyr-avatar [initials]="reviewer" size="sm" />
                {{ i < change.approvals ? 'Approved' : 'Waiting' }}
              </li>
            }
          </ul>
        </section>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          @if (change.approvals < change.reviewers.length) {
            <cyr-button outlined (click)="approve()">Approve</cyr-button>
          }
          @if (nextStage(change.id); as next) {
            <cyr-button [disabled]="!canAdvance(change)" (click)="advance()"
              >Move to {{ next }}</cyr-button
            >
          }
        </div>
        @if (nextStage(change.id) && !canAdvance(change)) {
          <p class="mt-2 text-end text-xs text-muted-foreground">
            It moves on once every check passes and every reviewer approves.
          </p>
        }
      }
    </cyr-dialog>
  `,
})
export class KanbanWorkflowBlock {
  private readonly stageMenu = viewChild.required<CyrMenuComponent>('stageMenu');

  readonly columns = signal<CyrKanbanColumn<Change>[]>([
    {
      id: 'ready',
      title: 'Ready',
      items: [
        {
          id: 'NW-212',
          title: 'Rate limit the public API',
          branch: 'api/rate-limit',
          owner: 'JB',
          reviewers: ['AO'],
          approvals: 0,
          checks: checks('running', 'running', 'running'),
        },
        {
          id: 'NW-215',
          title: 'Remember the last filter',
          branch: 'web/filters',
          owner: 'LM',
          reviewers: ['TK'],
          approvals: 0,
          checks: checks(),
        },
      ],
    },
    {
      id: 'build',
      title: 'Build',
      limit: 3,
      items: [
        {
          id: 'NW-198',
          title: 'Split the billing service',
          branch: 'billing/split',
          owner: 'TK',
          reviewers: ['AO', 'JB'],
          approvals: 0,
          checks: checks('passed', 'failed'),
        },
        {
          id: 'NW-204',
          title: 'Retry failed webhooks',
          branch: 'hooks/retry',
          owner: 'AO',
          reviewers: ['LM'],
          approvals: 0,
          checks: checks('passed', 'running'),
        },
        {
          id: 'NW-207',
          title: 'Image uploads up to 20 MB',
          branch: 'media/large',
          owner: 'PN',
          reviewers: ['TK'],
          approvals: 0,
          checks: checks(),
        },
      ],
    },
    {
      id: 'review',
      title: 'Review',
      limit: 2,
      items: [
        {
          id: 'NW-190',
          title: 'Audit log for admins',
          branch: 'admin/audit',
          owner: 'LM',
          reviewers: ['AO', 'TK'],
          approvals: 2,
          checks: checks(),
        },
        {
          id: 'NW-193',
          title: 'Faster dashboard queries',
          branch: 'db/indexes',
          owner: 'JB',
          reviewers: ['PN'],
          approvals: 0,
          checks: checks(),
        },
        {
          id: 'NW-201',
          title: 'New password rules',
          branch: 'auth/rules',
          owner: 'AO',
          reviewers: ['LM', 'JB'],
          approvals: 1,
          checks: checks(),
        },
      ],
    },
    {
      id: 'release',
      title: 'Release',
      limit: 2,
      items: [
        {
          id: 'NW-185',
          title: 'Two-factor with passkeys',
          branch: 'auth/passkeys',
          owner: 'TK',
          reviewers: ['AO'],
          approvals: 1,
          checks: checks(),
        },
      ],
    },
    {
      id: 'shipped',
      title: 'Shipped',
      collapsed: true,
      items: [
        {
          id: 'NW-170',
          title: 'Team invitations',
          branch: 'team/invites',
          owner: 'PN',
          reviewers: ['AO'],
          approvals: 1,
          checks: checks(),
        },
        {
          id: 'NW-176',
          title: 'CSV import',
          branch: 'data/import',
          owner: 'JB',
          reviewers: ['LM'],
          approvals: 1,
          checks: checks(),
        },
      ],
    },
  ]);
  readonly status = signal('');

  readonly label = (change: Change) => `${change.id} ${change.title}`;
  readonly key = (change: Change) => change.id;

  /** The stages that hold more cards than their limit. */
  readonly crowded = computed(() =>
    this.columns().filter(
      (column) => column.limit !== undefined && column.items.length > column.limit,
    ),
  );
  readonly crowdedText = computed(() => {
    const names = this.crowded().map((column) => column.title);
    return `${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} over the limit. Finish work before you start more.`;
  });

  // Stage menu and limits ------------------------------------------------------------

  private readonly menuStage = signal<string | null>(null);
  readonly stageTitle = computed(
    () => this.columns().find((column) => column.id === this.menuStage())?.title ?? '',
  );
  readonly menuItems = computed(() => {
    const stage = this.columns().find((column) => column.id === this.menuStage());
    return [
      { label: 'Set the limit', command: () => this.editLimit() },
      {
        label: 'Remove the limit',
        disabled: stage?.limit === undefined,
        command: () => this.setLimit(undefined),
      },
      { separator: true },
      {
        label: stage?.collapsed ? 'Expand the stage' : 'Collapse the stage',
        command: () => this.updateStage((column) => ({ ...column, collapsed: !column.collapsed })),
      },
    ];
  });

  openMenu(event: Event, stage: string): void {
    this.menuStage.set(stage);
    this.stageMenu().toggle(event);
  }

  private updateStage(change: (column: CyrKanbanColumn<Change>) => CyrKanbanColumn<Change>): void {
    const stage = this.menuStage();
    this.columns.update((columns) =>
      columns.map((column) => (column.id === stage ? change(column) : column)),
    );
  }

  readonly limitOpen = signal(false);
  readonly limitValue = signal<number | null>(null);

  private editLimit(): void {
    this.limitValue.set(
      this.columns().find((column) => column.id === this.menuStage())?.limit ?? null,
    );
    this.limitOpen.set(true);
  }

  saveLimit(event: Event): void {
    event.preventDefault();
    this.setLimit(this.limitValue() ?? undefined);
    this.limitOpen.set(false);
  }

  private setLimit(limit: number | undefined): void {
    this.updateStage((column) => ({ ...column, limit }));
    this.status.set(
      limit === undefined
        ? `${this.stageTitle()} has no limit.`
        : `${this.stageTitle()} takes up to ${limit} changes.`,
    );
  }

  // New change ----------------------------------------------------------------------

  readonly creating = signal(false);
  private readonly model = signal({ title: '', branch: '' });
  readonly draft = form(this.model, (path) => {
    required(path.title, { message: 'Enter a title.' });
    required(path.branch, { message: 'Enter the branch.' });
    pattern(path.branch, /^[a-z0-9-]+(\/[a-z0-9-]+)*$/, {
      message: 'Use lowercase words, dashes and slashes.',
    });
  });
  private next = 220;

  startChange(): void {
    this.model.set({ title: '', branch: '' });
    this.draft().reset();
    this.creating.set(true);
  }

  addChange(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const { title, branch } = this.model();
      const change: Change = {
        id: `NW-${this.next++}`,
        title: title.trim(),
        branch,
        owner: 'AO',
        reviewers: ['LM'],
        approvals: 0,
        checks: checks('running', 'running', 'running'),
      };
      this.columns.update((columns) =>
        columns.map((column) =>
          column.id === 'ready' ? { ...column, items: [change, ...column.items] } : column,
        ),
      );
      this.creating.set(false);
      this.status.set(`${change.id} added to Ready.`);
      return undefined;
    });
  }

  // Details -----------------------------------------------------------------------

  private readonly openId = signal<string | null>(null);
  readonly detailsOpen = signal(false);
  readonly selected = computed(() =>
    this.columns()
      .flatMap((column) => column.items)
      .find((change) => change.id === this.openId()),
  );

  open(event: CyrKanbanOpenEvent<Change>): void {
    this.openId.set(event.item.id);
    this.detailsOpen.set(true);
  }

  private stageIdOf(changeId: string): string {
    return (
      this.columns().find((column) => column.items.some((change) => change.id === changeId))?.id ??
      ''
    );
  }

  stageOf(changeId: string): string {
    return this.columns().find((column) => column.id === this.stageIdOf(changeId))?.title ?? '';
  }

  nextStage(changeId: string): string | null {
    const next = STAGES[STAGES.indexOf(this.stageIdOf(changeId)) + 1];
    return next ? (this.columns().find((column) => column.id === next)?.title ?? null) : null;
  }

  private patch(change: (item: Change) => Change): void {
    const target = this.openId();
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        items: column.items.map((item) => (item.id === target ? change(item) : item)),
      })),
    );
  }

  rerun(name: string): void {
    this.patch((change) => ({
      ...change,
      checks: change.checks.map((check) =>
        check.name === name ? { ...check, state: 'passed' } : check,
      ),
    }));
    this.status.set(`${name} passed.`);
  }

  approve(): void {
    this.patch((change) => ({
      ...change,
      approvals: Math.min(change.reviewers.length, change.approvals + 1),
    }));
    this.status.set('Approved.');
  }

  canAdvance(change: Change): boolean {
    return this.summary(change) === 'passed' && change.approvals >= change.reviewers.length;
  }

  advance(): void {
    const change = this.selected();
    if (!change) return;
    const from = this.stageIdOf(change.id);
    const to = STAGES[STAGES.indexOf(from) + 1];
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === from
          ? { ...column, items: column.items.filter((item) => item.id !== change.id) }
          : column.id === to
            ? { ...column, items: [...column.items, change] }
            : column,
      ),
    );
    this.status.set(`${change.id} moved to ${this.stageOf(change.id)}.`);
  }

  summary(change: Change): CheckState {
    return change.checks.some((check) => check.state === 'failed')
      ? 'failed'
      : change.checks.some((check) => check.state === 'running')
        ? 'running'
        : 'passed';
  }

  checkTone(change: Change): string {
    const summary = this.summary(change);
    return summary === 'failed'
      ? 'text-destructive'
      : summary === 'running'
        ? 'text-muted-foreground'
        : 'text-green-700 dark:text-green-500';
  }
}
