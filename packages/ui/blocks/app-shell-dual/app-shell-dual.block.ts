import { Component, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  LucideCalendar,
  LucideChartColumn,
  LucideDynamicIcon,
  LucideFolderKanban,
  LucideInbox,
  LucideSettings,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarGroupComponent,
  CyrSidebarHeaderComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarTriggerComponent,
  CyrTooltipDirective,
  type CyrSidebarNavIconContext,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

interface Section {
  id: string;
  label: string;
  icon: LucideIcon;
  pages: readonly MenuItem[];
}

const SECTIONS: readonly Section[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: LucideInbox,
    pages: [
      { id: 'inbox-all', label: 'All messages', badge: '12' },
      { id: 'inbox-mentions', label: 'Mentions', badge: '2' },
      { id: 'inbox-archive', label: 'Archive' },
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    icon: LucideFolderKanban,
    pages: [
      { id: 'projects-active', label: 'Active' },
      { id: 'projects-planned', label: 'Planned' },
      { id: 'projects-done', label: 'Completed' },
    ],
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: LucideCalendar,
    pages: [
      { id: 'calendar-week', label: 'This week' },
      { id: 'calendar-month', label: 'This month' },
      { id: 'calendar-shared', label: 'Shared calendars' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: LucideChartColumn,
    pages: [
      { id: 'reports-sales', label: 'Sales' },
      { id: 'reports-team', label: 'Team' },
    ],
  },
];

const SETTINGS: Section = {
  id: 'settings',
  label: 'Settings',
  icon: LucideSettings,
  pages: [
    { id: 'settings-profile', label: 'Profile' },
    { id: 'settings-workspace', label: 'Workspace' },
    { id: 'settings-billing', label: 'Billing' },
  ],
};

/** Application layout with a rail of sections and a second panel with the pages of the section, which can hide. */
@Component({
  selector: 'app-app-shell-dual-block',
  imports: [
    NgTemplateOutlet,
    LucideDynamicIcon,
    CyrAvatarComponent,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarGroupComponent,
    CyrSidebarHeaderComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarTriggerComponent,
    CyrTooltipDirective,
  ],
  host: {
    class:
      'flex h-[44rem] flex-col overflow-hidden bg-background text-foreground',
  },
  template: `
    <div class="flex min-h-0 flex-1">
      <nav
        class="flex w-14 shrink-0 flex-col items-center gap-1 border-e border-sidebar-border bg-sidebar py-3 text-sidebar-foreground"
        aria-label="Sections"
      >
        <span
          class="mb-2 grid size-8 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          aria-hidden="true"
          >N</span
        >
        @for (section of sections; track section.id) {
          <ng-container *ngTemplateOutlet="sectionButton; context: { $implicit: section }" />
        }
        <span class="mt-auto"></span>
        <ng-container *ngTemplateOutlet="sectionButton; context: { $implicit: settings }" />
        <cyr-avatar initials="AO" size="sm" class="mt-2" ariaLabel="Ana Ortiz" />
      </nav>

      <ng-template #sectionButton let-section>
        <button
          type="button"
          class="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-sidebar-accent aria-pressed:text-sidebar-accent-foreground"
          [attr.aria-label]="section.label"
          [attr.aria-pressed]="section.id === current().id"
          [cyrTooltip]="section.label"
          tooltipPosition="right"
          (click)="open(section)"
        >
          <svg [lucideIcon]="section.icon" size="18" />
        </button>
      </ng-template>

      <cyr-sidebar-layout class="min-w-0 flex-1">
        <cyr-sidebar ariaLabel="Pages" collapsible="offcanvas" width="14rem">
          <cyr-sidebar-header>
            <p class="flex h-8 items-center px-2 text-sm font-semibold">
              {{ current().label }}
            </p>
          </cyr-sidebar-header>
          <cyr-sidebar-content>
            <cyr-sidebar-group>
              <cyr-sidebar-nav [items]="current().pages" [(activeId)]="page" />
            </cyr-sidebar-group>
          </cyr-sidebar-content>
        </cyr-sidebar>

        <div class="flex min-w-0 flex-1 flex-col">
          <header class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
            <cyr-sidebar-trigger ariaLabel="Toggle the pages of the section" />
            <span class="truncate text-sm font-medium"
              >{{ current().label }} · {{ pageTitle() }}</span
            >
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <h2 class="text-xl font-semibold">{{ pageTitle() }}</h2>
            <p class="mt-1 text-sm text-muted-foreground">
              The rail switches between sections; the panel next to it lists the pages of the one
              that is open.
            </p>
            <ul class="mt-6 grid gap-3" [attr.aria-label]="pageTitle()">
              @for (row of rows; track row.title) {
                <li class="flex items-start gap-3 rounded-lg border border-border p-4">
                  <cyr-avatar [initials]="row.initials" size="sm" class="shrink-0" />
                  <div class="min-w-0 flex-1">
                    <p class="flex items-center justify-between gap-2 text-sm font-medium">
                      <span class="truncate">{{ row.title }}</span>
                      <span class="shrink-0 text-xs font-normal text-muted-foreground">{{
                        row.time
                      }}</span>
                    </p>
                    <p class="mt-0.5 truncate text-sm text-muted-foreground">
                      {{ row.text }}
                    </p>
                  </div>
                </li>
              }
            </ul>
          </div>
        </div>
      </cyr-sidebar-layout>
    </div>
  `,
})
export class AppShellDualBlock {
  readonly sections = SECTIONS;
  readonly settings = SETTINGS;
  readonly current = signal<Section>(SECTIONS[0]);
  readonly page = signal<string | undefined>(SECTIONS[0].pages[0].id);

  readonly pageTitle = computed(
    () =>
      this.current().pages.find((item) => item.id === this.page())?.label ?? this.current().label,
  );

  readonly rows = [
    {
      initials: 'LM',
      title: 'Lucía Méndez',
      time: '9:24',
      text: 'The new pricing page is ready for review.',
    },
    {
      initials: 'TK',
      title: 'Tomás Klein',
      time: '8:10',
      text: 'Can we move the planning call to Thursday?',
    },
    {
      initials: 'PN',
      title: 'Priya Nair',
      time: 'Yesterday',
      text: 'I shared the research notes in the Projects folder.',
    },
  ];

  /** Opens a section on its first page. */
  open(section: Section): void {
    this.current.set(section);
    this.page.set(section.pages[0]?.id);
  }
}
