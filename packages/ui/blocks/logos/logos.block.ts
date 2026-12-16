import { Component } from '@angular/core';
import { LucideArrowRight } from '@lucide/angular';

type Mark = 'circle' | 'triangle' | 'square' | 'wave' | 'ring' | 'diamond';

interface Logo {
  name: string;
  mark: Mark;
  style: string;
}

/** Made-up companies drawn as simple wordmarks, so the section never shows a real brand. */
const LOGOS: Logo[] = [
  { name: 'Northwind', mark: 'triangle', style: 'font-semibold tracking-tight' },
  { name: 'Bluebird', mark: 'wave', style: 'font-medium italic' },
  { name: 'Orbit Labs', mark: 'ring', style: 'font-bold uppercase tracking-widest text-sm' },
  { name: 'Harbor', mark: 'square', style: 'font-semibold' },
  { name: 'Greenleaf', mark: 'circle', style: 'font-medium tracking-tight' },
  { name: 'Summit', mark: 'diamond', style: 'font-black uppercase tracking-tight' },
];

const STATS = [
  { value: '4,000+', label: 'teams in 32 countries' },
  { value: '1.2M', label: 'tasks moved forward each week' },
  { value: '99.98%', label: 'uptime over the last 12 months' },
];

/**
 * Proof from customers at a glance: the logos of companies that use the product, shown in one muted
 * tone so they read as a group, a few numbers that back them, and a link to the customer stories.
 */
@Component({
  selector: 'app-logos-block',
  imports: [LucideArrowRight],
  host: { class: 'block bg-background px-4 py-16 text-foreground sm:px-6' },
  template: `
    <section class="mx-auto grid w-full max-w-6xl gap-10" aria-labelledby="logos-title">
      <h2 id="logos-title" class="text-center text-sm font-medium text-muted-foreground">Trusted by operations, product and agency teams at</h2>
      <ul class="grid grid-cols-2 items-center gap-x-8 gap-y-8 text-muted-foreground sm:grid-cols-3 lg:grid-cols-6" aria-label="Customers">
        @for (logo of logos; track logo.name) {
          <li class="flex items-center justify-center gap-2 grayscale transition-colors hover:text-foreground">
            <svg viewBox="0 0 24 24" class="size-6 shrink-0" fill="currentColor" aria-hidden="true">
              @switch (logo.mark) {
                @case ('triangle') { <path d="M12 3 22 20H2Z" /> }
                @case ('square') { <rect x="3" y="3" width="18" height="18" rx="4" /> }
                @case ('wave') { <path d="M2 15c3-6 6-6 10 0s7 6 10 0v5H2Z" /> }
                @case ('ring') { <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" fill-rule="evenodd" /> }
                @case ('diamond') { <path d="M12 2 22 12 12 22 2 12Z" /> }
                @default { <circle cx="12" cy="12" r="10" /> }
              }
            </svg>
            <span class="text-lg" [class]="logo.style">{{ logo.name }}</span>
          </li>
        }
      </ul>

      <dl class="grid gap-6 border-t border-border pt-10 text-center sm:grid-cols-3">
        @for (stat of stats; track stat.label) {
          <div>
            <dt class="sr-only">{{ stat.label }}</dt>
            <dd class="text-3xl font-semibold tracking-tight">{{ stat.value }}</dd>
            <dd class="mt-1 text-sm text-muted-foreground" aria-hidden="true">{{ stat.label }}</dd>
          </div>
        }
      </dl>

      <a class="inline-flex items-center gap-1.5 justify-self-center text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
        Read the customer stories<svg lucideArrowRight size="14" aria-hidden="true" />
      </a>
    </section>
  `,
})
export class LogosBlock {
  protected readonly logos = LOGOS;
  protected readonly stats = STATS;
}
