import { Component } from '@angular/core';
import { LucideArrowRight, LucideCirclePlay, LucideStar } from '@lucide/angular';
import { CyrAvatarComponent, CyrAvatarGroupComponent, CyrButtonComponent } from '@ui';

interface Card {
  title: string;
  tag: string;
  tone: string;
  who: string;
}

const COLUMNS: { name: string; cards: Card[] }[] = [
  { name: 'Planned', cards: [{ title: 'Pricing page copy', tag: 'Web', tone: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300', who: 'PN' }, { title: 'Onboarding emails', tag: 'Growth', tone: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300', who: 'MT' }] },
  { name: 'In progress', cards: [{ title: 'Billing page polish', tag: 'Product', tone: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', who: 'JB' }, { title: 'Accessibility audit', tag: 'Quality', tone: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300', who: 'AC' }] },
  { name: 'Done', cards: [{ title: 'Homepage redesign', tag: 'Web', tone: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300', who: 'PN' }] },
];

/**
 * The opening of a product site, centered: an announcement of what is new, the promise in a few words,
 * a free trial and a demo, what the trial asks for, proof from people who use it, and a picture of the
 * product itself rather than a stock illustration.
 */
@Component({
  selector: 'app-hero-centered-block',
  imports: [LucideArrowRight, LucideCirclePlay, LucideStar, CyrAvatarComponent, CyrAvatarGroupComponent, CyrButtonComponent],
  host: { class: 'block overflow-hidden bg-background px-4 py-16 text-foreground sm:px-6 sm:py-24' },
  template: `
    <section class="mx-auto grid w-full max-w-5xl justify-items-center gap-8 text-center" aria-labelledby="hero-title">
      <a class="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
        <span class="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">New</span>
        Automations now run on a schedule
        <svg lucideArrowRight size="14" aria-hidden="true" />
      </a>

      <div class="grid max-w-3xl gap-5">
        <h2 id="hero-title" class="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">Plan the work, then let it run itself</h2>
        <p class="text-lg text-muted-foreground text-balance">Acme keeps projects, tasks and the updates around them in one place, and moves work forward with rules your team writes in plain words.</p>
      </div>

      <div class="grid justify-items-center gap-3">
        <div class="flex flex-wrap justify-center gap-3">
          <cyr-button size="lg">Start free trial</cyr-button>
          <cyr-button size="lg" variant="outline"><svg lucideCirclePlay size="18" aria-hidden="true" />Watch a 2-minute demo</cyr-button>
        </div>
        <p class="text-sm text-muted-foreground">Free for 14 days · No card needed · Cancel any time</p>
      </div>

      <div class="flex flex-wrap items-center justify-center gap-3 text-sm">
        <cyr-avatar-group>
          @for (person of people; track person) { <cyr-avatar size="sm" [initials]="person" /> }
        </cyr-avatar-group>
        <span class="flex items-center gap-0.5 text-amber-500" aria-hidden="true">
          @for (star of stars; track $index) { <svg lucideStar size="14" class="fill-current" /> }
        </span>
        <span><span class="font-semibold">4.8 of 5</span> <span class="text-muted-foreground">from 1,200 reviews by 4,000+ teams</span></span>
      </div>

      <figure class="mt-4 w-full max-w-4xl" aria-label="The Acme board with planned, in progress and done work">
        <div class="overflow-hidden rounded-xl border border-border bg-card text-left shadow-[0_25px_50px_-12px] shadow-primary/10">
          <div class="flex items-center gap-1.5 border-b border-border px-4 py-2.5" aria-hidden="true">
            <span class="size-2.5 rounded-full bg-red-400"></span><span class="size-2.5 rounded-full bg-amber-400"></span><span class="size-2.5 rounded-full bg-green-400"></span>
            <span class="ml-3 text-xs text-muted-foreground">Website relaunch · Board</span>
          </div>
          <div class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3" aria-hidden="true">
            @for (column of columns; track column.name) {
              <div class="grid content-start gap-2 rounded-lg bg-muted/60 p-3">
                <p class="flex items-center justify-between text-xs font-semibold text-muted-foreground">{{ column.name }}<span>{{ column.cards.length }}</span></p>
                @for (card of column.cards; track card.title) {
                  <div class="grid gap-2 rounded-md border border-border bg-background p-3 shadow-sm">
                    <p class="text-sm font-medium">{{ card.title }}</p>
                    <div class="flex items-center justify-between">
                      <span class="rounded px-1.5 py-0.5 text-[0.7rem] font-medium" [class]="card.tone">{{ card.tag }}</span>
                      <cyr-avatar size="sm" [initials]="card.who" />
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </figure>
    </section>
  `,
})
export class HeroCenteredBlock {
  protected readonly columns = COLUMNS;
  protected readonly people = ['PN', 'JB', 'MT', 'AC', 'DW'];
  protected readonly stars = [1, 2, 3, 4, 5];
}
