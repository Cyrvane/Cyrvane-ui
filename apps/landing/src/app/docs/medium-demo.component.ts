// Live examples of the layout pages. The code of each class is the one shown in the docs.
import { Component, Injector, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import {
  CyrButtonComponent,
  CyrDialogComponent,
  CyrHotkeyDirective,
  cyrHotkeyLabel,
  CyrImageComponent,
  CyrInputTextComponent,
  CyrKanbanBoardEndDirective,
  type CyrKanbanColumn,
  CyrKanbanColumnActionsDirective,
  CyrKanbanColumnFooterDirective,
  CyrKanbanComponent,
  CyrKanbanItemDirective,
  CyrKbdComponent,
  CyrMegaMenuComponent,
  CyrMegaMenuPanelDirective,
  CyrMenuComponent,
  type CyrMenuItem,
  type CyrNotification,
  CyrNotificationCenterComponent,
  CyrSliderComponent,
  CyrSortableListComponent,
  type CyrSortableMoveEvent,
  CyrTableOfContentsComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrVideoComponent,
  type CyrVideoTrack,
} from '@cyrvane/ui';

@Component({
  selector: 'app-hotkeys-basic-demo',
  imports: [CyrHotkeyDirective, CyrButtonComponent, CyrKbdComponent],
  template: `
    <div class="flex flex-wrap items-center gap-3">
      <cyr-button label="New note" outlined cyrHotkey="alt+n" hotkeyDescription="Create a note" (hotkey)="notes.set(notes() + 1)" (click)="notes.set(notes() + 1)" />
      <cyr-kbd [keys]="keys" />
      <span class="text-sm text-muted-foreground" role="status">Notes: {{ notes() }}</span>
    </div>
  `,
})
export class HotkeysBasicDemo {
  readonly keys = cyrHotkeyLabel('alt+n');
  readonly notes = signal(0);
}

@Component({
  selector: 'app-hotkeys-toggle-demo',
  imports: [CyrHotkeyDirective, CyrButtonComponent, CyrKbdComponent],
  template: `
    <label class="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" [checked]="paused()" (change)="paused.set(!paused())" /> Pause the shortcut</label>
    <div class="flex flex-wrap items-center gap-3">
      <cyr-button label="Next" outlined cyrHotkey="alt+arrowright" [hotkeyDisabled]="paused()" (hotkey)="page.set(page() + 1)" (click)="page.set(page() + 1)" />
      <cyr-kbd [keys]="keys" />
      <span class="text-sm text-muted-foreground" role="status">Page {{ page() }}</span>
    </div>
  `,
})
export class HotkeysToggleDemo {
  readonly keys = cyrHotkeyLabel('alt+right');
  readonly paused = signal(false);
  readonly page = signal(1);
}

@Component({
  selector: 'app-hotkeys-demo',
  imports: [HotkeysBasicDemo, HotkeysToggleDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('toggle') {
        <app-hotkeys-toggle-demo />
      }
      @default {
        <app-hotkeys-basic-demo />
      }
    }
  `,
})
export class HotkeysDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-table-of-contents-basic-demo',
  imports: [CyrTableOfContentsComponent],
  template: `
    <div class="grid gap-6 md:grid-cols-[1fr_12rem]">
      <div #article class="text-sm text-muted-foreground">
        <h2 class="mt-0 text-lg font-semibold text-foreground">Getting started</h2>
        <p class="h-40">Create an account and pick a plan that fits your team.</p>
        <h3 class="text-base font-semibold text-foreground">Invite people</h3>
        <p class="h-40">Send invites by email; they join with the role you choose.</p>
        <h2 class="text-lg font-semibold text-foreground">Billing</h2>
        <p class="h-40">Invoices arrive on the first day of each month.</p>
        <h2 class="text-lg font-semibold text-foreground">Security</h2>
        <p class="h-40">Turn on two-step sign in for every member.</p>
      </div>
      <cyr-table-of-contents class="md:sticky md:top-20 md:self-start" [container]="article" />
    </div>
  `,
})
export class TableOfContentsBasicDemo {}

@Component({
  selector: 'app-table-of-contents-demo',
  imports: [TableOfContentsBasicDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {

      @default {
        <app-table-of-contents-basic-demo />
      }
    }
  `,
})
export class TableOfContentsDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-tab-nav-basic-demo',
  imports: [CyrTabNavComponent, CyrTabNavLinkDirective],
  template: `
    <cyr-tab-nav ariaLabel="Project sections">
      @for (tab of tabs; track tab) {
        <a cyrTabNavLink [href]="'#' + tab" [active]="current() === tab" (click)="$event.preventDefault(); current.set(tab)">{{ tab }}</a>
      }
    </cyr-tab-nav>
    <p class="m-0 mt-3 text-sm text-muted-foreground">Showing {{ current() }}.</p>
  `,
})
export class TabNavBasicDemo {
  readonly tabs = ['Overview', 'Activity', 'Settings'];
  readonly current = signal('Overview');
}

