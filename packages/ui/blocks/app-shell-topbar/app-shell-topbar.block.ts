import { Component, computed, signal } from '@angular/core';
import { LucideBell, LucideMenu, LucidePlus } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrMenuComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  type CyrMenuItemClickEvent,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrMenuItemClickEvent['item'];

interface Section {
  id: string;
  label: string;
  count?: number;
}

const SECTIONS: readonly Section[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'deployments', label: 'Deployments', count: 4 },
  { id: 'logs', label: 'Logs' },
  { id: 'domains', label: 'Domains' },
  { id: 'settings', label: 'Settings' },
];

/** Application layout without a sidebar: the sections are tabs in the top bar, and a menu on narrow screens. */
@Component({
  selector: 'app-app-shell-topbar-block',
  imports: [
    LucideBell,
    LucideMenu,
    LucidePlus,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrMenuComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
  ],
  host: {
    class:
      'flex h-[44rem] flex-col overflow-hidden bg-background text-foreground',
  },
  template: `
    <header class="shrink-0 border-b border-border">
      <div class="flex h-14 items-center gap-2 px-3 sm:px-4">
        <button
          type="button"
          class="grid size-9 place-items-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring md:hidden"
          aria-haspopup="menu"
          aria-label="Sections"
          (click)="sections.toggle($event)"
        >
          <svg lucideMenu size="18" />
        </button>
        <cyr-menu #sections popup ariaLabel="Sections" [items]="sectionItems()" />

        <span class="flex items-center gap-2 text-sm font-semibold">
          <span
            class="grid size-7 place-items-center rounded-md bg-primary text-xs text-primary-foreground"
            aria-hidden="true"
            >H</span
          >
          Harbor
        </span>
        <span class="text-muted-foreground" aria-hidden="true">/</span>
        <span class="truncate text-sm">storefront-api</span>

        <div class="ms-auto flex items-center gap-1">
          <button
            type="button"
            class="grid size-9 place-items-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            aria-label="Notifications"
          >
            <svg lucideBell size="18" />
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
      </div>

      <cyr-tab-nav class="hidden px-2 md:block" ariaLabel="Sections">
        @for (section of list; track section.id) {
          <a
            cyrTabNavLink
            [href]="'#' + section.id"
            [active]="section.id === active()"
            (click)="go(section, $event)"
          >
            {{ section.label }}
            @if (section.count) {
              <span
                class="ms-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground"
                >{{ section.count }}</span
              >
            }
          </a>
        }
      </cyr-tab-nav>
    </header>

    <div class="min-h-0 flex-1 overflow-y-auto">
      <div class="mx-auto max-w-5xl p-4 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-semibold">{{ title() }}</h2>
            <p class="mt-1 text-sm text-muted-foreground">
              Production · last deploy 14 minutes ago
            </p>
          </div>
          <cyr-button size="sm"><svg lucidePlus size="16" /> New deployment</cyr-button>
        </div>

        <div class="mt-6 overflow-x-auto rounded-lg border border-border">
          <table class="w-full text-sm">
            <caption class="sr-only">
              Recent deployments
            </caption>
            <thead class="text-xs text-muted-foreground">
              <tr class="border-b border-border">
                <th scope="col" class="px-4 py-2 text-start font-medium">Commit</th>
                <th scope="col" class="px-4 py-2 text-start font-medium">Branch</th>
                <th scope="col" class="px-4 py-2 text-start font-medium">State</th>
                <th scope="col" class="px-4 py-2 text-end font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              @for (deploy of deploys; track deploy.commit) {
                <tr class="border-b border-border last:border-0">
                  <td class="px-4 py-3">
                    <span class="font-mono text-xs">{{ deploy.commit }}</span>
                    <span class="ms-2">{{ deploy.message }}</span>
                  </td>
                  <td class="px-4 py-3 text-muted-foreground">{{ deploy.branch }}</td>
                  <td class="px-4 py-3">
                    <span class="inline-flex items-center gap-1.5">
                      <span
                        class="size-2 rounded-full"
                        [class]="deploy.ready ? 'bg-primary' : 'bg-muted-foreground'"
                        aria-hidden="true"
                      ></span>
                      {{ deploy.ready ? 'Ready' : 'Building' }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-end text-muted-foreground">{{ deploy.time }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AppShellTopbarBlock {
  readonly list = SECTIONS;
  readonly active = signal('overview');

  /** The same sections, as a menu for narrow screens, with the open one checked. */
  readonly sectionItems = computed<readonly MenuItem[]>(() =>
    SECTIONS.map((section) => ({
      id: section.id,
      label: section.label,
      icon: section.id === this.active() ? 'check' : undefined,
      command: () => this.active.set(section.id),
    })),
  );
  readonly accountItems: readonly MenuItem[] = [
    { label: 'Profile', icon: 'user' },
    { label: 'Settings', icon: 'settings' },
    { separator: true },
    { label: 'Sign out', icon: 'external-link' },
  ];

  readonly deploys = [
    {
      commit: 'a91f3c2',
      message: 'Cache product pages',
      branch: 'main',
      ready: false,
      time: 'Now',
    },
    {
      commit: '7be0d41',
      message: 'Fix the checkout total',
      branch: 'main',
      ready: true,
      time: '14 min',
    },
    {
      commit: 'c2d8e90',
      message: 'Add the gift card endpoint',
      branch: 'gift-cards',
      ready: true,
      time: '2 h',
    },
  ];

  readonly title = computed(
    () => SECTIONS.find((section) => section.id === this.active())?.label ?? 'Overview',
  );

  /** The tabs are links to the sections; in this preview they switch the section in place. */
  go(section: Section, event: Event): void {
    event.preventDefault();
    this.active.set(section.id);
  }
}
