import { Component, ElementRef, computed, signal, viewChild } from '@angular/core';
import { LucideBell, LucideCheck, LucideFolder, LucideHouse, LucideInbox, LucideChartColumn, LucideSettings, LucideSparkles, LucideX } from '@lucide/angular';
import {
  CyrAccordionComponent,
  CyrAccordionItemComponent,
  CyrButtonComponent,
  CyrPopoverComponent,
  CyrProgressBarComponent,
} from '@ui';

interface Task {
  id: string;
  title: string;
  hint: string;
  action: string;
  minutes: number;
  optional?: boolean;
}

interface TourStep {
  target: 'nav-projects' | 'nav-inbox' | 'nav-reports' | 'checklist' | 'search';
  title: string;
  text: string;
}

const TASKS: Task[] = [
  { id: 'profile', title: 'Add your photo and title', hint: 'So teammates know who they are working with.', action: 'Edit profile', minutes: 1 },
  { id: 'project', title: 'Create your first project', hint: 'Start blank or from a template. You can import tasks later.', action: 'Create project', minutes: 2 },
  { id: 'invite', title: 'Invite your team', hint: 'Projects work better together. Guests are free.', action: 'Invite people', minutes: 1 },
  { id: 'calendar', title: 'Connect your calendar', hint: 'See due dates next to your meetings.', action: 'Connect', minutes: 2, optional: true },
  { id: 'tour', title: 'Take the 1-minute tour', hint: 'Where everything lives, in four steps.', action: 'Start the tour', minutes: 1 },
];

const TOUR: TourStep[] = [
  { target: 'nav-projects', title: 'Your projects', text: 'Every project you belong to. Star the ones you open most to pin them on top.' },
  { target: 'nav-inbox', title: 'Inbox', text: 'Mentions, assignments and requests land here. Clear it like an email inbox.' },
  { target: 'nav-reports', title: 'Reports', text: 'Progress and workload across projects, ready to share or export.' },
  { target: 'checklist', title: 'This checklist', text: 'It stays here until every step is done. Hide it any time; it comes back from Help.' },
];

/**
 * The first days inside an app: a checklist of setup steps with the progress and the time each one
 * takes, the next step open with its action, optional steps that can be skipped, a short guided tour
 * that points at the parts of the app one by one, hiding the list for later, and a finish state.
 */
