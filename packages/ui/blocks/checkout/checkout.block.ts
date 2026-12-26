import { Component, computed, signal } from '@angular/core';
import { FormField, email, form, readonly, required, submit, validate } from '@angular/forms/signals';
import { LucideCircleAlert, LucideCircleCheck, LucideLock, LucidePackage, LucidePencil, LucideStore, LucideTag, LucideTrash2, LucideTruck } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDividerComponent,
  CyrInputMaskDirective,
  CyrInputNumberComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTextDirective,
} from '@ui';

type Section = 'contact' | 'delivery' | 'payment';

interface Contact {
  email: string;
  news: boolean;
}

interface Address {
  first: string;
  last: string;
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
}

interface Card {
  number: string;
  expiry: string;
  cvc: string;
  holder: string;
}

interface Line {
  id: string;
  name: string;
  variant: string;
  price: number;
  quantity: number;
  hex: string;
}

/** What was ordered, as it was when the payment started. */
interface Order {
  number: string;
  lines: Line[];
  total: number;
  contact: Contact;
  address: Address;
  mode: 'ship' | 'pickup';
  delivery: string;
}

const STATES = ['California', 'New York', 'Oregon', 'Texas', 'Washington'];
/** ZIP codes the block knows, to fill in the city and state as a lookup would. */
const ZIPS: Record<string, { city: string; state: string }> = {
  '97209': { city: 'Portland', state: 'Oregon' },
  '10001': { city: 'New York', state: 'New York' },
  '94103': { city: 'San Francisco', state: 'California' },
};
const SPEEDS = [
  { id: 'standard', label: 'Standard', when: 'Fri, Dec 18 to Tue, Dec 22', price: 8 },
  { id: 'express', label: 'Express', when: 'Wed, Dec 16', price: 18 },
  { id: 'nextday', label: 'Next morning', when: 'Wed, Dec 16 before 10 am', price: 29 },
];
const STORES = [
  { id: 'downtown', label: 'Downtown', when: '210 Market St · Ready in 2 hours' },
  { id: 'harbor', label: 'Harbor', when: '45 Pier Ave · Ready tomorrow' },
];
const FREE_SHIPPING = 150;
const TAX_RATE = 0.0825;
/** A card number ending in 0002 is declined, to show the error path. */
const DECLINED = '0002';
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A plain placeholder; replace it with a product photo. */
function photo(hex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><rect width="120" height="150" fill="#efede8"/><rect x="32" y="28" width="56" height="94" rx="8" fill="${hex}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

@Component({
  selector: 'app-checkout-block',
  imports: [
    FormField,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideLock,
    LucidePackage,
    LucidePencil,
    LucideStore,
    LucideTag,
    LucideTrash2,
    LucideTruck,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDividerComponent,
    CyrInputMaskDirective,
    CyrInputNumberComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="flex items-center justify-between border-b border-border pb-4">
      <span class="text-lg font-semibold tracking-tight">Northline</span>
      <span class="flex items-center gap-1.5 text-sm text-muted-foreground">
        <svg lucideLock size="14" aria-hidden="true"></svg>
        Secure checkout
      </span>
    </header>

    @if (order(); as placed) {
      <!-- Confirmation -->
      <div class="mx-auto flex w-full max-w-2xl flex-col gap-6 py-10">
        <div class="flex flex-col items-center gap-2 text-center" role="status">
          <svg lucideCircleCheck size="48" class="text-green-600" aria-hidden="true"></svg>
          <h2 class="text-2xl font-semibold tracking-tight">Thanks, {{ placed.address.first }}. Your order is placed.</h2>
          <p class="text-muted-foreground">Order <span class="font-medium text-foreground">{{ placed.number }}</span> · receipt sent to {{ placed.contact.email }}</p>
        </div>
        <ol class="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-3">
          <li class="flex flex-col gap-1">
            <span class="font-medium">1. Confirmed</span>
            <span class="text-muted-foreground">Payment of {{ fmt(placed.total) }} approved.</span>
          </li>
          <li class="flex flex-col gap-1">
            <span class="font-medium">2. {{ placed.mode === 'ship' ? 'Ships' : 'Ready' }}</span>
            <span class="text-muted-foreground">{{ placed.mode === 'ship' ? 'We email the tracking link today.' : 'We text you when it is ready.' }}</span>
          </li>
          <li class="flex flex-col gap-1">
            <span class="font-medium">3. {{ placed.mode === 'ship' ? 'Arrives' : 'Pick up' }}</span>
            <span class="text-muted-foreground">{{ placed.delivery }}</span>
          </li>
        </ol>
        @if (!accountMade()) {
          <form novalidate class="flex flex-col gap-3 rounded-lg bg-muted/50 p-4" (submit)="makeAccount($event)">
            <p class="font-medium">Save your details for next time</p>
            <p class="text-sm text-muted-foreground">Create an account with {{ placed.contact.email }} to track this order and check out faster.</p>
            <div class="flex flex-wrap items-end gap-2">
              <cyr-input-password class="min-w-56 flex-1" label="Password" autocomplete="new-password" [(value)]="password" />
              <cyr-button type="submit" label="Create account" [disabled]="password().length < 8" />
            </div>
          </form>
        } @else {
          <p class="text-center text-sm text-green-800 dark:text-green-300" role="status">Account created. This order is saved to it.</p>
        }
        <cyr-button class="self-center" variant="outline" label="Start a new order" (click)="restart()" />
      </div>
    } @else {
      <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div class="flex min-w-0 flex-col gap-4">
          <!-- 1. Contact -->
          <section class="rounded-lg border border-border" aria-labelledby="contact-title">
            <div class="flex items-center justify-between gap-2 p-4">
              <h3 id="contact-title" class="flex items-center gap-2 font-semibold">
                <span class="grid size-6 place-items-center rounded-full text-xs" [class]="stepClass('contact')">1</span>
                Contact
              </h3>
              @if (done().has('contact') && open() !== 'contact') {
                <cyr-button size="sm" variant="link" ariaLabel="Edit contact" [disabled]="placing()" (click)="open.set('contact')"><svg lucidePencil size="14" aria-hidden="true"></svg>Edit</cyr-button>
              }
            </div>
            @if (open() === 'contact') {
              <form novalidate class="flex flex-col gap-4 px-4 pb-4" (submit)="next($event, 'contact')">
                <p cyrText class="text-sm text-muted-foreground">Checking out as a guest. <a href="#">Sign in</a> for saved addresses.</p>
                <cyr-input-text label="Email" type="email" autocomplete="email" helpText="For the receipt and shipping updates." [formField]="contactForm.email" />
                <cyr-checkbox label="Email me about new arrivals and sales" [formField]="contactForm.news" />
                <cyr-button class="self-start" type="submit" label="Continue to delivery" />
              </form>
            } @else if (done().has('contact')) {
              <p class="px-4 pb-4 text-sm text-muted-foreground">{{ contact().email }}</p>
            }
          </section>

          <!-- 2. Delivery -->
          <section class="rounded-lg border border-border" aria-labelledby="delivery-title">
            <div class="flex items-center justify-between gap-2 p-4">
              <h3 id="delivery-title" class="flex items-center gap-2 font-semibold">
                <span class="grid size-6 place-items-center rounded-full text-xs" [class]="stepClass('delivery')">2</span>
                Delivery
              </h3>
              @if (done().has('delivery') && open() !== 'delivery') {
                <cyr-button size="sm" variant="link" ariaLabel="Edit delivery" [disabled]="placing()" (click)="open.set('delivery')"><svg lucidePencil size="14" aria-hidden="true"></svg>Edit</cyr-button>
              }
            </div>
            @if (open() === 'delivery') {
              <form novalidate class="flex flex-col gap-4 px-4 pb-4" (submit)="next($event, 'delivery')">
                <cyr-select-button ariaLabel="How to get it" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="modes" [(value)]="mode" />
                @if (mode() === 'ship') {
                  <div class="grid gap-4 sm:grid-cols-2">
                    <cyr-input-text label="First name" autocomplete="given-name" [formField]="addressForm.first" />
                    <cyr-input-text label="Last name" autocomplete="family-name" [formField]="addressForm.last" />
                    <cyr-input-text class="sm:col-span-2" label="Street address" autocomplete="address-line1" [formField]="addressForm.street" />
                    <cyr-input-text class="sm:col-span-2" label="Apartment, suite (optional)" autocomplete="address-line2" [formField]="addressForm.unit" />
                    <cyr-input-text label="ZIP code" autocomplete="postal-code" inputmode="numeric" helpText="Fills in the city. Try 97209." [formField]="addressForm.zip" (focusout)="lookupZip()" />
                    <cyr-input-text label="City" autocomplete="address-level2" [formField]="addressForm.city" />
                    <cyr-select label="State" placeholder="Choose a state" [options]="states" [formField]="addressForm.state" />
                    <cyr-input-text label="Phone" type="tel" autocomplete="tel" cyrInputMask="(999) 999-9999" helpText="Only for delivery questions." [formField]="addressForm.phone" />
                  </div>
                  <cyr-radio-group label="Shipping speed" [(value)]="speed">
                    @for (option of speeds; track option.id) {
                      <cyr-radio-button [option]="option.id">
                        <span>
                          <span class="flex flex-wrap items-center gap-2">
                            <span class="font-medium">{{ option.label }}</span>
                            @if (speedPrice(option.id) === 0) {
                              <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Free</span>
                            } @else {
                              <span class="text-sm tabular-nums">{{ fmt(speedPrice(option.id)) }}</span>
                            }
                          </span>
                          <span class="block text-xs text-muted-foreground">{{ option.when }}</span>
                        </span>
                      </cyr-radio-button>
                    }
                  </cyr-radio-group>
                } @else {
                  <cyr-radio-group label="Store" [(value)]="store">
                    @for (option of stores; track option.id) {
                      <cyr-radio-button [option]="option.id">
                        <span><span class="font-medium">{{ option.label }}</span> · {{ option.when }}</span>
                      </cyr-radio-button>
                    }
                  </cyr-radio-group>
                  <div class="grid gap-4 sm:grid-cols-2">
                    <cyr-input-text label="First name" autocomplete="given-name" [formField]="addressForm.first" />
                    <cyr-input-text label="Last name" autocomplete="family-name" [formField]="addressForm.last" />
                    <cyr-input-text class="sm:col-span-2" label="Phone" type="tel" autocomplete="tel" cyrInputMask="(999) 999-9999" helpText="We text you when it is ready." [formField]="addressForm.phone" />
                  </div>
                }
                <cyr-button class="self-start" type="submit" label="Continue to payment" />
              </form>
            } @else if (done().has('delivery')) {
              <div class="flex items-start gap-3 px-4 pb-4 text-sm text-muted-foreground">
                @if (mode() === 'ship') {
                  <svg lucideTruck size="16" class="mt-0.5" aria-hidden="true"></svg>
                  <p>{{ address().first }} {{ address().last }}, {{ address().street }}, {{ address().city }}, {{ address().state }} {{ address().zip }}<br />{{ deliveryText() }}</p>
                } @else {
                  <svg lucideStore size="16" class="mt-0.5" aria-hidden="true"></svg>
                  <p>Pick up at {{ deliveryText() }}</p>
                }
              </div>
            }
          </section>

          <!-- 3. Payment -->
          <section class="rounded-lg border border-border" aria-labelledby="payment-title">
            <div class="flex items-center gap-2 p-4">
              <h3 id="payment-title" class="flex items-center gap-2 font-semibold">
                <span class="grid size-6 place-items-center rounded-full text-xs" [class]="stepClass('payment')">3</span>
                Payment
              </h3>
            </div>
            @if (open() === 'payment') {
              <form novalidate class="flex flex-col gap-4 px-4 pb-4" (submit)="place($event)">
                @if (declined()) {
                  <div class="flex gap-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300" role="alert">
                    <svg lucideCircleAlert size="18" class="mt-0.5 shrink-0" aria-hidden="true"></svg>
                    <div>
                      <p class="font-semibold">Your card was declined</p>
                      <p>The bank did not approve the charge. Check the details, use another card or pay later. You were not charged.</p>
                    </div>
                  </div>
                }
                <cyr-radio-group label="Pay with" [disabled]="placing()" [(value)]="method">
                  <cyr-radio-button option="card">Credit or debit card</cyr-radio-button>
                  <cyr-radio-button option="later">4 interest-free payments of {{ fmt(total() / 4) }}</cyr-radio-button>
                </cyr-radio-group>
                @if (method() === 'card') {
                  <div class="grid gap-4 sm:grid-cols-2">
                    <cyr-input-text
                      class="sm:col-span-2"
                      label="Card number"
                      autocomplete="cc-number"
                      inputmode="numeric"
                      cyrInputMask="9999 9999 9999 9999"
                      helpText="Sample payment. A number ending in 0002 is declined."
                      [formField]="cardForm.number"
                    />
                    <cyr-input-text label="Expiry" placeholder="MM/YY" autocomplete="cc-exp" cyrInputMask="99/99" [formField]="cardForm.expiry" />
                    <cyr-input-text label="Security code" autocomplete="cc-csc" inputmode="numeric" cyrInputMask="999" [formField]="cardForm.cvc" />
                    <cyr-input-text class="sm:col-span-2" label="Name on card" autocomplete="cc-name" [formField]="cardForm.holder" />
                  </div>
                  @if (mode() === 'ship') {
                    <cyr-checkbox label="Billing address is the same as shipping" [disabled]="placing()" [(value)]="billingSame" />
                  }
                } @else {
                  <p class="rounded-md bg-muted/60 p-3 text-sm">
                    Pay {{ fmt(total() / 4) }} today and the rest every two weeks. You approve the plan in the next window. No interest, no fees when paid on time.
                  </p>
                }
                <cyr-button type="submit" size="lg" [loading]="placing()">
                  <svg lucideLock size="16" aria-hidden="true"></svg>
                  Place order · {{ fmt(total()) }}
                </cyr-button>
                <p class="text-xs text-muted-foreground">By placing the order you accept the terms of sale. Returns are free within 30 days.</p>
              </form>
            }
          </section>
        </div>

        <!-- Summary, editable without leaving checkout. -->
        <aside class="h-fit rounded-lg border border-border p-4 lg:sticky lg:top-4" aria-label="Order summary">
          <h3 class="flex items-center gap-2 font-semibold">
            <svg lucidePackage size="16" aria-hidden="true"></svg>
            Order summary ({{ count() }})
          </h3>
          <ul class="mt-3 flex flex-col gap-4">
            @for (line of lines(); track line.id) {
              <li class="flex gap-3">
                <img class="h-20 w-16 shrink-0 rounded object-cover" [src]="image(line.hex)" alt="" />
                <div class="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
                  <div class="flex justify-between gap-2">
                    <div class="min-w-0">
                      <p class="truncate font-medium">{{ line.name }}</p>
                      <p class="text-xs text-muted-foreground">{{ line.variant }}</p>
                    </div>
                    <span class="tabular-nums">{{ fmt(line.price * line.quantity) }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <cyr-input-number
                      class="w-28"
                      size="sm"
                      [ariaLabel]="'Quantity of ' + line.name"
                      [showButtons]="true"
                      buttonLayout="horizontal"
                      [min]="1"
                      [max]="10"
                      [disabled]="placing()"
                      [value]="line.quantity"
                      (valueChange)="setQuantity(line.id, $event)"
                    />
                    <cyr-button size="sm" variant="ghost" [ariaLabel]="'Remove ' + line.name" [disabled]="lines().length === 1 || placing()" (click)="remove(line.id)">
                      <svg lucideTrash2 size="14" aria-hidden="true"></svg>
                    </cyr-button>
                  </div>
                </div>
              </li>
            }
          </ul>
          <cyr-divider class="my-4" />
          @if (coupon()) {
            <p class="flex items-center justify-between text-sm" role="status">
              <span class="flex items-center gap-2 text-green-800 dark:text-green-300"><svg lucideTag size="14" aria-hidden="true"></svg>{{ coupon() }} · 10% off</span>
              <cyr-button buttonClass="!h-auto !px-0 !py-0" size="sm" variant="link" label="Remove" [disabled]="placing()" (click)="coupon.set('')" />
            </p>
          } @else {
            <form novalidate (submit)="applyCode($event)">
              <div class="flex items-end gap-2">
                <cyr-input-text class="flex-1" label="Promo code" placeholder="WELCOME10" [invalid]="codeError() !== ''" [disabled]="placing()" [(value)]="code" />
                <cyr-button type="submit" variant="outline" label="Apply" [disabled]="placing()" />
              </div>
              @if (codeError()) {
                <p class="mt-1.5 text-sm text-destructive" role="alert">{{ codeError() }}</p>
              }
            </form>
          }
          <dl class="mt-4 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
            <dt>Subtotal</dt>
            <dd class="text-right tabular-nums">{{ fmt(subtotal()) }}</dd>
            @if (discount() > 0) {
              <dt class="text-green-800 dark:text-green-300">Discount</dt>
              <dd class="text-right tabular-nums text-green-800 dark:text-green-300">-{{ fmt(discount()) }}</dd>
            }
            <dt>{{ mode() === 'ship' ? 'Shipping' : 'Pick up' }}</dt>
            <dd class="text-right tabular-nums">
              @if (shipping() === 0) {
                <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Free</span>
              } @else {
                {{ fmt(shipping()) }}
              }
            </dd>
            <dt>Tax</dt>
            <dd class="text-right tabular-nums">{{ fmt(tax()) }}</dd>
          </dl>
          <cyr-divider class="my-4" />
          <div class="flex items-baseline justify-between">
            <span class="font-semibold">Total</span>
            <span class="text-xl font-semibold tabular-nums">{{ fmt(total()) }}</span>
          </div>
        </aside>
      </div>
    }
  `,
})
export class CheckoutBlock {
  protected readonly states = STATES;
  protected readonly speeds = SPEEDS;
  protected readonly stores = STORES;
  protected readonly modes = [
    { label: 'Ship it', value: 'ship' },
    { label: 'Pick up in store', value: 'pickup' },
  ];

  protected readonly open = signal<Section>('contact');
  /** Sections closed with their button. One counts as done only while its fields stay valid. */
  private readonly confirmed = signal(new Set<Section>());
  protected readonly done = computed(() => new Set([...this.confirmed()].filter((section) => this.isValid(section))));
  protected readonly mode = signal<'ship' | 'pickup'>('ship');
  protected readonly speed = signal('standard');
  protected readonly store = signal('downtown');
  protected readonly method = signal<'card' | 'later'>('card');
  protected readonly billingSame = signal(true);
  protected readonly placing = signal(false);
  protected readonly declined = signal(false);
  protected readonly order = signal<Order | null>(null);
  protected readonly password = signal('');
  protected readonly accountMade = signal(false);
  protected readonly code = signal('');
  protected readonly coupon = signal('');
  protected readonly codeError = signal('');

  protected readonly lines = signal<Line[]>([
    { id: 'l1', name: 'Chore jacket in organic canvas', variant: 'Navy · M', price: 159, quantity: 1, hex: '#1f3352' },
    { id: 'l2', name: 'Merino crewneck', variant: 'Rust · L', price: 99, quantity: 1, hex: '#a5512e' },
    { id: 'l3', name: 'Heavyweight tee', variant: 'Ecru · M', price: 29, quantity: 2, hex: '#e8dfcc' },
  ]);

  protected readonly contact = signal<Contact>({ email: '', news: false });
  protected readonly contactForm = form(this.contact, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter an email such as name@example.com.' });
  });

  protected readonly address = signal<Address>({ first: '', last: '', street: '', unit: '', city: '', state: '', zip: '', phone: '' });
  protected readonly addressForm = form(this.address, (path) => {
    const ship = () => this.mode() === 'ship';
    required(path.first, { message: 'Enter the first name.' });
    required(path.last, { message: 'Enter the last name.' });
    validate(path.street, ({ value }) => (!ship() || value().trim() ? undefined : { kind: 'street', message: 'Enter the street and number.' }));
    validate(path.zip, ({ value }) => (!ship() || /^\d{5}$/.test(value()) ? undefined : { kind: 'zip', message: 'Enter the 5 digits of the ZIP code.' }));
    validate(path.city, ({ value }) => (!ship() || value().trim() ? undefined : { kind: 'city', message: 'Enter the city.' }));
    validate(path.state, ({ value }) => (!ship() || value() ? undefined : { kind: 'state', message: 'Choose the state.' }));
    validate(path.phone, ({ value }) => (value().replace(/\D/g, '').length === 10 ? undefined : { kind: 'phone', message: 'Enter the 10 digits of the phone.' }));
  });

  protected readonly card = signal<Card>({ number: '', expiry: '', cvc: '', holder: '' });
  protected readonly cardForm = form(this.card, (path) => {
    readonly(path, { when: () => this.placing() });
    const paying = () => this.method() === 'card';
    validate(path.number, ({ value }) => (!paying() || value().replace(/\D/g, '').length === 16 ? undefined : { kind: 'number', message: 'Enter the 16 digits of the card.' }));
    validate(path.expiry, ({ value }) => {
      if (!paying()) {
        return undefined;
      }
      const match = /^(0[1-9]|1[0-2])\/(\d\d)$/.exec(value());
      if (!match) {
        return { kind: 'expiry', message: 'Enter the month and year, as 08/28.' };
      }
      return Number(match[2]) < 26 || (Number(match[2]) === 26 && Number(match[1]) < 12) ? { kind: 'expired', message: 'This card has expired.' } : undefined;
    });
    validate(path.cvc, ({ value }) => (!paying() || /^\d{3}$/.test(value()) ? undefined : { kind: 'cvc', message: 'Enter the 3 digits on the back.' }));
    validate(path.holder, ({ value }) => (!paying() || value().trim() ? undefined : { kind: 'holder', message: 'Enter the name as it is on the card.' }));
  });

  protected readonly count = computed(() => this.lines().reduce((sum, l) => sum + l.quantity, 0));
  protected readonly subtotal = computed(() => this.lines().reduce((sum, l) => sum + l.price * l.quantity, 0));
  protected readonly discount = computed(() => (this.coupon() ? Math.round(this.subtotal() * 10) / 100 : 0));
  protected readonly shipping = computed(() => (this.mode() === 'pickup' ? 0 : this.speedPrice(this.speed())));
  protected readonly tax = computed(() => Math.round((this.subtotal() - this.discount()) * TAX_RATE * 100) / 100);
  protected readonly total = computed(() => this.subtotal() - this.discount() + this.shipping() + this.tax());

  protected readonly deliveryText = computed(() => {
    if (this.mode() === 'pickup') {
      const store = STORES.find((s) => s.id === this.store()) ?? STORES[0];
      return `${store.label}, ${store.when}`;
    }
    const speed = SPEEDS.find((s) => s.id === this.speed()) ?? SPEEDS[0];
    return `${speed.label}: ${speed.when}`;
  });

  protected speedPrice(id: string): number {
    const speed = SPEEDS.find((s) => s.id === id);
    if (!speed) {
      return 0;
    }
    return speed.id === 'standard' && this.subtotal() - this.discount() >= FREE_SHIPPING ? 0 : speed.price;
  }

  protected stepClass(section: Section): string {
    if (this.done().has(section) && this.open() !== section) {
      return 'bg-green-600 text-white';
    }
    return this.open() === section ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground';
  }

  protected image(hex: string): string {
    return photo(hex);
  }

  protected fmt(value: number): string {
    return money.format(value);
  }

  protected lookupZip(): void {
    const found = ZIPS[this.address().zip];
    if (found) {
      this.address.update((a) => ({ ...a, city: a.city || found.city, state: a.state || found.state }));
    }
  }

  /** Closes a section once its fields are valid and opens the next one not done yet. */
  protected next(event: Event, section: 'contact' | 'delivery'): void {
    event.preventDefault();
    const finish = async () => {
      this.confirmed.update((set) => new Set(set).add(section));
      const order: Section[] = ['contact', 'delivery', 'payment'];
      this.open.set(order.find((s) => s !== section && !this.done().has(s)) ?? 'payment');
      return undefined;
    };
    void (section === 'contact' ? submit(this.contactForm, finish) : submit(this.addressForm, finish));
  }

  /** Whether the fields of a section can be ordered with, however the section was left. */
  private isValid(section: Section): boolean {
    switch (section) {
      case 'contact':
        return this.contactForm().valid();
      case 'delivery':
        return this.addressForm().valid() && (this.mode() === 'ship' ? SPEEDS.some((s) => s.id === this.speed()) : STORES.some((s) => s.id === this.store()));
      default:
        return this.method() === 'later' || this.cardForm().valid();
    }
  }

  protected async place(event: Event): Promise<void> {
    event.preventDefault();
    if (this.placing()) {
      return;
    }
    // Every section is checked again, not only the one on screen. The first with a problem opens with its errors.
    const fields = { contact: this.contactForm, delivery: this.addressForm, payment: this.cardForm };
    const wrong = (['contact', 'delivery', 'payment'] as const).find((section) => !this.isValid(section));
    if (wrong) {
      this.open.set(wrong);
      fields[wrong]().markAsTouched();
      return;
    }
    // The order is fixed before the wait: what is charged is the total that was on the button.
    const card = this.method() === 'card' ? this.card().number.replace(/\D/g, '') : '';
    const order: Order = {
      number: `NL-${48210 + this.count()}`,
      lines: this.lines(),
      total: this.total(),
      contact: this.contact(),
      address: this.address(),
      mode: this.mode(),
      delivery: this.deliveryText(),
    };
    this.placing.set(true);
    this.declined.set(false);
    await wait(1200);
    this.placing.set(false);
    if (card.endsWith(DECLINED)) {
      this.declined.set(true);
      return;
    }
    this.order.set(order);
  }

  protected setQuantity(id: string, quantity: number | null): void {
    this.lines.update((lines) => lines.map((l) => (l.id === id ? { ...l, quantity: Math.max(1, quantity ?? 1) } : l)));
  }

  protected remove(id: string): void {
    this.lines.update((lines) => lines.filter((l) => l.id !== id));
  }

  protected applyCode(event: Event): void {
    event.preventDefault();
    if (this.code().trim().toUpperCase() !== 'WELCOME10') {
      this.codeError.set('This code does not exist or has expired.');
      return;
    }
    this.codeError.set('');
    this.coupon.set('WELCOME10');
    this.code.set('');
  }

  protected makeAccount(event: Event): void {
    event.preventDefault();
    this.accountMade.set(true);
  }

  protected restart(): void {
    this.order.set(null);
    this.declined.set(false);
    this.confirmed.set(new Set());
    this.open.set('contact');
    this.card.set({ number: '', expiry: '', cvc: '', holder: '' });
  }
}
