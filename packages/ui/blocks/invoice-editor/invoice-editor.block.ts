import { Component, computed, inject, signal } from '@angular/core';
import { LucideBookmark, LucidePlus, LucidePrinter, LucideTrash2 } from '@lucide/angular';
import {
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrSplitButtonComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

interface Customer {
  id: string;
  name: string;
  contact: string;
  /** Average days the customer takes to pay. */
  paysIn: number;
  open: number;
  email: string;
  address: readonly string[];
  terms: number;
}

interface Line {
  id: number;
  description: string;
  quantity: number | null;
  price: number | null;
  taxed: boolean;
}

const KEY = 'invoice-editor';
const TAX_RATE = 0.0875;

const CUSTOMERS: Customer[] = [
  { id: 'northwind', name: 'Northwind Traders', contact: 'Lena', paysIn: 24, open: 1, email: 'ap@northwind.example', address: ['1200 Harbor Way, Suite 400', 'Portland, OR 97209'], terms: 30 },
  { id: 'bluebird', name: 'Bluebird Studio', contact: 'Marta', paysIn: 9, open: 1, email: 'hello@bluebird.example', address: ['88 Canal Street', 'Seattle, WA 98101'], terms: 15 },
  { id: 'orbit', name: 'Orbit Labs', contact: 'Leo', paysIn: 41, open: 2, email: 'finance@orbit.example', address: ['5 Innovation Drive', 'Austin, TX 78701'], terms: 45 },
];

/** Items billed often, added with their price and tax in one click. */
const SAVED = [
  { description: 'Design sprint, 1 week', quantity: 1, price: 4200, taxed: false },
  { description: 'Product design, per hour', quantity: 1, price: 95, taxed: false },
  { description: 'Usability test session', quantity: 1, price: 180, taxed: false },
  { description: 'Prototype hosting, 12 months', quantity: 1, price: 240, taxed: true },
];

const TERMS = [
  { label: 'Due on receipt', value: 0 },
  { label: 'Net 15', value: 15 },
  { label: 'Net 30', value: 30 },
  { label: 'Net 45', value: 45 },
];

const ISSUED = new Date(2026, 11, 15);

const money = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Rounds to cents. The inner step drops the noise of binary fractions: 1.5 × 95.55 is 143.325 and rounds up. */
const cents = (value: number) => Math.round(Number((value * 100).toPrecision(12))) / 100;
const date = (value: Date) => value.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * An invoice editor next to the printed result: the customer fills in the address and payment terms, the
 * due date follows the terms, lines with quantity, price and tax added with Enter from the last one, a
 * discount by percent or amount, notes, totals that update as you type, and print, save or send.
 */
@Component({
  selector: 'app-invoice-editor-block',
  imports: [
    LucideBookmark,
    LucidePlus,
    LucidePrinter,
    LucideTrash2,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrSplitButtonComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  styles: `
    @media print {
      :host { padding: 0 !important; }
    }
  `,
  template: `
    <header class="flex flex-wrap items-end justify-between gap-4 print:hidden">
      <div>
        <p class="text-sm text-muted-foreground">Invoices</p>
        <h2 class="flex items-center gap-2 text-2xl font-semibold tracking-tight">{{ number() }}
          <cyr-badge [severity]="sentTo() ? 'info' : 'secondary'" [value]="sentTo() ? 'Sent' : 'Draft'" />
        </h2>
      </div>
      <div class="flex flex-wrap gap-2">
        <cyr-button variant="ghost" (pressed)="print()"><svg lucidePrinter size="16" aria-hidden="true" />Print</cyr-button>
        <cyr-button variant="outline" [loading]="saving()" (pressed)="saveDraft()">{{ savedAt() ? 'Saved ' + savedAt() : 'Save draft' }}</cyr-button>
        <cyr-split-button label="Send invoice" expandAriaLabel="More ways to send" [model]="sendItems" [disabled]="!canSend()" (onClick)="openSend()" />
      </div>
    </header>

    <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      <div class="grid content-start gap-8 print:hidden">
        <section class="grid gap-4 sm:grid-cols-2" aria-labelledby="invoice-to">
          <h3 id="invoice-to" class="font-semibold sm:col-span-2">Bill to</h3>
          <cyr-select class="sm:col-span-2" label="Customer" placeholder="Choose a customer" optionLabel="name" optionValue="id" [options]="customers" [value]="customerId()" (valueChange)="chooseCustomer($event)" />
          @if (customer(); as c) {
            <div class="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-muted px-4 py-3 text-sm sm:col-span-2">
              <div>
                <p>{{ c.email }}</p>
                @for (row of c.address; track row) { <p class="text-muted-foreground">{{ row }}</p> }
              </div>
              <p class="text-muted-foreground">Usually pays in {{ c.paysIn }} days<br />{{ c.open }} open {{ c.open === 1 ? 'invoice' : 'invoices' }}</p>
            </div>
          }
          <cyr-input-text label="Invoice number" [(value)]="number" />
          <cyr-input-text label="Purchase order" helpText="Optional. Some customers need it to pay." [(value)]="po" />
          <cyr-datepicker label="Issue date" [(value)]="issued" />
          <cyr-select label="Payment terms" optionLabel="label" optionValue="value" [options]="terms" [helpText]="'Due ' + date(due())" [(value)]="termDays" />
        </section>

        <section aria-labelledby="invoice-lines">
          <div class="mb-3 flex items-center justify-between">
            <h3 id="invoice-lines" class="font-semibold">Items</h3>
            <p class="text-xs text-muted-foreground">Enter in the last price adds a line</p>
          </div>
          <div class="hidden grid-cols-[minmax(0,1fr)_5.5rem_8rem_4.5rem_6.5rem_2.5rem] gap-2 px-1 pb-2 text-xs font-medium text-muted-foreground md:grid" aria-hidden="true">
            <span>Description</span><span>Qty</span><span>Price</span><span class="text-center">Tax</span><span class="text-right">Amount</span><span></span>
          </div>
          <ul class="grid gap-3 md:gap-2">
            @for (line of lines(); track line.id; let i = $index; let last = $last) {
              <li class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-lg border border-border p-3 md:grid-cols-[minmax(0,1fr)_5.5rem_8rem_4.5rem_6.5rem_2.5rem] md:border-0 md:p-0">
                <cyr-input-text class="col-span-2 md:col-span-1" [ariaLabel]="'Description of line ' + (i + 1)" placeholder="What you charge for" [value]="line.description" (valueChange)="patch(line.id, { description: $event })" />
                <cyr-input-number [ariaLabel]="'Quantity of line ' + (i + 1)" [min]="0" [maxFractionDigits]="2" [value]="line.quantity" (valueChange)="patch(line.id, { quantity: $event })" />
                <cyr-input-number [ariaLabel]="'Price of line ' + (i + 1)" mode="currency" currency="USD" locale="en-US" [min]="0" [value]="line.price" (valueChange)="patch(line.id, { price: $event })" (keydown.enter)="last && addLine()" />
                <cyr-checkbox class="justify-self-start md:justify-self-center" [ariaLabel]="'Charge tax on line ' + (i + 1)" [value]="line.taxed" (valueChange)="patch(line.id, { taxed: $event })"><span class="text-sm md:sr-only">Tax</span></cyr-checkbox>
                <span class="text-right text-sm font-medium tabular-nums">{{ money(amount(line)) }}</span>
                <cyr-button class="col-span-2 justify-self-end md:col-span-1" size="icon" variant="ghost" [disabled]="lines().length === 1" [ariaLabel]="'Remove line ' + (i + 1)" (pressed)="removeLine(line.id)"><svg lucideTrash2 size="16" /></cyr-button>
              </li>
            }
          </ul>
          <div class="mt-3 flex flex-wrap gap-2">
            <cyr-button variant="outline" (pressed)="addLine()"><svg lucidePlus size="16" aria-hidden="true" />Add line</cyr-button>
            <cyr-button variant="ghost" ariaHaspopup="menu" (pressed)="savedMenu.toggle($event)"><svg lucideBookmark size="16" aria-hidden="true" />Add a saved item</cyr-button>
            <cyr-menu #savedMenu popup ariaLabel="Saved items" [items]="savedItems" />
          </div>
        </section>

        <section class="grid gap-4 sm:grid-cols-2" aria-labelledby="invoice-extra">
          <h3 id="invoice-extra" class="font-semibold sm:col-span-2">Discount, payment and notes</h3>
          <div class="grid content-start gap-1.5">
            <span id="discount-label" class="text-sm font-medium">Discount</span>
            <div class="flex gap-2">
              <cyr-select-button ariaLabel="Discount type" [allowEmpty]="false" [options]="discountKinds" [(value)]="discountKind" />
              <cyr-input-number class="min-w-0 flex-1" ariaLabelledBy="discount-label" [min]="0" [max]="discountKind() === '%' ? 100 : null" [mode]="discountKind() === '%' ? 'decimal' : 'currency'" currency="USD" locale="en-US" [suffix]="discountKind() === '%' ? '%' : undefined" [(value)]="discount" />
            </div>
          </div>
          <fieldset class="grid content-start gap-2">
            <legend class="mb-1.5 text-sm font-medium">How the customer can pay</legend>
            <cyr-checkbox label="Bank transfer" [(value)]="payByBank" />
            <cyr-checkbox [(value)]="payByCard"><span class="text-sm">Card online <span class="text-muted-foreground">· 2.9% + 30¢ fee, paid by you</span></span></cyr-checkbox>
            <cyr-checkbox label="Allow partial payments" [(value)]="partial" />
          </fieldset>
          <cyr-textarea class="sm:col-span-2" label="Notes for the customer" [rows]="3" [(value)]="notes" />
        </section>
      </div>

      <article class="h-fit rounded-lg border border-border bg-white p-6 text-sm text-neutral-900 shadow-sm sm:p-8 xl:sticky xl:top-6 print:border-0 print:shadow-none" aria-label="Invoice preview">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-lg font-semibold">Acme Design Co.</p>
            <p class="text-neutral-600">410 Market Street<br />San Francisco, CA 94105</p>
          </div>
          <div class="text-right">
            <p class="text-2xl font-semibold tracking-tight">Invoice</p>
            <p class="font-mono text-neutral-600">{{ number() }}</p>
          </div>
        </div>

        <div class="mt-8 grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-neutral-500">Bill to</p>
            @if (customer(); as c) {
              <p class="mt-1 font-medium">{{ c.name }}</p>
              @for (row of c.address; track row) { <p class="text-neutral-600">{{ row }}</p> }
            } @else {
              <p class="mt-1 text-neutral-400">Choose a customer</p>
            }
          </div>
          <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-right">
            <dt class="text-neutral-500">Issued</dt><dd>{{ issued() ? date(issued()!) : '—' }}</dd>
            <dt class="text-neutral-500">Due</dt><dd class="font-medium">{{ date(due()) }}</dd>
            @if (po()) { <dt class="text-neutral-500">PO</dt><dd>{{ po() }}</dd> }
          </dl>
        </div>

        <table class="mt-8 w-full">
          <thead>
            <tr class="border-b border-neutral-300 text-left text-xs uppercase tracking-wide text-neutral-500">
              <th scope="col" class="pb-2 font-medium">Item</th>
              <th scope="col" class="pb-2 text-right font-medium">Qty</th>
              <th scope="col" class="pb-2 text-right font-medium">Price</th>
              <th scope="col" class="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            @for (line of filledLines(); track line.id) {
              <tr class="border-b border-neutral-200 align-top">
                <td class="py-2 pr-2">{{ line.description || 'Untitled item' }}@if (line.taxed) { <span class="text-neutral-400"> *</span> }</td>
                <td class="py-2 text-right tabular-nums">{{ line.quantity ?? 0 }}</td>
                <td class="py-2 text-right tabular-nums">{{ money(line.price ?? 0) }}</td>
                <td class="py-2 text-right tabular-nums">{{ money(amount(line)) }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="py-6 text-center text-neutral-400">Add items to see them here</td></tr>
            }
          </tbody>
        </table>

        <dl class="ml-auto mt-4 grid w-64 max-w-full grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular-nums">
          <dt class="text-neutral-600">Subtotal</dt><dd class="text-right">{{ money(totals().subtotal) }}</dd>
          @if (totals().discount) {
            <dt class="text-neutral-600">Discount{{ discountKind() === '%' ? ' (' + discount() + '%)' : '' }}</dt><dd class="text-right">−{{ money(totals().discount) }}</dd>
          }
          <dt class="text-neutral-600">Sales tax (8.75%) *</dt><dd class="text-right">{{ money(totals().tax) }}</dd>
          <dt class="border-t border-neutral-300 pt-2 font-semibold">Total due</dt><dd class="border-t border-neutral-300 pt-2 text-right font-semibold">{{ money(totals().total) }}</dd>
        </dl>

        @if (notes()) {
          <p class="mt-8 whitespace-pre-line border-t border-neutral-200 pt-4 text-neutral-600">{{ notes() }}</p>
        }
        <div class="mt-6 grid gap-1 text-xs text-neutral-500">
          @if (payByCard()) { <p>Pay online by card at pay.example.com/{{ number() }}{{ partial() ? ', in full or in part' : '' }}.</p> }
          @if (payByBank()) { <p>Bank transfer: account 000123456, routing 110000000. Use {{ number() }} as the reference.</p> }
        </div>
      </article>
    </div>

    <cyr-dialog width="40rem" header="Send invoice" [(visible)]="sending">
      <form class="grid gap-4" novalidate (submit)="send($event)">
        <cyr-input-text label="To" type="email" [(value)]="mailTo" />
        <cyr-input-text label="Cc (optional)" type="email" placeholder="finance@northwind.example" [(value)]="mailCc" />
        <cyr-input-text label="Subject" [(value)]="mailSubject" />
        <cyr-textarea label="Message" [rows]="5" [(value)]="mailBody" />
        <div class="flex flex-wrap gap-x-6 gap-y-2">
          <cyr-checkbox label="Attach the PDF" [(value)]="attachPdf" />
          <cyr-checkbox label="Send me a copy" [(value)]="copyMe" />
        </div>
        <p class="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">The email has a {{ payByCard() ? 'Pay invoice button' : 'link to view the invoice' }}. You are told when {{ customer()?.name }} opens it.</p>
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="sending.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [disabled]="!mailTo().includes('@')">Send invoice</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-toast [key]="key" />
  `,
})
export class InvoiceEditorBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly key = KEY;
  protected readonly money = money;
  protected readonly date = date;
  protected readonly customers = CUSTOMERS;
  protected readonly terms = TERMS;
  protected readonly discountKinds = ['%', '$'];

  protected readonly customerId = signal('northwind');
  protected readonly number = signal('INV-1049');
  protected readonly po = signal('');
  protected readonly issued = signal<Date | null>(ISSUED);
  protected readonly termDays = signal(30);
  protected readonly discountKind = signal('%');
  protected readonly discount = signal<number | null>(10);
  protected readonly notes = signal('Thank you for the work together this year. Payment within the terms keeps the next sprint on schedule.');
  protected readonly saving = signal(false);
  protected readonly payByBank = signal(true);
  protected readonly payByCard = signal(true);
  protected readonly partial = signal(false);
  protected readonly sending = signal(false);
  protected readonly sentTo = signal('');
  protected readonly mailTo = signal('');
  protected readonly mailCc = signal('');
  protected readonly mailSubject = signal('');
  protected readonly mailBody = signal('');
  protected readonly attachPdf = signal(true);
  protected readonly copyMe = signal(false);
  protected readonly savedItems = SAVED.map((item) => ({ label: `${item.description} · ${money(item.price)}`, command: () => this.addSaved(item) }));
  private readonly saved = signal({ draft: '', at: '' });
  private sequence = 3;

  protected readonly lines = signal<readonly Line[]>([
    { id: 1, description: 'Product design, December sprint', quantity: 64, price: 95, taxed: false },
    { id: 2, description: 'Usability test sessions', quantity: 6, price: 180, taxed: false },
    { id: 3, description: 'Prototype hosting, 12 months', quantity: 1, price: 240, taxed: true },
  ]);

  protected readonly sendItems = [
    { label: 'Schedule for Jan 1', icon: 'calendar', command: () => this.done('Scheduled', `${this.number()} goes out on Jan 1 at 9:00 AM.`) },
    { label: 'Download PDF', icon: 'download', command: () => this.done('Download started', `${this.number()}.pdf`) },
    { label: 'Copy payment link', icon: 'copy', command: () => this.done('Link copied', `pay.example.com/${this.number()}`) },
  ];

  protected readonly customer = computed(() => CUSTOMERS.find((customer) => customer.id === this.customerId()));
  protected readonly due = computed(() => {
    const value = new Date(this.issued() ?? ISSUED);
    value.setDate(value.getDate() + this.termDays());
    return value;
  });
  protected readonly filledLines = computed(() => this.lines().filter((line) => line.description || line.price));

  /** Each printed amount is rounded to cents before it is added, so the invoice adds up as it reads. */
  protected readonly totals = computed(() => {
    const lines = this.lines();
    const subtotal = cents(lines.reduce((sum, line) => sum + this.amount(line), 0));
    const raw = this.discount() ?? 0;
    const discount = Math.min(subtotal, cents(this.discountKind() === '%' ? (subtotal * raw) / 100 : raw));
    const share = subtotal ? 1 - discount / subtotal : 0;
    const taxable = lines.filter((line) => line.taxed).reduce((sum, line) => sum + this.amount(line), 0) * share;
    const tax = cents(taxable * TAX_RATE);
    return { subtotal, discount, tax, total: cents(subtotal - discount + tax) };
  });

  /** Everything a save stores. The button says Saved only while this is what was saved. */
  private readonly draft = computed(() =>
    JSON.stringify([
      this.customerId(),
      this.number(),
      this.po(),
      this.issued(),
      this.termDays(),
      this.lines(),
      this.discountKind(),
      this.discount(),
      this.notes(),
      this.payByBank(),
      this.payByCard(),
      this.partial(),
    ]),
  );
  protected readonly savedAt = computed(() => (this.saved().draft === this.draft() ? this.saved().at : ''));

  protected readonly canSend = computed(() => !!this.customer() && this.totals().total > 0);

  protected amount(line: Line): number {
    return cents((line.quantity ?? 0) * (line.price ?? 0));
  }

  protected chooseCustomer(id: string): void {
    this.customerId.set(id);
    const customer = CUSTOMERS.find((item) => item.id === id);
    if (customer) {
      this.termDays.set(customer.terms);
    }
  }

  protected patch(id: number, change: Partial<Line>): void {
    this.lines.update((list) => list.map((line) => (line.id === id ? { ...line, ...change } : line)));
  }

  protected addLine(): void {
    const id = ++this.sequence;
    this.lines.update((list) => [...list, { id, description: '', quantity: 1, price: null, taxed: false }]);
    setTimeout(() => (document.querySelector(`input[aria-label="Description of line ${this.lines().length}"]`) as HTMLInputElement | null)?.focus());
  }

  protected removeLine(id: number): void {
    this.lines.update((list) => list.filter((line) => line.id !== id));
  }

  protected async saveDraft(): Promise<void> {
    // Read before the wait: what is typed while it saves is not saved yet.
    const draft = this.draft();
    this.saving.set(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    this.saving.set(false);
    this.saved.set({ draft, at: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) });
  }

  protected openSend(): void {
    const customer = this.customer();
    this.mailTo.set(customer?.email ?? '');
    this.mailSubject.set(`Invoice ${this.number()} from Acme Design Co. · ${money(this.totals().total)} due ${date(this.due())}`);
    this.mailBody.set(`Hi ${customer?.contact ?? 'there'},\n\nHere is invoice ${this.number()} for ${money(this.totals().total)}, due on ${date(this.due())}.\n\nThank you,\nAvery`);
    this.sending.set(true);
  }

  protected send(event: Event): void {
    event.preventDefault();
    this.sending.set(false);
    this.sentTo.set(this.mailTo());
    this.done(`${this.number()} sent`, `Emailed to ${this.mailTo()}${this.attachPdf() ? ' with the PDF' : ''}. You are told when it is opened.`);
  }

  protected addSaved(item: (typeof SAVED)[number]): void {
    const id = ++this.sequence;
    const empty = this.lines().find((line) => !line.description && !line.price);
    const line = { id, description: item.description, quantity: item.quantity, price: item.price, taxed: item.taxed };
    this.lines.update((list) => (empty ? list.map((existing) => (existing.id === empty.id ? { ...line, id: existing.id } : existing)) : [...list, line]));
  }

  protected print(): void {
    window.print();
  }

  private done(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
