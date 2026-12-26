import { Component, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { LucideEye, LucideRotateCcw, LucideWandSparkles } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrSpreadsheetComponent,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrSpreadsheetCell,
  type CyrSpreadsheetCellStyle,
  type CyrSpreadsheetData,
  type CyrTableColumn,
} from '@ui';

const KEY = 'spreadsheet-price-editor';
const FIRST = 2;
/** Prices below this margin are flagged before saving. */
const MIN_MARGIN = 0.25;

interface Product {
  sku: string;
  name: string;
  category: string;
  cost: number;
  price: number;
}

const CATALOG: readonly [string, string, number, number][] = [
  ['Coffee', 'House blend, 1 kg', 11.4, 24],
  ['Coffee', 'Single origin, 250 g', 5.9, 14.5],
  ['Coffee', 'Decaf, 500 g', 6.8, 15],
  ['Coffee', 'Espresso beans, 1 kg', 12.2, 26],
  ['Coffee', 'Cold brew pack', 4.1, 9.5],
  ['Tea', 'Green tea, 100 g', 3.2, 8],
  ['Tea', 'Earl grey, 100 g', 3.6, 8.5],
  ['Tea', 'Chamomile, 50 g', 2.4, 6],
  ['Tea', 'Matcha, 30 g', 9.8, 19],
  ['Tea', 'Chai mix, 250 g', 4.4, 10.5],
  ['Equipment', 'Pour-over dripper', 9.5, 22],
  ['Equipment', 'Burr grinder', 68, 129],
  ['Equipment', 'Gooseneck kettle', 31, 59],
  ['Equipment', 'French press, 1 l', 14.5, 32],
  ['Equipment', 'Paper filters, 100', 1.6, 4.5],
  ['Equipment', 'Digital scale', 18.2, 23],
  ['Cups', 'Ceramic mug', 4.2, 12],
  ['Cups', 'Travel tumbler', 8.8, 21],
  ['Cups', 'Glass cup, set of 2', 6.1, 16],
  ['Cups', 'Espresso cups, set of 4', 7.4, 19],
  ['Snacks', 'Almond biscotti', 2.1, 5.5],
  ['Snacks', 'Dark chocolate bar', 3.5, 4.5],
  ['Snacks', 'Granola, 400 g', 3.3, 7.9],
  ['Snacks', 'Oat cookies, 6', 2.4, 6],
];

const PRODUCTS: readonly Product[] = CATALOG.map(([category, name, cost, price], i) => ({
  sku: `SKU-${String(1001 + i)}`,
  name,
  category,
  cost,
  price,
}));

const money: CyrSpreadsheetCellStyle = { format: 'currency', decimals: 2 };
const head: CyrSpreadsheetCellStyle = { bold: true, borders: { bottom: true } };
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const percent = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' });

function catalog(products: readonly Product[]): CyrSpreadsheetData {
  const last = FIRST + products.length - 1;
  const cells: Record<string, CyrSpreadsheetCell> = {
    A1: { value: 'SKU', style: head, readonly: true },
    B1: { value: 'Product', style: head, readonly: true },
    C1: { value: 'Category', style: head, readonly: true },
    D1: { value: 'Cost', style: { ...head, align: 'right' }, readonly: true },
    E1: { value: 'Current price', style: { ...head, align: 'right' }, readonly: true },
    F1: { value: 'New price', style: { ...head, align: 'right' }, readonly: true },
    G1: { value: 'Change', style: { ...head, align: 'right' }, readonly: true },
    H1: { value: 'Margin', style: { ...head, align: 'right' }, readonly: true },
  };
  products.forEach((product, i) => {
    const row = FIRST + i;
    const muted = { color: 'var(--color-muted-foreground)' };
    cells[`A${row}`] = { value: product.sku, readonly: true, style: muted };
    cells[`B${row}`] = { value: product.name, readonly: true };
    cells[`C${row}`] = { value: product.category, readonly: true };
    cells[`D${row}`] = { value: product.cost, style: money, readonly: true };
    cells[`E${row}`] = { value: product.price, style: money, readonly: true };
    cells[`F${row}`] = { formula: `=E${row}`, style: { ...money, bold: true }, validation: { type: 'number', min: 0.01, message: 'A price is an amount above zero.' } };
    cells[`G${row}`] = { formula: `=IF(E${row}=0,0,F${row}/E${row}-1)`, style: { format: 'percent', decimals: 1 }, readonly: true };
    cells[`H${row}`] = { formula: `=IF(F${row}<=0,0,(F${row}-D${row})/F${row})`, style: { format: 'percent', decimals: 1 }, readonly: true };
  });
  return {
    sheets: [
      {
        id: 'prices',
        name: 'Prices',
        frozenRows: 1,
        frozenColumns: 2,
        columnWidths: { A: 96, B: 200, C: 124, D: 84, E: 132, F: 108, G: 88, H: 88 },
        // Every column, so sorting from a filter moves whole products.
        filterRange: `A1:H${last}`,
        cells,
        conditionalFormats: [
          { range: `H${FIRST}:H${last}`, rule: { type: 'less', value: MIN_MARGIN, style: { color: 'var(--color-destructive)', bold: true } } },
          { range: `G${FIRST}:G${last}`, rule: { type: 'notEqual', value: 0, style: { background: 'rgb(59 130 246 / 0.14)' } } },
        ],
      },
    ],
  };
}

