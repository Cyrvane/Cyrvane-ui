import { Component, computed, inject, signal } from '@angular/core';
import { LucideHeart, LucideMapPin, LucideRuler, LucideShieldCheck, LucideStore, LucideThumbsUp, LucideTruck } from '@lucide/angular';
import {
  CyrAccordionComponent,
  CyrAccordionItemComponent,
  CyrBadgeComponent,
  CyrBreadcrumbComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDialogComponent,
  CyrGalleryComponent,
  CyrInputTextComponent,
  CyrPopoverComponent,
  CyrProgressBarComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrBreadcrumbItem,
  type CyrGalleryImage,
  type CyrTableColumn,
} from '@ui';

interface Colorway {
  name: string;
  hex: string;
  /** Some colors cost more, such as a limited dye. */
  price: number;
  was?: number;
  stock: Record<string, number>;
}

interface Store {
  name: string;
  address: string;
  stock: Record<string, Record<string, number>>;
}

interface Review {
  id: string;
  author: string;
  verified: boolean;
  stars: number;
  date: string;
  /** Where the buyer lives, and how long ago they wrote it. */
  country: string;
  ago: string;
  /** Color of the jacket in the buyer's photos. */
  photoColor?: string;
  title: string;
  text: string;
  bought: string;
  fit: 'Runs small' | 'True to size' | 'Runs large';
  photos: number;
  helpful: number;
}

interface Addon {
  id: string;
  name: string;
  price: number;
  hex: string;
}

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const COLORWAYS: Colorway[] = [
  { name: 'Navy', hex: '#1f3352', price: 159, stock: { XS: 4, S: 9, M: 12, L: 7, XL: 2, XXL: 0 } },
  { name: 'Sand', hex: '#cdb894', price: 159, stock: { XS: 0, S: 3, M: 0, L: 6, XL: 5, XXL: 1 } },
  { name: 'Black', hex: '#1c1c1c', price: 119, was: 159, stock: { XS: 2, S: 1, M: 4, L: 0, XL: 0, XXL: 0 } },
  { name: 'Moss, limited', hex: '#4f5a35', price: 179, stock: { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 } },
];

const STORES: Store[] = [
  { name: 'Downtown', address: '210 Market St', stock: { Navy: { M: 3, L: 2 }, Sand: { L: 1 }, Black: { M: 1 } } },
  { name: 'Harbor', address: '45 Pier Ave', stock: { Navy: { S: 1, M: 1 }, Sand: { XL: 2 } } },
  { name: 'Westside', address: '1800 Oak Blvd', stock: {} },
];

const SIZE_CHART = [
  { size: 'XS', chest: '34–36', waist: '28–30', length: '27' },
  { size: 'S', chest: '36–38', waist: '30–32', length: '28' },
  { size: 'M', chest: '38–40', waist: '32–34', length: '29' },
  { size: 'L', chest: '40–42', waist: '34–36', length: '30' },
  { size: 'XL', chest: '42–45', waist: '36–39', length: '31' },
  { size: 'XXL', chest: '45–48', waist: '39–42', length: '32' },
];

const REVIEWS: Review[] = [
  { id: 'r1', author: 'Daniel K.', verified: true, stars: 5, date: 'Dec 2, 2026', country: 'United States', ago: '2 weeks ago', photoColor: '#1f3352', title: 'Best jacket I own', text: 'Heavy canvas that softens fast. Pockets are deep enough for a paperback. I wear it almost daily.', bought: 'M', fit: 'True to size', photos: 2, helpful: 41 },
  { id: 'r2', author: 'Sam R.', verified: true, stars: 4, date: 'Nov 27, 2026', country: 'Canada', ago: '3 weeks ago', title: 'Size down if between sizes', text: 'Great build quality. It is roomy in the body, I swapped my L for an M and it fits much better.', bought: 'M', fit: 'Runs large', photos: 0, helpful: 33 },
  { id: 'r3', author: 'Lucía M.', verified: true, stars: 5, date: 'Nov 15, 2026', country: 'Spain', ago: '1 month ago', photoColor: '#cdb894', title: 'The sand color is perfect', text: 'Warmer tone than the photos. Pairs with everything. Stitching is clean.', bought: 'S', fit: 'True to size', photos: 3, helpful: 18 },
  { id: 'r4', author: 'Omar T.', verified: false, stars: 3, date: 'Nov 3, 2026', country: 'United States', ago: '1 month ago', title: 'Stiff at first', text: 'Took about two weeks of wear before it stopped feeling like cardboard. Worth it after that.', bought: 'L', fit: 'True to size', photos: 0, helpful: 12 },
  { id: 'r5', author: 'Hanna L.', verified: true, stars: 5, date: 'Oct 22, 2026', country: 'Germany', ago: '2 months ago', photoColor: '#1c1c1c', title: 'Bought a second color', text: 'Navy for work and black for weekends. Arrived in two days.', bought: 'S', fit: 'True to size', photos: 1, helpful: 9 },
  { id: 'r6', author: 'Ravi P.', verified: true, stars: 2, date: 'Oct 10, 2026', country: 'United Kingdom', ago: '2 months ago', title: 'Sleeves too long', text: 'Body fits but the sleeves cover half my hands. Returned it for store credit, easy process.', bought: 'M', fit: 'Runs large', photos: 0, helpful: 7 },
  { id: 'r7', author: 'Mei T.', verified: true, stars: 4, date: 'Sep 30, 2026', country: 'Japan', ago: '3 months ago', title: 'Solid everyday layer', text: 'Not warm enough alone in winter, but great over a sweater.', bought: 'XS', fit: 'True to size', photos: 0, helpful: 4 },
];

