import { Component, computed, signal } from '@angular/core';
import {
  LucideBell,
  LucideBookOpen,
  LucideDynamicIcon,
  LucideFileText,
  LucideHouse,
  LucideLayers,
  LucideSearch,
  LucideUsers,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrMenuComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarGroupComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarNavIconDirective,
  CyrSidebarTriggerComponent,
  type CyrSidebarNavIconContext,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

/** The icon of each item of the menu, by id. */
const ICONS: Record<string, LucideIcon> = {
  feed: LucideHouse,
  spaces: LucideLayers,
  docs: LucideFileText,
  people: LucideUsers,
  guides: LucideBookOpen,
};

/** Application layout with a header across the whole width and a sidebar that collapses to icons below it. */
@Component({
  selector: 'app-app-shell-header-block',
  imports: [
    LucideBell,
    LucideDynamicIcon,
    LucideSearch,
    CyrAvatarComponent,
    CyrMenuComponent,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarGroupComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarNavIconDirective,
    CyrSidebarTriggerComponent,
  ],
  host: {
    class:
      'flex h-[44rem] flex-col overflow-hidden bg-background text-foreground',
  },
  template: `
    <header
      class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:gap-3 sm:px-4"
    >
      <cyr-sidebar-trigger [sidebar]="sidebar" />
      <span class="flex items-center gap-2 text-sm font-semibold">
        <span
          class="grid size-7 place-items-center rounded-md bg-primary text-xs text-primary-foreground"
          aria-hidden="true"
          >C</span
        >
        <span class="hidden sm:inline">Commons</span>
      </span>

      <label
        class="mx-auto hidden h-9 w-full max-w-sm items-center gap-2 rounded-md border border-input bg-background px-3 text-sm focus-within:outline-2 focus-within:outline-ring md:flex"
      >
        <svg lucideSearch size="16" class="shrink-0 text-muted-foreground" />
        <span class="sr-only">Search</span>
        <input
          type="search"
          class="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          placeholder="Search posts, spaces and people"
        />
      </label>

      <div class="ms-auto flex items-center gap-1 md:ms-0">
        <button
          type="button"
          class="relative grid size-9 place-items-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring md:hidden"
          aria-label="Search"
        >
          <svg lucideSearch size="18" />
        </button>
        <button
          type="button"
          class="relative grid size-9 place-items-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          [attr.aria-label]="
            unread() > 0 ? 'Notifications, ' + unread() + ' unread' : 'Notifications'
          "
          (click)="unread.set(0)"
        >
          <svg lucideBell size="18" />
          @if (unread() > 0) {
            <span
              class="absolute end-1.5 top-1.5 size-2 rounded-full bg-primary"
              aria-hidden="true"
            ></span>
          }
        </button>
        <button
          type="button"
          class="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-haspopup="menu"
          aria-label="AO, Ana Ortiz's account"
          (click)="account.toggle($event)"
        >
          <cyr-avatar initials="AO" size="sm" />
        </button>
        <cyr-menu #account popup ariaLabel="Account" [items]="accountItems" />
      </div>
    </header>

    <cyr-sidebar-layout class="min-h-0 flex-1">
      <cyr-sidebar #sidebar ariaLabel="Main">
        <cyr-sidebar-content>
          <cyr-sidebar-group label="Browse">
            <cyr-sidebar-nav [items]="browse" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
          <cyr-sidebar-group label="Learn">
            <cyr-sidebar-nav [items]="learn" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
        </cyr-sidebar-content>
      </cyr-sidebar>

      <div class="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <h2 class="text-xl font-semibold">{{ title() }}</h2>
        <p class="mt-1 text-sm text-muted-foreground">What people in your spaces shared today.</p>

        <ul class="mt-6 grid max-w-2xl gap-4" aria-label="Posts">
          @for (post of posts; track post.title) {
            <li class="rounded-lg border border-border bg-card p-4 text-card-foreground">
              <div class="flex items-center gap-3">
                <cyr-avatar [initials]="post.initials" size="sm" class="shrink-0" />
                <p class="min-w-0 text-sm">
                  <span class="font-medium">{{ post.author }}</span>
                  <span class="text-muted-foreground"> in {{ post.space }} · {{ post.time }}</span>
                </p>
              </div>
              <h3 class="mt-3 font-medium">{{ post.title }}</h3>
              <p class="mt-1 text-sm text-muted-foreground">{{ post.text }}</p>
            </li>
          }
        </ul>
      </div>
    </cyr-sidebar-layout>
  `,
})
export class AppShellHeaderBlock {
  readonly active = signal<string | undefined>('feed');
  readonly unread = signal(3);

  readonly browse: readonly MenuItem[] = [
    { id: 'feed', label: 'Feed' },
    { id: 'spaces', label: 'Spaces', badge: '5' },
    { id: 'docs', label: 'Documents' },
    { id: 'people', label: 'People' },
  ];
  readonly learn: readonly MenuItem[] = [{ id: 'guides', label: 'Guides' }];
  readonly accountItems: readonly MenuItem[] = [
    { label: 'Profile', icon: 'user' },
    { label: 'Settings', icon: 'settings' },
    { separator: true },
    { label: 'Sign out', icon: 'external-link' },
  ];

  readonly posts = [
    {
      initials: 'PN',
      author: 'Priya Nair',
      space: 'Design',
      time: '20 min',
      title: 'New icons for the settings pages',
      text: 'The set covers every page of the settings. Feedback is welcome before Friday.',
    },
    {
      initials: 'JB',
      author: 'Jonas Berg',
      space: 'Engineering',
      time: '1 h',
      title: 'Release 4.2 is out',
      text: 'Faster search, offline drafts and a long list of fixes. The notes are in Documents.',
    },
  ];

  readonly title = computed(
    () =>
      [...this.browse, ...this.learn].find((item) => item.id === this.active())?.label ?? 'Feed',
  );

  icon(item: MenuItem): LucideIcon {
    return ICONS[item.id ?? ''] ?? LucideHouse;
  }
}
