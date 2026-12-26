import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import {
  LucideAlignLeft,
  LucideCalendar,
  LucideCircleCheck,
  LucideEllipsis,
  LucideMessageSquare,
  LucidePlus,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import {
  ConfirmationService,
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrConfirmDialogComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrKanbanBoardEndDirective,
  CyrKanbanColumnActionsDirective,
  CyrKanbanColumnFooterDirective,
  CyrKanbanComponent,
  CyrKanbanItemDirective,
  CyrMenuComponent,
  CyrProgressBarComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  type CyrKanbanColumn,
  type CyrKanbanMoveEvent,
  type CyrKanbanOpenEvent,
} from '@ui';

type LabelId = 'feature' | 'bug' | 'design' | 'research';

interface Label {
  id: LabelId;
  name: string;
  /** Classes of the chip: a strong background with readable text in both themes. */
  tone: string;
}

const LABELS: readonly Label[] = [
  { id: 'feature', name: 'Feature', tone: 'bg-blue-600 text-white' },
  { id: 'bug', name: 'Bug', tone: 'bg-red-600 text-white' },
  { id: 'design', name: 'Design', tone: 'bg-violet-600 text-white' },
  { id: 'research', name: 'Research', tone: 'bg-amber-400 text-amber-950' },
];

interface Person {
  initials: string;
  name: string;
}

const PEOPLE: readonly Person[] = [
  { initials: 'AO', name: 'Ana Ortiz' },
  { initials: 'LM', name: 'Lucía Méndez' },
  { initials: 'TK', name: 'Tomás Klein' },
  { initials: 'PN', name: 'Priya Nair' },
];

interface Step {
  id: number;
  text: string;
  done: boolean;
}

interface Note {
  id: number;
  who: string;
  text: string;
  when: string;
  /** A comment someone wrote, or a change the board recorded. */
  kind: 'comment' | 'change';
}

interface Task {
  id: number;
  title: string;
  labels: readonly LabelId[];
  members: readonly string[];
  due: Date | null;
  description: string;
  checklist: readonly Step[];
  notes: readonly Note[];
}

type Board = CyrKanbanColumn<Task>[];

const dayMonth = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
/** A fixed today, so the due dates of the sample read the same any day. */
const TODAY = new Date(2026, 5, 12);

let nextId = 100;
const id = () => nextId++;

function task(title: string, extra: Partial<Task>): Task {
  return {
    id: id(),
    title,
    labels: [],
    members: [],
    due: null,
    description: '',
    checklist: [],
    notes: [],
    ...extra,
  };
}

function steps(...items: [string, boolean][]): Step[] {
  return items.map(([text, done]) => ({ id: id(), text, done }));
}

/**
 * A full task board: lists with a menu to add, sort, move and archive, new lists and cards that need a name,
 * and the details of each card in a dialog with labels, members, a due date, a checklist and comments.
 */
@Component({
  selector: 'app-kanban-tasks-block',
  imports: [
    FormField,
    LucideAlignLeft,
    LucideCalendar,
    LucideCircleCheck,
    LucideEllipsis,
    LucideMessageSquare,
    LucidePlus,
    LucideTrash2,
    LucideX,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrConfirmDialogComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrKanbanBoardEndDirective,
    CyrKanbanColumnActionsDirective,
    CyrKanbanColumnFooterDirective,
    CyrKanbanComponent,
    CyrKanbanItemDirective,
    CyrMenuComponent,
    CyrProgressBarComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Sprint 14</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Drag the cards, or focus one and press Space. Click a card, or press Enter, to open it.
        </p>
      </div>
      <div class="flex items-center gap-3">
        @if (archived().length > 0) {
          <cyr-button text size="sm" (click)="restore()"
            >Restore {{ archived()[0].title }}</cyr-button
          >
        }
        <div class="flex -space-x-2" aria-label="Members of the board" role="group">
          @for (person of people; track person.initials) {
            <cyr-avatar
              [initials]="person.initials"
              [ariaLabel]="person.name"
              size="sm"
              class="ring-2 ring-background"
            />
          }
        </div>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{{ status() }}</p>

    <cyr-kanban
      class="mt-6"
      ariaLabel="Sprint 14"
      [(columns)]="columns"
      [itemLabel]="label"
      [trackBy]="key"
      (moved)="moved($event)"
      (itemOpen)="open($event)"
    >
      <ng-template cyrKanbanItem let-task>
        @if (task.labels.length > 0) {
          <div class="mb-2 flex flex-wrap gap-1">
            @for (label of labelsOf(task); track label.id) {
              <span
                class="rounded px-1.5 py-0.5 text-[0.6875rem] font-medium"
                [class]="label.tone"
                >{{ label.name }}</span
              >
            }
          </div>
        }
        <p class="text-sm font-medium">{{ task.title }}</p>
        <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          @if (task.due) {
            <span
              class="flex items-center gap-1 rounded px-1"
              [class]="overdue(task) ? 'bg-red-600 text-white' : ''"
            >
              <svg lucideCalendar size="12" />{{ dueText(task.due) }}
              @if (overdue(task)) {
                <span class="sr-only">, overdue</span>
              }
            </span>
          }
          @if (task.description) {
            <svg lucideAlignLeft size="12" aria-label="Has a description" />
          }
          @if (task.checklist.length > 0) {
            <span class="flex items-center gap-1"
              ><svg lucideCircleCheck size="12" />{{ doneOf(task) }}/{{
                task.checklist.length
              }}</span
            >
          }
          @if (commentsOf(task) > 0) {
            <span class="flex items-center gap-1"
              ><svg lucideMessageSquare size="12" />{{ commentsOf(task) }}</span
            >
          }
          <span class="ms-auto flex -space-x-1.5">
            @for (member of task.members; track member) {
              <cyr-avatar [initials]="member" size="sm" class="ring-2 ring-card" />
            }
          </span>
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

      <ng-template cyrKanbanColumnFooter let-column>
        @if (addingTo() === column.id) {
          <form
            class="grid gap-2 rounded-md border border-border bg-card p-2"
            novalidate
            (submit)="addCard($event, column.id)"
            (keydown.escape)="addingTo.set(null)"
          >
            <cyr-input-text
              label="Card title"
              fluid
              [inputId]="'new-card-' + column.id"
              [formField]="newCard.title"
            />
            <div class="flex items-center gap-2">
              <cyr-button type="submit" size="sm">Add card</cyr-button>
              <cyr-button text size="sm" ariaLabel="Cancel" (click)="addingTo.set(null)"
                ><svg lucideX size="16"
              /></cyr-button>
            </div>
          </form>
        } @else {
          <cyr-button text size="sm" fluid (click)="startCard(column.id)"
            ><svg lucidePlus size="16" /> Add a card</cyr-button
          >
        }
      </ng-template>

      <ng-template cyrKanbanBoardEnd>
        @if (addingList()) {
          <form
            class="grid gap-2 rounded-lg border border-border bg-card p-2"
            novalidate
            (submit)="addList($event)"
            (keydown.escape)="addingList.set(false)"
          >
            <cyr-input-text
              label="List name"
              fluid
              inputId="new-list"
              [formField]="newList.title"
            />
            <div class="flex items-center gap-2">
              <cyr-button type="submit" size="sm">Add list</cyr-button>
              <cyr-button text size="sm" ariaLabel="Cancel" (click)="addingList.set(false)"
                ><svg lucideX size="16"
              /></cyr-button>
            </div>
          </form>
        } @else {
          <cyr-button outlined fluid (click)="startList()"
            ><svg lucidePlus size="16" /> Add another list</cyr-button
          >
        }
      </ng-template>
    </cyr-kanban>

    <cyr-menu #listMenu popup ariaLabel="List actions" [items]="menuItems()" />

    <cyr-dialog width="48rem" [header]="selected()?.title ?? ''" [(visible)]="detailsOpen">
      @if (selected(); as card) {
        <div class="grid gap-6 md:grid-cols-[1fr_15rem]">
          <div class="grid content-start gap-5">
            <cyr-input-text
              label="Title"
              fluid
              [value]="card.title"
              (valueChange)="rename($event)"
              [invalid]="!card.title.trim()"
              invalidText="The card needs a title."
            />

            <div>
              <p class="text-sm font-medium">Labels</p>
              <div class="mt-2 flex flex-wrap gap-2">
                @for (label of labels; track label.id) {
                  <cyr-button
                    size="sm"
                    variant="secondary"
                    [buttonClass]="
                      'h-auto px-2 py-1 text-xs font-medium ' +
                      (card.labels.includes(label.id)
                        ? label.tone
                        : 'bg-muted text-muted-foreground')
                    "
                    [ariaPressed]="card.labels.includes(label.id)"
                    (pressed)="toggleLabel(label.id)"
                  >
                    {{ label.name }}
                  </cyr-button>
                }
              </div>
            </div>

            <cyr-textarea
              label="Description"
              fluid
              [rows]="3"
              placeholder="Add more details…"
              [value]="card.description"
              (valueChange)="patch({ description: $event })"
            />

            <section aria-labelledby="checklist-title">
              <div class="flex items-center justify-between">
                <h3 id="checklist-title" class="text-sm font-medium">Checklist</h3>
                <span class="text-xs text-muted-foreground tabular-nums"
                  >{{ doneOf(card) }} of {{ card.checklist.length }}</span
                >
              </div>
              @if (card.checklist.length > 0) {
                <cyr-progress-bar
                  class="mt-2"
                  size="sm"
                  [showValue]="false"
                  [value]="percent(card)"
                  ariaLabel="Checklist progress"
                />
              }
              <ul class="mt-3 grid gap-2">
                @for (step of card.checklist; track step.id) {
                  <li class="flex items-center gap-2">
                    <cyr-checkbox
                      [label]="step.text"
                      [value]="step.done"
                      (valueChange)="toggleStep(step.id, $event)"
                    />
                    <cyr-button
                      class="ms-auto"
                      text
                      size="sm"
                      [ariaLabel]="'Remove ' + step.text"
                      (click)="removeStep(step.id)"
                    >
                      <svg lucideX size="14" />
                    </cyr-button>
                  </li>
                }
              </ul>
              <form class="mt-3 flex items-start gap-2" novalidate (submit)="addStep($event)">
                <cyr-input-text
                  class="flex-1"
                  ariaLabel="New checklist item"
                  placeholder="Add an item"
                  fluid
                  [formField]="newStep.text"
                />
                <cyr-button type="submit" outlined>Add</cyr-button>
              </form>
            </section>

            <section aria-labelledby="activity-title">
              <h3 id="activity-title" class="text-sm font-medium">Comments and activity</h3>
              <form class="mt-3 grid gap-2" novalidate (submit)="addComment($event)">
                <cyr-textarea
                  ariaLabel="Write a comment"
                  placeholder="Write a comment…"
                  fluid
                  [rows]="2"
                  [formField]="newComment.text"
                />
                <cyr-button class="justify-self-start" type="submit" size="sm">Comment</cyr-button>
              </form>
              <ol class="mt-4 grid gap-3">
                @for (note of card.notes; track note.id) {
                  <li class="flex gap-3 text-sm">
                    <cyr-avatar [initials]="note.who" size="sm" class="shrink-0" />
                    <div class="min-w-0">
                      @if (note.kind === 'comment') {
                        <p>
                          <span class="font-medium">{{ nameOf(note.who) }}</span>
                          <span class="text-xs text-muted-foreground">{{ note.when }}</span>
                        </p>
                        <p class="mt-1 rounded-md border border-border bg-card px-3 py-2">
                          {{ note.text }}
                        </p>
                      } @else {
                        <p class="text-muted-foreground">
                          <span class="font-medium text-foreground">{{ nameOf(note.who) }}</span>
                          {{ note.text }} <span class="text-xs">{{ note.when }}</span>
                        </p>
                      }
                    </div>
                  </li>
                }
              </ol>
            </section>
          </div>

          <aside class="grid content-start gap-5" aria-label="Card settings">
            <cyr-select
              label="List"
              fluid
              [options]="listOptions()"
              optionLabel="title"
              optionValue="id"
              [value]="listOf(card.id)"
              (valueChange)="moveTo($event)"
            />
            <cyr-datepicker
              label="Due date"
              fluid
              [value]="card.due"
              (valueChange)="patch({ due: $event })"
            />
            <div>
              <p class="text-sm font-medium">Members</p>
              <div class="mt-2 grid gap-1">
                @for (person of people; track person.initials) {
                  <cyr-checkbox
                    [label]="person.name"
                    [value]="card.members.includes(person.initials)"
                    (valueChange)="toggleMember(person.initials, $event)"
                  />
                }
              </div>
            </div>
            <cyr-button severity="danger" outlined fluid (click)="remove()"
              ><svg lucideTrash2 size="16" /> Delete card</cyr-button
            >
          </aside>
        </div>
      }
    </cyr-dialog>

    <cyr-confirm-dialog key="kanban-tasks" />
  `,
})
export class KanbanTasksBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly injector = inject(Injector);
  private readonly listMenu = viewChild.required<CyrMenuComponent>('listMenu');

  readonly labels = LABELS;
  readonly people = PEOPLE;

  readonly columns = signal<Board>([
    {
      id: 'backlog',
      title: 'Backlog',
      items: [
        task('Interview five store owners', {
          labels: ['research'],
          members: ['PN'],
          due: new Date(2026, 5, 18),
        }),
        task('Empty states for reports', {
          labels: ['design'],
          members: ['LM'],
          description: 'Every report needs a state for an empty period.',
        }),
      ],
    },
    {
      id: 'todo',
      title: 'To do',
      items: [
        task('Export invoices to CSV', {
          labels: ['feature'],
          members: ['AO', 'TK'],
          due: new Date(2026, 5, 14),
          checklist: steps(
            ['Pick the columns', false],
            ['Write the export', false],
            ['Add a test', false],
          ),
        }),
        task('Totals round the wrong way', {
          labels: ['bug'],
          members: ['TK'],
          due: new Date(2026, 5, 10),
          description: 'Invoices with three items show a total one cent above the sum.',
          notes: [
            {
              id: id(),
              who: 'AO',
              text: 'It happens with prices that end in .005.',
              when: 'Yesterday',
              kind: 'comment',
            },
          ],
        }),
      ],
    },
    {
      id: 'progress',
      title: 'In progress',
      items: [
        task('New onboarding checklist', {
          labels: ['feature', 'design'],
          members: ['AO', 'LM'],
          due: new Date(2026, 5, 13),
          checklist: steps(
            ['Write the steps', true],
            ['Design the panel', true],
            ['Save the progress', false],
            ['Track completion', false],
          ),
          notes: [
            {
              id: id(),
              who: 'LM',
              text: 'The panel design is in review.',
              when: '2 h ago',
              kind: 'comment',
            },
          ],
        }),
      ],
    },
    {
      id: 'done',
      title: 'Done',
      items: [
        task('Faster search results', {
          labels: ['feature'],
          members: ['TK'],
          checklist: steps(['Add the index', true], ['Measure', true]),
        }),
      ],
    },
  ]);

  readonly status = signal('');
  /** Archived lists, the last one first, so the header can restore it. */
  readonly archived = signal<readonly CyrKanbanColumn<Task>[]>([]);

  readonly label = (task: Task) => task.title;
  readonly key = (task: Task) => task.id;

  // Lists ----------------------------------------------------------------------

  private readonly menuList = signal<string | null>(null);

  readonly menuItems = computed(() => {
    const current = this.menuList();
    const others = this.columns().filter((column) => column.id !== current);
    return [
      { label: 'Add a card', command: () => current && this.startCard(current) },
      { separator: true },
      {
        label: 'Sort by',
        items: [
          {
            label: 'Due date',
            command: () =>
              this.sortList(
                (a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity),
              ),
          },
          {
            label: 'Title',
            command: () => this.sortList((a, b) => a.title.localeCompare(b.title)),
          },
        ],
      },
      {
        label: 'Move all cards to',
        items: others.map((column) => ({
          label: column.title,
          command: () => this.moveAll(column.id),
        })),
      },
      { separator: true },
      { label: 'Archive this list', command: () => this.archive() },
    ];
  });

  openMenu(event: Event, list: string): void {
    this.menuList.set(list);
    this.listMenu().toggle(event);
  }

  private titleOf(list: string | null): string {
    return this.columns().find((column) => column.id === list)?.title ?? '';
  }

  private sortList(compare: (a: Task, b: Task) => number): void {
    const list = this.menuList();
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === list ? { ...column, items: [...column.items].sort(compare) } : column,
      ),
    );
    this.status.set(`${this.titleOf(list)} sorted.`);
  }

  private moveAll(target: string): void {
    const list = this.menuList();
    const cards = this.columns().find((column) => column.id === list)?.items ?? [];
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === list
          ? { ...column, items: [] }
          : column.id === target
            ? { ...column, items: [...column.items, ...cards] }
            : column,
      ),
    );
    this.status.set(`${cards.length} cards moved to ${this.titleOf(target)}.`);
  }

  private archive(): void {
    const list = this.columns().find((column) => column.id === this.menuList());
    if (list === undefined) return;
    this.columns.update((columns) => columns.filter((column) => column !== list));
    this.archived.update((lists) => [list, ...lists]);
    this.status.set(`${list.title} archived.`);
  }

  restore(): void {
    const [list, ...rest] = this.archived();
    if (list === undefined) return;
    this.columns.update((columns) => [...columns, list]);
    this.archived.set(rest);
    this.status.set(`${list.title} restored.`);
  }

  // New lists and cards: both need a name -----------------------------------------

  readonly addingList = signal(false);
  private readonly listModel = signal({ title: '' });
  readonly newList = form(this.listModel, (path) =>
    required(path.title, { message: 'Enter a name for the list.' }),
  );

  startList(): void {
    this.listModel.set({ title: '' });
    this.newList().reset();
    this.addingList.set(true);
    this.focus('new-list');
  }

  addList(event: Event): void {
    event.preventDefault();
    void submit(this.newList, async () => {
      const title = this.listModel().title.trim();
      this.columns.update((columns) => [...columns, { id: `list-${id()}`, title, items: [] }]);
      this.status.set(`${title} added.`);
      this.startList();
      return undefined;
    });
  }

  readonly addingTo = signal<string | null>(null);
  private readonly cardModel = signal({ title: '' });
  readonly newCard = form(this.cardModel, (path) =>
    required(path.title, { message: 'Enter a title for the card.' }),
  );

  startCard(list: string): void {
    this.cardModel.set({ title: '' });
    this.newCard().reset();
    this.addingTo.set(list);
    this.focus(`new-card-${list}`);
  }

  addCard(event: Event, list: string): void {
    event.preventDefault();
    void submit(this.newCard, async () => {
      const card = task(this.cardModel().title.trim(), {
        members: ['AO'],
        notes: [this.change(`added this card to ${this.titleOf(list)}`)],
      });
      this.columns.update((columns) =>
        columns.map((column) =>
          column.id === list ? { ...column, items: [...column.items, card] } : column,
        ),
      );
      this.status.set(`${card.title} added to ${this.titleOf(list)}.`);
      this.startCard(list);
      return undefined;
    });
  }

  /** Focuses a field of a form once it shows. */
  private focus(fieldId: string): void {
    afterNextRender(() => document.getElementById(fieldId)?.focus(), { injector: this.injector });
  }

  moved(event: CyrKanbanMoveEvent<Task>): void {
    if (event.from.column === event.to.column) return;
    const text = `moved this card from ${this.titleOf(event.from.column)} to ${this.titleOf(event.to.column)}`;
    this.update(event.item.id, (card) => ({ ...card, notes: [this.change(text), ...card.notes] }));
    this.status.set(`${event.item.title} moved to ${this.titleOf(event.to.column)}.`);
  }

  // The card dialog --------------------------------------------------------------

  private readonly openId = signal<number | null>(null);
  readonly detailsOpen = signal(false);
  readonly selected = computed(() => this.find(this.openId()));
  readonly listOptions = computed(() => this.columns().map(({ id, title }) => ({ id, title })));

  open(event: CyrKanbanOpenEvent<Task>): void {
    this.openId.set(event.item.id);
    this.stepModel.set({ text: '' });
    this.commentModel.set({ text: '' });
    this.detailsOpen.set(true);
  }

  private find(cardId: number | null): Task | undefined {
    return this.columns()
      .flatMap((column) => column.items)
      .find((card) => card.id === cardId);
  }

  listOf(cardId: number): string {
    return (
      this.columns().find((column) => column.items.some((card) => card.id === cardId))?.id ?? ''
    );
  }

  private update(cardId: number, change: (card: Task) => Task): void {
    this.columns.update((columns) =>
      columns.map((column) => ({
        ...column,
        items: column.items.map((card) => (card.id === cardId ? change(card) : card)),
      })),
    );
  }

  patch(values: Partial<Task>): void {
    const cardId = this.openId();
    if (cardId !== null) this.update(cardId, (card) => ({ ...card, ...values }));
  }

  /** The title changes as it is typed; an empty one shows an error and keeps the card as it is on the board. */
  rename(title: string): void {
    this.patch({ title });
  }

  toggleLabel(label: LabelId): void {
    const card = this.selected();
    if (card)
      this.patch({
        labels: card.labels.includes(label)
          ? card.labels.filter((item) => item !== label)
          : [...card.labels, label],
      });
  }

  toggleMember(initials: string, on: boolean): void {
    const card = this.selected();
    if (card)
      this.patch({
        members: on
          ? [...card.members, initials]
          : card.members.filter((item) => item !== initials),
      });
  }

  moveTo(list: string): void {
    const card = this.selected();
    const from = card ? this.listOf(card.id) : '';
    if (!card || !list || list === from) return;
    this.columns.update((columns) =>
      columns.map((column) =>
        column.id === from
          ? { ...column, items: column.items.filter((item) => item.id !== card.id) }
          : column.id === list
            ? { ...column, items: [...column.items, card] }
            : column,
      ),
    );
    this.moved({ item: card, from: { column: from, index: 0 }, to: { column: list, index: 0 } });
  }

  toggleStep(stepId: number, done: boolean): void {
    const card = this.selected();
    if (card)
      this.patch({
        checklist: card.checklist.map((step) => (step.id === stepId ? { ...step, done } : step)),
      });
  }

  removeStep(stepId: number): void {
    const card = this.selected();
    if (card) this.patch({ checklist: card.checklist.filter((step) => step.id !== stepId) });
  }

  private readonly stepModel = signal({ text: '' });
  readonly newStep = form(this.stepModel, (path) =>
    required(path.text, { message: 'Write the item.' }),
  );

  addStep(event: Event): void {
    event.preventDefault();
    void submit(this.newStep, async () => {
      const card = this.selected();
      if (card)
        this.patch({
          checklist: [
            ...card.checklist,
            { id: id(), text: this.stepModel().text.trim(), done: false },
          ],
        });
      this.stepModel.set({ text: '' });
      this.newStep().reset();
      return undefined;
    });
  }

  private readonly commentModel = signal({ text: '' });
  readonly newComment = form(this.commentModel, (path) =>
    required(path.text, { message: 'Write a comment first.' }),
  );

  addComment(event: Event): void {
    event.preventDefault();
    void submit(this.newComment, async () => {
      const card = this.selected();
      const note: Note = {
        id: id(),
        who: 'AO',
        text: this.commentModel().text.trim(),
        when: 'Just now',
        kind: 'comment',
      };
      if (card) this.patch({ notes: [note, ...card.notes] });
      this.commentModel.set({ text: '' });
      this.newComment().reset();
      return undefined;
    });
  }

  remove(): void {
    const card = this.selected();
    if (!card) return;
    this.confirmation.confirm({
      key: 'kanban-tasks',
      header: 'Delete this card?',
      message: `“${card.title}” and its comments are deleted for good.`,
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonClass:
        'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => {
        this.columns.update((columns) =>
          columns.map((column) => ({
            ...column,
            items: column.items.filter((item) => item.id !== card.id),
          })),
        );
        this.detailsOpen.set(false);
        this.status.set(`${card.title} deleted.`);
      },
    });
  }

  // Display helpers --------------------------------------------------------------

  private change(text: string): Note {
    return { id: id(), who: 'AO', text, when: 'Just now', kind: 'change' };
  }

  labelsOf(card: Task): Label[] {
    return LABELS.filter((label) => card.labels.includes(label.id));
  }

  doneOf(card: Task): number {
    return card.checklist.filter((step) => step.done).length;
  }

  percent(card: Task): number {
    return card.checklist.length === 0
      ? 0
      : Math.round((this.doneOf(card) / card.checklist.length) * 100);
  }

  commentsOf(card: Task): number {
    return card.notes.filter((note) => note.kind === 'comment').length;
  }

  overdue(card: Task): boolean {
    return card.due !== null && card.due < TODAY && this.listOf(card.id) !== 'done';
  }

  dueText(due: Date): string {
    return dayMonth.format(due);
  }

  nameOf(initials: string): string {
    return PEOPLE.find((person) => person.initials === initials)?.name ?? initials;
  }
}
