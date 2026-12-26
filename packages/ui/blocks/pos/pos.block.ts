import { Component, computed, inject, signal } from '@angular/core';
import { LucideBanknote, LucideCircleCheck, LucideCreditCard, LucideGift, LucideMinus, LucidePause, LucidePlus, LucidePrinter, LucideScanBarcode, LucideTrash2, LucideX } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrSelectButtonComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

interface Product {
  code: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  hex: string;
}

interface Line {
  /** Product and options: the same drink with other options is another line. */
  key: string;
  code: string;
  /** Options chosen, such as "Large" or "Oat milk". */
  mods: readonly string[];
  /** Price the options add to each unit. */
  extra: number;
  quantity: number;
  /** Percent off this line. */
  off: number;
}

type Method = 'Cash' | 'Card' | 'Gift card';

interface Tender {
  method: Method;
  amount: number;
}

interface Held {
  id: number;
  label: string;
  lines: readonly Line[];
}

const KEY = 'pos';
const TAX = 0.0825;
const OPENING_CASH = 150;

const PRODUCTS: Product[] = [
  { code: '7501', name: 'Espresso', category: 'Coffee', price: 3, stock: 999, hex: '#6b4226' },
  { code: '7502', name: 'Flat white', category: 'Coffee', price: 4.5, stock: 999, hex: '#a47148' },
  { code: '7503', name: 'Cold brew', category: 'Coffee', price: 5, stock: 14, hex: '#3d2b1f' },
  { code: '7504', name: 'Latte', category: 'Coffee', price: 4.75, stock: 999, hex: '#c8a27a' },
  { code: '7511', name: 'Matcha latte', category: 'Tea', price: 5.5, stock: 999, hex: '#7fa650' },
  { code: '7512', name: 'Chai', category: 'Tea', price: 4.75, stock: 999, hex: '#b5651d' },
  { code: '7521', name: 'Butter croissant', category: 'Bakery', price: 3.75, stock: 6, hex: '#e0a96d' },
  { code: '7522', name: 'Almond croissant', category: 'Bakery', price: 4.5, stock: 2, hex: '#d9b38c' },
  { code: '7523', name: 'Banana bread', category: 'Bakery', price: 3.5, stock: 0, hex: '#a0714f' },
  { code: '7524', name: 'Blueberry muffin', category: 'Bakery', price: 3.25, stock: 9, hex: '#5b6bb0' },
  { code: '7531', name: 'House beans 12 oz', category: 'Retail', price: 16, stock: 11, hex: '#4a3728' },
  { code: '7532', name: 'Ceramic mug', category: 'Retail', price: 18, stock: 4, hex: '#2f4858' },
];

const CATEGORIES = ['All', 'Coffee', 'Tea', 'Bakery', 'Retail'];
const TONES: Record<string, string> = { Coffee: '#7c4a2d', Tea: '#4d7c0f', Bakery: '#d97706', Retail: '#475569' };
const SIZES = [
  { label: 'Small', extra: -0.5 },
  { label: 'Regular', extra: 0 },
  { label: 'Large', extra: 0.75 },
];
const MILKS = [
  { label: 'Whole', extra: 0 },
  { label: 'Skim', extra: 0 },
  { label: 'Oat', extra: 0.6 },
  { label: 'Almond', extra: 0.6 },
];
/** Drinks made at the bar take options; the rest goes straight to the ticket. */
const MADE = ['Coffee', 'Tea'];
const NO_MILK = ['7501', '7503'];

const money = (value: number) => `$${value.toFixed(2)}`;
const round = (value: number) => Math.round(value * 100) / 100;
const paid = (tenders: readonly Tender[]) => round(tenders.reduce((sum, tender) => sum + tender.amount, 0));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A point of sale for a counter with a touch screen: products by category or by scanning a code, large
 * tiles with stock, a ticket with quantities and a discount per line, sales put on hold and resumed,
 * payment split between cash, card and gift card with quick cash amounts and the change, the receipt,
 * and closing the register with the counted cash against the expected. A sale is charged once: its
 * payments stay with it when the dialog closes, and the ticket is locked until it is paid or they are
 * given back.
 */