@Component({
  selector: 'app-onboarding-checklist-block',
  imports: [
    LucideBell,
    LucideChartColumn,
    LucideCheck,
    LucideFolder,
    LucideHouse,
    LucideInbox,
    LucideSettings,
    LucideSparkles,
    LucideX,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrButtonComponent,
    CyrPopoverComponent,
    CyrProgressBarComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="grid min-h-[36rem] w-full grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-border md:grid-cols-[13rem_minmax(0,1fr)]">
      <nav class="hidden border-r border-border bg-muted/40 p-3 md:block" aria-label="Main">
        <p class="px-2 pb-3 text-sm font-semibold">Acme Design Co.</p>
        <ul class="grid gap-0.5 text-sm">
          <li><a class="flex items-center gap-2 rounded-md bg-background px-2 py-1.5 font-medium shadow-sm" href="#" aria-current="page" (click)="$event.preventDefault()"><svg lucideHouse size="16" aria-hidden="true" />Home</a></li>
          <li><a #navProjects class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-background" [class.ring-2]="spot() === 'nav-projects'" [class.ring-primary]="spot() === 'nav-projects'" [class.bg-background]="spot() === 'nav-projects'" href="#" (click)="$event.preventDefault()"><svg lucideFolder size="16" aria-hidden="true" />Projects</a></li>
          <li><a #navInbox class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-background" [class.ring-2]="spot() === 'nav-inbox'" [class.ring-primary]="spot() === 'nav-inbox'" [class.bg-background]="spot() === 'nav-inbox'" href="#" (click)="$event.preventDefault()"><svg lucideInbox size="16" aria-hidden="true" />Inbox<span class="ml-auto rounded-full bg-primary px-1.5 text-xs text-primary-foreground">3</span></a></li>
          <li><a #navReports class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-background" [class.ring-2]="spot() === 'nav-reports'" [class.ring-primary]="spot() === 'nav-reports'" [class.bg-background]="spot() === 'nav-reports'" href="#" (click)="$event.preventDefault()"><svg lucideChartColumn size="16" aria-hidden="true" />Reports</a></li>
          <li><a class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-background" href="#" (click)="$event.preventDefault()"><svg lucideSettings size="16" aria-hidden="true" />Settings</a></li>
        </ul>
      </nav>

      <main class="grid content-start gap-6 p-5 sm:p-8">
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-2xl font-semibold tracking-tight">Welcome, Avery</h2>
            <p class="mt-1 text-sm text-muted-foreground">Here is what is new in your workspace.</p>
          </div>
          <cyr-button size="icon" variant="ghost" ariaLabel="Notifications"><svg lucideBell size="18" /></cyr-button>
        </header>

        @if (hidden()) {
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border px-4 py-3 text-sm">
            <span>Setup is {{ percent() }}% done.</span>
            <cyr-button size="sm" variant="ghost" (pressed)="hidden.set(false)">Show the checklist</cyr-button>
          </div>
        } @else {
          <section #checklist class="rounded-xl border border-border" [class.ring-2]="spot() === 'checklist'" [class.ring-primary]="spot() === 'checklist'" aria-labelledby="checklist-title">
            @if (allDone()) {
              <div class="grid justify-items-center gap-3 p-8 text-center" role="status">
                <span class="grid size-12 place-items-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400" aria-hidden="true"><svg lucideSparkles size="22" /></span>
                <h3 id="checklist-title" class="text-lg font-semibold">You are all set</h3>
                <p class="max-w-sm text-sm text-muted-foreground">Your workspace is ready. Help is always one click away in the menu.</p>
                <cyr-button variant="outline" (pressed)="hidden.set(true)">Close the checklist</cyr-button>
              </div>
            } @else {
              <div class="grid gap-3 border-b border-border p-5">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h3 id="checklist-title" class="font-semibold">Set up your workspace</h3>
                    <p class="text-sm text-muted-foreground">{{ doneCount() }} of {{ tasks.length }} done · about {{ minutesLeft() }} min left</p>
                  </div>
                  <cyr-button size="icon" variant="ghost" ariaLabel="Hide the checklist" (pressed)="hidden.set(true)"><svg lucideX size="16" /></cyr-button>
                </div>
                <cyr-progress-bar size="sm" ariaLabel="Setup progress" [showValue]="false" [value]="percent()" />
              </div>
              <cyr-accordion variant="bordered" class="block [&>*]:rounded-none [&>*]:border-x-0 [&>*]:border-b-0" [(value)]="open">
                @for (task of tasks; track task.id) {
                  @let state = stateOf(task.id);
                  <cyr-accordion-item [value]="task.id">
                    <ng-template #header>
                      <span class="flex items-center gap-3">
                        <span class="grid size-6 shrink-0 place-items-center rounded-full border-2" [class]="state === 'done' ? 'border-green-600 bg-green-600 text-white' : state === 'skipped' ? 'border-border text-muted-foreground' : 'border-border'" aria-hidden="true">
                          @if (state === 'done') { <svg lucideCheck size="14" /> }
                        </span>
                        <span [class.line-through]="state !== 'open'" [class.text-muted-foreground]="state !== 'open'">{{ task.title }}</span>
                        <span class="sr-only">{{ state === 'done' ? ', done' : state === 'skipped' ? ', skipped' : '' }}</span>
                        @if (task.optional && state === 'open') { <span class="text-xs text-muted-foreground">Optional</span> }
                      </span>
                    </ng-template>
                    <div class="grid gap-3 pl-9">
                      <p class="text-sm text-muted-foreground">{{ task.hint }} About {{ task.minutes }} min.</p>
                      @if (state === 'open') {
                        <div class="flex flex-wrap gap-2">
                          <cyr-button size="sm" (pressed)="run(task)">{{ task.action }}</cyr-button>
                          @if (task.optional) {
                            <cyr-button size="sm" variant="ghost" (pressed)="mark(task.id, 'skipped')">Skip</cyr-button>
                          }
                        </div>
                      } @else {
                        <cyr-button size="sm" variant="ghost" buttonClass="!px-0" (pressed)="mark(task.id, 'open')">Mark as not done</cyr-button>
                      }
                    </div>
                  </cyr-accordion-item>
                }
              </cyr-accordion>
            }
          </section>
        }

        <section class="grid gap-3 sm:grid-cols-3" aria-label="Overview">
          @for (card of cards; track card.label) {
            <div class="rounded-lg border border-border p-4">
              <p class="text-sm text-muted-foreground">{{ card.label }}</p>
              <p class="mt-1 text-2xl font-semibold">{{ card.value }}</p>
            </div>
          }
        </section>
      </main>
    </div>

    <cyr-popover #tour [ariaLabel]="'Tour, step ' + (step() + 1) + ' of ' + tourSteps.length" [dismissable]="false" (onHide)="tourHidden()">
      @if (tourOpen()) {
        <div class="grid w-72 max-w-[calc(100vw-2rem)] gap-3">
          <p class="text-xs font-medium text-muted-foreground">Step {{ step() + 1 }} of {{ tourSteps.length }}</p>
          <h3 class="font-semibold">{{ tourSteps[step()].title }}</h3>
          <p class="text-sm text-muted-foreground">{{ tourSteps[step()].text }}</p>
          <div class="flex items-center justify-between gap-2">
            <cyr-button size="sm" variant="ghost" (pressed)="endTour(false)">Skip tour</cyr-button>
            <div class="flex gap-2">
              @if (step() > 0) {
                <cyr-button size="sm" variant="outline" (pressed)="goTo(step() - 1)">Back</cyr-button>
              }
              <cyr-button size="sm" (pressed)="step() === tourSteps.length - 1 ? endTour(true) : goTo(step() + 1)">{{ step() === tourSteps.length - 1 ? 'Done' : 'Next' }}</cyr-button>
            </div>
          </div>
        </div>
      }
    </cyr-popover>
  `,
})
export class OnboardingChecklistBlock {
  private readonly tour = viewChild.required<CyrPopoverComponent>('tour');
  private readonly navProjects = viewChild<ElementRef<HTMLElement>>('navProjects');
  private readonly navInbox = viewChild<ElementRef<HTMLElement>>('navInbox');
  private readonly navReports = viewChild<ElementRef<HTMLElement>>('navReports');
  private readonly checklist = viewChild<ElementRef<HTMLElement>>('checklist');

  protected readonly tasks = TASKS;
  protected readonly tourSteps = TOUR;
  protected readonly cards = [
    { label: 'Open tasks', value: '12' },
    { label: 'Due this week', value: '4' },
    { label: 'Team members', value: '1' },
  ];

  protected readonly states = signal<Record<string, 'open' | 'done' | 'skipped'>>({ profile: 'done' });
  protected readonly open = signal<string | null>('project');
  protected readonly hidden = signal(false);
  protected readonly tourOpen = signal(false);
  protected readonly step = signal(0);
  /** The part of the app the tour points at, outlined while its step is open. */
  protected readonly spot = computed(() => (this.tourOpen() ? this.spotted() : null));
  private readonly spotted = signal<TourStep['target'] | null>(null);
  private moving = false;

  protected readonly doneCount = computed(() => TASKS.filter((task) => this.stateOf(task.id) !== 'open').length);
  protected readonly percent = computed(() => Math.round((this.doneCount() / TASKS.length) * 100));
  protected readonly allDone = computed(() => this.doneCount() === TASKS.length);
  protected readonly minutesLeft = computed(() => TASKS.filter((task) => this.stateOf(task.id) === 'open').reduce((sum, task) => sum + task.minutes, 0));

  protected stateOf(id: string): 'open' | 'done' | 'skipped' {
    return this.states()[id] ?? 'open';
  }

  protected run(task: Task): void {
    if (task.id === 'tour') {
      this.goTo(0);
      return;
    }
    this.mark(task.id, 'done');
  }

  protected mark(id: string, state: 'open' | 'done' | 'skipped'): void {
    this.states.update((states) => ({ ...states, [id]: state }));
    if (state !== 'open') {
      this.open.set(TASKS.find((task) => this.stateOf(task.id) === 'open')?.id ?? null);
    }
  }

  protected goTo(index: number): void {
    const target = this.targetOf(TOUR[index].target);
    const reopen = this.tourOpen();
    this.step.set(index);
    this.tourOpen.set(true);
    this.spotted.set(target === this.checklist()?.nativeElement ? 'checklist' : TOUR[index].target);
    target?.scrollIntoView({ block: 'nearest' });
    if (reopen) {
      // The panel only places itself when it opens, so it closes and opens again on the new target.
      this.moving = true;
      this.tour().hide();
    }
    setTimeout(() => {
      this.moving = false;
      this.tour().show(undefined, target);
    });
  }

  protected tourHidden(): void {
    if (!this.moving) {
      this.tourOpen.set(false);
    }
  }

  protected endTour(finished: boolean): void {
    this.tour().hide();
    if (finished) {
      this.mark('tour', 'done');
    }
  }

  private targetOf(target: TourStep['target']): HTMLElement | undefined {
    const map = { 'nav-projects': this.navProjects(), 'nav-inbox': this.navInbox(), 'nav-reports': this.navReports(), checklist: this.checklist(), search: undefined };
    const element = map[target]?.nativeElement;
    // On small screens the menu is hidden: point at the checklist instead.
    return element && element.offsetParent !== null ? element : this.checklist()?.nativeElement;
  }
}