@Component({
  selector: 'app-tab-nav-pills-demo',
  imports: [CyrTabNavComponent, CyrTabNavLinkDirective],
  template: `
    <cyr-tab-nav ariaLabel="Report period" variant="pills">
      @for (tab of tabs; track tab) {
        <a cyrTabNavLink [href]="'#' + tab" [active]="current() === tab" [disabled]="tab === 'Year'" (click)="$event.preventDefault(); current.set(tab)">{{ tab }}</a>
      }
    </cyr-tab-nav>
  `,
})
export class TabNavPillsDemo {
  readonly tabs = ['Day', 'Week', 'Month', 'Year'];
  readonly current = signal('Week');
}

@Component({
  selector: 'app-tab-nav-demo',
  imports: [TabNavBasicDemo, TabNavPillsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('pills') {
        <app-tab-nav-pills-demo />
      }
      @default {
        <app-tab-nav-basic-demo />
      }
    }
  `,
})
export class TabNavDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-sortable-list-basic-demo',
  imports: [CyrSortableListComponent],
  template: `
    <cyr-sortable-list class="max-w-xs" ariaLabel="Morning routine" [(items)]="steps" />
    <p class="m-0 mt-3 text-sm text-muted-foreground">Order: {{ steps().join(', ') }}</p>
  `,
})
export class SortableListBasicDemo {
  readonly steps = signal(['Stretch', 'Shower', 'Breakfast', 'Read the news', 'Walk the dog']);
}

@Component({
  selector: 'app-sortable-list-template-demo',
  imports: [CyrSortableListComponent],
  template: `
    <cyr-sortable-list class="max-w-sm" ariaLabel="Sprint backlog" [(items)]="tasks" [itemLabel]="label" (moved)="last.set($event.item.title + ' moved to ' + ($event.to + 1))">
      <ng-template #item let-task>
        <div class="flex items-center gap-3">
          <span cyrSortableHandle class="cursor-grab text-muted-foreground" aria-hidden="true">⋮⋮</span>
          <span class="flex-1 text-sm">{{ task.title }}</span>
          <span class="rounded bg-muted px-1.5 text-xs">{{ task.points }} pts</span>
        </div>
      </ng-template>
    </cyr-sortable-list>
    <p class="m-0 mt-3 text-sm text-muted-foreground">{{ last() }}</p>
  `,
})
export class SortableListTemplateDemo {
  readonly tasks = signal([
    { title: 'Login page', points: 3 },
    { title: 'Export to CSV', points: 5 },
    { title: 'Fix date filter', points: 2 },
  ]);
  readonly last = signal('');
  readonly label = (task: { title: string }) => task.title;
}

@Component({
  selector: 'app-sortable-list-demo',
  imports: [SortableListBasicDemo, SortableListTemplateDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('template') {
        <app-sortable-list-template-demo />
      }
      @default {
        <app-sortable-list-basic-demo />
      }
    }
  `,
})
export class SortableListDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-kanban-basic-demo',
  imports: [CyrKanbanComponent],
  template: `
    <cyr-kanban ariaLabel="Chores" [(columns)]="columns" />
  `,
})
export class KanbanBasicDemo {
  readonly columns = signal<CyrKanbanColumn<string>[]>([
    { id: 'todo', title: 'To do', items: ['Water the plants', 'Pay the rent', 'Book the dentist'] },
    { id: 'doing', title: 'Doing', items: ['Clean the kitchen'] },
    { id: 'done', title: 'Done', items: ['Buy groceries'] },
  ]);
}

