import { Component, computed, signal } from '@angular/core';
import { LucideCheck, LucideInfo, LucideMinus } from '@lucide/angular';
import { CyrButtonComponent, CyrSelectButtonComponent, CyrTooltipDirective } from '@ui';

type Value = boolean | string;

interface Feature {
  name: string;
  hint?: string;
  values: [Value, Value, Value];
}

interface Group {
  name: string;
  features: readonly Feature[];
}

const PLANS = [
  { id: 'free', name: 'Free', monthly: 0, yearly: 0, cta: 'Start for free' },
  { id: 'team', name: 'Team', monthly: 12, yearly: 10, cta: 'Start free trial', popular: true },
  { id: 'business', name: 'Business', monthly: 24, yearly: 20, cta: 'Start free trial' },
];

const GROUPS: Group[] = [
  {
    name: 'Projects',
    features: [
      { name: 'People', values: ['Up to 3', 'Up to 50', 'Unlimited'] },
      { name: 'Projects', values: ['5', 'Unlimited', 'Unlimited'] },
      { name: 'Board, list and calendar', values: [true, true, true] },
      { name: 'Timeline and workload', hint: 'See who is overloaded and move work between people.', values: [false, true, true] },
      { name: 'File storage', values: ['1 GB', '100 GB per team', '1 TB per team'] },
    ],
  },
  {
    name: 'Automation',
    features: [
      { name: 'Automation runs per month', hint: 'Each rule that fires counts as one run.', values: ['100', '5,000', '50,000'] },
      { name: 'Scheduled automations', values: [false, true, true] },
      { name: 'Weekly status report', values: [false, true, true] },
    ],
  },
  {
    name: 'Security and admin',
    features: [
      { name: 'Two-factor authentication', values: [true, true, true] },
      { name: 'Single sign-on', hint: 'Sign in with your company identity provider.', values: [false, false, true] },
      { name: 'Audit log', values: [false, false, '1 year'] },
      { name: 'Data export', values: [false, 'Projects', 'Everything'] },
    ],
  },
  {
    name: 'Support',
    features: [
      { name: 'Help center and community', values: [true, true, true] },
      { name: 'Email support', values: [false, 'Next business day', 'Within 4 hours'] },
      { name: 'Onboarding call', values: [false, false, true] },
    ],
  },
];

/**
 * Plans side by side: monthly or yearly prices, the plan names and buttons kept in view while the list
 * scrolls, features grouped with an explanation where a name is not enough, included, not included or a
 * limit in each cell, and on small screens one plan at a time to compare without scrolling sideways.
 */
@Component({
  selector: 'app-pricing-table-block',
  imports: [LucideCheck, LucideInfo, LucideMinus, CyrButtonComponent, CyrSelectButtonComponent, CyrTooltipDirective],
  host: { class: 'block bg-background px-4 py-16 text-foreground sm:px-6 sm:py-20' },
  template: `
    <section class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-8" aria-labelledby="compare-title">
      <div class="grid justify-items-center gap-4 text-center">
        <h2 id="compare-title" class="text-3xl font-semibold tracking-tight sm:text-4xl">Compare plans</h2>
        <cyr-select-button ariaLabel="Billing" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="cycles" [(value)]="cycle" />
      </div>

      <div class="md:hidden">
        <cyr-select-button class="block" ariaLabel="Plan to show" [allowEmpty]="false" optionLabel="name" optionValue="id" [options]="plans" [(value)]="mobilePlan" />
      </div>

      <table class="w-full table-fixed border-separate border-spacing-0 text-sm">
        <caption class="sr-only">Features of each plan</caption>
        <thead>
          <tr>
            <td class="w-[40%] md:w-[34%]"></td>
            @for (plan of plans; track plan.id; let p = $index) {
              <th scope="col" class="sticky top-0 z-10 border-b border-border bg-background px-3 pb-4 pt-2 text-left align-bottom" [class.hidden]="!shown(p)" [class.md:table-cell]="true">
                <span class="flex items-center gap-2 text-base font-semibold">{{ plan.name }}
                  @if (plan.popular) { <span class="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground">Popular</span> }
                </span>
                <span class="mt-1 block font-normal text-muted-foreground"><span class="text-xl font-semibold text-foreground tabular-nums">\${{ price(plan) }}</span> {{ plan.monthly ? '/ person / month' : 'forever' }}</span>
                <cyr-button class="mt-3 block" size="sm" [variant]="plan.popular ? 'primary' : 'outline'" [fluid]="true" [ariaLabel]="plan.cta + ', ' + plan.name">{{ plan.cta }}</cyr-button>
              </th>
            }
          </tr>
        </thead>
        @for (group of groups; track group.name) {
          <tbody>
            <tr>
              <th scope="colgroup" [attr.colspan]="4" class="px-3 pb-2 pt-8 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">{{ group.name }}</th>
            </tr>
            @for (feature of group.features; track feature.name) {
              <tr class="even:bg-muted/40">
                <th scope="row" class="px-3 py-3 text-left font-normal">
                  <span class="inline-flex items-center gap-1.5">{{ feature.name }}
                    @if (feature.hint) {
                      <button type="button" class="inline-grid place-items-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [cyrTooltip]="feature.hint" [attr.aria-label]="'About ' + feature.name + ': ' + feature.hint"><svg lucideInfo size="14" aria-hidden="true" /></button>
                    }
                  </span>
                </th>
                @for (value of feature.values; track $index; let p = $index) {
                  <td class="px-3 py-3" [class.hidden]="!shown(p)" [class.md:table-cell]="true">
                    @if (value === true) {
                      <svg lucideCheck size="18" class="text-primary" aria-hidden="true" /><span class="sr-only">Included</span>
                    } @else if (value === false) {
                      <svg lucideMinus size="18" class="text-muted-foreground/60" aria-hidden="true" /><span class="sr-only">Not included</span>
                    } @else {
                      {{ value }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        }
      </table>
    </section>
  `,
})
export class PricingTableBlock {
  protected readonly plans = PLANS;
  protected readonly groups = GROUPS;
  protected readonly cycles = [
    { label: 'Monthly', value: 'monthly' },
    { label: 'Yearly · save 17%', value: 'yearly' },
  ];
  protected readonly cycle = signal('yearly');
  protected readonly mobilePlan = signal('team');
  private readonly mobileIndex = computed(() => PLANS.findIndex((plan) => plan.id === this.mobilePlan()));

  protected price(plan: (typeof PLANS)[number]): number {
    return this.cycle() === 'yearly' ? plan.yearly : plan.monthly;
  }

  /** On small screens only the chosen plan has a column; from medium up, every plan. */
  protected shown(index: number): boolean {
    return index === this.mobileIndex();
  }
}
