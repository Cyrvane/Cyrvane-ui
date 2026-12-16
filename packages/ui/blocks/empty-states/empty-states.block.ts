import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import {
  LucideChartColumn,
  LucideCircleCheck,
  LucideCloudOff,
  LucideFileUp,
  LucideFolder,
  LucideFolderPlus,
  LucideHouse,
  LucideLayoutTemplate,
  LucideListFilter,
  LucideLock,
  LucidePlus,
  LucideRotateCw,
  LucideSearchX,
  LucideWifiOff,
} from '@lucide/angular';
import { CyrAvatarComponent, CyrButtonComponent, CyrChipComponent, CyrInputTextComponent, CyrSelectButtonComponent, CyrTextareaComponent } from '@ui';

type Scene = 'first' | 'search' | 'denied' | 'offline';

const CACHED = [
  { name: 'Website relaunch', meta: '24 tasks · updated 2 h ago' },
  { name: 'Q1 hiring', meta: '9 tasks · updated yesterday' },
  { name: 'Customer onboarding', meta: '15 tasks · updated Dec 11' },
];

/**
 * The empty moments of an app, shown where they really happen, inside the page with its menu and
 * toolbar: the first visit with ways to start, a search with no results beside the search box and the
 * active filters, a page without permission with its owner and a request, and a lost connection where
 * what was already loaded stays usable while it retries.
 */
