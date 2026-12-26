import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { LucideCheck, LucideCircleAlert, LucideCreditCard, LucideDownload } from '@lucide/angular';
import {
  ConfirmationService,
  CyrAlertComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrDialogComponent,
  CyrInputMaskDirective,
  CyrInputTextComponent,
  CyrMeterGroupComponent,
  CyrProgressBarComponent,
  CyrRadioButtonComponent,
  CyrSelectButtonComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrMeterItem,
  type CyrTableColumn,
} from '@ui';

type PlanId = 'free' | 'pro' | 'business';
type Cycle = 'monthly' | 'annual';
type InvoiceState = 'Paid' | 'Failed' | 'Refunded';

interface Plan {
  id: PlanId;
  name: string;
  /** Price per seat and month, billed monthly. Annual billing takes 20% off. */
  price: number;
  seats: number;
  storage: number;
  runs: number;
  features: readonly string[];
}

interface Card {
  id: number;
  brand: string;
  last4: string;
  expiry: string;
  expiring?: boolean;
}

interface Invoice {
  id: string;
  date: string;
  period: string;
  amount: number;
  state: InvoiceState;
}

const TABS = ['Profile', 'Security', 'Notifications', 'Billing', 'Team', 'API'];
const KEY = 'settings-billing';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';
const SEATS_USED = 8;
const ANNUAL_OFF = 0.2;

const PLANS: Plan[] = [
  { id: 'free', name: 'Free', price: 0, seats: 3, storage: 5, runs: 500, features: ['Up to 3 members', '5 GB of storage', '500 automation runs'] },
  { id: 'pro', name: 'Pro', price: 15, seats: 10, storage: 100, runs: 10000, features: ['Up to 10 members', '100 GB of storage', '10,000 automation runs', 'Guests and permissions'] },
  { id: 'business', name: 'Business', price: 29, seats: 250, storage: 1000, runs: 100000, features: ['Up to 250 members', '1 TB of storage', '100,000 automation runs', 'Single sign-on and audit log', 'Priority support'] },
];

const CARDS: Card[] = [
  { id: 1, brand: 'Visa', last4: '4242', expiry: '01/27', expiring: true },
  { id: 2, brand: 'Mastercard', last4: '5100', expiry: '08/29' },
];

const INVOICES: Invoice[] = [
  { id: 'INV-2026-012', date: 'Dec 1, 2026', period: 'Dec 2026', amount: 120, state: 'Failed' },
  { id: 'INV-2026-011', date: 'Nov 1, 2026', period: 'Nov 2026', amount: 120, state: 'Paid' },
  { id: 'INV-2026-010', date: 'Oct 1, 2026', period: 'Oct 2026', amount: 105, state: 'Paid' },
  { id: 'INV-2026-009', date: 'Sep 1, 2026', period: 'Sep 2026', amount: 105, state: 'Refunded' },
  { id: 'INV-2026-008', date: 'Aug 1, 2026', period: 'Aug 2026', amount: 90, state: 'Paid' },
  { id: 'INV-2026-007', date: 'Jul 1, 2026', period: 'Jul 2026', amount: 90, state: 'Paid' },
];

const SEVERITY: Record<InvoiceState, 'success' | 'danger' | 'secondary'> = { Paid: 'success', Failed: 'danger', Refunded: 'secondary' };

const money = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The billing page of the account settings: the current plan with its next charge, usage of seats,
 * automation runs and storage against the limits, a plan change that compares plans by monthly or annual
 * billing, previews the charge today and blocks a downgrade that does not fit, payment cards with the
 * default one and an expiring warning, and the invoices with a failed payment to retry.
 */
