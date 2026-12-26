import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { LucidePlus, LucideSlidersHorizontal } from '@lucide/angular';
import {
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrMessageComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrStatCardComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
  type CyrTableCellEditEvent,
  type CyrTableColumn,
} from '@ui';

type Warehouse = 'Madrid' | 'Berlin';
type Level = 'In stock' | 'Low stock' | 'Out of stock';

interface Product {
  sku: string;
  name: string;
  category: string;
  price: number;
  madrid: number;
  berlin: number;
  /** Below this total the product needs a new purchase order. */
  reorder: number;
}

interface Adjustment {
  id: number;
  sku: string;
  warehouse: Warehouse;
  change: number;
  reason: string;
  when: Date;
}

const CATALOG: readonly Product[] = [
  {
    sku: 'SH-LIN-01',
    name: 'Linen shirt',
    category: 'Shirts',
    price: 49,
    madrid: 34,
    berlin: 21,
    reorder: 20,
  },
  {
    sku: 'SH-OXF-02',
    name: 'Oxford shirt',
    category: 'Shirts',
    price: 59,
    madrid: 6,
    berlin: 4,
    reorder: 15,
  },
  {
    sku: 'TE-COT-01',
    name: 'Cotton tee',
    category: 'T-shirts',
    price: 22,
    madrid: 120,
    berlin: 88,
    reorder: 60,
  },
  {
    sku: 'TE-POC-02',
    name: 'Pocket tee',
    category: 'T-shirts',
    price: 25,
    madrid: 0,
    berlin: 0,
    reorder: 30,
  },
  {
    sku: 'JK-RAI-01',
    name: 'Rain jacket',
    category: 'Outerwear',
    price: 129,
    madrid: 12,
    berlin: 9,
    reorder: 10,
  },
  {
    sku: 'JK-DEN-02',
    name: 'Denim jacket',
    category: 'Outerwear',
    price: 89,
    madrid: 3,
    berlin: 2,
    reorder: 8,
  },
  {
    sku: 'AC-TOT-01',
    name: 'Canvas tote',
    category: 'Accessories',
    price: 24,
    madrid: 58,
    berlin: 40,
    reorder: 25,
  },
  {
    sku: 'AC-BEA-02',
    name: 'Wool beanie',
    category: 'Accessories',
    price: 19,
    madrid: 0,
    berlin: 14,
    reorder: 20,
  },
  {
    sku: 'AC-BEL-03',
    name: 'Leather belt',
    category: 'Accessories',
    price: 39,
    madrid: 22,
    berlin: 17,
    reorder: 12,
  },
  {
    sku: 'SO-RUN-01',
    name: 'Running socks',
    category: 'Socks',
    price: 12,
    madrid: 210,
    berlin: 160,
    reorder: 80,
  },
  {
    sku: 'SO-WOO-02',
    name: 'Wool socks',
    category: 'Socks',
    price: 16,
    madrid: 9,
    berlin: 11,
    reorder: 40,
  },
  {
    sku: 'PA-CHI-01',
    name: 'Chino trousers',
    category: 'Trousers',
    price: 69,
    madrid: 27,
    berlin: 30,
    reorder: 20,
  },
  {
    sku: 'PA-LIN-02',
    name: 'Linen trousers',
    category: 'Trousers',
    price: 75,
    madrid: 0,
    berlin: 0,
    reorder: 15,
  },
  {
    sku: 'PA-JOG-03',
    name: 'Cotton joggers',
    category: 'Trousers',
    price: 45,
    madrid: 41,
    berlin: 36,
    reorder: 25,
  },
];

const REASONS = [
  'Goods received',
  'Customer return',
  'Damaged',
  'Stock count correction',
  'Transfer',
];
const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' });
const time = new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' });

const total = (product: Product): number => product.madrid + product.berlin;
const levelOf = (product: Product): Level =>
  total(product) === 0
    ? 'Out of stock'
    : total(product) < product.reorder
      ? 'Low stock'
      : 'In stock';

