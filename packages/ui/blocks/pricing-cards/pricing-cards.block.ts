import { Component, computed, signal } from '@angular/core';
import { LucideBuilding2, LucideCheck } from '@lucide/angular';
import { CyrButtonComponent, CyrInputNumberComponent, CyrSelectButtonComponent } from '@ui';

interface Plan {
  id: string;
  name: string;
  pitch: string;
  /** Price per person and month, billed monthly. */
  monthly: number;
  /** Price per person and month, billed yearly. */
  yearly: number;
  maxSeats: number | null;
  cta: string;
  intro: string;
  features: readonly string[];
  popular?: boolean;
}

const PLANS: Plan[] = [
  { id: 'free', name: 'Free', pitch: 'For a small team trying it out.', monthly: 0, yearly: 0, maxSeats: 3, cta: 'Start for free', intro: 'Includes', features: ['Up to 3 people', 'Unlimited tasks', '5 projects', '1 GB of files'] },
  { id: 'team', name: 'Team', pitch: 'For teams running real projects.', monthly: 12, yearly: 10, maxSeats: 50, cta: 'Start free trial', intro: 'Everything in Free, plus', features: ['Unlimited projects', 'Automations, 5,000 runs', 'Timeline and workload', 'Guests at no cost'], popular: true },
  { id: 'business', name: 'Business', pitch: 'For companies with many teams.', monthly: 24, yearly: 20, maxSeats: null, cta: 'Start free trial', intro: 'Everything in Team, plus', features: ['Automations, 50,000 runs', 'Single sign-on', 'Audit log and data export', 'Priority support'] },
];

const money = (value: number) => `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

/**
 * Pricing as cards: monthly or yearly billing with the saving, the size of the team setting the real
 * total of each plan, the recommended plan set apart, plans that do not fit the team marked, what each
 * plan adds over the one before, and a way to talk to sales for large companies.
 */
@Component({
  selector: 'app-pricing-cards-block',
  imports: [LucideBuilding2, LucideCheck, CyrButtonComponent, CyrInputNumberComponent, CyrSelectButtonComponent],
  host: { class: 'block bg-background px-4 py-16 text-foreground sm:px-6 sm:py-20' },
  template: `
    <section class="mx-auto grid w-full max-w-6xl gap-10" aria-labelledby="pricing-title">
      <div class="grid justify-items-center gap-4 text-center">
        <h2 id="pricing-title" class="text-3xl font-semibold tracking-tight sm:text-4xl">Pricing that grows with your team</h2>
        <p class="max-w-xl text-muted-foreground">Pay per person. Every paid plan starts with 14 days free, and you can change or cancel any time.</p>
        <div class="flex flex-wrap items-end justify-center gap-4">
          <div class="grid justify-items-center gap-1.5">
            <span id="billing-label" class="text-sm font-medium">Billing</span>
            <cyr-select-button ariaLabelledBy="billing-label" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="cycles" [(value)]="cycle" />
          </div>
          <cyr-input-number class="w-40" label="People on the team" [showButtons]="true" [min]="1" [max]="500" [(value)]="seats" />
        </div>
        <p class="min-h-5 text-sm" [class.text-green-700]="cycle() === 'yearly'" [class.dark:text-green-400]="cycle() === 'yearly'">
          {{ cycle() === 'yearly' ? 'You save ' + money(saving()) + ' a year with yearly billing' : 'Switch to yearly and save about 17%' }}
        </p>
      </div>

      <div class="grid gap-6 lg:grid-cols-3">
        @for (plan of plans; track plan.id) {
          @let fits = plan.maxSeats === null || people() <= plan.maxSeats;
          <article class="relative flex flex-col rounded-2xl border p-6" [class]="plan.popular ? 'border-primary shadow-lg ring-1 ring-primary' : 'border-border'" [attr.aria-labelledby]="'plan-' + plan.id">
            @if (plan.popular) {
              <span class="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">Most teams choose this</span>
            }
            <h3 [id]="'plan-' + plan.id" class="text-lg font-semibold">{{ plan.name }}</h3>
            <p class="mt-1 text-sm text-muted-foreground">{{ plan.pitch }}</p>
            <p class="mt-6 flex items-baseline gap-1">
              <span class="text-4xl font-semibold tabular-nums">{{ money(price(plan)) }}</span>
              <span class="text-sm text-muted-foreground">{{ plan.monthly ? 'per person / month' : 'forever' }}</span>
            </p>
            <p class="mt-1 min-h-10 text-sm text-muted-foreground">
              @if (!plan.monthly) {
                No card needed
              } @else if (fits) {
                {{ money(price(plan) * people()) }} a month for {{ people() }} {{ people() === 1 ? 'person' : 'people' }}{{ cycle() === 'yearly' ? ', billed ' + money(price(plan) * people() * 12) + ' yearly' : '' }}
              }
            </p>
            @if (fits) {
              <cyr-button class="mt-4" [variant]="plan.popular ? 'primary' : 'outline'" [fluid]="true">{{ plan.cta }}</cyr-button>
            } @else {
              <p class="mt-4 rounded-md bg-muted px-3 py-2 text-center text-sm">Up to {{ plan.maxSeats }} people. Choose a bigger plan.</p>
            }
            <p class="mt-6 text-sm font-medium">{{ plan.intro }}</p>
            <ul class="mt-3 grid gap-2 text-sm">
              @for (feature of plan.features; track feature) {
                <li class="flex gap-2"><svg lucideCheck size="16" class="mt-0.5 shrink-0 text-primary" aria-hidden="true" />{{ feature }}</li>
              }
            </ul>
          </article>
        }
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-muted p-6">
        <div class="flex items-start gap-4">
          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-background" aria-hidden="true"><svg lucideBuilding2 size="18" /></span>
          <div>
            <p class="font-semibold">Enterprise</p>
            <p class="text-sm text-muted-foreground">More than 500 people, data in your region, invoicing and a security review. Priced for you.</p>
          </div>
        </div>
        <cyr-button variant="outline">Talk to sales</cyr-button>
      </div>

      <p class="text-center text-xs text-muted-foreground">Prices in US dollars. Taxes are added at checkout where they apply.</p>
    </section>
  `,
})
export class PricingCardsBlock {
  protected readonly plans = PLANS;
  protected readonly money = money;
  protected readonly cycles = [
    { label: 'Monthly', value: 'monthly' },
    { label: 'Yearly · save 17%', value: 'yearly' },
  ];
  protected readonly cycle = signal('yearly');
  protected readonly seats = signal<number | null>(10);

  protected readonly people = computed(() => Math.max(1, this.seats() ?? 1));
  protected readonly saving = computed(() => {
    const team = PLANS.find((plan) => plan.id === 'team')!;
    return (team.monthly - team.yearly) * this.people() * 12;
  });

  protected price(plan: Plan): number {
    return this.cycle() === 'yearly' ? plan.yearly : plan.monthly;
  }
}