interface Change {
  sku: string;
  name: string;
  current: number;
  next: number;
  change: number;
  margin: number;
}

/** A row of the sheet that holds a product, with the addresses of its prices. */
interface Row {
  product: Product;
  /** Address of the current price. */
  current: string;
  /** Address of the new price. */
  next: string;
  /** The new price, rounded to cents; null when the cell is empty or is not a number. */
  price: number | null;
}

/**
 * The products of the sheet, found by the SKU written in their row. Sorting, inserting, deleting, pasting and
 * undoing move rows and columns, so the place of a row never tells which product it is.
 */
function productRows(data: CyrSpreadsheetData, products: readonly Product[]): Row[] {
  const cells = data.sheets[0].cells;
  const places = Object.keys(cells).map((address) => ({ address, column: address.replace(/\d+/, ''), row: Number(address.replace(/\D+/, '')) }));
  const titles = places.find((place) => cells[place.address].value === 'SKU')?.row;
  const columns = new Map(places.filter((place) => place.row === titles).map((place) => [cells[place.address].value, place.column]));
  const [sku, name, current, next] = ['SKU', 'Product', 'Current price', 'New price'].map((title) => columns.get(title));
  if (!sku || !name || !current || !next) return [];
  const bySku = new Map(products.map((product) => [product.sku, product]));
  return places
    .filter((place) => place.column === sku)
    .sort((a, b) => a.row - b.row)
    .flatMap(({ address, row }) => {
      const product = bySku.get(String(cells[address].value));
      // A row left with the name or the price of another product, as when only some columns are sorted, belongs to neither.
      if (!product || cells[`${name}${row}`]?.value !== product.name || cells[`${current}${row}`]?.value !== product.price) return [];
      const price = cells[`${next}${row}`]?.value;
      return [{ product, current: `${current}${row}`, next: `${next}${row}`, price: typeof price === 'number' ? Math.round(price * 100) / 100 : null }];
    });
}

/**
 * A bulk price editor for a product catalog: a change by percent or amount for one category or all, with
 * rounding to .99 or to whole dollars, written into the new price column as formulas that can still be edited by
 * hand or filled. Changed prices are tinted and low margins turn red; a preview lists every change before the
 * prices are saved, and the new prices can be discarded.
 */
