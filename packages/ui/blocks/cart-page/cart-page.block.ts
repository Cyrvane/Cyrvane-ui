import { Component, computed, inject, signal } from '@angular/core';
import { LucideGift, LucideLock, LucideMapPin, LucideRotateCcw, LucideTag, LucideTrash2, LucideTriangleAlert, LucideTruck } from '@lucide/angular';
import {
  CyrBreadcrumbComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDividerComponent,
  CyrEmptyStateComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrPopoverComponent,
  CyrProgressBarComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrBreadcrumbItem,
} from '@ui';

interface Line {
  id: string;
  name: string;
  brand: string;
  color: string;
  hex: string;
  size: string;
  sizes: string[];
  price: number;
  /** Price when it was added, to flag a change since then. */
  addedAt: number;
  quantity: number;
  /** Units left of this color and size. */
  stock: number;
  finalSale?: boolean;
}

interface Suggestion {
  id: string;
  name: string;
  brand: string;
  price: number;
  hex: string;
}

const COUPONS: Record<string, { off: number; label: string; min?: number }> = {
  WELCOME10: { off: 0.1, label: '10% off your first order' },
  WINTER20: { off: 0.2, label: '20% off orders over $250', min: 250 },
};
const FREE_SHIPPING = 150;
const TAX_RATE = 0.0825;
const SHIPPING = [
  { id: 'standard', label: 'Standard', detail: 'Fri, Dec 18 to Tue, Dec 22', price: 8 },
  { id: 'express', label: 'Express', detail: 'Wed, Dec 16', price: 18 },
  { id: 'pickup', label: 'Pick up at Downtown store', detail: 'Ready in 2 hours', price: 0 },
];
const GIFT_WRAP = 5;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** A plain placeholder; replace it with a product photo. */
function photo(hex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><rect width="120" height="150" fill="#efede8"/><rect x="32" y="28" width="56" height="94" rx="8" fill="${hex}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const START: Line[] = [
  { id: 'l1', name: 'Chore jacket in organic canvas', brand: 'Fieldwork', color: 'Navy', hex: '#1f3352', size: 'M', sizes: ['S', 'M', 'L', 'XL'], price: 159, addedAt: 159, quantity: 1, stock: 12 },
  { id: 'l2', name: 'Merino crewneck', brand: 'Atelier Ro', color: 'Rust', hex: '#a5512e', size: 'L', sizes: ['M', 'L', 'XL'], price: 99, addedAt: 119, quantity: 1, stock: 2 },
  { id: 'l3', name: 'Heavyweight tee', brand: 'Basics Co', color: 'Ecru', hex: '#e8dfcc', size: 'M', sizes: ['S', 'M', 'L'], price: 29, addedAt: 29, quantity: 2, stock: 30 },
];
const UNAVAILABLE: Line = { id: 'l4', name: 'Mohair sweater', brand: 'Atelier Ro', color: 'Ecru', hex: '#e8dfcc', size: 'S', sizes: ['S'], price: 179, addedAt: 179, quantity: 1, stock: 0, finalSale: true };
const SAVED: Line[] = [
  { id: 's1', name: 'Suede desert boots', brand: 'Atelier Ro', color: 'Sand', hex: '#cdb894', size: '42', sizes: ['41', '42', '43'], price: 169, addedAt: 169, quantity: 1, stock: 5 },
];
const SUGGESTIONS: Suggestion[] = [
  { id: 'g1', name: 'Lambswool beanie', brand: 'Basics Co', price: 25, hex: '#5e6640' },
  { id: 'g2', name: 'Slim chinos', brand: 'Basics Co', price: 59, hex: '#cdb894' },
  { id: 'g3', name: 'Ribbed socks, 3 pairs', brand: 'Basics Co', price: 18, hex: '#8a8d91' },
  { id: 'g4', name: 'Canvas tote', brand: 'Fieldwork', price: 35, hex: '#1f3352' },
];

