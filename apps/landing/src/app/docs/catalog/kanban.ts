import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'kanban',
  name: 'Kanban',
  category: 'data',
  descriptionKey: 'components.kanban.description',
  importStatement: `import { CyrKanbanComponent, CyrKanbanItemDirective, type CyrKanbanColumn } from '@cyrvane/ui';`,
  selector: 'cyr-kanban',
  usageHtml: `<cyr-kanban ariaLabel="Board" [(columns)]="columns" />`,
  api: [
    { name: 'columns', type: `readonly CyrKanbanColumn<T>[]`, defaultValue: `—`, descriptionKey: 'components.kanban.api.columns' },
    { name: 'collapsible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.kanban.api.collapsible' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.kanban.api.disabled' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.kanban.api.ariaLabel' },
    { name: 'itemLabel', type: `(item: T) => string`, defaultValue: `String(item)`, descriptionKey: 'components.kanban.api.itemLabel' },
    { name: 'trackBy', type: `(item: T) => unknown`, defaultValue: `item => item`, descriptionKey: 'components.kanban.api.trackBy' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.kanban.api.class' },
    { name: 'columnClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.kanban.api.columnClass' },
    { name: 'itemClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.kanban.api.itemClass' },
  ],
  templates: [
    { name: 'cyrKanbanItem', type: `CyrKanbanItemContext<T>`, descriptionKey: 'components.kanban.templates.cyrKanbanItem' },
    { name: 'cyrKanbanColumnHeader', type: `CyrKanbanColumnContext<T>`, descriptionKey: 'components.kanban.templates.cyrKanbanColumnHeader' },
    { name: 'cyrKanbanColumnActions', type: `CyrKanbanColumnContext<T>`, descriptionKey: 'components.kanban.templates.cyrKanbanColumnActions' },
    { name: 'cyrKanbanColumnFooter', type: `CyrKanbanColumnContext<T>`, descriptionKey: 'components.kanban.templates.cyrKanbanColumnFooter' },
    { name: 'cyrKanbanBoardEnd', type: `—`, descriptionKey: 'components.kanban.templates.cyrKanbanBoardEnd' },
  ],
  emitters: [
    { name: 'moved', parameters: 'CyrKanbanMoveEvent<T>', descriptionKey: 'components.kanban.emitters.moved' },
    { name: 'itemOpen', parameters: 'CyrKanbanOpenEvent<T>', descriptionKey: 'components.kanban.emitters.itemOpen' },
  ],
  interfaces: [
    {
      name: 'CyrKanbanColumn<T>',
      descriptionKey: 'components.kanban.interfaces.column.description',
      props: [
        { name: 'id', type: `string`, descriptionKey: 'components.kanban.interfaces.column.id' },
        { name: 'title', type: `string`, descriptionKey: 'components.kanban.interfaces.column.title' },
        { name: 'items', type: `readonly T[]`, descriptionKey: 'components.kanban.interfaces.column.items' },
        { name: 'limit', type: `number | undefined`, descriptionKey: 'components.kanban.interfaces.column.limit' },
        { name: 'collapsed', type: `boolean | undefined`, descriptionKey: 'components.kanban.interfaces.column.collapsed' },
      ],
    },
    {
      name: 'CyrKanbanMoveEvent<T>',
      descriptionKey: 'components.kanban.interfaces.move.description',
      props: [
        { name: 'item', type: `T`, descriptionKey: 'components.kanban.interfaces.move.item' },
        { name: 'from', type: `{ column: string; index: number }`, descriptionKey: 'components.kanban.interfaces.move.from' },
        { name: 'to', type: `{ column: string; index: number }`, descriptionKey: 'components.kanban.interfaces.move.to' },
      ],
    },
    {
      name: 'CyrKanbanOpenEvent<T>',
      descriptionKey: 'components.kanban.interfaces.open.description',
      props: [
        { name: 'item', type: `T`, descriptionKey: 'components.kanban.interfaces.open.item' },
        { name: 'column', type: `CyrKanbanColumn<T>`, descriptionKey: 'components.kanban.interfaces.open.column' },
        { name: 'index', type: `number`, descriptionKey: 'components.kanban.interfaces.open.index' },
        { name: 'originalEvent', type: `Event`, descriptionKey: 'components.kanban.interfaces.open.originalEvent' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.kanban.examples.basic.title',
      descriptionKey: 'components.kanban.examples.basic.description',
      usageHtml: `<cyr-kanban ariaLabel="Chores" [(columns)]="columns" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrKanbanComponent, type CyrKanbanColumn } from '@cyrvane/ui';

@Component({
  selector: 'app-kanban-basic-example',
  imports: [CyrKanbanComponent],
  templateUrl: './kanban-basic-example.html',
})
export class KanbanBasicExample {
  readonly columns = signal<CyrKanbanColumn<string>[]>([
    { id: 'todo', title: 'To do', items: ['Water the plants', 'Pay the rent', 'Book the dentist'] },
    { id: 'doing', title: 'Doing', items: ['Clean the kitchen'] },
    { id: 'done', title: 'Done', items: ['Buy groceries'] },
  ]);
}
`,
      keyboard: [],
    },
    {
      id: 'cards',
      titleKey: 'components.kanban.examples.cards.title',
      descriptionKey: 'components.kanban.examples.cards.description',
      usageHtml: `<cyr-kanban ariaLabel="Sprint board" [(columns)]="columns" [itemLabel]="label" [trackBy]="key">
  <ng-template cyrKanbanItem let-task>
    <p class="m-0 text-sm font-medium">{{ task.title }}</p>
    <div class="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
      <span class="rounded bg-muted px-1.5 py-0.5">{{ task.tag }}</span>
      <span class="ms-auto">{{ task.owner }}</span>
    </div>
  </ng-template>
  <ng-template cyrKanbanColumnFooter let-column>
    @if (adding() === column.id) {
      <form class="grid gap-2 rounded-md border border-border bg-card p-2" novalidate (submit)="add($event, column.id)" (keydown.escape)="adding.set(null)">
        <cyr-input-text label="Card title" [inputId]="'new-card-' + column.id" [(value)]="title" [invalid]="tried() && !title().trim()" invalidText="Enter a title for the card." />
        <div class="flex gap-2">
          <cyr-button type="submit" label="Add card" size="sm" />
          <cyr-button label="Cancel" text size="sm" (click)="adding.set(null)" />
        </div>
      </form>
    } @else {
      <cyr-button label="Add a card" text size="sm" (click)="startAdding(column.id)" />
    }
  </ng-template>
</cyr-kanban>`,
      usageTs: `import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { CyrButtonComponent, CyrInputTextComponent, CyrKanbanColumnFooterDirective, CyrKanbanComponent, CyrKanbanItemDirective, type CyrKanbanColumn } from '@cyrvane/ui';

interface Task {
  id: number;
  title: string;
  tag: string;
  owner: string;
}

@Component({
  selector: 'app-kanban-cards-example',
  imports: [CyrButtonComponent, CyrInputTextComponent, CyrKanbanColumnFooterDirective, CyrKanbanComponent, CyrKanbanItemDirective],
  templateUrl: './kanban-cards-example.html',
})
export class KanbanCardsExample {
  readonly columns = signal<CyrKanbanColumn<Task>[]>([
    {
      id: 'backlog',
      title: 'Backlog',
      items: [
        { id: 1, title: 'Export to CSV', tag: 'Feature', owner: 'Ana' },
        { id: 2, title: 'Dark mode for charts', tag: 'Design', owner: 'Tomás' },
      ],
    },
    { id: 'progress', title: 'In progress', items: [{ id: 3, title: 'Fix the date filter', tag: 'Bug', owner: 'Lucía' }] },
    { id: 'review', title: 'Review', items: [{ id: 4, title: 'Login page', tag: 'Feature', owner: 'Priya' }] },
  ]);
  /** The column whose form is open. */
  readonly adding = signal<string | null>(null);
  readonly title = signal('');
  /** Set after a try to add, so the error shows only then. */
  readonly tried = signal(false);
  readonly label = (task: Task) => task.title;
  readonly key = (task: Task) => task.id;
  private readonly injector = inject(Injector);
  private next = 5;

  startAdding(column: string): void {
    this.adding.set(column);
    this.title.set('');
    this.tried.set(false);
    afterNextRender(() => document.getElementById('new-card-' + column)?.focus(), { injector: this.injector });
  }

  /** Adds the card only with a title; without one, the field says so. */
  add(event: Event, column: string): void {
    event.preventDefault();
    const title = this.title().trim();
    this.tried.set(true);
    if (!title) {
      document.getElementById('new-card-' + column)?.focus();
      return;
    }
    const task: Task = { id: this.next++, title, tag: 'Task', owner: 'You' };
    this.columns.update((columns) => columns.map((c) => (c.id === column ? { ...c, items: [...c.items, task] } : c)));
    this.startAdding(column);
  }
}
`,
      keyboard: [],
    },
    {
      id: 'columns',
      titleKey: 'components.kanban.examples.columns.title',
      descriptionKey: 'components.kanban.examples.columns.description',
      usageHtml: `<cyr-kanban ariaLabel="Project board" [(columns)]="columns">
  <ng-template cyrKanbanColumnActions let-column>
    <cyr-button text size="sm" icon="ellipsis" [ariaLabel]="'Actions for ' + column.title" (click)="openMenu($event, column.id)" />
  </ng-template>
  <ng-template cyrKanbanBoardEnd>
    @if (addingColumn()) {
      <form class="grid gap-2 rounded-lg border border-border bg-card p-2" novalidate (submit)="addColumn($event)" (keydown.escape)="addingColumn.set(false)">
        <cyr-input-text label="Column name" inputId="new-column" [(value)]="name" [invalid]="tried() && !name().trim()" invalidText="Enter a name for the column." />
        <div class="flex gap-2">
          <cyr-button type="submit" label="Add column" size="sm" />
          <cyr-button label="Cancel" text size="sm" (click)="addingColumn.set(false)" />
        </div>
      </form>
    } @else {
      <cyr-button label="Add a column" outlined fluid (click)="startColumn()" />
    }
  </ng-template>
</cyr-kanban>
<cyr-menu #menu popup ariaLabel="Column actions" [items]="menuItems()" />`,
      usageTs: `import { Component, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { CyrButtonComponent, CyrInputTextComponent, CyrKanbanBoardEndDirective, CyrKanbanColumnActionsDirective, CyrKanbanComponent, CyrMenuComponent, type CyrKanbanColumn } from '@cyrvane/ui';

@Component({
  selector: 'app-kanban-columns-example',
  imports: [CyrButtonComponent, CyrInputTextComponent, CyrKanbanBoardEndDirective, CyrKanbanColumnActionsDirective, CyrKanbanComponent, CyrMenuComponent],
  templateUrl: './kanban-columns-example.html',
})
export class KanbanColumnsExample {
  readonly columns = signal<CyrKanbanColumn<string>[]>([
    { id: 'ideas', title: 'Ideas', items: ['Newsletter', 'Referral program'] },
    { id: 'doing', title: 'Doing', items: ['Pricing page'] },
  ]);
  readonly addingColumn = signal(false);
  readonly name = signal('');
  readonly tried = signal(false);
  /** The column whose menu is open. */
  private readonly menuColumn = signal<string | null>(null);
  private readonly menu = viewChild.required<CyrMenuComponent>('menu');
  private readonly injector = inject(Injector);
  private next = 1;

  readonly menuItems = computed(() => [
    { label: 'Clear the cards', command: () => this.updateColumns((c) => (c.id === this.menuColumn() ? { ...c, items: [] } : c)) },
    { label: 'Delete the column', command: () => this.columns.update((columns) => columns.filter((c) => c.id !== this.menuColumn())) },
  ]);

  openMenu(event: Event, column: string): void {
    this.menuColumn.set(column);
    this.menu().toggle(event);
  }

  startColumn(): void {
    this.addingColumn.set(true);
    this.name.set('');
    this.tried.set(false);
    afterNextRender(() => document.getElementById('new-column')?.focus(), { injector: this.injector });
  }

  /** Adds the column only with a name; without one, the field says so. */
  addColumn(event: Event): void {
    event.preventDefault();
    const title = this.name().trim();
    this.tried.set(true);
    if (!title) {
      document.getElementById('new-column')?.focus();
      return;
    }
    this.columns.update((columns) => [...columns, { id: 'column-' + this.next++, title, items: [] }]);
    this.startColumn();
  }

  private updateColumns(change: (column: CyrKanbanColumn<string>) => CyrKanbanColumn<string>): void {
    this.columns.update((columns) => columns.map(change));
  }
}
`,
      keyboard: [],
    },
    {
      id: 'details',
      titleKey: 'components.kanban.examples.details.title',
      descriptionKey: 'components.kanban.examples.details.description',
      usageHtml: `<cyr-kanban ariaLabel="Bugs" [(columns)]="columns" [itemLabel]="label" [trackBy]="key" (itemOpen)="open($event.item)">
  <ng-template cyrKanbanItem let-bug>
    <p class="m-0 text-sm font-medium">{{ bug.title }}</p>
    <p class="m-0 mt-1 text-xs text-muted-foreground">{{ bug.id }}</p>
  </ng-template>
</cyr-kanban>
<cyr-dialog [header]="selected()?.title" width="28rem" [(visible)]="detailsOpen">
  @if (selected(); as bug) {
    <p class="m-0 text-sm text-muted-foreground">{{ bug.id }}, reported by {{ bug.reporter }}</p>
    <p class="m-0 mt-3 text-sm">{{ bug.description }}</p>
  }
</cyr-dialog>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrDialogComponent, CyrKanbanComponent, CyrKanbanItemDirective, type CyrKanbanColumn } from '@cyrvane/ui';

interface Bug {
  id: string;
  title: string;
  reporter: string;
  description: string;
}

@Component({
  selector: 'app-kanban-details-example',
  imports: [CyrDialogComponent, CyrKanbanComponent, CyrKanbanItemDirective],
  templateUrl: './kanban-details-example.html',
})
export class KanbanDetailsExample {
  readonly columns = signal<CyrKanbanColumn<Bug>[]>([
    {
      id: 'new',
      title: 'New',
      items: [
        { id: 'BUG-41', title: 'Totals round the wrong way', reporter: 'Ana', description: 'Invoices with three items show a total one cent above the sum.' },
        { id: 'BUG-42', title: 'Search ignores accents', reporter: 'Tomás', description: 'Searching for "cafe" does not find "Café de Olla".' },
      ],
    },
    {
      id: 'fixing',
      title: 'Fixing',
      items: [{ id: 'BUG-38', title: 'Logout on refresh', reporter: 'Lucía', description: 'Reloading the settings page signs the user out.' }],
    },
  ]);
  readonly selected = signal<Bug | null>(null);
  readonly detailsOpen = signal(false);
  readonly label = (bug: Bug) => bug.title;
  readonly key = (bug: Bug) => bug.id;

  /** A click or Enter on a card opens its details. */
  open(bug: Bug): void {
    this.selected.set(bug);
    this.detailsOpen.set(true);
  }
}
`,
      keyboard: [],
    },
    {
      id: 'limits',
      titleKey: 'components.kanban.examples.limits.title',
      descriptionKey: 'components.kanban.examples.limits.description',
      usageHtml: `<cyr-kanban ariaLabel="Support queue" collapsible [(columns)]="columns" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrKanbanComponent, type CyrKanbanColumn } from '@cyrvane/ui';

@Component({
  selector: 'app-kanban-limits-example',
  imports: [CyrKanbanComponent],
  templateUrl: './kanban-limits-example.html',
})
export class KanbanLimitsExample {
  readonly columns = signal<CyrKanbanColumn<string>[]>([
    { id: 'new', title: 'New', items: ['Refund request', 'Password reset'] },
    { id: 'open', title: 'Open', limit: 2, items: ['Login fails on mobile', 'Invoice is missing', 'Export is slow'] },
    { id: 'waiting', title: 'Waiting', items: ['Plan upgrade'] },
    { id: 'closed', title: 'Closed', collapsed: true, items: ['Wrong address', 'Duplicate charge'] },
  ]);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.kanban.accessibility.screenReader',
    keyboard: [
      { key: 'Space', descriptionKey: 'components.kanban.accessibility.space' },
      { key: 'Enter', descriptionKey: 'components.kanban.accessibility.enter' },
      { key: 'ArrowUp', descriptionKey: 'components.kanban.accessibility.arrowup' },
      { key: 'ArrowDown', descriptionKey: 'components.kanban.accessibility.arrowdown' },
      { key: 'ArrowLeft', descriptionKey: 'components.kanban.accessibility.arrowleft' },
      { key: 'ArrowRight', descriptionKey: 'components.kanban.accessibility.arrowright' },
      { key: 'Home', descriptionKey: 'components.kanban.accessibility.home' },
      { key: 'End', descriptionKey: 'components.kanban.accessibility.end' },
      { key: 'Escape', descriptionKey: 'components.kanban.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
