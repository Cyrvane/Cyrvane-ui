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
    cells[`H${row}`] = { formula: `=IF(F${row}=0,0,(F${row}-D${row})/F${row})`, style: { format: 'percent', decimals: 1 }, readonly: true };
  });
  return {
    sheets: [
      {
        id: 'prices',
        name: 'Prices',
        frozenRows: 1,
        frozenColumns: 2,
        columnWidths: { A: 96, B: 200, C: 124, D: 84, E: 112, F: 100, G: 80, H: 80 },
        filterRange: `A1:C${last}`,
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
  row: number;
  current: number;
  next: number;
  change: number;
  margin: number;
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
      </p>
      <cyr-table #table class="mt-4 block" caption="Price changes" size="sm" minWidth="36rem" [columns]="columns" [rows]="changes()" [scrollHeight]="'20rem'" />
      <ng-template #footer>
        <div class="flex justify-end gap-2">
          <cyr-button text (pressed)="reviewing.set(false)">Keep editing</cyr-button>
          <cyr-button (pressed)="save()">Save {{ changes().length }} {{ changes().length === 1 ? 'price' : 'prices' }}</cyr-button>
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

  /** Rows whose new price differs from the current one. */
  protected readonly changes = computed<Change[]>(() => {
    const data = this.current();
    if (!data) return [];
    const cells = data.sheets[0].cells;
    const number = (address: string) => {
      const value = cells[address]?.value;
      return typeof value === 'number' ? value : 0;
    };
    const list: Change[] = [];
    this.products().forEach((product, i) => {
      const row = FIRST + i;
      const next = number(`F${row}`);
      if (Math.abs(next - product.price) < 0.005) return;
      list.push({ sku: product.sku, name: product.name, row, current: product.price, next, change: product.price ? next / product.price - 1 : 0, margin: next ? (next - product.cost) / next : 0 });
    });
    return list;
  });

  protected readonly lowMargin = computed(() => this.changes().filter((change) => change.margin < MIN_MARGIN));

  protected readonly average = computed(() => {
    const list = this.changes();
    return list.length ? percent.format(list.reduce((sum, change) => sum + change.change, 0) / list.length) : '0%';
  });

  constructor() {
    afterNextRender(() => this.current.set(this.sheet().getData()));
  }

  /** Writes the bulk change into the new price column as formulas based on the current price. */
  protected apply(event: Event): void {
    event.preventDefault();
    const amount = this.amount();
    if (!amount) return;
    const sheet = this.sheet();
    let count = 0;
    this.products().forEach((product, i) => {
      if (this.category() !== 'All categories' && product.category !== this.category()) return;
      const row = FIRST + i;
      const base = this.kind() === 'percent' ? `E${row}*(1+${amount / 100})` : `E${row}+${amount}`;
      const formula =
        this.rounding() === 'ninety-nine' ? `=MAX(0.99,ROUNDUP(${base},0)-0.01)` : this.rounding() === 'whole' ? `=MAX(1,ROUND(${base},0))` : `=ROUND(${base},2)`;
      sheet.setCell(`F${row}`, formula);
      count++;
    });
    this.current.set(sheet.getData());
    const scope = this.category() === 'All categories' ? 'all categories' : this.category();
    this.status.set(`New prices written for ${count} products in ${scope}.`);
  }

  protected discard(): void {
    const sheet = this.sheet();
    for (const change of this.changes()) sheet.setCell(`F${change.row}`, `=E${change.row}`);
    this.current.set(sheet.getData());
    this.status.set('New prices discarded.');
  }

  /** The new prices become the current ones and the sheet starts again from them. */
  protected save(): void {
    const changes = new Map(this.changes().map((change) => [change.sku, change.next]));
    const count = changes.size;
    this.reviewing.set(false);
    this.products.update((products) => products.map((product) => (changes.has(product.sku) ? { ...product, price: changes.get(product.sku)! } : product)));
    this.current.set(null);
    afterNextRender(() => this.current.set(this.sheet().getData()), { injector: this.injector });
    this.toasts.show({ key: KEY, title: 'Prices saved', description: `${count} ${count === 1 ? 'price was' : 'prices were'} updated in the catalog.`, severity: 'success', life: 4000 });
  }

}
