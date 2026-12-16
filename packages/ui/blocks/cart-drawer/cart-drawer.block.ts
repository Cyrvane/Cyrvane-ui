import { Component, computed, signal } from '@angular/core';
import { LucideCircleCheck, LucideLock, LucideSearch, LucideShoppingBag, LucideTrash2, LucideTruck, LucideUser } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrDrawerComponent,
  CyrDrawerFooterDirective,
  CyrDrawerHeaderDirective,
  CyrEmptyStateComponent,
  CyrInputNumberComponent,
  CyrProgressBarComponent,
} from '@ui';

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  was?: number;
  hex: string;
  color: string;
  size: string;
}

interface Line extends Product {
  quantity: number;
}

const FREE_SHIPPING = 150;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** A plain placeholder; replace it with a product photo. */
function photo(hex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><rect width="120" height="150" fill="#efede8"/><rect x="32" y="28" width="56" height="94" rx="8" fill="${hex}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Chore jacket', brand: 'Fieldwork', price: 159, hex: '#1f3352', color: 'Navy', size: 'M' },
  { id: 'p2', name: 'Merino crewneck', brand: 'Atelier Ro', price: 99, was: 119, hex: '#a5512e', color: 'Rust', size: 'L' },
  { id: 'p3', name: 'Heavyweight tee', brand: 'Basics Co', price: 29, hex: '#e8dfcc', color: 'Ecru', size: 'M' },
  { id: 'p4', name: 'Slim chinos', brand: 'Basics Co', price: 59, hex: '#cdb894', color: 'Sand', size: '32' },
];
/** Small extras offered inside the bag, under the free-shipping gap. */
const ADD_ONS: Product[] = [
  { id: 'x1', name: 'Lambswool beanie', brand: 'Basics Co', price: 25, hex: '#5e6640', color: 'Olive', size: 'One size' },
  { id: 'x2', name: 'Ribbed socks, 3 pairs', brand: 'Basics Co', price: 18, hex: '#8a8d91', color: 'Grey', size: 'M' },
];