@Component({
  selector: 'app-cart-page-block',
  imports: [
    LucideGift,
    LucideLock,
    LucideMapPin,
    LucideRotateCcw,
    LucideTag,
    LucideTrash2,
    LucideTriangleAlert,
    LucideTruck,
    CyrBreadcrumbComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDividerComponent,
    CyrEmptyStateComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrPopoverComponent,
    CyrProgressBarComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <cyr-breadcrumb ariaLabel="Breadcrumb" [items]="crumbs" />
    <h2 class="mt-3 text-2xl font-semibold tracking-tight">Your bag <span class="text-muted-foreground">({{ count() }})</span></h2>

    @if (lines().length || unavailable().length) {
      <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div class="flex min-w-0 flex-col gap-6">
          <!-- How far the order is from free shipping. -->
          <div class="rounded-lg border border-border p-4">
            <p class="flex items-center gap-2 text-sm">
              <svg lucideTruck size="16" aria-hidden="true"></svg>
              @if (missing() > 0) {
                Add <span class="font-semibold">{{ fmt(missing()) }}</span> more for free standard shipping.
              } @else {
                <span class="font-medium text-green-800 dark:text-green-300">Your order ships free.</span>
              }
            </p>
            <cyr-progress-bar class="mt-3" ariaLabel="Progress to free shipping" [showValue]="false" [value]="freeProgress()" />
          </div>

          @if (unavailable().length) {
            <section class="rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40" aria-labelledby="unavailable-title">
              <h3 id="unavailable-title" class="flex items-center gap-2 text-sm font-semibold">
                <svg lucideTriangleAlert size="16" aria-hidden="true"></svg>
                No longer available
              </h3>
              <ul class="mt-3 flex flex-col gap-3">
                @for (line of unavailable(); track line.id) {
                  <li class="flex items-center gap-3 text-sm">
                    <img class="h-16 w-12 rounded object-cover opacity-60" [src]="image(line.hex)" alt="" />
                    <div class="min-w-0 flex-1">
                      <p class="font-medium">{{ line.name }}</p>
                      <p class="text-muted-foreground">{{ line.color }} · {{ line.size }} sold out while it was in your bag</p>
                    </div>
                    <cyr-button size="sm" variant="outline" label="Remove" [ariaLabel]="'Remove ' + line.name" (click)="unavailable.set([])" />
                  </li>
                }
              </ul>
            </section>
          }

          <ul class="divide-y divide-border border-y border-border">
            @for (line of lines(); track line.id) {
              <li class="flex gap-4 py-5">
                <img class="h-36 w-28 shrink-0 rounded-md object-cover" [src]="image(line.hex)" [alt]="line.name + ' in ' + line.color" />
                <div class="flex min-w-0 flex-1 flex-col gap-3">
                  <div class="flex flex-wrap justify-between gap-x-4 gap-y-1">
                    <div class="min-w-0">
                      <p class="text-xs uppercase tracking-wide text-muted-foreground">{{ line.brand }}</p>
                      <p class="font-medium">{{ line.name }}</p>
                      <p class="text-sm text-muted-foreground">{{ line.color }}</p>
                    </div>
                    <div class="text-right">
                      <p class="font-semibold tabular-nums">{{ fmt(line.price * line.quantity) }}</p>
                      @if (line.quantity > 1) {
                        <p class="text-xs text-muted-foreground">{{ fmt(line.price) }} each</p>
                      }
                    </div>
                  </div>

                  @if (line.price < line.addedAt) {
                    <p class="flex items-center gap-1.5 text-sm font-medium text-green-800 dark:text-green-300">
                      <svg lucideTag size="14" aria-hidden="true"></svg>
                      Price dropped {{ fmt(line.addedAt - line.price) }} since you added it
                    </p>
                  }

                  <div class="flex flex-wrap items-end gap-3">
                    <cyr-select class="w-24" size="sm" label="Size" [options]="line.sizes" [value]="line.size" (valueChange)="update(line.id, { size: $event })" />
                    <cyr-input-number
                      class="w-32"
                      size="sm"
                      label="Quantity"
                      [showButtons]="true"
                      buttonLayout="horizontal"
                      [min]="1"
                      [max]="line.stock"
                      [value]="line.quantity"
                      (valueChange)="update(line.id, { quantity: $event ?? 1 })"
                    />
                  </div>
                  @if (line.stock <= 3) {
                    <p class="text-sm font-medium text-amber-700 dark:text-amber-400">Only {{ line.stock }} left. Items in your bag are not reserved.</p>
                  }

                  <div class="mt-auto flex flex-wrap gap-x-4">
                    <cyr-button class="-ml-3" size="sm" variant="link" label="Save for later" (click)="saveForLater(line)" />
                    <cyr-button size="sm" variant="link" [ariaLabel]="'Remove ' + line.name" (click)="remove(line)">
                      <svg lucideTrash2 size="14" aria-hidden="true"></svg>
                      Remove
                    </cyr-button>
                  </div>
                </div>
              </li>
            } @empty {
              <li class="py-8 text-center text-sm text-muted-foreground">Nothing left to buy. Move an item from your saved list or keep shopping.</li>
            }
          </ul>

          <!-- Gift options. -->
          <div class="rounded-lg border border-border p-4">
            <cyr-checkbox [(value)]="gift">
              <span class="flex items-center gap-2">
                <svg lucideGift size="16" aria-hidden="true"></svg>
                This order is a gift · wrap it for {{ fmt(giftWrap) }}
              </span>
            </cyr-checkbox>
            @if (gift()) {
              <cyr-textarea
                class="mt-3"
                label="Gift message"
                helpText="Printed on a card. Prices are left off the packing slip."
                [rows]="3"
                [maxlength]="200"
                [(value)]="giftMessage"
              />
              <p class="mt-1 text-right text-xs text-muted-foreground">{{ giftMessage().length }} / 200</p>
            }
          </div>

          @if (saved().length) {
            <section aria-labelledby="saved-title">
              <h3 id="saved-title" class="font-semibold">Saved for later ({{ saved().length }})</h3>
              <ul class="mt-3 grid gap-3 sm:grid-cols-2">
                @for (line of saved(); track line.id) {
                  <li class="flex gap-3 rounded-lg border border-border p-3">
                    <img class="h-24 w-20 shrink-0 rounded object-cover" [src]="image(line.hex)" alt="" />
                    <div class="flex min-w-0 flex-1 flex-col text-sm">
                      <p class="font-medium">{{ line.name }}</p>
                      <p class="text-muted-foreground">{{ line.color }} · {{ line.size }} · {{ fmt(line.price) }}</p>
                      <cyr-button class="mt-auto self-start" size="sm" variant="outline" label="Move to bag" (click)="moveToBag(line)" />
                    </div>
                  </li>
                }
              </ul>
            </section>
          }
        </div>

        <!-- Order summary, kept in view on large screens. -->
        <aside class="h-fit rounded-lg border border-border lg:sticky lg:top-4" aria-label="Order summary">
          <div class="flex flex-col gap-4 p-4">
            <h3 class="font-semibold">Order summary</h3>

            <div class="flex items-center justify-between gap-2 text-sm">
              <span class="flex items-center gap-1.5">
                <svg lucideMapPin size="14" aria-hidden="true"></svg>
                Shipping to <span class="font-medium">{{ zip() }}</span>
              </span>
              <cyr-button size="sm" variant="link" label="Change" ariaHaspopup="dialog" (click)="zipPanel.toggle($event)" />
            </div>
            <cyr-popover #zipPanel ariaLabel="Shipping ZIP code">
              <form novalidate class="flex w-64 items-end gap-2" (submit)="setZip($event); zipPanel.hide()">
                <cyr-input-text class="flex-1" label="ZIP code" autocomplete="postal-code" [(value)]="zipDraft" />
                <cyr-button type="submit" label="Update" />
              </form>
            </cyr-popover>

            <cyr-radio-group label="Delivery" [(value)]="shipping">
              @for (option of shippingOptions; track option.id) {
                <cyr-radio-button [option]="option.id">
                  <span>
                    <span class="flex flex-wrap items-center gap-2">
                      <span class="font-medium">{{ option.label }}</span>
                      @if (shippingPrice(option.id) === 0) {
                        <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Free</span>
                      } @else {
                        <span class="text-sm tabular-nums">{{ fmt(shippingPrice(option.id)) }}</span>
                      }
                    </span>
                    <span class="block text-xs text-muted-foreground">{{ option.detail }}</span>
                  </span>
                </cyr-radio-button>
              }
            </cyr-radio-group>

            @if (coupon(); as applied) {
              @let short = shortOf(applied);
              <div class="flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm" [class]="short ? 'bg-amber-50 dark:bg-amber-950/40' : 'bg-green-50 dark:bg-green-950/40'" role="status">
                <span class="flex items-center gap-2" [class]="short ? 'text-amber-800 dark:text-amber-300' : 'text-green-800 dark:text-green-300'">
                  <svg lucideTag size="14" aria-hidden="true"></svg>
                  @if (short) {
                    <span>{{ short }}</span>
                  } @else {
                    <span><span class="font-semibold">{{ applied }}</span> · {{ coupons[applied].label }}</span>
                  }
                </span>
                <cyr-button buttonClass="!h-auto !px-0 !py-0" size="sm" variant="link" label="Remove" [ariaLabel]="'Remove coupon ' + applied" (click)="coupon.set('')" />
              </div>
            } @else {
              <form novalidate (submit)="apply($event)">
                <div class="flex items-end gap-2">
                  <cyr-input-text class="flex-1" label="Promo code" placeholder="WELCOME10" [invalid]="couponError() !== ''" [(value)]="code" />
                  <cyr-button type="submit" variant="outline" label="Apply" />
                </div>
                @if (couponError()) {
                  <p class="mt-1.5 text-sm text-destructive" role="alert">{{ couponError() }}</p>
                }
              </form>
            }

            <cyr-divider />
            <dl class="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
              <dt>Subtotal</dt>
              <dd class="text-right tabular-nums">{{ fmt(subtotal()) }}</dd>
              @if (savings() > 0) {
                <dt class="text-green-800 dark:text-green-300">Savings</dt>
                <dd class="text-right tabular-nums text-green-800 dark:text-green-300">-{{ fmt(savings()) }}</dd>
              }
              <dt>Delivery</dt>
              <dd class="text-right tabular-nums">
                @if (shippingPrice(shipping()) === 0) {
                  <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Free</span>
                } @else {
                  {{ fmt(shippingPrice(shipping())) }}
                }
              </dd>
              @if (gift()) {
                <dt>Gift wrap</dt>
                <dd class="text-right tabular-nums">{{ fmt(giftWrap) }}</dd>
              }
              <dt>Estimated tax</dt>
              <dd class="text-right tabular-nums">{{ fmt(tax()) }}</dd>
            </dl>
            <cyr-divider />
            <div class="flex items-baseline justify-between">
              <span class="font-semibold">Total</span>
              <span class="text-xl font-semibold tabular-nums">{{ fmt(total()) }}</span>
            </div>
            <p class="-mt-2 text-xs text-muted-foreground">or 4 interest-free payments of {{ fmt(total() / 4) }}</p>

            <cyr-button size="lg" [fluid]="true" [disabled]="!lines().length" (click)="checkout()">
              <svg lucideLock size="16" aria-hidden="true"></svg>
              Checkout
            </cyr-button>
          </div>
          <ul class="flex flex-col gap-2 border-t border-border p-4 text-xs text-muted-foreground">
            <li class="flex items-center gap-2"><svg lucideRotateCcw size="14" aria-hidden="true"></svg>Free returns within 30 days</li>
            <li class="flex items-center gap-2"><svg lucideLock size="14" aria-hidden="true"></svg>Secure payment, encrypted end to end</li>
          </ul>
        </aside>
      </div>
    } @else {
      <cyr-empty-state class="mt-8" header="Your bag is empty" description="Items you add show up here.">
        <cyr-button label="Restore the sample bag" (click)="restore()" />
      </cyr-empty-state>
    }

    <section class="mt-12" aria-labelledby="suggested-title">
      <h3 id="suggested-title" class="text-lg font-semibold">Goes well with your bag</h3>
      <ul class="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        @for (item of suggestions; track item.id) {
          <li class="flex flex-col gap-1">
            <img class="aspect-[4/5] w-full rounded-md object-cover" [src]="image(item.hex)" [alt]="item.name" />
            <p class="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{{ item.brand }}</p>
            <p class="text-sm font-medium">{{ item.name }}</p>
            <p class="text-sm">{{ fmt(item.price) }}</p>
            <cyr-button class="mt-1" size="sm" variant="outline" [fluid]="true" label="Add to bag" [ariaLabel]="'Add to bag: ' + item.name" (click)="addSuggestion(item)" />
          </li>
        }
      </ul>
    </section>
    <cyr-toast key="cart-page" />
  `,
})
export class CartPageBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly crumbs: CyrBreadcrumbItem[] = [{ label: 'Home', href: '#' }, { label: 'Bag' }];
  protected readonly coupons = COUPONS;
  protected readonly shippingOptions = SHIPPING;
  protected readonly suggestions = SUGGESTIONS;
  protected readonly giftWrap = GIFT_WRAP;

  protected readonly lines = signal<Line[]>(START);
  protected readonly unavailable = signal<Line[]>([UNAVAILABLE]);
  protected readonly saved = signal<Line[]>(SAVED);
  protected readonly code = signal('');
  protected readonly coupon = signal('');
  protected readonly couponError = signal('');
  protected readonly shipping = signal('standard');
  protected readonly zip = signal('97209');
  protected readonly zipDraft = signal('97209');
  protected readonly gift = signal(false);
  protected readonly giftMessage = signal('');

  protected readonly count = computed(() => this.lines().reduce((sum, l) => sum + l.quantity, 0));
  protected readonly subtotal = computed(() => this.lines().reduce((sum, l) => sum + l.price * l.quantity, 0));
  /** The coupon stays on the bag below its minimum, and counts again once the bag is back over it. */
  protected readonly savings = computed(() => {
    const rule = COUPONS[this.coupon()];
    return rule && !this.shortOf(this.coupon()) ? Math.round(this.subtotal() * rule.off * 100) / 100 : 0;
  });
  protected readonly missing = computed(() => Math.max(0, FREE_SHIPPING - (this.subtotal() - this.savings())));
  protected readonly freeProgress = computed(() => Math.min(100, ((this.subtotal() - this.savings()) / FREE_SHIPPING) * 100));
  protected readonly tax = computed(() => Math.round((this.subtotal() - this.savings()) * TAX_RATE * 100) / 100);
  protected readonly total = computed(
    () => this.subtotal() - this.savings() + this.shippingPrice(this.shipping()) + (this.gift() ? GIFT_WRAP : 0) + this.tax(),
  );

  protected shippingPrice(id: string): number {
    const option = SHIPPING.find((o) => o.id === id);
    if (!option) {
      return 0;
    }
    return option.id === 'standard' && this.missing() === 0 ? 0 : option.price;
  }

  /** What is missing to use a coupon, or an empty text when the bag reaches its minimum. */
  protected shortOf(code: string): string {
    const missing = (COUPONS[code].min ?? 0) - this.subtotal();
    return missing > 0 ? `Add ${this.fmt(missing)} more to use ${code}.` : '';
  }

  protected image(hex: string): string {
    return photo(hex);
  }

  protected fmt(value: number): string {
    return money.format(value);
  }

  protected update(id: string, change: Partial<Line>): void {
    this.lines.update((lines) => lines.map((l) => (l.id === id ? { ...l, ...change } : l)));
  }

  protected remove(line: Line): void {
    this.lines.update((lines) => lines.filter((l) => l.id !== line.id));
    this.toasts.show({ key: 'cart-page', title: `${line.name} removed`, severity: 'info', life: 3000 });
  }

  protected saveForLater(line: Line): void {
    this.lines.update((lines) => lines.filter((l) => l.id !== line.id));
    this.saved.update((saved) => this.merge(saved, line));
  }

  protected moveToBag(line: Line): void {
    this.saved.update((saved) => saved.filter((l) => l.id !== line.id));
    this.lines.update((lines) => this.merge(lines, line));
  }

  /** Adds a line, or its units to the line already there: a product never takes two lines. */
  private merge(lines: Line[], line: Line): Line[] {
    return lines.some((l) => l.id === line.id)
      ? lines.map((l) => (l.id === line.id ? { ...l, quantity: Math.min(l.stock, l.quantity + line.quantity) } : l))
      : [...lines, line];
  }

  protected setZip(event: Event): void {
    event.preventDefault();
    this.zip.set(this.zipDraft().trim() || this.zip());
  }

  protected apply(event: Event): void {
    event.preventDefault();
    const code = this.code().trim().toUpperCase();
    const rule = COUPONS[code];
    if (!rule) {
      this.couponError.set('This code does not exist or has expired.');
      return;
    }
    this.couponError.set(this.shortOf(code));
    if (this.couponError()) {
      return;
    }
    this.coupon.set(code);
    this.code.set('');
  }

  protected addSuggestion(item: Suggestion): void {
    this.lines.update((lines) =>
      this.merge(lines, { id: item.id, name: item.name, brand: item.brand, color: 'Default', hex: item.hex, size: 'One size', sizes: ['One size'], price: item.price, addedAt: item.price, quantity: 1, stock: 20 }),
    );
    this.toasts.show({ key: 'cart-page', title: `${item.name} added to your bag`, severity: 'success', life: 3000 });
  }

  protected checkout(): void {
    this.toasts.show({ key: 'cart-page', title: 'On to checkout', description: `Total ${this.fmt(this.total())}`, severity: 'info', life: 3000 });
  }

  protected restore(): void {
    this.lines.set(START);
    this.unavailable.set([UNAVAILABLE]);
    this.saved.set(SAVED);
  }
}
