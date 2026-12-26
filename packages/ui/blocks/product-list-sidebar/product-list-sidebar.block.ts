import { Component, ElementRef, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LucideHeart, LucideSlidersHorizontal } from '@lucide/angular';
import {
  CyrAccordionComponent,
  CyrAccordionItemComponent,
  CyrBreadcrumbComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrChipComponent,
  CyrDialogComponent,
  CyrDrawerComponent,
  CyrDrawerFooterDirective,
  CyrEmptyStateComponent,
  CyrInputTextComponent,
  CyrPaginatorComponent,
  CyrSelectComponent,
  CyrToastComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
  type CyrBreadcrumbItem,
} from '@ui';

/* ---------- Catalog ---------- */

interface Colorway {
  name: string;
  hex: string;
  /** Units left per size; a missing size has none. */
  stock: Record<string, number>;
  /** Front and back photo. Replace with the URLs of your own images. */
  images: [string, string];
}

interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  /** Price before the sale. */
  was?: number;
  rating: number;
  reviews: number;
  sizes: string[];
  colorways: Colorway[];
  /** Date a pre-order ships. */
  preorder?: string;
  isNew?: boolean;
  /** Order of the Featured sort; lower first. */
  rank: number;
}

const HEX: Record<string, string> = {
  Black: '#1c1c1c',
  White: '#f4f3ef',
  Ecru: '#e8dfcc',
  Sand: '#cdb894',
  Olive: '#5e6640',
  Navy: '#1f3352',
  Rust: '#a5512e',
  Grey: '#8a8d91',
  Blue: '#4a74a8',
};

/** A plain placeholder; replace it with a product photo. */
function photo(hex: string, back: boolean): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 375"><rect width="300" height="375" fill="#efede8"/><rect x="${back ? 70 : 80}" y="70" width="${back ? 160 : 140}" height="235" rx="18" fill="${hex}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const TOPS = ['XS', 'S', 'M', 'L', 'XL'];
const WAIST = ['28', '30', '32', '34', '36'];
const SHOES = ['39', '40', '41', '42', '43', '44'];

