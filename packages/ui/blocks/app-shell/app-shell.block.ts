import { Component, computed, signal } from '@angular/core';
import {
  LucideActivity,
  LucideArrowUpRight,
  LucideChartColumn,
  LucideChevronsUpDown,
  LucideDynamicIcon,
  LucideFolderKanban,
  LucideHouse,
  LucideInbox,
  LucideLifeBuoy,
  LucideSearch,
  LucideSettings,
  LucideUsers,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBreadcrumbComponent,
  CyrMenuComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarFooterComponent,
  CyrSidebarGroupComponent,
  CyrSidebarHeaderComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarNavIconDirective,
  CyrSidebarTriggerComponent,
  type CyrBreadcrumbItem,
  type CyrSidebarNavIconContext,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

interface Workspace {
  id: string;
  name: string;
  plan: string;
}

const WORKSPACES: readonly Workspace[] = [
  { id: 'northwind', name: 'Northwind', plan: 'Business' },
  { id: 'tidewater', name: 'Tidewater', plan: 'Starter' },
];

/** The icon of each item of the menu, by id. */
const ICONS: Record<string, LucideIcon> = {
  overview: LucideHouse,
  inbox: LucideInbox,
  projects: LucideFolderKanban,
  reports: LucideChartColumn,
  team: LucideUsers,
  settings: LucideSettings,
  help: LucideLifeBuoy,
};

/** Application layout: a sidebar that collapses to icons, a workspace switcher, an account menu and a top bar. */
@Component({
  selector: 'app-app-shell-block',
  imports: [
    LucideActivity,
    LucideArrowUpRight,
    LucideChevronsUpDown,
    LucideDynamicIcon,
    LucideSearch,
    CyrAvatarComponent,
    CyrBreadcrumbComponent,
    CyrMenuComponent,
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
      'block h-[44rem] overflow-hidden bg-background text-foreground',
  },
  template: `
    <cyr-sidebar-layout class="h-full">
      <cyr-sidebar ariaLabel="Main">
        <cyr-sidebar-header>
          <button
            type="button"
            class="flex h-10 w-full items-center gap-2 overflow-hidden rounded-md text-start hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring"
            aria-haspopup="menu"
            (click)="workspaces.toggle($event)"
          >
            <span
              class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
              aria-hidden="true"
            >
              {{ workspace().name[0] }}
            </span>
            <span
              class="min-w-0 flex-1 transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
            >
              <span class="block truncate text-sm font-semibold">{{ workspace().name }}</span>
              <span class="block truncate text-xs text-muted-foreground">{{
                workspace().plan
              }}</span>
            </span>
            <svg
              lucideChevronsUpDown
              size="16"
              class="me-1 shrink-0 text-muted-foreground group-data-[collapsed]/sidebar:opacity-0"
            />
          </button>
          <cyr-menu #workspaces popup ariaLabel="Workspaces" [items]="workspaceItems()" />
        </cyr-sidebar-header>

        <cyr-sidebar-content>
          <cyr-sidebar-group label="Workspace">
            <cyr-sidebar-nav [items]="main" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
          <cyr-sidebar-group label="Company">
            <cyr-sidebar-nav [items]="company" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
        </cyr-sidebar-content>

        <cyr-sidebar-footer>
          <cyr-sidebar-nav [items]="support" [(activeId)]="active">
            <ng-template cyrSidebarNavIcon let-item
              ><svg [lucideIcon]="icon(item)" size="16"
            /></ng-template>
          </cyr-sidebar-nav>
          <button
            type="button"
            class="flex h-10 w-full items-center gap-2 overflow-hidden rounded-md text-start hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring"
            aria-haspopup="menu"
            (click)="account.toggle($event)"
          >
            <cyr-avatar initials="AO" size="sm" class="ms-1 shrink-0" />
            <span
              class="min-w-0 flex-1 transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
            >
              <span class="block truncate text-sm font-medium">Ana Ortiz</span>
              <span class="block truncate text-xs text-muted-foreground"
                >ana&#64;northwind.dev</span
              >
            </span>
            <svg
              lucideChevronsUpDown
              size="16"
              class="me-1 shrink-0 text-muted-foreground group-data-[collapsed]/sidebar:opacity-0"
            />
          </button>
          <cyr-menu #account popup ariaLabel="Account" [items]="accountItems" />
        </cyr-sidebar-footer>
      </cyr-sidebar>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
          <cyr-sidebar-trigger />
          <span class="mx-1 hidden h-4 w-px bg-border sm:block" aria-hidden="true"></span>
          <cyr-breadcrumb
            class="hidden min-w-0 sm:block"
            ariaLabel="You are here"
            [items]="trail()"
          />
          <span class="truncate text-sm font-medium sm:hidden">{{ title() }}</span>
          <button
            type="button"
            class="ms-auto inline-flex h-9 items-center gap-2 rounded-md border border-input px-3 text-sm text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          >
            <svg lucideSearch size="16" />
            <span class="hidden sm:inline">Search</span>
          </button>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <h2 class="text-xl font-semibold">{{ title() }}</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            Good morning, Ana. Here is what changed since yesterday.
          </p>

          <ul class="mt-6 grid gap-4 sm:grid-cols-3" aria-label="Summary">
            @for (stat of stats; track stat.label) {
              <li class="rounded-lg border border-border bg-card p-4 text-card-foreground">
                <p class="text-sm text-muted-foreground">{{ stat.label }}</p>
                <p class="mt-1 text-2xl font-semibold tabular-nums">{{ stat.value }}</p>
                <p class="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <svg lucideArrowUpRight size="14" class="text-primary" />{{ stat.change }}
                </p>
              </li>
            }
          </ul>

          <section
            class="mt-6 rounded-lg border border-border bg-card text-card-foreground"
            aria-labelledby="app-shell-activity"
          >
            <h3
              id="app-shell-activity"
              class="flex items-center gap-2 border-b border-border px-4 py-3 text-sm font-medium"
            >
              <svg lucideActivity size="16" class="text-muted-foreground" /> Recent activity
            </h3>
            <ul class="divide-y divide-border">
              @for (entry of activity; track entry.text) {
                <li class="flex items-center gap-3 px-4 py-3 text-sm">
                  <cyr-avatar [initials]="entry.initials" size="sm" class="shrink-0" />
                  <span class="min-w-0 flex-1 truncate">{{ entry.text }}</span>
                  <span class="shrink-0 text-xs text-muted-foreground">{{ entry.time }}</span>
                </li>
              }
            </ul>
          </section>
        </div>
      </div>
    </cyr-sidebar-layout>
  `,
})
export class AppShellBlock {
  readonly workspace = signal<Workspace>(WORKSPACES[0]);
  readonly active = signal<string | undefined>('overview');

  readonly main: readonly MenuItem[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'inbox', label: 'Inbox', badge: '8' },
    {
      id: 'projects',
      label: 'Projects',
      items: [
        { id: 'website', label: 'Website redesign' },
        { id: 'mobile', label: 'Mobile app' },
        { id: 'billing', label: 'Billing migration' },
      ],
    },
    { id: 'reports', label: 'Reports' },
  ];
  readonly company: readonly MenuItem[] = [
    { id: 'team', label: 'Team' },
    { id: 'settings', label: 'Settings' },
  ];
  readonly support: readonly MenuItem[] = [{ id: 'help', label: 'Help center' }];

  readonly workspaceItems = computed<readonly MenuItem[]>(() =>
    WORKSPACES.map((workspace) => ({
      id: workspace.id,
      label: workspace.name,
      icon: workspace.id === this.workspace().id ? 'check' : undefined,
      command: () => this.workspace.set(workspace),
    })),
  );
  readonly accountItems: readonly MenuItem[] = [
    { label: 'Profile', icon: 'user' },
    { label: 'Billing', icon: 'file' },
    { separator: true },
    { label: 'Sign out', icon: 'external-link' },
  ];

  readonly stats = [
    { label: 'Open tasks', value: '24', change: '6 more than last week' },
    { label: 'Hours tracked', value: '132', change: '12% over plan' },
    { label: 'Invoices paid', value: '$18,420', change: '4 this week' },
  ];
  readonly activity = [
    { initials: 'LM', text: 'Lucía Méndez moved Homepage hero to Review', time: '12 min' },
    { initials: 'TK', text: 'Tomás Klein commented on Billing migration', time: '1 h' },
    { initials: 'AO', text: 'You closed 3 tasks in Mobile app', time: '3 h' },
  ];

  /** The label of the active item, also inside a submenu. */
  readonly title = computed(() => {
    const all = [...this.main, ...this.company, ...this.support].flatMap((item) => [
      item,
      ...(item.items ?? []),
    ]);
    return all.find((item) => item.id === this.active())?.label ?? 'Overview';
  });
  readonly trail = computed<readonly CyrBreadcrumbItem[]>(() => [
    { label: this.workspace().name },
    { label: this.title() },
  ]);

  icon(item: MenuItem): LucideIcon {
    return ICONS[item.id ?? ''] ?? LucideHouse;
  }
}