@Component({
  selector: 'app-cart-drawer-block',
  imports: [
    LucideCircleCheck,
    LucideLock,
    LucideSearch,
    LucideShoppingBag,
    LucideTrash2,
    LucideTruck,
    LucideUser,
    CyrButtonComponent,
    CyrDrawerComponent,
    CyrDrawerFooterDirective,
    CyrDrawerHeaderDirective,
    CyrEmptyStateComponent,
    CyrInputNumberComponent,
    CyrProgressBarComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="flex items-center justify-between gap-4 border-b border-border pb-4">
      <span class="text-lg font-semibold tracking-tight">Northline</span>
      <nav class="hidden gap-6 text-sm md:flex" aria-label="Store">
        <a href="#" class="hover:underline">New</a>
        <a href="#" class="hover:underline">Men</a>
        <a href="#" class="hover:underline">Women</a>
        <a href="#" class="hover:underline">Sale</a>
      </nav>
      <div class="flex items-center gap-1">
        <cyr-button size="icon" variant="ghost" ariaLabel="Search"><svg lucideSearch size="18" aria-hidden="true"></svg></cyr-button>
        <cyr-button size="icon" variant="ghost" ariaLabel="Account"><svg lucideUser size="18" aria-hidden="true"></svg></cyr-button>
        <cyr-button variant="ghost" [ariaLabel]="'Bag, ' + count() + ' items'" ariaHaspopup="dialog" (click)="open.set(true)">
          <span class="relative">
            <svg lucideShoppingBag size="18" aria-hidden="true"></svg>
            @if (count()) {
              <span class="absolute -right-2 -top-2 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground" aria-hidden="true">{{ count() }}</span>
            }
          </span>
        </cyr-button>
      </div>
    </header>

    <ul class="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
      @for (product of products; track product.id) {
        <li class="flex flex-col gap-1">
          <img class="aspect-[4/5] w-full rounded-md object-cover" [src]="image(product.hex)" [alt]="product.name + ' in ' + product.color" />
          <p class="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{{ product.brand }}</p>
          <p class="text-sm font-medium">{{ product.name }}</p>
          <p class="text-sm">
            {{ fmt(product.price) }}
            @if (product.was) {
              <s class="ml-1 text-muted-foreground"><span class="sr-only">Before </span>{{ fmt(product.was) }}</s>
            }
          </p>
          <cyr-button class="mt-1" size="sm" [fluid]="true" label="Add to bag" [ariaLabel]="'Add to bag: ' + product.name" (click)="add(product)" />
        </li>
      }
    </ul>

    <cyr-drawer position="end" size="28rem" [ariaLabel]="'Bag, ' + count() + ' items'" [(visible)]="open">
      <ng-template cyrDrawerHeader>
        <div class="flex flex-col">
          <span class="text-base font-semibold">Your bag ({{ count() }})</span>
          @if (justAdded(); as name) {
            <span class="flex items-center gap-1 text-xs text-green-800 dark:text-green-300" role="status">
              <svg lucideCircleCheck size="12" aria-hidden="true"></svg>
              {{ name }} added
            </span>
          }
        </div>
      </ng-template>

      @if (lines().length) {
        <div class="rounded-md bg-muted/60 p-3">
          <p class="flex items-center gap-2 text-sm">
            <svg lucideTruck size="16" aria-hidden="true"></svg>
            @if (missing() > 0) {
              <span>You are <span class="font-semibold">{{ fmt(missing()) }}</span> away from free shipping</span>
            } @else {
              <span class="font-medium text-green-800 dark:text-green-300">You unlocked free shipping</span>
            }
          </p>
          <cyr-progress-bar class="mt-2" ariaLabel="Progress to free shipping" [showValue]="false" [value]="progress()" />
        </div>

        <ul class="mt-2 divide-y divide-border">
          @for (line of lines(); track line.id) {
            <li class="flex gap-3 py-4">
              <img class="h-24 w-[4.5rem] shrink-0 rounded-md object-cover" [src]="image(line.hex)" alt="" />
              <div class="flex min-w-0 flex-1 flex-col gap-2">
                <div class="flex justify-between gap-2">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium">{{ line.name }}</p>
                    <p class="text-xs text-muted-foreground">{{ line.color }} · {{ line.size }}</p>
                  </div>
                  <div class="text-right text-sm">
                    <p class="font-medium tabular-nums">{{ fmt(line.price * line.quantity) }}</p>
                    @if (line.was) {
                      <s class="text-xs text-muted-foreground"><span class="sr-only">Before </span>{{ fmt(line.was * line.quantity) }}</s>
                    }
                  </div>
                </div>
                <div class="mt-auto flex items-center justify-between">
                  <cyr-input-number
                    class="w-28"
                    size="sm"
                    [ariaLabel]="'Quantity of ' + line.name"
                    [showButtons]="true"
                    buttonLayout="horizontal"
                    [min]="1"
                    [max]="10"
                    [value]="line.quantity"
                    (valueChange)="setQuantity(line.id, $event)"
                  />
                  <cyr-button variant="ghost" size="sm" [ariaLabel]="'Remove ' + line.name" (click)="remove(line.id)">
                    <svg lucideTrash2 size="16" aria-hidden="true"></svg>
                  </cyr-button>
                </div>
              </div>
            </li>
          }
        </ul>

        @if (offers().length) {
          <section class="mt-2 border-t border-border pt-4" aria-labelledby="addons-title">
            <h3 id="addons-title" class="text-sm font-semibold">Add a little extra</h3>
            <ul class="mt-3 flex flex-col gap-3">
              @for (item of offers(); track item.id) {
                <li class="flex items-center gap-3">
                  <img class="h-14 w-11 rounded object-cover" [src]="image(item.hex)" alt="" />
                  <div class="min-w-0 flex-1 text-sm">
                    <p class="truncate font-medium">{{ item.name }}</p>
                    <p class="text-muted-foreground">{{ fmt(item.price) }}</p>
                  </div>
                  <cyr-button size="sm" variant="outline" label="Add" [ariaLabel]="'Add ' + item.name" (click)="add(item)" />
                </li>
              }
            </ul>
          </section>
        }
      } @else {
        <cyr-empty-state header="Your bag is empty" description="Add a product and it shows up here.">
          <cyr-button variant="outline" label="Keep shopping" (click)="open.set(false)" />
        </cyr-empty-state>
      }

      <ng-template cyrDrawerFooter>
        @if (lines().length) {
          <div class="flex w-full flex-col gap-3">
            <div class="flex items-baseline justify-between">
              <span class="font-semibold">Subtotal</span>
              <span class="text-lg font-semibold tabular-nums">{{ fmt(subtotal()) }}</span>
            </div>
            @if (saved() > 0) {
              <p class="-mt-2 text-sm text-green-800 dark:text-green-300">You save {{ fmt(saved()) }} on sale items</p>
            }
            <p class="text-xs text-muted-foreground">Shipping and taxes are calculated at checkout.</p>
            <cyr-button size="lg" [fluid]="true">
              <svg lucideLock size="16" aria-hidden="true"></svg>
              Checkout
            </cyr-button>
            <cyr-button variant="link" [fluid]="true" label="View bag" />
          </div>
        }
      </ng-template>
    </cyr-drawer>
  `,
})
export class CartDrawerBlock {
  protected readonly products = PRODUCTS;

  protected readonly open = signal(false);
  protected readonly justAdded = signal<string | null>(null);
  protected readonly lines = signal<Line[]>([
    { ...PRODUCTS[1], quantity: 1 },
    { ...PRODUCTS[2], quantity: 2 },
  ]);

  protected readonly count = computed(() => this.lines().reduce((sum, l) => sum + l.quantity, 0));
  protected readonly subtotal = computed(() => this.lines().reduce((sum, l) => sum + l.price * l.quantity, 0));
  protected readonly saved = computed(() => this.lines().reduce((sum, l) => sum + ((l.was ?? l.price) - l.price) * l.quantity, 0));
  protected readonly missing = computed(() => Math.max(0, FREE_SHIPPING - this.subtotal()));
  protected readonly progress = computed(() => Math.min(100, (this.subtotal() / FREE_SHIPPING) * 100));
  /** Extras not yet in the bag, offered while free shipping is still out of reach. */
  protected readonly offers = computed(() => (this.missing() > 0 ? ADD_ONS.filter((a) => !this.lines().some((l) => l.id === a.id)) : []));

  protected image(hex: string): string {
    return photo(hex);
  }

  protected fmt(value: number): string {
    return money.format(value);
  }

  protected add(product: Product): void {
    this.lines.update((lines) => {
      const found = lines.find((l) => l.id === product.id);
      return found ? lines.map((l) => (l === found ? { ...l, quantity: l.quantity + 1 } : l)) : [...lines, { ...product, quantity: 1 }];
    });
    this.justAdded.set(product.name);
    this.open.set(true);
  }

  protected setQuantity(id: string, quantity: number | null): void {
    this.lines.update((lines) => lines.map((l) => (l.id === id ? { ...l, quantity: Math.max(1, quantity ?? 1) } : l)));
  }

  protected remove(id: string): void {
    this.lines.update((lines) => lines.filter((l) => l.id !== id));
    this.justAdded.set(null);
  }
}