/** name, brand, category, price, was, rating, reviews, colors, low stock size, isNew, preorder */
type Row = [string, string, string, number, number | 0, number, number, string[], string | null, boolean, string | null];
const ROWS: Row[] = [
  ['Oxford shirt', 'Northline', 'Shirts', 69, 0, 4.6, 412, ['White', 'Blue', 'Ecru'], 'M', false, null],
  ['Linen camp shirt', 'Northline', 'Shirts', 59, 79, 4.4, 188, ['Ecru', 'Olive', 'Navy'], null, false, null],
  ['Heavyweight tee', 'Basics Co', 'T-shirts', 29, 0, 4.7, 1290, ['White', 'Black', 'Grey', 'Olive'], null, false, null],
  ['Pocket tee 3-pack', 'Basics Co', 'T-shirts', 54, 0, 4.5, 640, ['White', 'Black'], 'L', false, null],
  ['Merino crewneck', 'Atelier Ro', 'Knitwear', 119, 0, 4.8, 233, ['Navy', 'Grey', 'Rust'], null, true, null],
  ['Cable-knit cardigan', 'Atelier Ro', 'Knitwear', 149, 189, 4.3, 97, ['Ecru', 'Olive'], 'S', false, null],
  ['Chore jacket', 'Fieldwork', 'Outerwear', 159, 0, 4.6, 301, ['Navy', 'Sand', 'Black'], null, false, null],
  ['Down parka', 'Fieldwork', 'Outerwear', 289, 0, 4.9, 154, ['Black', 'Olive'], null, true, 'Jan 12'],
  ['Waxed field coat', 'Fieldwork', 'Outerwear', 249, 299, 4.5, 76, ['Olive', 'Navy'], 'L', false, null],
  ['Slim chinos', 'Basics Co', 'Trousers', 59, 0, 4.2, 870, ['Sand', 'Navy', 'Black', 'Olive'], null, false, null],
  ['Relaxed denim', 'Northline', 'Trousers', 89, 0, 4.4, 512, ['Blue', 'Black'], '32', false, null],
  ['Pleated wool trousers', 'Atelier Ro', 'Trousers', 139, 0, 4.1, 58, ['Grey', 'Navy'], null, true, null],
  ['Canvas low-tops', 'Fieldwork', 'Shoes', 79, 99, 4.5, 962, ['White', 'Black', 'Navy'], '42', false, null],
  ['Suede desert boots', 'Atelier Ro', 'Shoes', 169, 0, 4.7, 211, ['Sand', 'Rust'], null, false, null],
  ['Leather derbies', 'Atelier Ro', 'Shoes', 199, 0, 4.6, 88, ['Black', 'Rust'], null, false, null],
  ['Overshirt in corduroy', 'Northline', 'Shirts', 89, 0, 4.3, 140, ['Rust', 'Olive', 'Sand'], null, true, null],
  ['Rugby polo', 'Northline', 'T-shirts', 79, 99, 4.2, 66, ['Navy', 'Olive'], null, false, null],
  ['Lambswool beanie', 'Basics Co', 'Knitwear', 25, 0, 4.4, 377, ['Rust', 'Olive', 'Grey', 'Black'], null, false, null],
  ['Fleece half-zip', 'Fieldwork', 'Knitwear', 99, 0, 4.5, 205, ['Ecru', 'Black'], 'XL', false, null],
  ['Rain shell', 'Fieldwork', 'Outerwear', 179, 0, 4.0, 43, ['Olive', 'Black', 'Blue'], null, false, null],
  ['Drawstring shorts', 'Basics Co', 'Trousers', 45, 59, 4.1, 299, ['Sand', 'Navy'], null, false, null],
  ['Running trainers', 'Fieldwork', 'Shoes', 129, 0, 4.6, 504, ['Grey', 'Black', 'White'], null, true, null],
  ['Flannel shirt', 'Northline', 'Shirts', 75, 0, 4.5, 318, ['Rust', 'Navy'], null, false, null],
  ['Ribbed tank', 'Basics Co', 'T-shirts', 19, 0, 3.9, 152, ['White', 'Black'], null, false, null],
  ['Quilted liner jacket', 'Fieldwork', 'Outerwear', 139, 0, 4.4, 61, ['Olive'], null, false, null],
  ['Mohair sweater', 'Atelier Ro', 'Knitwear', 179, 0, 4.7, 39, ['Ecru', 'Rust'], null, true, 'Jan 20'],
];

const CATALOG: Product[] = ROWS.map(([name, brand, category, price, was, rating, reviews, colors, low, isNew, preorder], i) => {
  const sizes = category === 'Shoes' ? SHOES : category === 'Trousers' ? WAIST : TOPS;
  // Every fourth colorway sells out, and one size of the low-stock products is nearly gone.
  const colorways = colors.map((color, c): Colorway => {
    const soldOut = (i + c) % 9 === 8;
    const stock: Record<string, number> = {};
    sizes.forEach((size, s) => {
      stock[size] = soldOut ? 0 : size === low ? 2 : (i * 7 + c * 3 + s * 5) % 6 === 0 ? 0 : 4 + ((i + s) % 9);
    });
    return { name: color, hex: HEX[color], stock, images: [photo(HEX[color], false), photo(HEX[color], true)] };
  });
  return { id: `p${i + 1}`, name, brand, category, price, was: was || undefined, rating, reviews, sizes, colorways, isNew, preorder: preorder ?? undefined, rank: (i * 11) % ROWS.length };
});

const PRICE_BANDS = [
  { id: 'u50', label: 'Under $50', test: (p: number) => p < 50 },
  { id: '50-100', label: '$50 to $100', test: (p: number) => p >= 50 && p < 100 },
  { id: '100-200', label: '$100 to $200', test: (p: number) => p >= 100 && p < 200 },
  { id: 'o200', label: '$200 and over', test: (p: number) => p >= 200 },
];

type Facet = 'category' | 'size' | 'color' | 'brand' | 'price';
const PAGE = 12;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const units = (c: Colorway) => Object.values(c.stock).reduce((a, b) => a + b, 0);