const ADDONS: Addon[] = [
  { id: 'a1', name: 'Heavyweight tee', price: 29, hex: '#e8dfcc' },
  { id: 'a2', name: 'Slim chinos', price: 59, hex: '#cdb894' },
];
const BUNDLE_OFF = 0.1;
const FREE_SHIPPING = 100;

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** A plain placeholder; replace it with a product photo. */
function photo(hex: string, view: number): string {
  const shape = [
    '<rect x="80" y="70" width="140" height="235" rx="18"/>',
    '<rect x="70" y="70" width="160" height="235" rx="18"/>',
    '<rect x="60" y="120" width="180" height="140" rx="14"/>',
    '<circle cx="150" cy="190" r="70"/>',
  ][view];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 375"><rect width="300" height="375" fill="#efede8"/><g fill="${hex}">${shape}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** A date some business days after Dec 15, 2026. */
function shipDate(days: number): string {
  const date = new Date(Date.UTC(2026, 11, 15));
  let left = days;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCDay() % 6 !== 0) {
      left--;
    }
  }
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

const toggled = (set: Set<string>, id: string) => {
  const next = new Set(set);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
};

@Component({
  selector: 'app-product-detail-block',
  imports: [
    LucideHeart,
    LucideMapPin,
    LucideRuler,
    LucideShieldCheck,
    LucideStore,
    LucideThumbsUp,
    LucideTruck,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrBadgeComponent,
    CyrBreadcrumbComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDialogComponent,
    CyrGalleryComponent,
    CyrInputTextComponent,
    CyrPopoverComponent,
    CyrProgressBarComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTableComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <cyr-breadcrumb ariaLabel="Breadcrumb" [items]="crumbs" />

    <div class="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <!-- The photo never gets taller than the screen, so the buy box stays beside it. -->
      <div class="min-w-0 lg:sticky lg:top-4 lg:self-start">
        <cyr-gallery
          class="mx-auto block w-full lg:max-w-[calc((100dvh-6rem)*0.8+5rem)]"
          ariaLabel="Photos"
          aspectRatio="4 / 5"
          thumbnailsPosition="start"
          [images]="images()"
          [(active)]="photoIndex"
        />
      </div>

      <div class="flex min-w-0 flex-col gap-6">
        <div>
          <p class="text-xs uppercase tracking-wide text-muted-foreground">Fieldwork</p>
          <h2 class="mt-1 text-2xl font-semibold tracking-tight">Chore jacket in organic canvas</h2>
          <a class="mt-2 inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline" href="#reviews">
            <span class="text-amber-500" aria-hidden="true">★★★★☆</span>
            {{ average() }} · {{ reviews.length }} reviews
          </a>
        </div>

        <div>
          <p class="flex flex-wrap items-baseline gap-2">
            <span class="text-2xl font-semibold" [class.text-red-700]="color().was" [class.dark:text-red-400]="color().was">{{ fmt(color().price) }}</span>
            @if (color().was; as was) {
              <s class="text-muted-foreground"><span class="sr-only">Before </span>{{ fmt(was) }}</s>
              <cyr-badge severity="danger" [value]="'Save ' + fmt(was - color().price)" />
            }
          </p>
          <p class="mt-1 text-sm text-muted-foreground">
            4 interest-free payments of {{ fmt(color().price / 4) }}.
            <cyr-button class="align-baseline" buttonClass="!h-auto !px-0 !py-0" size="sm" variant="link" label="See options" ariaHaspopup="dialog" (click)="plans.toggle($event)" />
          </p>
          <cyr-popover #plans ariaLabel="Payment options">
            <table class="w-64 text-sm">
              <caption class="mb-2 text-left font-medium">Pay over time</caption>
              <tbody>
                @for (plan of installments(); track plan.months) {
                  <tr class="border-t border-border">
                    <th scope="row" class="py-1.5 text-left font-normal">{{ plan.months }} payments</th>
                    <td class="py-1.5 text-right">{{ fmt(plan.each) }}</td>
                    <td class="py-1.5 pl-3 text-right text-muted-foreground">{{ plan.rate }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </cyr-popover>
        </div>

        <!-- Color: the picked one is named, the sold-out ones are crossed out. -->
        <fieldset>
          <legend class="text-sm"><span class="font-medium">Color:</span> {{ color().name }}</legend>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (way of colorways; track way.name) {
              @let gone = units(way) === 0;
              <cyr-button
                size="icon"
                variant="ghost"
                class="relative !size-10"
                [ariaLabel]="way.name + (gone ? ', sold out' : '')"
                [ariaPressed]="way === color()"
                (click)="pickColor(way)"
              >
                <span
                  class="size-8 rounded-full border border-border"
                  [class.ring-2]="way === color()"
                  [class.ring-foreground]="way === color()"
                  [class.ring-offset-2]="way === color()"
                  [class.opacity-40]="gone"
                  [style.background]="way.hex"
                  aria-hidden="true"
                ></span>
                @if (gone) {
                  <span class="absolute h-px w-9 rotate-45 bg-foreground" aria-hidden="true"></span>
                }
              </cyr-button>
            }
          </div>
        </fieldset>

        <fieldset>
          <div class="flex items-center justify-between">
            <legend class="text-sm font-medium">Size</legend>
            <cyr-button size="sm" variant="link" ariaHaspopup="dialog" (click)="guide.set(true)">
              <svg lucideRuler size="14" aria-hidden="true"></svg>
              Size guide
            </cyr-button>
          </div>
          <p class="text-xs text-muted-foreground">Fits large: most reviewers who were between sizes took the smaller one.</p>
          <div class="mt-2 grid grid-cols-[repeat(auto-fill,4rem)] gap-2">
            @for (size of sizes; track size) {
              @let left = color().stock[size] ?? 0;
              <cyr-button
                size="sm"
                [fluid]="true"
                [variant]="size === selectedSize() ? 'primary' : 'outline'"
                [class.line-through]="left === 0"
                [label]="size"
                [ariaLabel]="size + (left === 0 ? ', sold out' : left <= 3 ? ', ' + left + ' left' : '')"
                [ariaPressed]="size === selectedSize()"
                (click)="selectedSize.set(size)"
              />
            }
          </div>
          <p class="mt-2 min-h-5 text-sm" aria-live="polite">
            @if (!selectedSize()) {
              <span class="text-muted-foreground">Choose a size.</span>
            } @else if (stock() === 0) {
              <span>{{ selectedSize() }} is sold out in {{ color().name }}.</span>
            } @else if (stock() <= 3) {
              <span class="font-medium text-amber-700 dark:text-amber-400">Only {{ stock() }} left in {{ selectedSize() }}.</span>
            } @else {
              <span class="text-green-700 dark:text-green-400">In stock. Ships today if ordered before 2 pm.</span>
            }
          </p>
        </fieldset>

        @if (selectedSize() && stock() === 0) {
          <form novalidate class="flex flex-col gap-2 rounded-md border border-border p-3" (submit)="notify($event)">
            <p class="text-sm font-medium">Get an email when it is back</p>
            <div class="flex items-end gap-2">
              <cyr-input-text class="flex-1" label="Email" type="email" autocomplete="email" [(value)]="email" />
              <cyr-button type="submit" label="Notify me" />
            </div>
          </form>
        } @else {
          <div class="flex gap-2">
            <cyr-button class="flex-1" size="lg" [fluid]="true" label="Add to bag" (click)="add()" />
            <cyr-button size="lg" variant="outline" [ariaPressed]="saved()" ariaLabel="Save to wishlist" (click)="saved.set(!saved())">
              <svg lucideHeart size="18" aria-hidden="true" [class.fill-current]="saved()"></svg>
            </cyr-button>
          </div>
        }

        <!-- Delivery and pickup for the chosen color and size. -->
        <section class="overflow-hidden rounded-lg border border-border text-sm" aria-labelledby="delivery-title">
          <div class="flex items-center justify-between gap-2 bg-muted/50 px-4 py-2.5">
            <h3 id="delivery-title" class="flex items-center gap-2 font-medium">
              <svg lucideMapPin size="16" aria-hidden="true"></svg>
              Delivery to {{ zip() || 'your area' }}
            </h3>
            <cyr-button size="sm" variant="link" ariaHaspopup="dialog" [label]="zip() ? 'Change' : 'Enter ZIP code'" (click)="zipPanel.toggle($event)" />
          </div>
          <cyr-popover #zipPanel ariaLabel="Delivery ZIP code">
            <form novalidate class="flex w-64 items-end gap-2" (submit)="setZip($event); zipPanel.hide()">
              <cyr-input-text class="flex-1" label="ZIP code" autocomplete="postal-code" [(value)]="zipDraft" />
              <cyr-button type="submit" label="Save" />
            </form>
          </cyr-popover>
          <ul class="divide-y divide-border">
            @for (option of deliveryOptions(); track option.name) {
              <li class="flex items-center gap-3 px-4 py-3">
                <span class="grid size-9 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true">
                  @if (option.store) {
                    <svg lucideStore size="18"></svg>
                  } @else {
                    <svg lucideTruck size="18"></svg>
                  }
                </span>
                <div class="min-w-0 flex-1">
                  <p class="font-medium">{{ option.name }}</p>
                  <p class="text-muted-foreground">{{ option.when }}</p>
                  @if (option.store) {
                    <cyr-button class="-ml-3" size="sm" variant="link" label="Check stores" ariaHaspopup="dialog" (click)="storesOpen.set(true)" />
                  }
                </div>
                @if (option.price === 0) {
                  <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Free</span>
                } @else {
                  <span class="text-right font-medium">{{ fmt(option.price) }}</span>
                }
              </li>
            }
          </ul>
          <p class="flex items-center gap-2 border-t border-border px-4 py-2.5 text-muted-foreground">
            <svg lucideShieldCheck size="16" aria-hidden="true"></svg>
            Free returns within 30 days. Sale items get store credit.
          </p>
        </section>

        <cyr-accordion variant="bordered" [multiple]="true">
          <cyr-accordion-item value="details" header="Details and fit">
            <ul class="list-disc space-y-1 pl-5 text-sm">
              <li>Boxy fit with dropped shoulders. The model is 6'1" and wears M.</li>
              <li>Three patch pockets and an inside pocket for a phone.</li>
              <li>Corozo buttons and triple-stitched seams.</li>
            </ul>
          </cyr-accordion-item>
          <cyr-accordion-item value="care" header="Materials and care">
            <p class="text-sm">100% organic cotton canvas, 12 oz. Machine wash cold inside out and hang to dry. It softens and fades with each wash.</p>
          </cyr-accordion-item>
          <cyr-accordion-item value="returns" header="Shipping and returns">
            <p class="text-sm">
              Ships from our warehouse in 1 business day. Return it within 30 days in its original condition for a refund; sale items get
              store credit. Limited colors are final sale.
            </p>
          </cyr-accordion-item>
        </cyr-accordion>
      </div>
    </div>

    <!-- Complete the look: the extra items cost less when bought with the jacket. -->
    <section class="mt-12 rounded-lg border border-border p-4 sm:p-6" aria-labelledby="bundle-title">
      <h3 id="bundle-title" class="text-lg font-semibold">Complete the look</h3>
      <p class="text-sm text-muted-foreground">Save {{ bundleOff * 100 }}% on the items you add with the jacket.</p>
      <div class="mt-4 flex flex-col gap-6 lg:flex-row lg:items-center">
        <ul class="flex flex-1 flex-wrap items-center gap-3">
          <li class="flex w-48 items-center gap-3">
            <img class="h-24 w-20 shrink-0 rounded-md object-cover" [src]="images()[0].src" alt="" />
            <div class="text-sm">
              <p class="font-medium">This jacket</p>
              <p>{{ fmt(color().price) }}</p>
            </div>
          </li>
          @for (item of addons; track item.id) {
            <li class="text-xl text-muted-foreground" aria-hidden="true">+</li>
            <li class="flex w-60 items-center gap-3">
              <img class="h-24 w-20 shrink-0 rounded-md object-cover" [src]="addonImage(item)" alt="" />
              <div class="flex flex-col gap-1 text-sm">
                <cyr-checkbox [label]="item.name" [value]="bundle().has(item.id)" (valueChange)="bundle.set(toggled(bundle(), item.id))" />
                <p>
                  {{ fmt(item.price * (1 - bundleOff)) }}
                  <s class="ml-1 text-muted-foreground"><span class="sr-only">Before </span>{{ fmt(item.price) }}</s>
                </p>
              </div>
            </li>
          }
        </ul>
        <!-- Fixed size, so checking items does not move the layout. -->
        <div class="flex w-full shrink-0 flex-col gap-1 rounded-md bg-muted/50 p-4 lg:w-60" aria-live="polite">
          <p class="text-sm text-muted-foreground">Total for {{ bundle().size + 1 }} {{ bundle().size ? 'items' : 'item' }}</p>
          <p class="text-2xl font-semibold tabular-nums">{{ fmt(bundleTotal()) }}</p>
          <p class="h-5 text-sm text-green-800 dark:text-green-300" [class.invisible]="bundleSaving() === 0">You save {{ fmt(bundleSaving()) }}</p>
          <cyr-button class="mt-2" [fluid]="true" [label]="'Add ' + (bundle().size + 1) + ' to bag'" (click)="addBundle()" />
        </div>
      </div>
    </section>

    <section id="reviews" class="mt-12 scroll-mt-4" aria-labelledby="reviews-title">
      <h3 id="reviews-title" class="text-lg font-semibold">Reviews</h3>
      <div class="mt-4 grid gap-8 md:grid-cols-[17rem_minmax(0,1fr)]">
        <div class="flex flex-col gap-5">
          <div class="flex items-center gap-4">
            <p class="text-5xl font-semibold tracking-tight">{{ average() }}</p>
            <div>
              <p class="text-lg text-amber-500" aria-hidden="true">{{ starText(roundedAverage()) }}</p>
              <p class="text-sm text-muted-foreground">
                <span class="sr-only">Rated {{ average() }} out of 5 from </span>{{ reviews.length }} reviews · {{ recommend() }}% recommend it
              </p>
            </div>
          </div>
          <!-- Each row filters the list by its stars; the bar shows its share of the reviews. -->
          <div class="flex flex-col gap-0.5" role="group" aria-label="Filter by stars">
            @for (row of distribution(); track row.stars) {
              @let on = stars() === row.stars;
              <cyr-button
                size="sm"
                variant="ghost"
                class="!h-8 !justify-start !gap-3 !px-2"
                [class.!bg-muted]="on"
                [class.opacity-50]="stars() !== 0 && !on"
                [ariaPressed]="on"
                (click)="stars.set(on ? 0 : row.stars)"
              >
                <span class="w-8 shrink-0 text-left" [class.font-semibold]="on">{{ row.stars }}<span aria-hidden="true"> ★</span><span class="sr-only"> stars,</span></span>
                <span class="relative block h-2 w-36 shrink-0 overflow-hidden rounded-full bg-border sm:w-40">
                  <span class="absolute inset-y-0 left-0 rounded-full bg-amber-500" [style.width.%]="row.percent"></span>
                </span>
                <span class="w-6 shrink-0 text-right text-muted-foreground">{{ row.count }}<span class="sr-only"> reviews</span></span>
              </cyr-button>
            }
          </div>
          <div>
            <p class="text-sm font-medium">How it fits</p>
            <cyr-progress-bar class="mt-2" [value]="fitLarge()" [showValue]="false" ariaLabel="Reviewers who say it runs large" />
            <p class="mt-1 text-xs text-muted-foreground">{{ fitLarge() }}% say it runs large, {{ 100 - fitLarge() }}% true to size.</p>
          </div>
        </div>

        <div class="min-w-0">
          <div class="flex flex-wrap items-end gap-3">
            <cyr-select-button ariaLabel="Show" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="views" [(value)]="view" />
            <cyr-select class="w-full sm:ml-auto sm:w-48" label="Sort by" optionLabel="label" optionValue="value" [options]="reviewSorts" [(value)]="reviewSort" />
          </div>
          @if (stars()) {
            <p class="mt-3 text-sm" role="status">
              Showing {{ stars() }}-star reviews.
              <cyr-button class="align-baseline" buttonClass="!h-auto !px-0 !py-0" size="sm" variant="link" label="Show all" (click)="stars.set(0)" />
            </p>
          }
          <ul class="mt-4 divide-y divide-border">
            @for (review of shownReviews(); track review.id) {
              <li class="py-5 first:pt-0">
                <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span class="text-amber-500" aria-hidden="true">{{ starText(review.stars) }}</span>
                  <span class="sr-only">{{ review.stars }} out of 5 stars.</span>
                  <span class="font-semibold">{{ review.title }}</span>
                </p>
                <p class="mt-1 text-xs text-muted-foreground">
                  {{ review.author }}
                  @if (review.verified) {
                    · <span class="text-green-700 dark:text-green-400">Verified buyer</span>
                  }
                  · {{ review.country }} · {{ review.ago }}
                </p>
                <p class="mt-2 text-sm">{{ review.text }}</p>
                <p class="mt-2 text-xs text-muted-foreground">Size bought: {{ review.bought }} · Fit: {{ review.fit }}</p>
                @if (review.photos) {
                  <div class="mt-2 flex gap-2">
                    @for (n of slots(review.photos); track n) {
                      <cyr-button
                        size="icon"
                        variant="ghost"
                        class="!size-16 overflow-hidden !p-0"
                        ariaHaspopup="dialog"
                        [ariaLabel]="'Open photo ' + (n + 1) + ' of ' + review.photos + ' by ' + review.author"
                        (click)="openPhotos(review, n)"
                      >
                        <img class="size-16 rounded object-cover" [src]="reviewPhoto(review, n)" alt="" />
                      </cyr-button>
                    }
                  </div>
                }
                @let liked = voted().has(review.id);
                <cyr-button
                  class="mt-3"
                  size="sm"
                  [variant]="liked ? 'primary' : 'outline'"
                  [ariaPressed]="liked"
                  (click)="voted.set(toggled(voted(), review.id))"
                >
                  <svg lucideThumbsUp size="14" aria-hidden="true" [class.fill-current]="liked"></svg>
                  {{ liked ? 'You found this helpful' : 'Helpful' }} ({{ review.helpful + (liked ? 1 : 0) }})
                </cyr-button>
              </li>
            } @empty {
              <li class="py-6 text-sm text-muted-foreground">No reviews match. Try another filter.</li>
            }
          </ul>
          @if (filteredReviews().length > reviewLimit()) {
            <cyr-button variant="outline" label="Show more reviews" (click)="reviewLimit.set(reviewLimit() + 4)" />
          }
        </div>
      </div>
    </section>

    <cyr-dialog header="Size guide" width="36rem" [(visible)]="guide">
      <p class="text-sm text-muted-foreground">Body measurements in inches. Between two sizes? Take the smaller one: this jacket fits large.</p>
      <cyr-table class="mt-3" caption="Size chart" [columns]="chartColumns" [rows]="chart" />
    </cyr-dialog>

    <cyr-dialog header="Pick up in store" width="30rem" [(visible)]="storesOpen">
      <p class="text-sm text-muted-foreground">{{ color().name }}, size {{ selectedSize() || 'not chosen yet' }}</p>
      <ul class="mt-3 divide-y divide-border">
        @for (store of stores; track store.name) {
          @let left = storeStock(store);
          <li class="flex items-start gap-3 py-3 text-sm">
            <svg lucideMapPin size="18" class="mt-0.5 shrink-0" aria-hidden="true"></svg>
            <div class="flex-1">
              <p class="font-medium">{{ store.name }}</p>
              <p class="text-muted-foreground">{{ store.address }}</p>
            </div>
            @if (!selectedSize()) {
              <span class="text-muted-foreground">Choose a size</span>
            } @else if (left > 0) {
              <span class="text-right text-green-700 dark:text-green-400">{{ left === 1 ? 'Last one' : left + ' in stock' }}<br />Ready in 2 h</span>
            } @else {
              <span class="text-muted-foreground">Not in stock</span>
            }
          </li>
        }
      </ul>
    </cyr-dialog>

    <!-- Every photo of every review in one viewer; the review beside it follows the photo. -->
    <cyr-dialog header="Reviews with photos" width="60rem" [visible]="photoOpen() !== null" (visibleChange)="!$event && photoOpen.set(null)">
      @if (openReview(); as review) {
        <div class="grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
          <div class="min-w-0">
            <cyr-gallery
              ariaLabel="Review photos"
              aspectRatio="1 / 1"
              [images]="allPhotos()"
              [active]="photoOpen() ?? 0"
              (activeChange)="photoOpen.set($event)"
            />
            <p class="mt-2 text-center text-sm font-medium" aria-live="polite">{{ (photoOpen() ?? 0) + 1 }} / {{ allPhotos().length }}</p>
          </div>
          <div class="flex flex-col gap-3 border-border md:border-l md:pl-6">
            <p class="text-lg text-amber-500" aria-hidden="true">{{ starText(review.stars) }}</p>
            <p class="sr-only">{{ review.stars }} out of 5 stars</p>
            <p class="font-semibold">{{ review.title }}</p>
            <p class="text-sm">{{ review.text }}</p>
            <p class="text-xs text-muted-foreground">
              {{ review.author }}
              @if (review.verified) {
                · <span class="text-green-700 dark:text-green-400">Verified buyer</span>
              }
            </p>
            <p class="text-xs text-muted-foreground">{{ review.country }} · {{ review.ago }} · Size {{ review.bought }}, {{ review.fit }}</p>
            @let liked = voted().has(review.id);
            <cyr-button
              class="self-start"
              size="sm"
              [variant]="liked ? 'primary' : 'outline'"
              [ariaPressed]="liked"
              (click)="voted.set(toggled(voted(), review.id))"
            >
              <svg lucideThumbsUp size="14" aria-hidden="true" [class.fill-current]="liked"></svg>
              {{ liked ? 'You found this helpful' : 'Helpful' }} ({{ review.helpful + (liked ? 1 : 0) }})
            </cyr-button>
          </div>
        </div>
      }
    </cyr-dialog>

    <cyr-toast key="product-detail" />
  `,
})
export class ProductDetailBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly crumbs: CyrBreadcrumbItem[] = [
    { label: 'Home', href: '#' },
    { label: 'Men', href: '#' },
    { label: 'Outerwear', href: '#' },
    { label: 'Chore jacket' },
  ];
  protected readonly sizes = SIZES;
  protected readonly colorways = COLORWAYS;
  protected readonly stores = STORES;
  protected readonly reviews = REVIEWS;
  protected readonly addons = ADDONS;
  protected readonly bundleOff = BUNDLE_OFF;
  protected readonly freeShipping = FREE_SHIPPING;
  protected readonly chart = SIZE_CHART;
  protected readonly shipDate = shipDate;
  protected readonly toggled = toggled;
  protected readonly chartColumns: CyrTableColumn<(typeof SIZE_CHART)[number]>[] = [
    { key: 'size', header: 'Size' },
    { key: 'chest', header: 'Chest' },
    { key: 'waist', header: 'Waist' },
    { key: 'length', header: 'Back length' },
  ];
  protected readonly views = [
    { label: 'All', value: 'all' },
    { label: 'With photos', value: 'photos' },
    { label: 'Verified', value: 'verified' },
  ];
  protected readonly reviewSorts = [
    { label: 'Most helpful', value: 'helpful' },
    { label: 'Newest', value: 'new' },
    { label: 'Lowest rated', value: 'low' },
  ];

  protected readonly color = signal(COLORWAYS[0]);
  protected readonly selectedSize = signal<string | null>(null);
  protected readonly photoIndex = signal(0);
  protected readonly saved = signal(false);
  protected readonly email = signal('');
  protected readonly zip = signal('97209');
  protected readonly zipDraft = signal('97209');
  protected readonly guide = signal(false);
  protected readonly storesOpen = signal(false);
  protected readonly bundle = signal(new Set<string>(['a1']));
  protected readonly stars = signal(0);
  protected readonly view = signal('all');
  protected readonly reviewSort = signal('helpful');
  protected readonly reviewLimit = signal(4);
  protected readonly voted = signal(new Set<string>());
  /** Index of the open photo among all review photos, or null when the viewer is closed. */
  protected readonly photoOpen = signal<number | null>(null);
  private readonly photoEntries = REVIEWS.flatMap((review) => Array.from({ length: review.photos }, (_, n) => ({ review, n })));
  protected readonly allPhotos = computed<CyrGalleryImage[]>(() =>
    this.photoEntries.map(({ review, n }) => ({ src: this.reviewPhoto(review, n), alt: `Photo ${n + 1} by ${review.author}` })),
  );
  protected readonly openReview = computed(() => {
    const index = this.photoOpen();
    return index === null ? null : (this.photoEntries[index]?.review ?? null);
  });

  protected readonly images = computed<CyrGalleryImage[]>(() =>
    ['front', 'back', 'pocket detail', 'fabric'].map((view, i) => ({
      src: photo(this.color().hex, i),
      alt: `Chore jacket in ${this.color().name}, ${view}`,
    })),
  );

  protected readonly stock = computed(() => {
    const size = this.selectedSize();
    return size ? (this.color().stock[size] ?? 0) : 0;
  });

  protected readonly installments = computed(() => {
    const price = this.color().price;
    return [
      { months: 4, each: price / 4, rate: '0% APR' },
      { months: 6, each: (price * 1.05) / 6, rate: '10% APR' },
      { months: 12, each: (price * 1.12) / 12, rate: '12% APR' },
    ];
  });

  protected readonly deliveryOptions = computed(() => [
    { name: 'Standard', when: `${shipDate(3)} to ${shipDate(5)}`, price: this.color().price >= FREE_SHIPPING ? 0 : 6, store: false },
    { name: 'Express', when: `${shipDate(1)}, if you order in the next 3 h 20 min`, price: 15, store: false },
    { name: 'Pick up in store', when: this.pickupSummary(), price: 0, store: true },
  ]);

  protected readonly pickupSummary = computed(() => {
    if (!this.selectedSize()) {
      return 'Choose a size to see store stock.';
    }
    const open = STORES.filter((s) => this.storeStock(s) > 0);
    return open.length ? `Ready in 2 hours at ${open.map((s) => s.name).join(' and ')}.` : 'Not in stock nearby.';
  });

  private readonly picked = computed(() => ADDONS.filter((a) => this.bundle().has(a.id)));
  protected readonly bundleTotal = computed(() => this.color().price + this.picked().reduce((sum, a) => sum + a.price * (1 - BUNDLE_OFF), 0));
  protected readonly bundleSaving = computed(() => this.picked().reduce((sum, a) => sum + a.price * BUNDLE_OFF, 0));

  protected readonly average = computed(() => (REVIEWS.reduce((sum, r) => sum + r.stars, 0) / REVIEWS.length).toFixed(1));
  protected readonly roundedAverage = computed(() => Math.round(Number(this.average())));
  protected readonly recommend = computed(() => Math.round((REVIEWS.filter((r) => r.stars >= 4).length / REVIEWS.length) * 100));
  protected readonly fitLarge = computed(() => Math.round((REVIEWS.filter((r) => r.fit === 'Runs large').length / REVIEWS.length) * 100));
  protected readonly distribution = computed(() =>
    [5, 4, 3, 2, 1].map((stars) => {
      const count = REVIEWS.filter((r) => r.stars === stars).length;
      return { stars, count, percent: Math.round((count / REVIEWS.length) * 100) };
    }),
  );

  protected readonly filteredReviews = computed(() => {
    let list = REVIEWS.filter((r) => !this.stars() || r.stars === this.stars());
    if (this.view() === 'photos') {
      list = list.filter((r) => r.photos > 0);
    } else if (this.view() === 'verified') {
      list = list.filter((r) => r.verified);
    }
    const sorts: Record<string, (a: Review, b: Review) => number> = {
      helpful: (a, b) => b.helpful - a.helpful,
      new: () => 0,
      low: (a, b) => a.stars - b.stars,
    };
    return [...list].sort(sorts[this.reviewSort()]);
  });
  protected readonly shownReviews = computed(() => this.filteredReviews().slice(0, this.reviewLimit()));

  protected openPhotos(review: Review, index: number): void {
    this.photoOpen.set(this.photoEntries.findIndex((entry) => entry.review === review && entry.n === index));
  }

  protected reviewPhoto(review: Review, n: number): string {
    return photo(review.photoColor ?? this.color().hex, n % 4);
  }

  protected units(way: Colorway): number {
    return Object.values(way.stock).reduce((a, b) => a + b, 0);
  }

  protected pickColor(way: Colorway): void {
    this.color.set(way);
    this.photoIndex.set(0);
  }

  protected storeStock(store: Store): number {
    const size = this.selectedSize();
    return size ? (store.stock[this.color().name]?.[size] ?? 0) : 0;
  }

  protected addonImage(item: Addon): string {
    return photo(item.hex, 0);
  }

  protected starText(stars: number): string {
    return '★'.repeat(stars) + '☆'.repeat(5 - stars);
  }

  protected slots(count: number): number[] {
    return Array.from({ length: count }, (_, i) => i);
  }

  protected fmt(value: number): string {
    return money.format(value);
  }

  protected setZip(event: Event): void {
    event.preventDefault();
    this.zip.set(this.zipDraft().trim());
  }

  protected add(): void {
    if (!this.selectedSize()) {
      this.toasts.show({ key: 'product-detail', title: 'Choose a size first', severity: 'warn', life: 3000 });
      return;
    }
    this.toasts.show({
      key: 'product-detail',
      title: 'Added to your bag',
      description: `Chore jacket, ${this.color().name}, ${this.selectedSize()} · ${this.fmt(this.color().price)}`,
      severity: 'success',
      life: 3500,
    });
  }

  protected addBundle(): void {
    if (!this.selectedSize() || this.stock() === 0) {
      this.toasts.show({ key: 'product-detail', title: 'Choose an available size of the jacket first', severity: 'warn', life: 3000 });
      return;
    }
    this.toasts.show({ key: 'product-detail', title: `${this.bundle().size + 1} items added to your bag`, severity: 'success', life: 3500 });
  }

  protected notify(event: Event): void {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(this.email())) {
      this.toasts.show({ key: 'product-detail', title: 'Enter a valid email', severity: 'warn', life: 3000 });
      return;
    }
    this.toasts.show({
      key: 'product-detail',
      title: 'You are on the list',
      description: `We will email ${this.email()} when ${this.color().name} in ${this.selectedSize()} is back.`,
      severity: 'success',
      life: 3500,
    });
  }
}