@Component({
  selector: 'app-spreadsheet-price-editor-block',
  imports: [
    LucideEye,
    LucideRotateCcw,
    LucideWandSparkles,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrSpreadsheetComponent,
    CyrTableComponent,
    CyrToastComponent,
  ],
  host: { class: 'flex h-[50rem] flex-col gap-4 overflow-y-auto bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h2 class="text-xl font-semibold">Price editor</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          {{ products().length }} products. Change prices in bulk or type them in the New price column, then review and save.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <cyr-button variant="ghost" [disabled]="!changes().length" (pressed)="discard()"><svg lucideRotateCcw size="16" /> Discard</cyr-button>
        <cyr-button [disabled]="!changes().length" (pressed)="reviewing.set(true)"
          ><svg lucideEye size="16" /> Review {{ changes().length || '' }} {{ changes().length === 1 ? 'change' : 'changes' }}</cyr-button
        >
      </div>
    </div>

    <form class="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-muted/40 p-3" (submit)="apply($event)">
      <cyr-select class="w-full sm:w-44" label="Category" [options]="categories" [(value)]="category" />
      <cyr-select-button ariaLabel="Change by" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="kinds" [(value)]="kind" />
      <cyr-input-number
        class="w-32"
        [label]="kind() === 'percent' ? 'Percent' : 'Amount'"
        [suffix]="kind() === 'percent' ? ' %' : undefined"
        [prefix]="kind() === 'amount' ? '$' : undefined"
        [minFractionDigits]="0"
        [maxFractionDigits]="2"
        [(value)]="amount"
      />
      <cyr-select class="w-full sm:w-44" label="Rounding" optionLabel="label" optionValue="value" [options]="roundings" [(value)]="rounding" />
      <cyr-button type="submit" [disabled]="!amount()"><svg lucideWandSparkles size="16" /> Apply</cyr-button>
      <p class="sr-only" aria-live="polite">{{ status() }}</p>
    </form>

    <cyr-spreadsheet
      #sheet
      class="min-h-[22rem] flex-1"
      height="100%"
      ariaLabel="Prices"
      fileName="prices"
      [showSheetTabs]="false"
      [data]="data()"
      (dataChange)="current.set($event)"
    />

    <cyr-dialog width="44rem" header="Review price changes" [(visible)]="reviewing">
      <p class="text-sm text-muted-foreground">
        {{ changes().length }} {{ changes().length === 1 ? 'price changes' : 'prices change' }}, by {{ average() }} on average.
        @if (lowMargin().length) {
          <span class="font-medium text-destructive">{{ lowMargin().length }} would sell below a {{ minMargin }} margin.</span>
        }
        @if (invalid()) {
          <span class="font-medium text-destructive" role="alert">A price is an amount above zero.</span>
        }
      </p>
      <cyr-table #table class="mt-4 block" caption="Price changes" size="sm" minWidth="36rem" [columns]="columns" [rows]="changes()" [scrollHeight]="'20rem'" />
      <ng-template #footer>
        <div class="flex justify-end gap-2">
          <cyr-button text (pressed)="reviewing.set(false)">Keep editing</cyr-button>
          <cyr-button [disabled]="!changes().length || invalid()" (pressed)="save()">Save {{ changes().length }} {{ changes().length === 1 ? 'price' : 'prices' }}</cyr-button>
        </div>
      </ng-template>
    </cyr-dialog>
    <cyr-toast [key]="key" />
  `,
})
export class SpreadsheetPriceEditorBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly injector = inject(Injector);
  private readonly sheet = viewChild.required<CyrSpreadsheetComponent>('sheet');
  protected readonly key = KEY;
  protected readonly minMargin = percent.format(MIN_MARGIN).replace('+', '');
  protected readonly products = signal<readonly Product[]>(PRODUCTS);
  protected readonly data = computed(() => catalog(this.products()));
  protected readonly current = signal<CyrSpreadsheetData | null>(null);
  protected readonly reviewing = signal(false);
  protected readonly status = signal('');

  protected readonly categories = ['All categories', ...new Set(PRODUCTS.map((product) => product.category))];
  protected readonly category = signal('All categories');
  protected readonly kinds = [
    { label: 'Percent', value: 'percent' },
    { label: 'Amount', value: 'amount' },
  ];
  protected readonly kind = signal<'percent' | 'amount'>('percent');
  protected readonly amount = signal<number | null>(5);
  protected readonly roundings = [
    { label: 'No rounding', value: 'none' },
    { label: 'End in .99', value: 'ninety-nine' },
    { label: 'Whole dollars', value: 'whole' },
  ];
  protected readonly rounding = signal<'none' | 'ninety-nine' | 'whole'>('none');

  protected readonly columns: CyrTableColumn<Change>[] = [
    { key: 'name', header: 'Product' },
    { key: 'current', header: 'Current', align: 'right', value: (row) => usd.format(row.current) },
    { key: 'next', header: 'New', align: 'right', value: (row) => usd.format(row.next) },
    { key: 'change', header: 'Change', align: 'right', value: (row) => percent.format(row.change) },
    { key: 'margin', header: 'Margin', align: 'right', value: (row) => (row.margin < MIN_MARGIN ? `${percent.format(row.margin).replace('+', '')} (low)` : percent.format(row.margin).replace('+', '')) },
  ];

  private readonly rows = computed(() => {
    const data = this.current();
    return data ? productRows(data, this.products()) : [];
  });

  /** Products whose new price differs from the current one, once each: a pasted copy of a row is the same product. */
  protected readonly changes = computed<Change[]>(() => {
    const list = new Map<string, Change>();
    for (const { product, price: next } of this.rows()) {
      // An emptied cell keeps the current price.
      if (next === null || Math.abs(next - product.price) < 0.005) continue;
      list.set(product.sku, { sku: product.sku, name: product.name, current: product.price, next, change: product.price ? next / product.price - 1 : 0, margin: next > 0 ? (next - product.cost) / next : 0 });
    }
    return [...list.values()];
  });

  /** A formula typed by hand can end at zero or below, which the check of the cell does not see. */
  protected readonly invalid = computed(() => this.changes().some((change) => change.next < 0.005));

  protected readonly lowMargin = computed(() => this.changes().filter((change) => change.margin < MIN_MARGIN));

  protected readonly average = computed(() => {
    const list = this.changes();
    return list.length ? percent.format(list.reduce((sum, change) => sum + change.change, 0) / list.length) : '0%';
  });

  constructor() {
    afterNextRender(() => this.refresh());
  }

  /** Reads the sheet now: `dataChange` comes a moment after an edit. */
  private refresh(): void {
    this.current.set(this.sheet().getData());
  }

  /** Writes the bulk change into the new price column as formulas based on the current price. */
  protected apply(event: Event): void {
    event.preventDefault();
    const amount = this.amount();
    if (!amount) return;
    this.refresh();
    const rows = this.rows().filter(({ product }) => this.category() === 'All categories' || product.category === this.category());
    for (const row of rows) this.sheet().setCell(row.next, this.formula(row.current, amount));
    this.refresh();
    const scope = this.category() === 'All categories' ? 'all categories' : this.category();
    this.status.set(`New prices written for ${rows.length} products in ${scope}.`);
  }

  /** The new price from the address of the current one. Rounding never turns a cut into a rise, or a rise into a cut. */
  private formula(price: string, amount: number): string {
    const base = this.kind() === 'percent' ? `${price}*(1+${amount / 100})` : `${price}+${amount}`;
    if (this.rounding() === 'none') return `=MAX(0.01,ROUND(${base},2))`;
    // A price that ends in .99 is a whole number less a cent: the cent goes in before rounding and out after.
    const [add, take] = this.rounding() === 'ninety-nine' ? ['+0.01', '-0.01'] : ['', ''];
    const nearest = `ROUND(${base}${add},0)`;
    return amount > 0 ? `=MAX(${nearest},ROUNDUP(${price}${add},0))${take}` : `=MAX(1,MIN(${nearest},ROUNDDOWN(${price}${add},0)))${take}`;
  }

  protected discard(): void {
    this.refresh();
    for (const row of this.rows()) {
      if (row.price !== row.product.price) this.sheet().setCell(row.next, `=${row.current}`);
    }
    this.refresh();
    this.status.set('New prices discarded.');
  }

  /** The new prices become the current ones and the sheet starts again from them. */
  protected save(): void {
    if (!this.changes().length || this.invalid()) return;
    const changes = new Map(this.changes().map((change) => [change.sku, change.next]));
    const count = changes.size;
    this.reviewing.set(false);
    this.products.update((products) => products.map((product) => (changes.has(product.sku) ? { ...product, price: changes.get(product.sku)! } : product)));
    this.current.set(null);
    afterNextRender(() => this.refresh(), { injector: this.injector });
    this.toasts.show({ key: KEY, title: 'Prices saved', description: `${count} ${count === 1 ? 'price was' : 'prices were'} updated in the catalog.`, severity: 'success', life: 4000 });
  }

}