@Component({
  selector: 'app-pos-block',
  imports: [
    LucideBanknote,
    LucideCircleCheck,
    LucideCreditCard,
    LucideGift,
    LucideMinus,
    LucidePause,
    LucidePlus,
    LucidePrinter,
    LucideScanBarcode,
    LucideTrash2,
    LucideX,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section class="min-w-0" aria-labelledby="pos-products">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pos-products" class="text-xl font-semibold">Register 1</h2>
            <p class="text-sm text-muted-foreground">Cashier: Avery · opened 7:02 AM · {{ sales() }} sales</p>
          </div>
          <cyr-button variant="outline" [disabled]="locked()" (pressed)="openClose()">Close register</cyr-button>
        </div>

        <form class="mt-4 flex items-end gap-2" novalidate (submit)="scan($event)">
          <cyr-input-text class="min-w-0 flex-1" icon="search" ariaLabel="Scan a code or search" placeholder="Scan a code or type a name (try 7521)" [invalid]="!!scanError()" [invalidText]="scanError()" [(value)]="query" />
          <cyr-button type="submit" variant="outline" ariaLabel="Add the scanned code"><svg lucideScanBarcode size="18" /></cyr-button>
        </form>

        <cyr-select-button class="mt-3 block max-w-full overflow-x-auto" ariaLabel="Category" [allowEmpty]="false" [options]="categories" [(value)]="category" />

        <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-label="Products">
          @for (product of shown(); track product.code) {
            @let left = product.stock - inTicket(product.code);
            <li>
              <cyr-button variant="outline" [fluid]="true" buttonClass="!h-full !min-h-28 !flex-col !items-start !justify-between !gap-0.5 !p-3 !text-left" [disabled]="left <= 0 || locked()" (pressed)="add(product)">
                <span class="mb-2 block h-1.5 w-10 rounded-full" [style.background]="tones[product.category]" aria-hidden="true"></span>
                <span class="block w-full truncate text-base font-medium">{{ product.name }}</span>
                <span class="block text-xs font-normal text-muted-foreground">{{ made.includes(product.category) ? 'Size and milk' : product.category }}</span>
                <span class="flex w-full items-center justify-between gap-2 text-sm">
                  <span class="tabular-nums">{{ money(product.price) }}</span>
                  @if (left <= 0) {
                    <span class="text-xs text-destructive">Sold out</span>
                  } @else if (left <= 5) {
                    <span class="text-xs text-amber-700 dark:text-amber-400">{{ left }} left</span>
                  }
                </span>
              </cyr-button>
            </li>
          } @empty {
            <li class="col-span-full rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No products match “{{ query() }}”.</li>
          }
        </ul>
      </section>

      <aside class="flex min-w-0 flex-col rounded-xl border border-border lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]" aria-labelledby="pos-ticket">
        <div class="flex items-center justify-between gap-2 border-b border-border p-4">
          <h3 id="pos-ticket" class="font-semibold">Sale #{{ 1001 + sales() }}</h3>
          <div class="flex gap-1">
            @if (held().length) {
              <cyr-button size="sm" variant="ghost" [disabled]="locked()" (pressed)="resume()">Resume ({{ held().length }})</cyr-button>
            }
            <cyr-button size="sm" variant="ghost" [disabled]="!lines().length || locked()" (pressed)="hold()"><svg lucidePause size="14" aria-hidden="true" />Hold</cyr-button>
          </div>
        </div>

        <div class="grid gap-3 border-b border-border p-4">
          <cyr-select-button ariaLabel="Order type" [allowEmpty]="false" [options]="orderTypes" [(value)]="orderType" />
          @if (customer(); as who) {
            <div class="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2 text-sm">
              <span><span class="font-medium">{{ who.name }}</span><span class="block text-xs text-muted-foreground">{{ who.stamps }} of 10 stamps · free drink at 10</span></span>
              <cyr-button size="icon" variant="ghost" ariaLabel="Remove the customer" (pressed)="customer.set(null)"><svg lucideX size="14" /></cyr-button>
            </div>
          } @else {
            <form class="flex items-end gap-2" novalidate (submit)="findCustomer($event)">
              <cyr-input-text class="min-w-0 flex-1" size="sm" type="tel" ariaLabel="Customer phone" placeholder="Customer phone for stamps" [invalid]="!!customerError()" [invalidText]="customerError()" [(value)]="phone" />
              <cyr-button type="submit" size="sm" variant="outline">Add</cyr-button>
            </form>
          }
        </div>

        <ul class="min-h-40 flex-1 divide-y divide-border overflow-y-auto" aria-live="polite">
          @for (line of lines(); track line.key) {
            @let product = byCode(line.code);
            <li class="grid gap-2 p-4">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="truncate font-medium">{{ product.name }}</p>
                  @if (line.mods.length) { <p class="text-sm">{{ line.mods.join(' · ') }}</p> }
                  <p class="text-sm text-muted-foreground tabular-nums">{{ money(product.price + line.extra) }} each
                    @if (line.off) { <span class="text-green-700 dark:text-green-400"> · {{ line.off }}% off</span> }
                  </p>
                </div>
                <span class="font-medium tabular-nums">{{ money(lineTotal(line)) }}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1">
                  <cyr-button size="icon" variant="outline" [disabled]="locked()" [ariaLabel]="'One less ' + product.name" (pressed)="step(line.key, -1)"><svg lucideMinus size="16" /></cyr-button>
                  <span class="w-8 text-center font-medium tabular-nums" [attr.aria-label]="'Quantity ' + line.quantity">{{ line.quantity }}</span>
                  <cyr-button size="icon" variant="outline" [disabled]="inTicket(line.code) >= product.stock || locked()" [ariaLabel]="'One more ' + product.name" (pressed)="step(line.key, 1)"><svg lucidePlus size="16" /></cyr-button>
                </div>
                <div class="flex gap-1">
                  <cyr-button size="sm" variant="ghost" [disabled]="locked()" [ariaPressed]="line.off > 0" (pressed)="toggleOff(line.key)">{{ line.off ? 'Remove 10%' : '10% off' }}</cyr-button>
                  <cyr-button size="icon" variant="ghost" [disabled]="locked()" [ariaLabel]="'Remove ' + product.name" (pressed)="removeLine(line.key)"><svg lucideTrash2 size="16" /></cyr-button>
                </div>
              </div>
            </li>
          } @empty {
            <li class="grid h-full min-h-40 place-items-center p-6 text-center text-sm text-muted-foreground">Tap a product or scan a code to start a sale.</li>
          }
        </ul>

        <dl class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border p-4 text-sm tabular-nums">
          <dt class="text-muted-foreground">Subtotal</dt><dd class="text-right">{{ money(totals().subtotal) }}</dd>
          @if (totals().discount) {
            <dt class="text-muted-foreground">Discounts</dt><dd class="text-right text-green-700 dark:text-green-400">−{{ money(totals().discount) }}</dd>
          }
          <dt class="text-muted-foreground">Tax 8.25%</dt><dd class="text-right">{{ money(totals().tax) }}</dd>
          <dt class="pt-1 text-base font-semibold">Total</dt><dd class="pt-1 text-right text-base font-semibold">{{ money(totals().total) }}</dd>
          @if (tenders().length) {
            @for (tender of tenders(); track $index) {
              <dt class="text-muted-foreground">{{ tender.method }}</dt><dd class="text-right">−{{ money(tender.amount) }}</dd>
            }
            <dt class="font-medium">Left to pay</dt><dd class="text-right font-medium">{{ money(remaining()) }}</dd>
          }
        </dl>
        <div class="grid grid-cols-[auto_1fr] gap-2 p-4 pt-0">
          <cyr-button size="lg" variant="ghost" [disabled]="!lines().length || locked()" ariaLabel="Clear the sale" (pressed)="lines.set([])"><svg lucideX size="18" /></cyr-button>
          <cyr-button size="lg" [fluid]="true" [disabled]="!lines().length" (pressed)="openPay()">Charge {{ money(remaining()) }}</cyr-button>
        </div>
      </aside>
    </div>

    <cyr-dialog width="34rem" [header]="receipt() ? 'Sale complete' : 'Charge ' + money(totals().total)" [closeGuard]="canClose" [(visible)]="paying" (onHide)="receipt.set(null)">
      @if (receipt(); as done) {
        <div class="grid justify-items-center gap-4 text-center">
          <svg lucideCircleCheck size="48" class="text-green-600 dark:text-green-400" aria-hidden="true" />
          @if (done.change > 0) {
            <p class="text-sm text-muted-foreground">Change due</p>
            <p class="text-4xl font-semibold tabular-nums">{{ money(done.change) }}</p>
          } @else {
            <p class="text-lg font-medium">Paid {{ money(done.total) }}</p>
          }
          <p class="text-sm text-muted-foreground">{{ done.methods }} · {{ done.orderType }} · receipt #{{ done.number }}</p>
          @if (done.stamps !== null) {
            <p class="rounded-md bg-green-50 px-3 py-1.5 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-300">{{ done.stamps >= 10 ? 'Card full: the next drink is free' : 'Stamp added: ' + done.stamps + ' of 10' }}</p>
          }
          <div class="grid w-full grid-cols-2 gap-2">
            <cyr-button variant="outline" (pressed)="notify('Receipt printed', 'Receipt #' + done.number)"><svg lucidePrinter size="16" aria-hidden="true" />Print receipt</cyr-button>
            <cyr-button variant="outline" (pressed)="notify('Receipt sent', 'By email to the customer.')">Email receipt</cyr-button>
          </div>
          <cyr-button size="lg" [fluid]="true" class="w-full" (pressed)="paying.set(false)">New sale</cyr-button>
        </div>
      } @else {
        <div class="grid gap-4">
          <div class="grid grid-cols-3 gap-2" role="group" aria-label="Payment method">
            @for (option of methods; track option) {
              <cyr-button size="lg" [fluid]="true" [variant]="method() === option ? 'primary' : 'outline'" [ariaPressed]="method() === option" [disabled]="processing()" buttonClass="!h-16 !flex-col !gap-1 !px-2" (pressed)="chooseMethod(option)">
                @switch (option) {
                  @case ('Cash') { <svg lucideBanknote size="20" aria-hidden="true" /> }
                  @case ('Card') { <svg lucideCreditCard size="20" aria-hidden="true" /> }
                  @default { <svg lucideGift size="20" aria-hidden="true" /> }
                }
                {{ option }}
              </cyr-button>
            }
          </div>

          <cyr-input-number label="Amount" mode="currency" currency="USD" locale="en-US" [min]="0" [disabled]="processing()" [helpText]="method() === 'Cash' ? 'More than the balance gives change.' : 'Up to the balance. Pay the rest another way.'" [(value)]="amount" />
          @if (method() === 'Cash') {
            <div class="grid grid-cols-4 gap-2" role="group" aria-label="Quick amounts">
              @for (quick of quickCash(); track quick) {
                <cyr-button variant="secondary" [disabled]="processing()" (pressed)="amount.set(quick)">{{ quick === remaining() ? 'Exact' : money(quick) }}</cyr-button>
              }
            </div>
          }

          @if (tenders().length) {
            <ul class="grid gap-1 rounded-lg bg-muted p-3 text-sm">
              @for (tender of tenders(); track $index) {
                <li class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-1">
                    {{ tender.method }}
                    <cyr-button size="icon" variant="ghost" buttonClass="!size-7" [disabled]="processing()" [ariaLabel]="'Give back the ' + tender.method.toLowerCase() + ' payment of ' + money(tender.amount)" (pressed)="giveBack($index)"><svg lucideX size="14" /></cyr-button>
                  </span>
                  <span class="tabular-nums">{{ money(tender.amount) }}</span>
                </li>
              }
              <li class="flex justify-between border-t border-border pt-1 font-medium"><span>Left to pay</span><span class="tabular-nums">{{ money(remaining()) }}</span></li>
            </ul>
          }
          @if (payError()) {
            <p class="text-sm text-destructive" role="alert">{{ payError() }}</p>
          }
          <cyr-button size="lg" [fluid]="true" [loading]="processing()" [disabled]="!amount()" (pressed)="takeTender()">
            {{ method() === 'Card' ? 'Charge card' : 'Take' }} {{ money(amount() ?? 0) }}
          </cyr-button>
        </div>
      }
    </cyr-dialog>

    <cyr-dialog width="30rem" header="Close register" [(visible)]="closing">
      <div class="grid gap-4">
        <dl class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm tabular-nums">
          <dt class="text-muted-foreground">Opening cash</dt><dd class="text-right">{{ money(opening) }}</dd>
          <dt class="text-muted-foreground">Cash sales</dt><dd class="text-right">{{ money(cashTaken()) }}</dd>
          <dt class="text-muted-foreground">Card and gift card</dt><dd class="text-right">{{ money(otherTaken()) }}</dd>
          <dt class="font-medium">Expected in drawer</dt><dd class="text-right font-medium">{{ money(expected()) }}</dd>
        </dl>
        <cyr-input-number label="Counted cash" mode="currency" currency="USD" locale="en-US" [min]="0" [(value)]="counted" />
        @if (counted() !== null) {
          @let diff = round((counted() ?? 0) - expected());
          <p class="flex items-center justify-between rounded-md px-3 py-2 text-sm" [class]="diff === 0 ? 'bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'" role="status">
            <span>{{ diff === 0 ? 'The drawer matches' : diff > 0 ? 'Over' : 'Short' }}</span>
            @if (diff !== 0) { <span class="font-medium tabular-nums">{{ money(diff < 0 ? -diff : diff) }}</span> }
          </p>
        }
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="closing.set(false)">Cancel</cyr-button>
          <cyr-button [disabled]="counted() === null" (pressed)="closeRegister()">Close and print report</cyr-button>
        </div>
      </div>
    </cyr-dialog>

    <cyr-dialog width="28rem" [header]="customizing()?.name ?? ''" [(visible)]="customizeOpen">
      @if (customizing(); as product) {
        <div class="grid gap-5">
          <div class="grid gap-2">
            <span id="pos-size" class="text-sm font-medium">Size</span>
            <cyr-select-button ariaLabelledBy="pos-size" [allowEmpty]="false" optionLabel="text" optionValue="label" [options]="sizeOptions" [(value)]="size" />
          </div>
          @if (!noMilk.includes(product.code)) {
            <div class="grid gap-2">
              <span id="pos-milk" class="text-sm font-medium">Milk</span>
              <cyr-select-button ariaLabelledBy="pos-milk" [allowEmpty]="false" optionLabel="text" optionValue="label" [options]="milkOptions" [(value)]="milk" />
            </div>
          }
          @if (product.category === 'Coffee') {
            <cyr-checkbox label="Extra shot · +$1.00" [(value)]="extraShot" />
          }
          <cyr-input-text label="Note for the bar (optional)" placeholder="Extra hot, half sweet…" [(value)]="barNote" />
          <cyr-button size="lg" [fluid]="true" (pressed)="addCustomized()">Add · {{ money(product.price + optionsExtra()) }}</cyr-button>
        </div>
      }
    </cyr-dialog>

    <cyr-toast [key]="key" />
  `,
})
export class PosBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly key = KEY;
  protected readonly money = money;
  protected readonly round = round;
  protected readonly categories = CATEGORIES;
  protected readonly methods: Method[] = ['Cash', 'Card', 'Gift card'];
  protected readonly opening = OPENING_CASH;

  protected readonly query = signal('');
  protected readonly scanError = signal('');
  protected readonly category = signal('All');
  protected readonly tones = TONES;
  protected readonly made = MADE;
  protected readonly noMilk = NO_MILK;
  protected readonly orderTypes = ['For here', 'To go'];
  protected readonly sizeOptions = SIZES.map((item) => ({ label: item.label, text: item.extra ? `${item.label} ${item.extra > 0 ? '+' : '−'}${money(Math.abs(item.extra))}` : item.label }));
  protected readonly milkOptions = MILKS.map((item) => ({ label: item.label, text: item.extra ? `${item.label} +${money(item.extra)}` : item.label }));
  protected readonly lines = signal<readonly Line[]>([
    { key: '7502|Large|Oat', code: '7502', mods: ['Large', 'Oat milk'], extra: 1.35, quantity: 2, off: 0 },
    { key: '7521', code: '7521', mods: [], extra: 0, quantity: 1, off: 0 },
  ]);
  protected readonly orderType = signal('For here');
  protected readonly phone = signal('');
  protected readonly customerError = signal('');
  protected readonly customer = signal<{ name: string; stamps: number } | null>(null);
  protected readonly customizeOpen = signal(false);
  protected readonly customizing = signal<Product | null>(null);
  protected readonly size = signal('Regular');
  protected readonly milk = signal('Whole');
  protected readonly extraShot = signal(false);
  protected readonly barNote = signal('');
  protected readonly optionsExtra = computed(() => {
    const product = this.customizing();
    const size = SIZES.find((item) => item.label === this.size())?.extra ?? 0;
    const milk = product && !NO_MILK.includes(product.code) ? (MILKS.find((item) => item.label === this.milk())?.extra ?? 0) : 0;
    return round(size + milk + (this.extraShot() && product?.category === 'Coffee' ? 1 : 0));
  });
  protected readonly held = signal<readonly Held[]>([]);
  protected readonly sales = signal(37);
  private holdSequence = 0;

  protected readonly paying = signal(false);
  protected readonly method = signal<Method>('Cash');
  protected readonly amount = signal<number | null>(null);
  protected readonly tenders = signal<readonly Tender[]>([]);
  protected readonly processing = signal(false);
  /** The ticket cannot change once money was taken for it, or while it is being taken. */
  protected readonly locked = computed(() => this.processing() || this.tenders().length > 0);
  protected readonly canClose = () => !this.processing();
  protected readonly payError = signal('');
  protected readonly receipt = signal<{ total: number; change: number; methods: string; number: number; orderType: string; stamps: number | null } | null>(null);
  protected readonly cashTaken = signal(412.75);
  protected readonly otherTaken = signal(1268.4);

  protected readonly closing = signal(false);
  protected readonly counted = signal<number | null>(null);

  protected readonly shown = computed(() => {
    const query = this.query().trim().toLowerCase();
    return PRODUCTS.filter(
      (product) =>
        (this.category() === 'All' || product.category === this.category()) &&
        (!query || product.name.toLowerCase().includes(query) || product.code.startsWith(query)),
    );
  });

  protected readonly totals = computed(() => {
    let subtotal = 0;
    let discount = 0;
    for (const line of this.lines()) {
      const gross = (this.byCode(line.code).price + line.extra) * line.quantity;
      subtotal += gross;
      discount += round((gross * line.off) / 100);
    }
    const tax = round((subtotal - discount) * TAX);
    return { subtotal, discount, tax, total: round(subtotal - discount + tax) };
  });

  protected readonly remaining = computed(() => round(this.totals().total - paid(this.tenders())));
  protected readonly quickCash = computed(() => {
    const left = this.remaining();
    const ups = [5, 10, 20, 50, 100].map((note) => Math.ceil(left / note) * note).filter((value) => value > left);
    return [left, ...new Set(ups)].slice(0, 4);
  });
  protected readonly expected = computed(() => round(OPENING_CASH + this.cashTaken()));

  protected byCode(code: string): Product {
    return PRODUCTS.find((product) => product.code === code)!;
  }

  protected inTicket(code: string): number {
    return this.lines().filter((line) => line.code === code).reduce((sum, line) => sum + line.quantity, 0);
  }

  protected lineTotal(line: Line): number {
    const gross = (this.byCode(line.code).price + line.extra) * line.quantity;
    return gross - round((gross * line.off) / 100);
  }

  protected add(product: Product): void {
    if (this.locked()) {
      this.scanError.set('Finish the payment or give it back to change this sale.');
      return;
    }
    if (this.inTicket(product.code) >= product.stock) {
      this.scanError.set(`No more ${product.name} in stock.`);
      return;
    }
    this.scanError.set('');
    if (MADE.includes(product.category)) {
      this.customizing.set(product);
      this.size.set('Regular');
      this.milk.set('Whole');
      this.extraShot.set(false);
      this.barNote.set('');
      this.customizeOpen.set(true);
      return;
    }
    this.push({ key: product.code, code: product.code, mods: [], extra: 0, quantity: 1, off: 0 });
  }

  protected addCustomized(): void {
    const product = this.customizing()!;
    const mods = [
      this.size() !== 'Regular' ? this.size() : '',
      !NO_MILK.includes(product.code) && this.milk() !== 'Whole' ? `${this.milk()} milk` : '',
      this.extraShot() && product.category === 'Coffee' ? 'Extra shot' : '',
      this.barNote().trim() ? `“${this.barNote().trim()}”` : '',
    ].filter(Boolean);
    this.push({ key: [product.code, ...mods].join('|'), code: product.code, mods, extra: this.optionsExtra(), quantity: 1, off: 0 });
    this.customizeOpen.set(false);
  }

  protected findCustomer(event: Event): void {
    event.preventDefault();
    if (this.phone().replace(/\D/g, '').length < 10) {
      this.customerError.set('Enter the 10 digits of the phone.');
      return;
    }
    this.customerError.set('');
    this.customer.set({ name: 'Ana Torres', stamps: 7 });
    this.phone.set('');
  }

  private push(line: Line): void {
    this.lines.update((list) =>
      list.some((item) => item.key === line.key)
        ? list.map((item) => (item.key === line.key ? { ...item, quantity: item.quantity + 1 } : item))
        : [...list, line],
    );
  }

  protected scan(event: Event): void {
    event.preventDefault();
    const value = this.query().trim().toLowerCase();
    const product = PRODUCTS.find((item) => item.code === value) ?? (this.shown().length === 1 ? this.shown()[0] : undefined);
    if (!product) {
      this.scanError.set(value ? `No product with the code ${value}.` : '');
      return;
    }
    this.add(product);
    if (!this.scanError()) {
      this.query.set('');
    }
  }

  protected step(key: string, by: number): void {
    this.lines.update((list) =>
      list.map((line) => (line.key === key ? { ...line, quantity: line.quantity + by } : line)).filter((line) => line.quantity > 0),
    );
  }

  protected toggleOff(key: string): void {
    this.lines.update((list) => list.map((line) => (line.key === key ? { ...line, off: line.off ? 0 : 10 } : line)));
  }

  protected removeLine(key: string): void {
    this.lines.update((list) => list.filter((line) => line.key !== key));
  }

  protected hold(): void {
    const id = ++this.holdSequence;
    const items = this.lines().reduce((sum, line) => sum + line.quantity, 0);
    this.held.update((list) => [...list, { id, label: `${items} items, ${money(this.totals().total)}`, lines: this.lines() }]);
    this.lines.set([]);
    this.notify('Sale on hold', 'Resume it when the customer is ready.');
  }

  protected resume(): void {
    const [first, ...rest] = this.held();
    if (this.lines().length) {
      const id = ++this.holdSequence;
      rest.push({ id, label: 'Swapped sale', lines: this.lines() });
    }
    this.lines.set(first.lines);
    this.held.set(rest);
  }

  /** Opens the payment, or goes on with it: what was already taken stays with the sale. */
  protected openPay(): void {
    this.scanError.set('');
    this.chooseMethod('Cash');
    this.paying.set(true);
  }

  protected chooseMethod(method: Method): void {
    if (this.processing()) {
      return;
    }
    this.method.set(method);
    this.amount.set(this.remaining());
    this.payError.set('');
  }

  protected async takeTender(): Promise<void> {
    // Read before the wait, so what is recorded is what was on screen when the button was pressed.
    const lines = this.lines();
    const total = this.totals().total;
    const method = this.method();
    const left = this.remaining();
    const amount = round(this.amount() ?? 0);
    if (this.processing() || !lines.length || amount <= 0) {
      return;
    }
    if (method !== 'Cash' && amount > left) {
      this.payError.set(`A ${method.toLowerCase()} can pay up to the ${money(left)} left.`);
      return;
    }
    this.payError.set('');
    this.processing.set(true);
    // The card terminal takes a while. The drawer opens at once, but a double press must not take the cash twice.
    await wait(method === 'Cash' ? 400 : 1200);
    this.processing.set(false);
    const tenders = [...this.tenders(), { method, amount }];
    if (paid(tenders) < total) {
      this.tenders.set(tenders);
      this.amount.set(round(total - paid(tenders)));
      return;
    }
    this.complete(lines, total, tenders);
  }

  /** Records the sale, shows its receipt and leaves the ticket empty for the next one. */
  private complete(lines: readonly Line[], total: number, tenders: readonly Tender[]): void {
    const change = round(paid(tenders) - total);
    const cash = round(paid(tenders.filter((tender) => tender.method === 'Cash')) - change);
    this.cashTaken.update((taken) => round(taken + cash));
    this.otherTaken.update((taken) => round(taken + total - cash));
    this.sales.update((count) => count + 1);
    const who = this.customer();
    const stamps = who ? Math.min(10, who.stamps + lines.filter((line) => MADE.includes(this.byCode(line.code).category)).reduce((sum, line) => sum + line.quantity, 0)) : null;
    this.receipt.set({ total, change, methods: [...new Set(tenders.map((tender) => tender.method))].join(' and '), number: 1000 + this.sales(), orderType: this.orderType(), stamps });
    this.lines.set([]);
    this.tenders.set([]);
    this.customer.set(null);
    this.orderType.set('For here');
    this.paying.set(true);
  }

  /** Undoes a payment of a sale that is not finished. Call the terminal here to void a card. */
  protected giveBack(index: number): void {
    const tender = this.tenders()[index];
    if (this.processing() || !tender) {
      return;
    }
    this.tenders.update((list) => list.filter((_, i) => i !== index));
    this.amount.set(this.remaining());
    this.payError.set('');
    this.notify('Payment given back', tender.method === 'Cash' ? `Return ${money(tender.amount)} in cash.` : `${money(tender.amount)} goes back to the ${tender.method.toLowerCase()}.`);
  }

  protected openClose(): void {
    this.counted.set(null);
    this.closing.set(true);
  }

  protected closeRegister(): void {
    this.closing.set(false);
    this.notify('Register closed', `Report printed with ${this.sales()} sales.`);
  }

  protected notify(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