interface Task {
  id: number;
  title: string;
  tag: string;
  owner: string;
}

@Component({
  selector: 'app-kanban-cards-demo',
  imports: [CyrButtonComponent, CyrInputTextComponent, CyrKanbanColumnFooterDirective, CyrKanbanComponent, CyrKanbanItemDirective],
  template: `
    <cyr-kanban ariaLabel="Sprint board" [(columns)]="columns" [itemLabel]="label" [trackBy]="key">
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
    </cyr-kanban>
  `,
})
export class KanbanCardsDemo {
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

@Component({
  selector: 'app-kanban-columns-demo',
  imports: [CyrButtonComponent, CyrInputTextComponent, CyrKanbanBoardEndDirective, CyrKanbanColumnActionsDirective, CyrKanbanComponent, CyrMenuComponent],
  template: `
    <cyr-kanban ariaLabel="Project board" [(columns)]="columns">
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
    <cyr-menu #menu popup ariaLabel="Column actions" [items]="menuItems()" />
  `,
})
export class KanbanColumnsDemo {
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

interface Bug {
  id: string;
  title: string;
  reporter: string;
  description: string;
}

@Component({
  selector: 'app-kanban-details-demo',
  imports: [CyrDialogComponent, CyrKanbanComponent, CyrKanbanItemDirective],
  template: `
    <cyr-kanban ariaLabel="Bugs" [(columns)]="columns" [itemLabel]="label" [trackBy]="key" (itemOpen)="open($event.item)">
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
    </cyr-dialog>
  `,
})
export class KanbanDetailsDemo {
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

@Component({
  selector: 'app-kanban-limits-demo',
  imports: [CyrKanbanComponent],
  template: `
    <cyr-kanban ariaLabel="Support queue" collapsible [(columns)]="columns" />
  `,
})
export class KanbanLimitsDemo {
  readonly columns = signal<CyrKanbanColumn<string>[]>([
    { id: 'new', title: 'New', items: ['Refund request', 'Password reset'] },
    { id: 'open', title: 'Open', limit: 2, items: ['Login fails on mobile', 'Invoice is missing', 'Export is slow'] },
    { id: 'waiting', title: 'Waiting', items: ['Plan upgrade'] },
    { id: 'closed', title: 'Closed', collapsed: true, items: ['Wrong address', 'Duplicate charge'] },
  ]);
}

@Component({
  selector: 'app-kanban-demo',
  imports: [KanbanBasicDemo, KanbanCardsDemo, KanbanColumnsDemo, KanbanDetailsDemo, KanbanLimitsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('cards') {
        <app-kanban-cards-demo />
      }
      @case ('columns') {
        <app-kanban-columns-demo />
      }
      @case ('details') {
        <app-kanban-details-demo />
      }
      @case ('limits') {
        <app-kanban-limits-demo />
      }
      @default {
        <app-kanban-basic-demo />
      }
    }
  `,
})
export class KanbanDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-image-basic-demo',
  imports: [CyrImageComponent],
  template: `
    <cyr-image src="/images/lagoon.png" alt="Lagoon between green hills" width="320px" height="200px" preview />
  `,
})
export class ImageBasicDemo {}

@Component({
  selector: 'app-image-gallery-demo',
  imports: [CyrImageComponent],
  template: `
    <div class="grid max-w-lg grid-cols-3 gap-3">
      <cyr-image src="/images/meadow.png" alt="Meadow with flowers" height="120px" preview />
      <cyr-image src="/images/ember.png" alt="Orange sky at dusk" height="120px" preview />
      <cyr-image src="/images/not-found.png" alt="Missing photo" height="120px" />
    </div>
  `,
})
export class ImageGalleryDemo {}

@Component({
  selector: 'app-image-360-demo',
  imports: [CyrImageComponent],
  template: `
    <div class="w-full max-w-xl">
      <cyr-image projection="equirectangular" src="/images/horizon-360.jpg" alt="360° view of a horizon at dusk" class="w-full" preview />
    </div>
  `,
})
export class Image360Demo {}

@Component({
  selector: 'app-image-demo',
  imports: [ImageBasicDemo, ImageGalleryDemo, Image360Demo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('gallery') {
        <app-image-gallery-demo />
      }
      @case ('360') {
        <app-image-360-demo />
      }
      @default {
        <app-image-basic-demo />
      }
    }
  `,
})
export class ImageDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-video-basic-demo',
  imports: [CyrVideoComponent],
  template: `
    <div class="w-full max-w-xl">
      <cyr-video src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills" />
    </div>
  `,
})
export class VideoBasicDemo {}

@Component({
  selector: 'app-video-bias-lighting-demo',
  imports: [CyrVideoComponent, CyrSliderComponent],
  template: `
    <div class="flex w-full max-w-xl flex-col gap-4">
      <div class="p-6">
        <cyr-video biasLighting [biasLightingOpacity]="glowOpacity()" [biasLightingBlur]="glowBlur()" src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with bias lighting" />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <cyr-slider [(value)]="glowOpacity" label="Glow strength" [min]="0" [max]="1" [step]="0.05" />
        <cyr-slider [(value)]="glowBlur" label="Glow spread" [min]="16" [max]="128" [step]="8" />
      </div>
    </div>
  `,
})
export class VideoBiasLightingDemo {
  readonly glowOpacity = signal(0.7);
  readonly glowBlur = signal(64);
}

@Component({
  selector: 'app-video-theater-demo',
  imports: [CyrVideoComponent],
  template: `
    <div class="w-full transition-[max-width] duration-300 motion-reduce:transition-none" [class.max-w-xl]="!theater()">
      <cyr-video theaterButton [(theater)]="theater" src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with theater mode" />
    </div>
  `,
})
export class VideoTheaterDemo {
  readonly theater = signal(false);
}

@Component({
  selector: 'app-video-360-demo',
  imports: [CyrVideoComponent],
  template: `
    <div class="w-full max-w-xl">
      <cyr-video projection="equirectangular" src="/videos/horizon-360.webm" poster="/videos/horizon-360-poster.jpg" label="360° view of a horizon at dusk" />
    </div>
  `,
})
export class Video360Demo {}

@Component({
  selector: 'app-video-captions-demo',
  imports: [CyrVideoComponent],
  template: `
    <div class="w-full max-w-xl">
      <cyr-video src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with captions" [tracks]="tracks" />
    </div>
  `,
})
export class VideoCaptionsDemo {
  readonly tracks: CyrVideoTrack[] = [
    { src: '/videos/dusk.en.vtt', srclang: 'en', label: 'English', kind: 'captions', default: true },
    { src: '/videos/dusk.es.vtt', srclang: 'es', label: 'Español', kind: 'captions' },
  ];
}

@Component({
  selector: 'app-video-state-demo',
  imports: [CyrVideoComponent, CyrButtonComponent],
  template: `
    <div class="flex w-full max-w-xl flex-col gap-3">
      <cyr-video src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, controlled from outside" [(playing)]="videoPlaying" (timeUpdate)="videoTime.set($event)" />
      <div class="flex items-center gap-3">
        <cyr-button [label]="videoPlaying() ? 'Pause' : 'Play'" outlined (click)="videoPlaying.set(!videoPlaying())" />
        <span class="text-sm text-muted-foreground">Position: {{ videoTime().toFixed(1) }} s</span>
      </div>
    </div>
  `,
})
export class VideoStateDemo {
  readonly videoPlaying = signal(false);
  readonly videoTime = signal(0);
}

@Component({
  selector: 'app-video-native-demo',
  imports: [CyrVideoComponent],
  template: `
    <div class="w-full max-w-xl">
      <cyr-video native src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with the browser controls" />
    </div>
  `,
})
export class VideoNativeDemo {}

@Component({
  selector: 'app-video-demo',
  imports: [VideoBasicDemo, VideoBiasLightingDemo, VideoTheaterDemo, Video360Demo, VideoCaptionsDemo, VideoStateDemo, VideoNativeDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('bias-lighting') {
        <app-video-bias-lighting-demo />
      }
      @case ('theater') {
        <app-video-theater-demo />
      }
      @case ('360') {
        <app-video-360-demo />
      }
      @case ('captions') {
        <app-video-captions-demo />
      }
      @case ('state') {
        <app-video-state-demo />
      }
      @case ('native') {
        <app-video-native-demo />
      }
      @default {
        <app-video-basic-demo />
      }
    }
  `,
})
export class VideoDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-notification-center-basic-demo',
  imports: [CyrNotificationCenterComponent],
  template: `
    <div class="flex items-center gap-3">
      <cyr-notification-center [(notifications)]="notifications" (itemClick)="opened.set($event.title)" />
      <span class="text-sm text-muted-foreground" role="status">{{ opened() ? 'Opened: ' + opened() : '' }}</span>
    </div>
  `,
})
export class NotificationCenterBasicDemo {
  readonly notifications = signal<CyrNotification[]>([
    { id: '1', title: 'Ana commented on Roadmap', body: 'Can we move the beta to May?', date: Date.now() - 5 * 60_000, icon: 'pencil', severity: 'info' },
    { id: '2', title: 'Deploy finished', body: 'Version 2.8.0 is live.', date: Date.now() - 2 * 3_600_000, icon: 'check', severity: 'success' },
    { id: '3', title: 'Storage almost full', body: '92% of 50 GB used.', date: Date.now() - 26 * 3_600_000, icon: 'warning', severity: 'warn', read: true },
  ]);
  readonly opened = signal('');
}

@Component({
  selector: 'app-notification-center-demo',
  imports: [NotificationCenterBasicDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {

      @default {
        <app-notification-center-basic-demo />
      }
    }
  `,
})
export class NotificationCenterDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-mega-menu-custom-demo',
  imports: [CyrMegaMenuComponent, CyrMegaMenuPanelDirective, CyrButtonComponent],
  host: { class: 'flex w-full justify-center pb-80' },
  template: `
    <cyr-mega-menu ariaLabel="Store" [items]="items" class="w-full max-w-2xl">
      <ng-template cyrMegaMenuPanel="shop" let-close="close">
        <div class="grid gap-4 sm:grid-cols-[14rem_1fr]">
          <a href="#new" class="flex flex-col justify-end rounded-md bg-primary p-4 text-primary-foreground no-underline">
            <span class="text-xs uppercase opacity-80">New</span>
            <span class="text-lg font-semibold">Trail runner 3</span>
            <span class="text-sm opacity-90">Lighter, with a wider sole.</span>
          </a>
          <div class="flex flex-col gap-3">
            <label class="text-sm font-medium" for="mega-search">Search the store</label>
            <input id="mega-search" class="h-9 rounded-md border border-border bg-background px-3 text-sm" placeholder="Shoes, bags..." />
            <ul class="m-0 grid list-none grid-cols-2 gap-1 p-0 text-sm">
              @for (link of links; track link) {
                <li><a [href]="'#' + link" class="block rounded-md px-2 py-1.5 hover:bg-accent">{{ link }}</a></li>
              }
            </ul>
            <cyr-button label="See all offers" size="sm" outlined (click)="close()" />
          </div>
        </div>
      </ng-template>
    </cyr-mega-menu>
  `,
})
export class MegaMenuCustomDemo {
  readonly items: CyrMenuItem[] = [
    { id: 'shop', label: 'Shop' },
    { label: 'Help', items: [{ label: 'Support', items: [{ label: 'Shipping', url: '#shipping' }, { label: 'Returns', url: '#returns' }] }] },
    { label: 'Stores', url: '#stores' },
  ];
  readonly links = ['Running', 'Hiking', 'Bags', 'Socks'];
}
