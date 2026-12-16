import { Component, computed, signal } from '@angular/core';
import { LucideQuote, LucideStar } from '@lucide/angular';
import { CyrAvatarComponent, CyrSelectButtonComponent } from '@ui';

interface Quote {
  text: string;
  name: string;
  role: string;
  company: string;
  team: 'Operations' | 'Product' | 'Agencies';
}

const QUOTES: Quote[] = [
  { text: 'The Friday report used to take me two hours. Now it is in my inbox before I sit down, and it is more accurate than what I wrote.', name: 'Dana Whitfield', role: 'Head of Operations', company: 'Harbor Logistics', team: 'Operations' },
  { text: 'We stopped asking “who has this?” in standups. Everything late shows up in red with a name on it.', name: 'Leo Park', role: 'Engineering Manager', company: 'Orbit Labs', team: 'Product' },
  { text: 'Clients get a read-only board for their project. Half of our status emails disappeared the first month.', name: 'Marta Ruiz', role: 'Founder', company: 'Bluebird Studio', team: 'Agencies' },
  { text: 'Moving 400 open tasks from spreadsheets took one afternoon with the import. The column matching guessed almost everything.', name: 'Sana Iqbal', role: 'Program Lead', company: 'Greenleaf Market', team: 'Operations' },
  { text: 'Workload view is the reason we renewed. We saw one designer carrying three launches and fixed it before anyone burned out.', name: 'Priya Nair', role: 'Design Director', company: 'Northwind Traders', team: 'Product' },
  { text: 'We bill by project, and time and tasks live in the same place now. Invoicing went from a week to a day.', name: 'Tomás Ortega', role: 'Operations Partner', company: 'Copper & Pine', team: 'Agencies' },
];

/**
 * What customers say, with substance: a featured story with the result in numbers, the overall rating
 * and where it comes from, and quotes with a name, role and company, filtered by the kind of team that
 * reads them.
 */
@Component({
  selector: 'app-testimonials-block',
  imports: [LucideQuote, LucideStar, CyrAvatarComponent, CyrSelectButtonComponent],
  host: { class: 'block bg-background px-4 py-16 text-foreground sm:px-6 sm:py-20' },
  template: `
    <section class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-10" aria-labelledby="quotes-title">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div class="max-w-xl">
          <h2 id="quotes-title" class="text-3xl font-semibold tracking-tight sm:text-4xl">Teams that stopped chasing updates</h2>
          <p class="mt-3 flex flex-wrap items-center gap-2 text-muted-foreground">
            <span class="flex text-amber-500" aria-hidden="true">@for (star of stars; track $index) { <svg lucideStar size="16" class="fill-current" /> }</span>
            <span><span class="font-semibold text-foreground">4.8 of 5</span> from 1,200 verified reviews</span>
          </p>
        </div>
        <cyr-select-button class="max-w-full overflow-x-auto" ariaLabel="Show quotes from" [allowEmpty]="false" [options]="teams" [(value)]="team" />
      </div>

      <figure class="grid gap-8 rounded-2xl bg-primary p-8 text-primary-foreground sm:p-10 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <svg lucideQuote size="32" class="opacity-60" aria-hidden="true" />
          <blockquote class="mt-4 text-xl font-medium leading-relaxed text-balance sm:text-2xl">
            We run 60 client projects with a team of 14. Acme is the only reason nothing falls through the cracks, and our on-time delivery went from 71% to 92% in one quarter.
          </blockquote>
          <figcaption class="mt-6 flex items-center gap-3">
            <cyr-avatar initials="RL" />
            <span><span class="block font-semibold">Rosa Lima</span><span class="block text-sm opacity-80">COO, Summit Creative</span></span>
          </figcaption>
        </div>
        <dl class="grid content-center gap-6 border-t border-primary-foreground/20 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div><dt class="text-sm opacity-80">Delivered on time</dt><dd class="text-3xl font-semibold">+21 pts</dd></div>
          <div><dt class="text-sm opacity-80">Status meetings</dt><dd class="text-3xl font-semibold">−4 h/week</dd></div>
        </dl>
      </figure>

      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        @for (quote of shown(); track quote.name) {
          <li>
            <figure class="flex h-full flex-col justify-between gap-6 rounded-xl border border-border p-6">
              <blockquote class="text-sm leading-relaxed">“{{ quote.text }}”</blockquote>
              <figcaption class="flex items-center gap-3">
                <cyr-avatar size="sm" [initials]="initials(quote.name)" />
                <span class="text-sm"><span class="block font-medium">{{ quote.name }}</span><span class="block text-muted-foreground">{{ quote.role }}, {{ quote.company }}</span></span>
              </figcaption>
            </figure>
          </li>
        }
      </ul>
    </section>
  `,
})
export class TestimonialsBlock {
  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly teams = ['All teams', 'Operations', 'Product', 'Agencies'];
  protected readonly team = signal('All teams');
  protected readonly shown = computed(() => (this.team() === 'All teams' ? QUOTES : QUOTES.filter((quote) => quote.team === this.team())));

  protected initials(name: string): string {
    return name.split(' ').map((part) => part[0]).join('');
  }
}