/**
 * An inventory: totals of the catalog, a warning with the products under their reorder point, search and
 * category and warehouse filters, price and stock edited in the cells (Enter or a click, Escape to undo),
 * and stock adjustments with a reason, logged below the table.
 */
@Component({
  selector: 'app-data-table-inventory-block',
  imports: [
    FormField,
    LucidePlus,
    LucideSlidersHorizontal,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrMessageComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrStatCardComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrTextareaComponent,
    CyrToastComponent,
    CyrToggleSwitchComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Inventory</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Click a price or a stock cell to edit it. Enter saves, Escape cancels.
        </p>
      </div>
      <cyr-button (click)="startAdjustment(null)"
        ><svg lucidePlus size="16" /> Adjust stock</cyr-button
      >
    </div>

    <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <cyr-stat-card label="Products" [value]="products().length" />
      <cyr-stat-card label="Units in stock" [value]="units()" />
      <cyr-stat-card label="Stock value" [value]="price(stockValue())" />
      <cyr-stat-card label="Low or out of stock" [value]="attention().length" />
    </div>

    @if (attention().length > 0 && !onlyAttention()) {
      <cyr-message class="mt-4" severity="warn" [animate]="false">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span>{{ attention().length }} products are under their reorder point.</span>
          <cyr-button size="sm" outlined (click)="onlyAttention.set(true)">Show them</cyr-button>
        </div>
      </cyr-message>
    }

    <div class="mt-4 flex flex-wrap items-end gap-3">
      <cyr-input-text
        class="w-full sm:w-64"
        label="Search products"
        type="search"
        placeholder="Name or SKU"
        [debounce]="0"
        [(value)]="query"
      />
      <cyr-select
        class="w-full sm:w-48"
        label="Category"
        [options]="categories"
        [(value)]="category"
      />
      <cyr-select-button
        ariaLabel="Warehouse"
        [allowEmpty]="false"
        [options]="warehouses"
        [(value)]="warehouse"
      />
      <cyr-toggle-switch label="Only low or out of stock" [(value)]="onlyAttention" />
    </div>

    <cyr-table
      #table
      class="mt-4"
      caption="Inventory"
      editMode="cell"
      minWidth="52rem"
      [columns]="columns()"
      [rows]="visible()"
      [search]="query()"
      [searchKeys]="['name', 'sku']"
      rowKey="sku"
      emptyMessage="No products match these filters."
      (cellEdit)="edited($event)"
    >
      <ng-template cyrTableCell="name" [cyrTableCellOf]="table" let-product>
        <span class="block font-medium">{{ product.name }}</span>
        <span class="block font-mono text-xs text-muted-foreground">{{ product.sku }}</span>
      </ng-template>
      <ng-template cyrTableCell="price" [cyrTableCellOf]="table" let-product>
        <span class="tabular-nums">{{ price(product.price) }}</span>
      </ng-template>
      <ng-template cyrTableCell="level" [cyrTableCellOf]="table" let-product>
        <cyr-badge size="sm" [value]="level(product)" [severity]="severity(product)" />
      </ng-template>
      <ng-template cyrTableCell="actions" [cyrTableCellOf]="table" let-product>
        <cyr-button
          size="sm"
          variant="ghost"
          ariaHaspopup="dialog"
          [ariaLabel]="'Adjust the stock of ' + product.name"
          (click)="startAdjustment(product)"
        >
          <svg lucideSlidersHorizontal size="14" /> Adjust
        </cyr-button>
      </ng-template>
    </cyr-table>

    @if (log().length > 0) {
      <section class="mt-6" aria-labelledby="inventory-log-title">
        <h3 id="inventory-log-title" class="text-sm font-semibold">Recent adjustments</h3>
        <ol class="mt-2 grid gap-1 text-sm">
          @for (entry of log(); track entry.id) {
            <li class="flex flex-wrap gap-x-2 text-muted-foreground">
              <span class="tabular-nums">{{ clock(entry.when) }}</span>
              <span class="font-medium text-foreground">{{ nameOf(entry.sku) }}</span>
              <span
                class="tabular-nums"
                [class]="
                  entry.change > 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                "
              >
                {{ entry.change > 0 ? '+' : '' }}{{ entry.change }}
              </span>
              <span>in {{ entry.warehouse }} · {{ entry.reason }}</span>
            </li>
          }
        </ol>
      </section>
    }

    <cyr-dialog width="30rem" header="Adjust stock" [(visible)]="adjusting">
      <form class="grid gap-4" novalidate (submit)="adjust($event)">
        <cyr-select
          label="Product"
          fluid
          optionLabel="name"
          optionValue="sku"
          [filter]="true"
          [options]="products()"
          [formField]="draft.sku"
        />
        <div class="grid gap-4 sm:grid-cols-2">
          <cyr-select
            label="Warehouse"
            fluid
            [options]="warehouseNames"
            [formField]="draft.warehouse"
          />
          <cyr-input-number
            label="Change in units"
            fluid
            showButtons
            helpText="Negative to take units out."
            [maxFractionDigits]="0"
            [formField]="draft.change"
          />
        </div>
        @if (resulting() !== null) {
          <p class="text-sm text-muted-foreground" aria-live="polite">
            Stock in {{ model().warehouse }} goes from {{ current() }} to
            <span class="font-medium text-foreground">{{ resulting() }}</span>.
          </p>
        }
        <cyr-select label="Reason" fluid [options]="reasons" [formField]="draft.reason" />
        <cyr-textarea label="Note (optional)" fluid [rows]="2" [formField]="draft.note" />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="adjusting.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Save adjustment</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    <cyr-toast key="data-table-inventory" />
  `,
})
export class DataTableInventoryBlock {
  private readonly toasts = inject(CyrToastService);

  readonly products = signal<readonly Product[]>(CATALOG);
  readonly log = signal<readonly Adjustment[]>([]);
  readonly query = signal('');
  readonly category = signal('All categories');
  readonly warehouse = signal<'Both' | Warehouse>('Both');
  readonly onlyAttention = signal(false);
  readonly adjusting = signal(false);
  readonly announcement = signal('');
  private sequence = 1;

  readonly categories = ['All categories', ...new Set(CATALOG.map((product) => product.category))];
  readonly warehouses = ['Both', 'Madrid', 'Berlin'];
  readonly warehouseNames: Warehouse[] = ['Madrid', 'Berlin'];
  readonly reasons = REASONS;

  /** The stock columns follow the warehouse filter; each one is edited in place. */
  readonly columns = computed<CyrTableColumn<Product>[]>(() => {
    const warehouse = this.warehouse();
    return [
      { key: 'name', header: 'Product', sortable: true },
      { key: 'category', header: 'Category', sortable: true },
      {
        key: 'price',
        header: 'Price',
        sortable: true,
        align: 'right',
        editor: 'number',
        width: '8rem',
      },
      ...(warehouse !== 'Berlin'
        ? [
            {
              key: 'madrid',
              header: 'Madrid',
              sortable: true,
              align: 'right',
              editor: 'number',
              width: '7rem',
            } as const,
          ]
        : []),
      ...(warehouse !== 'Madrid'
        ? [
            {
              key: 'berlin',
              header: 'Berlin',
              sortable: true,
              align: 'right',
              editor: 'number',
              width: '7rem',
            } as const,
          ]
        : []),
      {
        key: 'total',
        header: 'Total',
        sortable: true,
        align: 'right',
        value: (product) => total(product),
        width: '6rem',
      },
      { key: 'level', header: 'Status', value: (product) => levelOf(product) },
      { key: 'actions', header: 'Actions', exportable: false, width: '7rem' },
    ];
  });

  readonly visible = computed(() => {
    const category = this.category();
    return this.products().filter(
      (product) =>
        (category === 'All categories' || product.category === category) &&
        (!this.onlyAttention() || levelOf(product) !== 'In stock'),
    );
  });

  readonly attention = computed(() =>
    this.products().filter((product) => levelOf(product) !== 'In stock'),
  );
  readonly units = computed(() =>
    this.products().reduce((sum, product) => sum + total(product), 0),
  );
  readonly stockValue = computed(() =>
    this.products().reduce((sum, product) => sum + total(product) * product.price, 0),
  );

  readonly model = signal({
    sku: '',
    warehouse: 'Madrid' as Warehouse,
    change: null as number | null,
    reason: '',
    note: '',
  });
  readonly draft = form(this.model, (path) => {
    required(path.sku, { message: 'Choose a product.' });
    required(path.change, { message: 'Write how many units change.' });
    required(path.reason, { message: 'Choose a reason.' });
    validate(path.change, ({ value }) =>
      value() === 0 ? { kind: 'zero', message: 'The change cannot be zero.' } : undefined,
    );
    // A custom rule, not min: min would also clamp the field while typing.
    validate(path.change, ({ value }) =>
      (value() ?? 0) < -this.current()
        ? { kind: 'short', message: 'There are not that many units to take out.' }
        : undefined,
    );
  });

  readonly current = computed(() => {
    const { sku, warehouse } = this.model();
    const product = this.products().find((item) => item.sku === sku);
    return product === undefined ? 0 : warehouse === 'Madrid' ? product.madrid : product.berlin;
  });
  readonly resulting = computed(() => {
    const { sku, change } = this.model();
    return sku === '' || change === null ? null : this.current() + change;
  });

  price(value: number): string {
    return money.format(value);
  }

  clock(value: Date): string {
    return time.format(value);
  }

  level(product: Product): Level {
    return levelOf(product);
  }

  severity(product: Product): 'success' | 'warn' | 'danger' {
    const level = levelOf(product);
    return level === 'In stock' ? 'success' : level === 'Low stock' ? 'warn' : 'danger';
  }

  nameOf(sku: string): string {
    return this.products().find((product) => product.sku === sku)?.name ?? sku;
  }

  edited(event: CyrTableCellEditEvent<Product>): void {
    const key = event.key as 'price' | Lowercase<Warehouse>;
    const value = event.value;
    // An emptied cell comes as null: it is a mistake to correct, not a zero. Stock is counted in whole units.
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < 0 ||
      (key !== 'price' && !Number.isInteger(value))
    ) {
      this.toasts.show({
        key: 'data-table-inventory',
        title:
          key === 'price' ? 'Use a number of zero or more' : 'Use a whole number of zero or more',
        severity: 'danger',
        life: 3000,
      });
      return;
    }
    this.products.update((products) =>
      products.map((product) =>
        product.sku === event.row.sku ? { ...product, [key]: value } : product,
      ),
    );
    if (key !== 'price') {
      const warehouse: Warehouse = key === 'madrid' ? 'Madrid' : 'Berlin';
      this.record(event.row.sku, warehouse, value - Number(event.previous), 'Edited in the table');
    }
    this.announcement.set(`${event.row.name}: ${key === 'price' ? 'price' : 'stock'} saved`);
  }

  startAdjustment(product: Product | null): void {
    this.model.set({
      sku: product?.sku ?? '',
      warehouse: 'Madrid',
      change: null,
      reason: '',
      note: '',
    });
    this.draft().reset();
    this.adjusting.set(true);
  }

  adjust(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const { sku, warehouse, change, reason } = this.model();
      const key = warehouse === 'Madrid' ? 'madrid' : 'berlin';
      this.products.update((products) =>
        products.map((product) =>
          product.sku === sku ? { ...product, [key]: product[key] + (change ?? 0) } : product,
        ),
      );
      this.record(sku, warehouse, change ?? 0, reason);
      this.adjusting.set(false);
      this.toasts.show({
        key: 'data-table-inventory',
        title: `Stock of ${this.nameOf(sku)} adjusted`,
        severity: 'success',
        life: 3000,
      });
    });
  }

  private record(sku: string, warehouse: Warehouse, change: number, reason: string): void {
    if (change === 0) {
      return;
    }
    this.log.update((log) =>
      [{ id: this.sequence++, sku, warehouse, change, reason, when: new Date() }, ...log].slice(
        0,
        6,
      ),
    );
  }
}