@Component({
  selector: 'app-empty-states-block',
  imports: [
    LucideChartColumn,
    LucideCircleCheck,
    LucideCloudOff,
    LucideFileUp,
    LucideFolder,
    LucideFolderPlus,
    LucideHouse,
    LucideLayoutTemplate,
    LucideListFilter,
    LucideLock,
    LucidePlus,
    LucideRotateCw,
    LucideSearchX,
    LucideWifiOff,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrChipComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-4">
      <cyr-select-button class="block max-w-full overflow-x-auto" ariaLabel="Example" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="scenes" [value]="scene()" (valueChange)="setScene($event)" />

      <div class="grid h-[34rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-border md:grid-cols-[12rem_minmax(0,1fr)]">
        <nav class="hidden border-r border-border bg-muted/40 p-3 text-sm md:block" aria-label="Main">
          <p class="px-2 pb-3 font-semibold">Acme</p>
          <ul class="grid gap-0.5">
            <li><a class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-background" href="#" (click)="$event.preventDefault()"><svg lucideHouse size="16" aria-hidden="true" />Home</a></li>
            <li><a class="flex items-center gap-2 rounded-md px-2 py-1.5" [class.bg-background]="scene() !== 'denied'" [class.font-medium]="scene() !== 'denied'" [class.shadow-sm]="scene() !== 'denied'" href="#" [attr.aria-current]="scene() !== 'denied' ? 'page' : null" (click)="$event.preventDefault()"><svg lucideFolder size="16" aria-hidden="true" />Projects</a></li>
            <li><a class="flex items-center gap-2 rounded-md px-2 py-1.5" [class.bg-background]="scene() === 'denied'" [class.font-medium]="scene() === 'denied'" [class.shadow-sm]="scene() === 'denied'" href="#" [attr.aria-current]="scene() === 'denied' ? 'page' : null" (click)="$event.preventDefault()"><svg lucideChartColumn size="16" aria-hidden="true" />Reports</a></li>
          </ul>
        </nav>

        <section class="flex min-h-0 min-w-0 flex-col" aria-labelledby="empty-page-title">
          @if (scene() === 'offline') {
            <div class="flex flex-wrap items-center justify-between gap-2 bg-amber-50 px-5 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">
              <span class="flex items-center gap-2"><svg lucideWifiOff size="16" aria-hidden="true" />You are offline. Changes are saved on this device and sent when you reconnect.</span>
              <span aria-live="polite">{{ checking() ? 'Reconnecting…' : 'Retrying in ' + seconds() + ' s' }}</span>
            </div>
          }

          <header class="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
            <h2 id="empty-page-title" class="mr-auto flex items-center gap-2 font-semibold">
              @if (scene() === 'denied') {
                <svg lucideLock size="16" aria-hidden="true" />Finance reports
              } @else {
                Projects
              }
            </h2>
            @if (scene() !== 'denied') {
              <cyr-input-text class="w-full sm:w-64" icon="search" ariaLabel="Search projects" placeholder="Search projects" [disabled]="scene() === 'first'" [(value)]="query" />
              <cyr-button variant="outline" [disabled]="scene() === 'first'"><svg lucideListFilter size="16" aria-hidden="true" />Filters{{ filters().length ? ' · ' + filters().length : '' }}</cyr-button>
              <cyr-button [disabled]="scene() === 'offline'"><svg lucidePlus size="16" aria-hidden="true" />New project</cyr-button>
            }
          </header>

          @if (scene() === 'search' && filters().length) {
            <div class="flex flex-wrap items-center gap-2 border-b border-border px-5 py-2" role="group" aria-label="Active filters">
              @for (filter of filters(); track filter) {
                <cyr-chip [label]="filter" [removable]="true" (removed)="removeFilter(filter)" />
              }
              <cyr-button size="sm" variant="ghost" (pressed)="filters.set([])">Clear all</cyr-button>
            </div>
          }

          <div class="min-h-0 flex-1 overflow-y-auto">
            @switch (scene()) {
              @case ('first') {
                <div class="mx-auto grid max-w-2xl justify-items-center gap-6 px-5 py-12 text-center">
                  <div>
                    <h3 class="text-xl font-semibold">Start your first project</h3>
                    <p class="mt-2 text-sm text-muted-foreground">A project holds the tasks, files and people of one piece of work.</p>
                  </div>
                  <div class="grid w-full gap-3 sm:grid-cols-3">
                    @for (way of ways; track way.title) {
                      <cyr-button variant="outline" [fluid]="true" buttonClass="!h-full !flex-col !items-start !gap-2 !p-4 !text-left !whitespace-normal">
                        @switch (way.icon) {
                          @case ('blank') { <svg lucideFolderPlus size="20" class="text-primary" aria-hidden="true" /> }
                          @case ('template') { <svg lucideLayoutTemplate size="20" class="text-primary" aria-hidden="true" /> }
                          @default { <svg lucideFileUp size="20" class="text-primary" aria-hidden="true" /> }
                        }
                        <span class="font-medium">{{ way.title }}</span>
                        <span class="text-sm font-normal text-muted-foreground">{{ way.hint }}</span>
                      </cyr-button>
                    }
                  </div>
                  <p class="text-sm text-muted-foreground">Joining a team? Ask an admin to add you to their projects.</p>
                </div>
              }
              @case ('search') {
                <div class="mx-auto grid max-w-md justify-items-center gap-4 px-5 py-12 text-center">
                  <span class="grid size-12 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideSearchX size="22" /></span>
                  <div>
                    <h3 class="text-xl font-semibold">No projects match “{{ query() }}”</h3>
                    <p class="mt-2 text-sm text-muted-foreground">{{ filters().length ? 'With ' + filters().length + ' filters on. Clearing them may help.' : 'Check the spelling or try a shorter word.' }}</p>
                  </div>
                  @if (suggestion()) {
                    <p class="text-sm">Did you mean <cyr-button variant="link" buttonClass="!h-auto !px-0 !py-0" (pressed)="query.set(suggestion())">{{ suggestion() }}</cyr-button>? It has 3 projects.</p>
                  }
                </div>
              }
              @case ('denied') {
                <div class="mx-auto grid max-w-md justify-items-center gap-4 px-5 py-12 text-center">
                  <span class="grid size-12 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideLock size="22" /></span>
                  <div>
                    <h3 class="text-xl font-semibold">You need access to see this</h3>
                    <p class="mt-2 text-sm text-muted-foreground">Finance reports are shared only with the finance team.</p>
                  </div>
                  <div class="flex items-center gap-3 rounded-lg border border-border px-4 py-3 text-left text-sm">
                    <cyr-avatar size="sm" initials="MO" />
                    <span><span class="font-medium">Morgan Okafor</span> owns this page<span class="block text-muted-foreground">Usually answers within a day</span></span>
                  </div>
                  @if (requested()) {
                    <p class="flex items-center gap-2 text-sm" role="status"><svg lucideCircleCheck size="16" class="text-green-600 dark:text-green-400" aria-hidden="true" />Request sent. You get an email when Morgan answers.</p>
                  } @else {
                    <form class="grid w-full gap-2 text-left" novalidate (submit)="request($event)">
                      <cyr-textarea label="Why do you need it? (optional)" [rows]="2" placeholder="For the Q4 budget review" [(value)]="reason" />
                      <cyr-button type="submit" class="justify-self-center">Request access</cyr-button>
                    </form>
                  }
                </div>
              }
              @case ('offline') {
                <ul class="divide-y divide-border border-b border-border">
                  @for (project of cached; track project.name) {
                    <li class="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <span><span class="font-medium">{{ project.name }}</span><span class="block text-muted-foreground">{{ project.meta }}</span></span>
                      <span class="text-xs text-muted-foreground">Saved on this device</span>
                    </li>
                  }
                </ul>
                <div class="grid justify-items-center gap-3 px-5 py-8 text-center">
                  <span class="grid size-10 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideCloudOff size="18" /></span>
                  <p class="max-w-sm text-sm text-muted-foreground">9 more projects load when you are back online. 3 changes are waiting to be sent.</p>
                  <cyr-button variant="outline" [loading]="checking()" (pressed)="check()"><svg lucideRotateCw size="16" aria-hidden="true" />Try now</cyr-button>
                </div>
              }
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class EmptyStatesBlock {
  protected readonly scenes = [
    { value: 'first', label: 'First visit' },
    { value: 'search', label: 'No results' },
    { value: 'denied', label: 'No access' },
    { value: 'offline', label: 'Offline' },
  ];
  protected readonly ways = [
    { icon: 'blank', title: 'Blank project', hint: 'Start empty and add tasks as you go.' },
    { icon: 'template', title: 'From a template', hint: 'Product launch, hiring, events and more.' },
    { icon: 'import', title: 'Import', hint: 'Bring tasks from a spreadsheet file.' },
  ];
  protected readonly cached = CACHED;

  protected readonly scene = signal<Scene>('first');
  protected readonly query = signal('');
  protected readonly filters = signal<string[]>([]);
  protected readonly reason = signal('');
  protected readonly requested = signal(false);
  protected readonly seconds = signal(15);
  protected readonly checking = signal(false);

  protected readonly suggestion = computed(() => (this.query().toLowerCase().includes('onbaording') ? 'onboarding' : ''));

  constructor() {
    const timer = setInterval(() => {
      if (this.scene() !== 'offline' || this.checking()) return;
      if (this.seconds() <= 1) void this.check();
      else this.seconds.update((value) => value - 1);
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  /** Each example starts from the state that shows it, such as a typo and two filters for the search. */
  protected setScene(scene: Scene): void {
    this.scene.set(scene);
    this.query.set(scene === 'search' ? 'onbaording' : '');
    this.filters.set(scene === 'search' ? ['Status: Archived', 'Owner: Me'] : []);
  }

  protected removeFilter(filter: string): void {
    this.filters.update((list) => list.filter((item) => item !== filter));
  }

  protected request(event: Event): void {
    event.preventDefault();
    this.requested.set(true);
  }

  protected async check(): Promise<void> {
    this.checking.set(true);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    this.checking.set(false);
    this.seconds.set(30);
  }
}