@Component({
  selector: 'app-settings-billing-block',
  imports: [
    FormField,
    LucideCheck,
    LucideCircleAlert,
    LucideCreditCard,
    LucideDownload,
    CyrAlertComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDialogComponent,
    CyrInputMaskDirective,
    CyrInputTextComponent,
    CyrMeterGroupComponent,
    CyrProgressBarComponent,
    CyrRadioButtonComponent,
    CyrSelectButtonComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <header>
        <h2 class="text-2xl font-semibold tracking-tight">Settings</h2>
        <p class="mt-1 text-sm text-muted-foreground">Manage your account and how the workspace works for you.</p>
      </header>
      <cyr-tab-nav class="mt-6" ariaLabel="Settings">
        @for (tab of tabs; track tab) {
          <a cyrTabNavLink href="#" [active]="tab === 'Billing'" (click)="$event.preventDefault()">{{ tab }}</a>
        }
      </cyr-tab-nav>

      @if (failed()) {
        <div class="mt-8"><cyr-alert severity="danger" header="The December payment failed" description="The Visa ending 4242 was declined. Retry it or pay with another card before Dec 15 to keep Pro." /></div>
      }

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="billing-plan">
        <div>
          <h3 id="billing-plan" class="font-semibold">Plan</h3>
          <p class="mt-1 text-sm text-muted-foreground">Billed per member. Changes apply right away and are prorated.</p>
        </div>
        <div class="grid gap-6 rounded-lg border border-border p-5">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p class="flex items-center gap-2 text-lg font-semibold">{{ plan().name }}
                <cyr-badge size="sm" severity="secondary" [value]="cycle() === 'annual' ? 'Annual' : 'Monthly'" />
              </p>
              <p class="mt-1 text-sm text-muted-foreground">
                @if (plan().price) {
                  {{ money(seatPrice(plan(), cycle())) }} per member each month · {{ seatsUsed }} members · next charge {{ money(charge(plan(), cycle())) }} on {{ nextCharge() }}
                } @else {
                  No charges. Upgrade when you need more members or storage.
                }
              </p>
            </div>
            <cyr-button (pressed)="openPlans()">Change plan</cyr-button>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <div class="grid gap-2">
              <p class="flex flex-wrap justify-between gap-x-3 text-sm"><span id="usage-seats" class="font-medium">Members</span><span class="text-muted-foreground">{{ seatsUsed }} of {{ plan().seats }}</span></p>
              <cyr-progress-bar size="sm" ariaLabelledBy="usage-seats" [showValue]="false" [value]="percent(seatsUsed, plan().seats)" [severity]="percent(seatsUsed, plan().seats) >= 80 ? 'warn' : 'primary'" />
            </div>
            <div class="grid gap-2">
              <p class="flex flex-wrap justify-between gap-x-3 text-sm"><span id="usage-runs" class="font-medium">Automation runs</span><span class="text-muted-foreground">{{ runs.toLocaleString('en-US') }} of {{ plan().runs.toLocaleString('en-US') }} · resets Jan 1</span></p>
              <cyr-progress-bar size="sm" ariaLabelledBy="usage-runs" [showValue]="false" [value]="percent(runs, plan().runs)" [severity]="percent(runs, plan().runs) >= 80 ? 'warn' : 'primary'" />
            </div>
            <div class="grid gap-2 sm:col-span-2">
              <p class="flex flex-wrap justify-between gap-x-3 text-sm"><span class="font-medium">Storage</span><span class="text-muted-foreground">{{ storageUsed }} GB of {{ plan().storage }} GB</span></p>
              <cyr-meter-group unit=" GB" legendValue="value" [max]="plan().storage" [values]="storage" />
            </div>
          </div>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="billing-cards">
        <div>
          <h3 id="billing-cards" class="font-semibold">Payment methods</h3>
          <p class="mt-1 text-sm text-muted-foreground">The default card is charged first; the other one is the backup.</p>
        </div>
        <div class="grid gap-3">
          <ul class="divide-y divide-border rounded-lg border border-border">
            @for (card of cards(); track card.id) {
              <li class="flex flex-wrap items-center gap-4 p-4">
                <span class="grid size-10 shrink-0 place-items-center rounded-md bg-muted" aria-hidden="true"><svg lucideCreditCard size="18" /></span>
                <div class="min-w-0 flex-1 basis-56">
                  <p class="flex flex-wrap items-center gap-2 font-medium">{{ card.brand }} ending {{ card.last4 }}
                    @if (card.id === defaultCard()) { <cyr-badge size="sm" severity="secondary" value="Default" /> }
                  </p>
                  <p class="mt-0.5 flex items-center gap-1 text-sm" [class.text-muted-foreground]="!card.expiring" [class.text-amber-700]="card.expiring" [class.dark:text-amber-400]="card.expiring">
                    @if (card.expiring) { <svg lucideCircleAlert size="14" aria-hidden="true" /> }
                    Expires {{ card.expiry }}{{ card.expiring ? ', next month' : '' }}
                  </p>
                </div>
                <div class="flex gap-1">
                  @if (card.id !== defaultCard()) {
                    <cyr-button variant="ghost" [ariaLabel]="'Make default: ' + card.brand + ' ending ' + card.last4" (pressed)="defaultCard.set(card.id)">Make default</cyr-button>
                    <cyr-button variant="ghost" [ariaLabel]="'Remove ' + card.brand + ' ending ' + card.last4" (pressed)="removeCard(card)">Remove</cyr-button>
                  }
                </div>
              </li>
            }
          </ul>
          <div>
            <cyr-button variant="outline" (pressed)="addingCard.set(true)">Add a card</cyr-button>
          </div>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="billing-invoices">
        <div>
          <h3 id="billing-invoices" class="font-semibold">Invoices</h3>
          <p class="mt-1 text-sm text-muted-foreground">Sent to billing&#64;example.com when they are issued.</p>
        </div>
        <cyr-table #table caption="Invoices" size="sm" minWidth="36rem" [columns]="columns" [rows]="invoices()">
          <ng-template cyrTableCell="amount" [cyrTableCellOf]="table" let-invoice>{{ money(invoice.amount) }}</ng-template>
          <ng-template cyrTableCell="state" [cyrTableCellOf]="table" let-invoice>
            <cyr-badge size="sm" [value]="invoice.state" [severity]="severity[invoice.state]" />
          </ng-template>
          <ng-template cyrTableCell="actions" [cyrTableCellOf]="table" let-invoice>
            <span class="flex justify-end gap-1">
              @if (invoice.state === 'Failed') {
                <cyr-button size="sm" [loading]="retrying()" (pressed)="retry(invoice)">Retry payment</cyr-button>
              }
              <cyr-button size="icon" variant="ghost" [ariaLabel]="'Download ' + invoice.id" (pressed)="download(invoice)"><svg lucideDownload size="16" /></cyr-button>
            </span>
          </ng-template>
        </cyr-table>
      </section>
    </div>

    <cyr-dialog width="56rem" header="Change plan" [closeButtonProps]="{ disabled: switching() }" [closeOnEscape]="!switching()" [dismissableMask]="!switching()" [(visible)]="choosing">
      <div class="grid gap-5">
        <div class="flex flex-wrap items-center gap-3">
          <cyr-select-button ariaLabel="Billing" [disabled]="switching()" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="cycles" [(value)]="draftCycle" />
          <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Save 20% yearly</span>
        </div>
        <div class="grid gap-4 md:grid-cols-3" role="radiogroup" aria-label="Plans">
          @for (option of plans; track option.id) {
            @let current = option.id === planId() && draftCycle() === cycle();
            @let blocked = seatsUsed > option.seats;
            <div class="rounded-lg border p-4 transition-colors" [class.border-primary]="draftPlan() === option.id" [class.ring-1]="draftPlan() === option.id" [class.ring-primary]="draftPlan() === option.id" [class.border-border]="draftPlan() !== option.id">
              <cyr-radio-button class="w-full" name="plan" [value]="option.id" [disabled]="blocked || switching()" [(modelValue)]="draftPlan">
                <span class="flex flex-1 items-center justify-between gap-2 font-semibold">{{ option.name }}
                  @if (current) { <cyr-badge size="sm" severity="secondary" value="Current" /> }
                </span>
              </cyr-radio-button>
              <p class="mt-2 text-2xl font-semibold">{{ money(seatPrice(option, draftCycle())) }}<span class="text-sm font-normal text-muted-foreground"> / member / month</span></p>
              <p class="mt-1 text-xs text-muted-foreground">{{ option.price ? (draftCycle() === 'annual' ? 'Billed yearly' : 'Billed monthly') : 'Free forever' }}</p>
              <ul class="mt-4 grid gap-1.5 text-sm">
                @for (feature of option.features; track feature) {
                  <li class="flex gap-2"><svg lucideCheck size="16" class="mt-0.5 shrink-0 text-primary" aria-hidden="true" />{{ feature }}</li>
                }
              </ul>
              @if (blocked) {
                <p class="mt-4 text-xs text-red-700 dark:text-red-400">You have {{ seatsUsed }} members. Remove {{ seatsUsed - option.seats }} to switch.</p>
              }
            </div>
          }
        </div>
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-muted p-4">
          <p class="text-sm">{{ preview() }}</p>
          <div class="flex gap-2">
            <cyr-button variant="ghost" [disabled]="switching()" (pressed)="choosing.set(false)">Cancel</cyr-button>
            <cyr-button [disabled]="draftPlan() === planId() && draftCycle() === cycle()" [loading]="switching()" (pressed)="switchPlan()">Confirm change</cyr-button>
          </div>
        </div>
      </div>
    </cyr-dialog>

    <cyr-dialog width="28rem" header="Add a card" [(visible)]="addingCard">
      <form class="grid gap-4 sm:grid-cols-2" novalidate (submit)="saveCard($event)">
        <cyr-input-text class="sm:col-span-2" label="Card number" autocomplete="cc-number" inputmode="numeric" cyrInputMask="9999 9999 9999 9999" [formField]="cardForm.number" />
        <cyr-input-text label="Expiry" autocomplete="cc-exp" placeholder="MM/YY" cyrInputMask="99/99" [formField]="cardForm.expiry" />
        <cyr-input-text label="CVC" autocomplete="cc-csc" inputmode="numeric" cyrInputMask="999" [formField]="cardForm.cvc" />
        <div class="flex justify-end gap-2 sm:col-span-2">
          <cyr-button variant="ghost" (pressed)="addingCard.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [loading]="savingCard()">Add card</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class SettingsBillingBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);

  protected readonly tabs = TABS;
  protected readonly key = KEY;
  protected readonly plans = PLANS;
  protected readonly severity = SEVERITY;
  protected readonly money = money;
  protected readonly seatsUsed = SEATS_USED;
  protected readonly runs = 8240;
  protected readonly storageUsed = 61;
  protected readonly storage: CyrMeterItem[] = [
    { label: 'Files', value: 38 },
    { label: 'Attachments', value: 17 },
    { label: 'Backups', value: 6 },
  ];
  protected readonly cycles = [
    { label: 'Monthly', value: 'monthly' },
    { label: 'Yearly', value: 'annual' },
  ];
  protected readonly columns: CyrTableColumn<Invoice>[] = [
    { key: 'date', header: 'Date' },
    { key: 'id', header: 'Invoice' },
    { key: 'period', header: 'Period' },
    { key: 'amount', header: 'Amount', align: 'right' },
    { key: 'state', header: 'Status' },
    { key: 'actions', header: 'Actions', align: 'right' },
  ];

  protected readonly planId = signal<PlanId>('pro');
  protected readonly cycle = signal<Cycle>('monthly');
  protected readonly plan = computed(() => PLANS.find((plan) => plan.id === this.planId())!);
  protected readonly choosing = signal(false);
  protected readonly draftPlan = signal<PlanId>('pro');
  protected readonly draftCycle = signal<Cycle>('monthly');
  protected readonly switching = signal(false);
  protected readonly nextCharge = signal('Jan 1');

  protected readonly cards = signal<readonly Card[]>(CARDS);
  protected readonly defaultCard = signal(1);
  protected readonly addingCard = signal(false);
  protected readonly savingCard = signal(false);
  protected readonly card = signal({ number: '', expiry: '', cvc: '' });
  protected readonly cardForm = form(this.card, (path) => {
    required(path.number, { message: 'Enter the card number.' });
    validate(path.number, ({ value }) => (value().replace(/\D/g, '').length === 16 ? undefined : { kind: 'number', message: 'Enter the 16 digits of the card.' }));
    validate(path.expiry, ({ value }) => {
      const [month, year] = value().split('/').map(Number);
      if (!month || !year || month > 12) {
        return { kind: 'expiry', message: 'Enter the month and year, as MM/YY.' };
      }
      return year * 12 + month < 26 * 12 + 12 ? { kind: 'expired', message: 'This card has expired.' } : undefined;
    });
    validate(path.cvc, ({ value }) => (value().replace(/\D/g, '').length === 3 ? undefined : { kind: 'cvc', message: 'Enter the 3 digits on the back.' }));
  });

  protected readonly invoices = signal<readonly Invoice[]>(INVOICES);
  protected readonly retrying = signal(false);
  protected readonly failed = computed(() => this.invoices().some((invoice) => invoice.state === 'Failed'));

  protected readonly preview = computed(() => {
    const next = PLANS.find((plan) => plan.id === this.draftPlan())!;
    if (next.id === this.planId() && this.draftCycle() === this.cycle()) {
      return 'This is your current plan.';
    }
    if (!next.price) {
      return `You move to Free on Jan 1 and keep ${this.plan().name} until then. No refund for this month.`;
    }
    const today = Math.max(0, this.charge(next, this.draftCycle()) - this.charge(this.plan(), this.cycle()) * 0.5);
    const renews = this.draftCycle() === 'annual' ? 'then each year on Dec 15' : 'then each month on the 15th';
    return `You pay ${money(today)} today, prorated for the rest of the period, ${renews}: ${money(this.charge(next, this.draftCycle()))}.`;
  });

  protected seatPrice(plan: Plan, cycle: Cycle): number {
    return cycle === 'annual' ? plan.price * (1 - ANNUAL_OFF) : plan.price;
  }

  protected charge(plan: Plan, cycle: Cycle): number {
    return this.seatPrice(plan, cycle) * SEATS_USED * (cycle === 'annual' ? 12 : 1);
  }

  protected percent(value: number, max: number): number {
    return Math.min(100, Math.round((value / max) * 100));
  }

  protected openPlans(): void {
    this.draftPlan.set(this.planId());
    this.draftCycle.set(this.cycle());
    this.choosing.set(true);
  }

  protected async switchPlan(): Promise<void> {
    if (this.switching()) return;
    // What was confirmed, whatever changes while the payment is on its way.
    const plan = this.draftPlan();
    const cycle = this.draftCycle();
    this.switching.set(true);
    await wait(900);
    this.switching.set(false);
    this.planId.set(plan);
    this.cycle.set(cycle);
    this.nextCharge.set(cycle === 'annual' ? 'Dec 15, 2027' : 'Jan 15');
    this.choosing.set(false);
    this.notify('Plan changed', `You are on ${this.plan().name} now.`);
  }

  protected removeCard(card: Card): void {
    this.confirmation.confirm({
      key: KEY,
      header: `Remove the ${card.brand} ending ${card.last4}?`,
      message: 'It is no longer charged, not even as a backup.',
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => this.cards.update((list) => list.filter((item) => item.id !== card.id)),
    });
  }

  protected saveCard(event: Event): void {
    event.preventDefault();
    void submit(this.cardForm, async () => {
      const { number, expiry } = this.card();
      this.savingCard.set(true);
      await wait(900);
      this.savingCard.set(false);
      const id = Date.now();
      this.cards.update((list) => [...list, { id, brand: number.startsWith('5') ? 'Mastercard' : 'Visa', last4: number.replace(/\D/g, '').slice(-4), expiry }]);
      this.card.set({ number: '', expiry: '', cvc: '' });
      this.addingCard.set(false);
      this.notify('Card added', 'Make it the default to charge it first.');
      return undefined;
    });
  }

  protected async retry(invoice: Invoice): Promise<void> {
    const declined = this.defaultCard() === 1 && !this.cards().some((card) => card.id !== 1);
    this.retrying.set(true);
    await wait(1100);
    this.retrying.set(false);
    if (declined) {
      this.toasts.show({ key: KEY, title: 'Declined again', description: 'Add another card and retry.', severity: 'danger', life: 5000 });
      return;
    }
    this.invoices.update((list) => list.map((item) => (item.id === invoice.id ? { ...item, state: 'Paid' } : item)));
    this.notify('Payment received', `${invoice.id} is paid. Thanks.`);
  }

  protected download(invoice: Invoice): void {
    this.notify('Download started', `${invoice.id}.pdf`);
  }

  private notify(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