@Component({
  selector: 'app-product-list-sidebar-block',
  imports: [
    NgTemplateOutlet,
    LucideHeart,
    LucideSlidersHorizontal,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrBreadcrumbComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrChipComponent,
    CyrDialogComponent,
    CyrDrawerComponent,
    CyrDrawerFooterDirective,
    CyrEmptyStateComponent,
    CyrInputTextComponent,
    CyrPaginatorComponent,
    CyrSelectComponent,
    CyrToastComponent,
    CyrToggleSwitchComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <cyr-breadcrumb ariaLabel="Breadcrumb" [items]="crumbs" />

    <div class="mt-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight">Men's clothing</h2>
        <p class="text-sm text-muted-foreground">{{ results().length }} products</p>
      </div>
      <div class="flex w-full items-end gap-2 sm:w-auto">
        <cyr-button class="lg:hidden" variant="outline" ariaHaspopup="dialog" (click)="drawer.set(true)">
          <svg lucideSlidersHorizontal size="16" aria-hidden="true"></svg>
          Filters
          @if (chips().length) {
            <span class="rounded-full bg-foreground px-1.5 text-xs text-background">{{ chips().length }}</span>
          }
        </cyr-button>
        <cyr-select class="flex-1 sm:w-56" label="Sort by" optionLabel="label" optionValue="value" [options]="sorts" [(value)]="sort" />
      </div>
    </div>

    <div class="mt-6 flex gap-8">
      <aside class="hidden w-60 shrink-0 lg:block" aria-label="Filters">
        <ng-container [ngTemplateOutlet]="filters" />
      </aside>
      <div #resultsTop class="min-w-0 flex-1 scroll-mt-4">
    @if (chips().length) {
      <div class="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Active filters">
        @for (chip of chips(); track chip.facet + chip.value) {
          <cyr-chip [label]="chip.label" removable [removeAriaLabel]="'Remove filter ' + chip.label" (removed)="toggle(chip.facet, chip.value)" />
        }
        <cyr-button size="sm" variant="link" label="Clear all" (click)="clearAll()" />
      </div>
    }

    @if (results().length) {
      <ul class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
        @for (product of shown(); track product.id) {
          @let color = colorOf(product);
          @let left = units(color);
          <li class="group flex flex-col">
            <div class="relative overflow-hidden rounded-md bg-muted">
              <img class="aspect-[4/5] w-full object-cover transition-opacity duration-300 group-hover:opacity-0" [src]="color.images[0]" [alt]="product.name + ' in ' + color.name" />
              <img class="absolute inset-0 aspect-[4/5] w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" [src]="color.images[1]" alt="" />
              <div class="absolute left-2 top-2 flex flex-col items-start gap-1">
                @if (left === 0) {
                  <span class="rounded bg-background px-2 py-0.5 text-xs font-medium">Sold out</span>
                } @else if (product.preorder) {
                  <span class="rounded bg-foreground px-2 py-0.5 text-xs font-medium text-background">Pre-order</span>
                } @else if (product.was) {
                  <span class="rounded bg-red-700 px-2 py-0.5 text-xs font-medium text-white">-{{ off(product) }}%</span>
                } @else if (product.isNew) {
                  <span class="rounded bg-background px-2 py-0.5 text-xs font-medium">New</span>
                }
              </div>
              <cyr-button
                class="absolute right-2 top-2"
                size="sm"
                variant="ghost"
                [ariaPressed]="wished().has(product.id)"
                [ariaLabel]="'Save ' + product.name"
                (click)="wish(product)"
              >
                <svg lucideHeart size="16" aria-hidden="true" [class.fill-current]="wished().has(product.id)"></svg>
              </cyr-button>
              <!-- Quick add: the sizes of the shown color, over the photo on hover or focus. -->
              @if (left > 0) {
                <div
                  class="absolute inset-x-2 bottom-2 hidden translate-y-2 flex-wrap justify-center gap-1 rounded-md bg-background/95 p-2 opacity-0 shadow-sm transition group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 md:flex"
                  role="group"
                  [attr.aria-label]="'Quick add ' + product.name"
                >
                  @for (size of product.sizes; track size) {
                    <cyr-button
                      size="sm"
                      variant="outline"
                      [label]="size"
                      [ariaLabel]="'Add size ' + size + ' to bag'"
                      [disabled]="!color.stock[size]"
                      (click)="add(product, size)"
                    />
                  }
                </div>
              }
            </div>

            <div class="mt-2 flex gap-0.5" role="group" [attr.aria-label]="'Colors of ' + product.name">
              @for (way of product.colorways; track way.name) {
                <cyr-button
                  size="icon"
                  variant="ghost"
                  class="!size-7"
                  [ariaLabel]="way.name"
                  [ariaPressed]="way === color"
                  (click)="pick(product, way.name)"
                >
                  <span
                    class="size-5 rounded-full border border-border"
                    [class.ring-1]="way === color"
                    [class.ring-foreground]="way === color"
                    [class.ring-offset-1]="way === color"
                    [style.background]="way.hex"
                    aria-hidden="true"
                  ></span>
                </cyr-button>
              }
            </div>
            <p class="mt-2 text-xs uppercase tracking-wide text-muted-foreground">{{ product.brand }}</p>
            <h3 class="text-sm font-medium">{{ product.name }}</h3>
            <p class="mt-1 text-sm">
              <span class="font-semibold" [class.text-red-700]="product.was" [class.dark:text-red-400]="product.was">{{ fmt(product.price) }}</span>
              @if (product.was) {
                <s class="ml-1.5 text-muted-foreground"><span class="sr-only">Before </span>{{ fmt(product.was) }}</s>
              }
            </p>
            <p class="text-xs text-muted-foreground">or 4 payments of {{ fmt(product.price / 4) }}</p>
            <p class="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <span aria-hidden="true">★</span>
              <span><span class="sr-only">Rated </span>{{ product.rating }}<span class="sr-only"> out of 5</span> ({{ product.reviews }})</span>
            </p>
            @if (left > 0 && left <= 6) {
              <p class="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">Only {{ left }} left in {{ color.name }}</p>
            } @else if (product.preorder) {
              <p class="mt-1 text-xs text-muted-foreground">Ships {{ product.preorder }}</p>
            } @else if (left === 0) {
              <cyr-button class="mt-1 self-start" size="sm" variant="link" label="Notify me" ariaHaspopup="dialog" [ariaLabel]="'Notify me when ' + product.name + ' is back'" (click)="notify(product, color)" />
            }
          </li>
        }
      </ul>

      <div class="mt-10 flex flex-col items-center gap-2">
        <p class="text-sm text-muted-foreground">{{ rangeText() }}</p>
        <cyr-paginator [total]="results().length" [pageSize]="page" [page]="pageIndex()" (pageChange)="goTo($event)" />
      </div>
    } @else {
      <cyr-empty-state header="No products match these filters" description="Remove a filter or two to see more.">
        <cyr-button label="Clear all filters" (click)="clearAll()" />
      </cyr-empty-state>
    }
      </div>
    </div>

    <ng-template #filters>
      <cyr-accordion variant="bordered" [multiple]="true" [value]="['category', 'size', 'color', 'price']">
        @for (facet of facets; track facet.id) {
          <cyr-accordion-item [value]="facet.id" [header]="facet.label + (selected()[facet.id].length ? ' (' + selected()[facet.id].length + ')' : '')">
            @if (facet.id === 'color') {
              <div class="grid grid-cols-3 gap-1">
                @for (option of options().color; track option.value) {
                  <div class="flex flex-col items-center gap-1">
                    <cyr-button
                      size="icon"
                      variant="ghost"
                      class="!size-9"
                      [ariaLabel]="option.value + ', ' + option.count + ' products'"
                      [ariaPressed]="isOn('color', option.value)"
                      [disabled]="option.count === 0 && !isOn('color', option.value)"
                      (click)="toggle('color', option.value)"
                    >
                      <span
                      class="size-6 rounded-full border border-border"
                      [class.ring-2]="isOn('color', option.value)"
                      [class.ring-foreground]="isOn('color', option.value)"
                      [class.ring-offset-2]="isOn('color', option.value)"
                      [style.background]="hex[option.value]"
                      aria-hidden="true"
                    ></span>
                    </cyr-button>
                    <span class="text-xs text-muted-foreground" aria-hidden="true">{{ option.value }} ({{ option.count }})</span>
                  </div>
                }
              </div>
            } @else if (facet.id === 'size') {
              <div class="grid grid-cols-4 gap-1" role="group" aria-label="Sizes">
                @for (option of options().size; track option.value) {
                  <cyr-button
                    size="sm"
                    [variant]="isOn('size', option.value) ? 'primary' : 'outline'"
                    [label]="option.value"
                    [ariaLabel]="'Size ' + option.value + ', ' + option.count + ' products'"
                    [ariaPressed]="isOn('size', option.value)"
                    [disabled]="option.count === 0 && !isOn('size', option.value)"
                    (click)="toggle('size', option.value)"
                  />
                }
              </div>
            } @else {
              <div class="flex flex-col gap-2">
                @for (option of options()[facet.id]; track option.value) {
                  <cyr-checkbox
                    [label]="option.label + ' (' + option.count + ')'"
                    [disabled]="option.count === 0 && !isOn(facet.id, option.value)"
                    [value]="isOn(facet.id, option.value)"
                    (valueChange)="toggle(facet.id, option.value)"
                  />
                }
              </div>
            }
          </cyr-accordion-item>
        }
      </cyr-accordion>
      <div class="mt-4 flex flex-col gap-3">
        <cyr-toggle-switch label="On sale" [(value)]="onSale" />
        <cyr-toggle-switch label="In stock only" [(value)]="inStock" />
      </div>
    </ng-template>

    <cyr-drawer header="Filters" position="start" size="22rem" [(visible)]="drawer">
      <ng-container [ngTemplateOutlet]="filters" />
      <ng-template cyrDrawerFooter>
        <div class="flex w-full gap-2">
          <cyr-button class="flex-1" variant="outline" label="Clear all" [disabled]="!chips().length" (click)="clearAll()" />
          <cyr-button class="flex-1" [label]="'Show ' + results().length + ' results'" (click)="drawer.set(false)" />
        </div>
      </ng-template>
    </cyr-drawer>
    <cyr-dialog header="Notify me when it is back" width="28rem" [visible]="notifyFor() !== null" (visibleChange)="!$event && notifyFor.set(null)">
      @if (notifyFor(); as wanted) {
        @if (notified()) {
          <div class="flex flex-col gap-3" role="status">
            <p class="font-medium">You are on the list</p>
            <p class="text-sm text-muted-foreground">
              We will email {{ notifyEmail() }} once {{ wanted.product.name }} in {{ wanted.color.name }}, size {{ notifySize() }}, is back. We only send it once.
            </p>
            <cyr-button class="self-end" label="Done" (click)="notifyFor.set(null)" />
          </div>
        } @else {
          <form novalidate class="flex flex-col gap-4" (submit)="sendNotify($event)">
            <div class="flex items-center gap-3">
              <img class="h-20 w-16 rounded object-cover" [src]="wanted.color.images[0]" alt="" />
              <div class="text-sm">
                <p class="font-medium">{{ wanted.product.name }}</p>
                <p class="text-muted-foreground">{{ wanted.color.name }} · {{ fmt(wanted.product.price) }}</p>
              </div>
            </div>
            <cyr-select label="Size" [options]="wanted.product.sizes" [(value)]="notifySize" />
            <cyr-input-text
              label="Email"
              type="email"
              autocomplete="email"
              [invalid]="notifyError() !== ''"
              [invalidText]="notifyError()"
              [(value)]="notifyEmail"
            />
            <p class="text-xs text-muted-foreground">One email when it is back in stock. No newsletter.</p>
            <div class="flex justify-end gap-2">
              <cyr-button type="button" variant="outline" label="Cancel" (click)="notifyFor.set(null)" />
              <cyr-button type="submit" label="Notify me" />
            </div>
          </form>
        }
      }
    </cyr-dialog>
    <cyr-toast key="product-list-sidebar" />
  `,
})
export class ProductListSidebarBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly hex = HEX;
  protected readonly page = PAGE;
  protected readonly units = units;
  protected readonly crumbs: CyrBreadcrumbItem[] = [{ label: 'Home', href: '#' }, { label: 'Men', href: '#' }, { label: 'Clothing' }];
  protected readonly facets: { id: Facet; label: string }[] = [
    { id: 'category', label: 'Category' },
    { id: 'size', label: 'Size' },
    { id: 'color', label: 'Color' },
    { id: 'brand', label: 'Brand' },
    { id: 'price', label: 'Price' },
  ];
  protected readonly sorts = [
    { label: 'Featured', value: 'featured' },
    { label: 'Newest', value: 'new' },
    { label: 'Best sellers', value: 'popular' },
    { label: 'Price, low to high', value: 'price-asc' },
    { label: 'Price, high to low', value: 'price-desc' },
  ];

  protected readonly sort = signal('featured');
  protected readonly onSale = signal(false);
  protected readonly inStock = signal(false);
  /** Goes back to the first page when a filter or the sort changes the results. */
  protected readonly pageIndex = linkedSignal<unknown, number>({ source: () => this.results(), computation: () => 1 });
  private readonly resultsTop = viewChild.required<ElementRef<HTMLElement>>('resultsTop');
  protected readonly drawer = signal(false);
  protected readonly selected = signal<Record<Facet, string[]>>({ category: [], size: [], color: [], brand: [], price: [] });
  /** Colorway picked on each card, until the filters change. */
  private readonly colors = linkedSignal<unknown, Record<string, string>>({
    source: () => [this.selected(), this.inStock()],
    computation: () => ({}),
  });
  protected readonly wished = signal(new Set<string>());
  protected readonly notifyFor = signal<{ product: Product; color: Colorway } | null>(null);
  protected readonly notifySize = signal('');
  protected readonly notifyEmail = signal('');
  protected readonly notifyError = signal('');
  protected readonly notified = signal(false);

  /** Whether a product passes every filter except the one left out, for the counts of that facet. */
  private matches(product: Product, skip?: Facet): boolean {
    const s = this.selected();
    const has = (facet: Facet, test: (value: string) => boolean) => facet === skip || !s[facet].length || s[facet].some(test);
    return (
      has('category', (v) => product.category === v) &&
      has('brand', (v) => product.brand === v) &&
      has('price', (v) => PRICE_BANDS.find((b) => b.id === v)!.test(product.price)) &&
      (!this.onSale() || product.was !== undefined) &&
      this.matchingColors(product, skip).length > 0
    );
  }

  /** The colorways that pass the color, size and stock filters at once: stock of one color does not count for another. */
  private matchingColors(product: Product, skip?: Facet): Colorway[] {
    const { color, size } = this.selected();
    return product.colorways.filter(
      (c) =>
        (skip === 'color' || !color.length || color.includes(c.name)) &&
        (skip === 'size' || !size.length || size.some((v) => (c.stock[v] ?? 0) > 0)) &&
        (!this.inStock() || units(c) > 0),
    );
  }

  protected readonly options = computed(() => {
    const count = (facet: Facet, test: (p: Product) => boolean) => CATALOG.filter((p) => this.matches(p, facet) && test(p)).length;
    const list = (facet: Facet, values: string[]) => values.map((value) => ({ value, label: value, count: 0 }));
    const sizes = [...TOPS, ...WAIST, ...SHOES];
    return {
      category: list('category', [...new Set(CATALOG.map((p) => p.category))].sort()).map((o) => ({ ...o, count: count('category', (p) => p.category === o.value) })),
      brand: list('brand', [...new Set(CATALOG.map((p) => p.brand))].sort()).map((o) => ({ ...o, count: count('brand', (p) => p.brand === o.value) })),
      color: list('color', Object.keys(HEX)).map((o) => ({ ...o, count: count('color', (p) => this.matchingColors(p, 'color').some((c) => c.name === o.value)) })),
      size: list('size', sizes).map((o) => ({ ...o, count: count('size', (p) => this.matchingColors(p, 'size').some((c) => (c.stock[o.value] ?? 0) > 0)) })),
      price: PRICE_BANDS.map((b) => ({ value: b.id, label: b.label, count: count('price', (p) => b.test(p.price)) })),
    } satisfies Record<Facet, { value: string; label: string; count: number }[]>;
  });

  protected readonly results = computed(() => {
    const list = CATALOG.filter((p) => this.matches(p));
    const by: Record<string, (a: Product, b: Product) => number> = {
      featured: (a, b) => a.rank - b.rank,
      new: (a, b) => Number(!!b.isNew || !!b.preorder) - Number(!!a.isNew || !!a.preorder),
      popular: (a, b) => b.reviews - a.reviews,
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
    };
    return list.sort(by[this.sort()]);
  });

  protected readonly shown = computed(() => this.results().slice((this.pageIndex() - 1) * PAGE, this.pageIndex() * PAGE));

  protected readonly rangeText = computed(() => {
    const start = (this.pageIndex() - 1) * PAGE + 1;
    return `${start} to ${start + this.shown().length - 1} of ${this.results().length}`;
  });

  protected readonly chips = computed(() =>
    this.facets.flatMap((facet) =>
      this.selected()[facet.id].map((value) => ({
        facet: facet.id,
        value,
        label: facet.id === 'price' ? PRICE_BANDS.find((b) => b.id === value)!.label : facet.id === 'size' ? `Size ${value}` : value,
      })),
    ),
  );

  /** A new page opens at the top of the results at once, like loading a new page. */
  protected goTo(page: number): void {
    this.pageIndex.set(page);
    const top = this.resultsTop().nativeElement;
    if (top.getBoundingClientRect().top < 0) {
      top.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }

  protected isOn(facet: Facet, value: string): boolean {
    return this.selected()[facet].includes(value);
  }

  protected toggle(facet: Facet, value: string): void {
    this.selected.update((s) => ({ ...s, [facet]: s[facet].includes(value) ? s[facet].filter((v) => v !== value) : [...s[facet], value] }));
  }

  protected clearFacet(facet: Facet): void {
    this.selected.update((s) => ({ ...s, [facet]: [] }));
  }

  protected clearAll(): void {
    this.selected.set({ category: [], size: [], color: [], brand: [], price: [] });
    this.onSale.set(false);
    this.inStock.set(false);
  }

  /** The colorway a card shows: the one picked on it, else the first one that passes the filters. */
  protected colorOf(product: Product): Colorway {
    const picked = this.colors()[product.id];
    return product.colorways.find((c) => c.name === picked) ?? this.matchingColors(product)[0] ?? product.colorways[0];
  }

  protected pick(product: Product, color: string): void {
    this.colors.update((c) => ({ ...c, [product.id]: color }));
  }

  protected off(product: Product): number {
    return Math.round((1 - product.price / (product.was ?? product.price)) * 100);
  }

  protected fmt(value: number): string {
    return money.format(value);
  }

  protected wish(product: Product): void {
    this.wished.update((set) => {
      const next = new Set(set);
      next.has(product.id) ? next.delete(product.id) : next.add(product.id);
      return next;
    });
  }

  protected add(product: Product, size: string): void {
    const color = this.colorOf(product);
    this.toasts.show({
      key: 'product-list-sidebar',
      title: 'Added to your bag',
      description: `${product.name}, ${color.name}, size ${size} · ${this.fmt(product.price)}`,
      severity: 'success',
      life: 3500,
    });
  }

  protected notify(product: Product, color: Colorway): void {
    this.notifySize.set(product.sizes[0]);
    this.notifyError.set('');
    this.notified.set(false);
    this.notifyFor.set({ product, color });
  }

  protected sendNotify(event: Event): void {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(this.notifyEmail().trim())) {
      this.notifyError.set('Enter a valid email, such as name@example.com.');
      return;
    }
    this.notifyError.set('');
    this.notified.set(true);
  }
}
