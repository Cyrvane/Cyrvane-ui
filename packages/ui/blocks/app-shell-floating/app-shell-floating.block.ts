import { Component, computed, signal } from '@angular/core';
import {
  LucideCalendar,
  LucideChartColumn,
  LucideCircleCheck,
  LucideClock,
  LucideDynamicIcon,
  LucideFileText,
  LucideFolderKanban,
  LucideHouse,
  LucideInbox,
  LucidePlus,
  LucideSearch,
  LucideSettings,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrCommandMenuComponent,
  CyrProgressBarComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarFooterComponent,
  CyrSidebarGroupComponent,
  CyrSidebarHeaderComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarNavIconDirective,
  CyrSidebarTriggerComponent,
  type CyrCommandMenuSelectEvent,
  type CyrSidebarNavIconContext,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

/** The icon of each item of the menu, by id. */
const ICONS: Record<string, LucideIcon> = {
  home: LucideHouse,
  inbox: LucideInbox,
  projects: LucideFolderKanban,
  calendar: LucideCalendar,
  docs: LucideFileText,
  insights: LucideChartColumn,
  settings: LucideSettings,
};

const PAGES: readonly MenuItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'inbox', label: 'Inbox', badge: '3' },
  { id: 'projects', label: 'Projects' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'docs', label: 'Documents' },
  { id: 'insights', label: 'Insights' },
];

/** Application layout with a floating sidebar and a command menu that opens with Ctrl+K or ⌘K. */
@Component({
  selector: 'app-app-shell-floating-block',
  imports: [
    LucideCircleCheck,
    LucideClock,
    LucideDynamicIcon,
    LucidePlus,
    LucideSearch,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrCommandMenuComponent,
    CyrProgressBarComponent,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarFooterComponent,
    CyrSidebarGroupComponent,
    CyrSidebarHeaderComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarNavIconDirective,
    CyrSidebarTriggerComponent,
  ],
  host: {
    class:
      'block h-[44rem] overflow-hidden bg-muted/40 text-foreground',
  },
  template: `
    <cyr-sidebar-layout class="h-full">
      <cyr-sidebar ariaLabel="Main" variant="floating">
        <cyr-sidebar-header>
          <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap">
            <span
              class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
              aria-hidden="true"
              >N</span
            >
            <span
              class="truncate text-sm font-semibold transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
              >Northwind</span
            >
          </div>
          <button
            type="button"
            class="flex h-8 w-full items-center gap-2 overflow-hidden whitespace-nowrap rounded-md border border-sidebar-border bg-background px-[calc(0.5rem-1px)] text-sm text-muted-foreground hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring"
            aria-keyshortcuts="Control+K Meta+K"
            (click)="searching.set(true)"
          >
            <svg lucideSearch size="16" class="shrink-0" />
            <span
              class="flex-1 text-start transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
              >Search</span
            >
            <kbd
              aria-hidden="true"
              class="rounded border border-border px-1 font-sans text-xs group-data-[collapsed]/sidebar:opacity-0"
              >Ctrl K</kbd
            >
          </button>
        </cyr-sidebar-header>

        <cyr-sidebar-content>
          <cyr-sidebar-group label="Pages">
            <cyr-sidebar-nav [items]="pages" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
        </cyr-sidebar-content>

        <cyr-sidebar-footer>
          <cyr-sidebar-nav [items]="footer" [(activeId)]="active">
            <ng-template cyrSidebarNavIcon let-item
              ><svg [lucideIcon]="icon(item)" size="16"
            /></ng-template>
          </cyr-sidebar-nav>
          <div class="flex items-center gap-2 overflow-hidden whitespace-nowrap px-1 py-1">
            <cyr-avatar initials="AO" size="sm" class="shrink-0" />
            <span
              class="min-w-0 transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
            >
              <span class="block truncate text-sm font-medium">Ana Ortiz</span>
              <span class="block truncate text-xs text-muted-foreground">Product lead</span>
            </span>
          </div>
        </cyr-sidebar-footer>
      </cyr-sidebar>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-14 shrink-0 items-center gap-2 px-3 sm:px-4">
          <cyr-sidebar-trigger />
          <span class="truncate text-sm font-medium">{{ title() }}</span>
          <cyr-button class="ms-auto" size="sm"><svg lucidePlus size="16" /> New task</cyr-button>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-4 sm:px-4">
          <div class="rounded-xl border border-border bg-background p-4 sm:p-6">
            <h2 class="text-xl font-semibold">{{ title() }}</h2>
            <p class="mt-1 text-sm text-muted-foreground">
              Press Ctrl+K or ⌘K anywhere to jump to a page or run an action.
            </p>

            <ul class="mt-6 grid gap-3" aria-label="Projects in progress">
              @for (project of projects; track project.name) {
                <li class="rounded-lg border border-border p-4">
                  <div class="flex items-center justify-between gap-3">
                    <p class="truncate text-sm font-medium">{{ project.name }}</p>
                    <span class="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                      <svg lucideClock size="14" />{{ project.due }}
                    </span>
                  </div>
                  <cyr-progress-bar
                    class="mt-3"
                    size="sm"
                    [showValue]="false"
                    [value]="project.progress"
                    [ariaLabel]="project.name + ' progress'"
                  />
                  <p class="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <svg lucideCircleCheck size="14" />{{ project.done }} of
                    {{ project.tasks }} tasks done
                  </p>
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
    </cyr-sidebar-layout>

    <cyr-command-menu
      ariaLabel="Search"
      placeholder="Search pages and actions"
      [items]="commands"
      [(visible)]="searching"
      (select)="run($event)"
    />
  `,
})
export class AppShellFloatingBlock {
  readonly active = signal<string | undefined>('home');
  readonly searching = signal(false);

  readonly pages = PAGES;
  readonly footer: readonly MenuItem[] = [{ id: 'settings', label: 'Settings' }];
  readonly commands: readonly MenuItem[] = [
    { label: 'Pages', items: [...PAGES, ...this.footer].map(({ id, label }) => ({ id, label })) },
    {
      label: 'Actions',
      items: [
        { id: 'new-task', label: 'Create a task' },
        { id: 'new-project', label: 'Create a project' },
        { id: 'invite', label: 'Invite a teammate' },
      ],
    },
  ];

  readonly projects = [
    { name: 'Website redesign', due: 'Due Friday', progress: 72, done: 18, tasks: 25 },
    { name: 'Mobile app', due: 'Due in 2 weeks', progress: 40, done: 12, tasks: 30 },
    { name: 'Billing migration', due: 'Due next month', progress: 15, done: 3, tasks: 20 },
  ];

  readonly title = computed(
    () =>
      [...this.pages, ...this.footer].find((item) => item.id === this.active())?.label ?? 'Home',
  );

  icon(item: MenuItem): LucideIcon {
    return ICONS[item.id ?? ''] ?? LucideHouse;
  }

  /** A page of the menu opens it; an action would open its own form. */
  run(event: CyrCommandMenuSelectEvent): void {
    const id = event.item.id;
    if (id && ICONS[id]) {
      this.active.set(id);
    }
  }
}
