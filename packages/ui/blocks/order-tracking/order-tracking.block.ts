import { Component, computed, inject, signal } from '@angular/core';
import { LucideCircleAlert, LucideCopy, LucideDownload, LucideMessageCircle, LucidePackage, LucidePackageCheck, LucideRotateCcw, LucideTruck } from '@lucide/angular';
import {
  CyrAccordionComponent,
  CyrAccordionItemComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDialogComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTimelineComponent,
  CyrTimelineContentDirective,
  CyrTimelineMarkerDirective,
  CyrToastComponent,
  CyrToastService,
  type CyrBadgeSeverity,
} from '@ui';

interface Item {
  id: string;
  name: string;
  variant: string;
  price: number;
  quantity: number;
  /** Taken off the line when it was bought, for all its units. */
  discount?: number;
  hex: string;
  finalSale?: boolean;
}

interface Scan {
  when: string;
  status: string;
  place: string;
}

interface Shipment {
  id: string;
  carrier: string;
  tracking: string;
  status: 'Delivered' | 'Delivery attempted' | 'In transit';
  /** Index of the current stage, from 0 (ordered) to 4 (delivered). */
  stage: number;
  eta: string;
  items: Item[];
  scans: Scan[];
}

interface ReturnLine {
  item: Item;
  /** Units that go back. */
  quantity: number;
  reason: string;
}

interface ReturnCase {
  id: string;
  lines: ReturnLine[];
  resolution: string;
  method: string;
  amount: number;
  /** Index of the current stage of the return. */
  stage: number;
}

const STAGES = ['Ordered', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'];
const RETURN_STAGES = ['Requested', 'Label ready', 'Received', 'Refunded'];
const REASONS = ['Too small', 'Too large', 'Not as pictured', 'Arrived damaged', 'Changed my mind'];
const RESOLUTIONS = [
  { id: 'refund', label: 'Refund to the original card', detail: '5 to 7 business days after we receive it' },
  { id: 'credit', label: 'Store credit + 10% bonus', detail: 'Ready to spend as soon as it is scanned' },
  { id: 'exchange', label: 'Exchange for another size', detail: 'We ship the new size when the return is scanned' },
];
const RETURN_BY = 'Jan 14, 2027';
const TAX_RATE = 0.0825;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const cents = (value: number) => Math.round(value * 100) / 100;

/** What was charged for a line before tax. */
const net = (item: Item) => cents(item.price * item.quantity - (item.discount ?? 0));
/** What was charged for a line with its tax. The order is the sum of its lines, so returning all of it gives back exactly what was paid. */
const charged = (item: Item) => cents(net(item) + cents(net(item) * TAX_RATE));

/** A plain placeholder; replace it with a product photo. */
function photo(hex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><rect width="120" height="150" fill="#efede8"/><rect x="32" y="28" width="56" height="94" rx="8" fill="${hex}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const SHIPMENTS: Shipment[] = [
  {
    id: 'Package 1',
    carrier: 'Ground',
    tracking: '1Z84X9201155',
    status: 'Delivered',
    stage: 4,
    eta: 'Delivered Mon, Dec 14 at 2:41 pm · Left at front door',
    items: [
      { id: 'i1', name: 'Chore jacket in organic canvas', variant: 'Navy · M', price: 159, quantity: 1, hex: '#1f3352' },
      { id: 'i2', name: 'Heavyweight tee', variant: 'Ecru · M', price: 29, quantity: 2, discount: 5.8, hex: '#e8dfcc' },
    ],
    scans: [
      { when: 'Dec 14, 2:41 pm', status: 'Delivered', place: 'Portland, OR · Front door' },
      { when: 'Dec 14, 7:15 am', status: 'Out for delivery', place: 'Portland, OR' },
      { when: 'Dec 13, 9:02 pm', status: 'Arrived at local facility', place: 'Portland, OR' },
      { when: 'Dec 12, 4:10 pm', status: 'Shipped', place: 'Reno, NV' },
      { when: 'Dec 11, 6:30 pm', status: 'Packed', place: 'Reno, NV' },
    ],
  },
  {
    id: 'Package 2',
    carrier: 'Express',
    tracking: '9400 1112 0206 4881',
    status: 'Delivery attempted',
    stage: 3,
    eta: 'Nobody was home to sign. Next try tomorrow, 9 am to 1 pm',
    items: [
      { id: 'i3', name: 'Merino crewneck', variant: 'Rust · L', price: 99, quantity: 1, hex: '#a5512e' },
      { id: 'i4', name: 'Mohair sweater', variant: 'Ecru · S', price: 179, quantity: 1, hex: '#e8dfcc', finalSale: true },
    ],
    scans: [
      { when: 'Dec 15, 11:20 am', status: 'Delivery attempted, signature needed', place: 'Portland, OR' },
      { when: 'Dec 15, 6:50 am', status: 'Out for delivery', place: 'Portland, OR' },
      { when: 'Dec 14, 10:12 pm', status: 'Arrived at local facility', place: 'Portland, OR' },
      { when: 'Dec 13, 1:05 pm', status: 'Shipped', place: 'Reno, NV' },
    ],
  },
];

@Component({
  selector: 'app-order-tracking-block',
  imports: [
    LucideCircleAlert,
    LucideCopy,
    LucideDownload,
    LucideMessageCircle,
    LucidePackage,
    LucidePackageCheck,
    LucideRotateCcw,
    LucideTruck,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDialogComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTimelineComponent,
    CyrTimelineContentDirective,
    CyrTimelineMarkerDirective,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm text-muted-foreground">Placed Dec 11, 2026 · {{ itemCount }} items · {{ fmt(orderTotal) }}</p>
        <h2 class="text-2xl font-semibold tracking-tight">Order NL-48214</h2>
        <p class="mt-1 text-sm">Arriving in 2 packages. 1 delivered, 1 needs your attention.</p>
      </div>
      <div class="flex gap-2">
        <cyr-button variant="outline" size="sm"><svg lucideDownload size="14" aria-hidden="true"></svg>Invoice</cyr-button>
        <cyr-button variant="outline" size="sm"><svg lucideMessageCircle size="14" aria-hidden="true"></svg>Get help</cyr-button>
      </div>
    </div>

    <!-- A delivery problem, at the top where it is seen first. -->
    @if (!rescheduled()) {
      <div class="mt-6 flex flex-wrap items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40" role="alert">
        <svg lucideCircleAlert size="20" class="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true"></svg>
        <div class="min-w-0 flex-1">
          <p class="font-semibold">Package 2: we missed you</p>
          <p class="text-sm">It needs a signature and nobody was home. We try again tomorrow, 9 am to 1 pm, unless you pick another time.</p>
        </div>
        <cyr-button size="sm" label="Change delivery" ariaHaspopup="dialog" (click)="rescheduleOpen.set(true)" />
      </div>
    } @else {
      <p class="mt-6 flex items-center gap-2 rounded-lg bg-green-50 p-4 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-300" role="status">
        <svg lucidePackageCheck size="18" aria-hidden="true"></svg>
        {{ rescheduled() }}
      </p>
    }

    <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="flex min-w-0 flex-col gap-6">
        @for (shipment of shipments; track shipment.id) {
          <section class="rounded-lg border border-border" [attr.aria-labelledby]="'ship-' + $index">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
              <div>
                <h3 [id]="'ship-' + $index" class="flex items-center gap-2 font-semibold">
                  <svg lucidePackage size="18" aria-hidden="true"></svg>
                  {{ shipment.id }}
                  <cyr-badge size="sm" [severity]="severity(shipment)" [value]="shipment.status" />
                </h3>
                <p class="mt-1 text-sm text-muted-foreground">{{ shipment.eta }}</p>
              </div>
              <p class="flex items-center gap-1 text-sm text-muted-foreground">
                {{ shipment.carrier }} · {{ shipment.tracking }}
                <cyr-button size="sm" variant="ghost" [ariaLabel]="'Copy tracking number of ' + shipment.id" (click)="copy(shipment.tracking)">
                  <svg lucideCopy size="14" aria-hidden="true"></svg>
                </cyr-button>
              </p>
            </div>

            <!-- Progress through the stages of the delivery. -->
            <ol class="grid grid-cols-5 gap-1 px-4 pt-4" [attr.aria-label]="'Progress of ' + shipment.id">
              @for (stage of stages; track stage; let i = $index) {
                <li class="flex flex-col gap-2" [attr.aria-current]="i === shipment.stage ? 'step' : null">
                  <span
                    class="h-1.5 rounded-full"
                    [class.bg-green-600]="i <= shipment.stage && shipment.status === 'Delivered'"
                    [class.bg-primary]="i <= shipment.stage && shipment.status !== 'Delivered' && !(i === shipment.stage && shipment.status === 'Delivery attempted')"
                    [class.bg-amber-500]="i === shipment.stage && shipment.status === 'Delivery attempted'"
                    [class.bg-muted]="i > shipment.stage"
                  ></span>
                  <span class="text-xs" [class.font-semibold]="i === shipment.stage" [class.text-muted-foreground]="i !== shipment.stage">{{ stage }}</span>
                </li>
              }
            </ol>

            <ul class="flex flex-col gap-3 p-4">
              @for (item of shipment.items; track item.id) {
                <li class="flex items-center gap-3">
                  <img class="h-20 w-16 shrink-0 rounded object-cover" [src]="image(item.hex)" alt="" />
                  <div class="min-w-0 flex-1 text-sm">
                    <p class="font-medium">{{ item.name }}</p>
                    <p class="text-muted-foreground">{{ item.variant }} · Qty {{ item.quantity }} · {{ fmt(item.price * item.quantity) }}</p>
                    @for (part of inReturns(item); track part.id) {
                      <p class="mt-0.5 text-xs font-medium text-primary">In return {{ part.id }}{{ item.quantity > 1 ? ' · Qty ' + part.quantity : '' }}</p>
                    }
                    @if (item.finalSale) {
                      <p class="mt-0.5 text-xs text-muted-foreground">Final sale, cannot be returned</p>
                    } @else if (shipment.status !== 'Delivered') {
                      <p class="mt-0.5 text-xs text-muted-foreground">Returnable once delivered</p>
                    } @else if (unitsLeft(item) > 0) {
                      <p class="mt-0.5 text-xs text-muted-foreground">Return by {{ returnBy }}</p>
                    }
                  </div>
                </li>
              }
            </ul>

            <cyr-accordion class="block border-t border-border px-4 [&>*]:border-b-0" variant="separated">
              <cyr-accordion-item value="history" header="Tracking history">
                <!-- Newest scan first: the latest one is the current state, every one below it already happened. -->
                <cyr-timeline [ariaLabel]="'Tracking history of ' + shipment.id" [events]="shipment.scans" [activeIndex]="0">
                  <ng-template cyrTimelineMarker let-index="index">
                    @if (index === 0) {
                      <span class="grid size-3.5 shrink-0 place-items-center rounded-full" [class]="latestMarker(shipment).halo"><span class="size-2.5 rounded-full" [class]="latestMarker(shipment).dot"></span></span>
                    } @else {
                      <span class="grid size-3.5 shrink-0 place-items-center"><span class="size-2 rounded-full bg-muted-foreground/60"></span></span>
                    }
                  </ng-template>
                  <ng-template cyrTimelineContent let-scan let-index="index">
                    <p class="text-sm" [class]="index === 0 ? 'font-semibold text-foreground' : 'font-medium text-foreground'">{{ scan.status }}</p>
                    <p class="text-xs text-muted-foreground">{{ scan.when }} · {{ scan.place }}</p>
                  </ng-template>
                </cyr-timeline>
              </cyr-accordion-item>
            </cyr-accordion>
          </section>
        }
      </div>

      <div class="flex flex-col gap-4">
        <!-- Returns: what can go back, and the state of each return. -->
        <section class="rounded-lg border border-border p-4" aria-labelledby="returns-title">
          <h3 id="returns-title" class="flex items-center gap-2 font-semibold">
            <svg lucideRotateCcw size="16" aria-hidden="true"></svg>
            Returns
          </h3>
          @for (case of returns(); track case.id) {
            <div class="mt-3 rounded-md bg-muted/50 p-3 text-sm">
              <p class="flex justify-between gap-2 font-medium">
                <span>Return {{ case.id }}</span>
                <span class="tabular-nums">{{ fmt(case.amount) }}</span>
              </p>
              <p class="text-muted-foreground">{{ caseItems(case) }} · {{ case.resolution }}</p>
              <ol class="mt-3 flex flex-col gap-1.5" [attr.aria-label]="'Progress of return ' + case.id">
                @for (stage of returnStages; track stage; let i = $index) {
                  <li class="flex items-center gap-2 text-xs" [attr.aria-current]="i === case.stage ? 'step' : null">
                    <span class="size-2 rounded-full" [class.bg-primary]="i <= case.stage" [class.bg-border]="i > case.stage" aria-hidden="true"></span>
                    <span [class.font-semibold]="i === case.stage" [class.text-muted-foreground]="i > case.stage">{{ stage }}</span>
                  </li>
                }
              </ol>
              <cyr-button class="mt-3" size="sm" variant="outline" [fluid]="true">
                <svg lucideDownload size="14" aria-hidden="true"></svg>
                {{ case.method === 'pickup' ? 'Pickup on Dec 17' : 'Download label and QR code' }}
              </cyr-button>
            </div>
          }
          @if (returnable().length) {
            <p class="mt-3 text-sm text-muted-foreground">{{ returnableUnits() }} {{ returnableUnits() === 1 ? 'item' : 'items' }} can go back until {{ returnBy }}. Returns are free.</p>
            <cyr-button class="mt-3" [fluid]="true" label="Start a return" ariaHaspopup="dialog" (click)="openReturn()" />
          } @else if (!returns().length) {
            <p class="mt-3 text-sm text-muted-foreground">Nothing can be returned yet.</p>
          }
        </section>

        <section class="rounded-lg border border-border p-4 text-sm" aria-labelledby="address-title">
          <h3 id="address-title" class="flex items-center gap-2 font-semibold">
            <svg lucideTruck size="16" aria-hidden="true"></svg>
            Delivery address
          </h3>
          <p class="mt-2 text-muted-foreground">Ana Ortiz<br />1450 Harbor Street, Apt 3B<br />Portland, OR 97209</p>
        </section>

        <section class="rounded-lg border border-border p-4 text-sm" aria-labelledby="payment-title">
          <h3 id="payment-title" class="font-semibold">Payment</h3>
          <dl class="mt-2 grid grid-cols-[1fr_auto] gap-y-1">
            <dt class="text-muted-foreground">Items</dt>
            <dd class="text-right tabular-nums">{{ fmt(itemsTotal) }}</dd>
            @if (discountTotal > 0) {
              <dt class="text-muted-foreground">Discount</dt>
              <dd class="text-right tabular-nums">-{{ fmt(discountTotal) }}</dd>
            }
            <dt class="text-muted-foreground">Shipping</dt>
            <dd class="text-right"><span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">Free</span></dd>
            <dt class="text-muted-foreground">Tax</dt>
            <dd class="text-right tabular-nums">{{ fmt(orderTotal - itemsTotal + discountTotal) }}</dd>
            <dt class="font-medium">Charged to card ending 4242</dt>
            <dd class="text-right font-medium tabular-nums">{{ fmt(orderTotal) }}</dd>
          </dl>
        </section>
      </div>
    </div>

    <!-- Reschedule the missed delivery. -->
    <cyr-dialog header="Change delivery of package 2" width="30rem" [(visible)]="rescheduleOpen">
      <form novalidate class="flex flex-col gap-4" (submit)="reschedule($event)">
        <cyr-select-button label="Day" [allowEmpty]="false" [options]="days" [(value)]="day" />
        <cyr-radio-group label="Time" [(value)]="slot">
          <cyr-radio-button option="9 am to 1 pm">9 am to 1 pm</cyr-radio-button>
          <cyr-radio-button option="1 pm to 5 pm">1 pm to 5 pm</cyr-radio-button>
          <cyr-radio-button option="5 pm to 9 pm">5 pm to 9 pm · {{ fmt(5) }}</cyr-radio-button>
        </cyr-radio-group>
        <cyr-checkbox label="Hold it at the Downtown store instead (pick up with ID)" [(value)]="holdAtStore" />
        <div class="flex justify-end gap-2">
          <cyr-button type="button" variant="outline" label="Cancel" (click)="rescheduleOpen.set(false)" />
          <cyr-button type="submit" label="Confirm" />
        </div>
      </form>
    </cyr-dialog>

    <!-- Start a return: the items that can go back, a reason for each, and how to get the money. -->
    <cyr-dialog header="Start a return" width="36rem" [(visible)]="returnOpen">
      <form novalidate class="flex flex-col gap-5" (submit)="sendReturn($event)">
        <fieldset class="flex flex-col gap-3">
          <legend class="mb-1 text-sm font-medium">What is going back?</legend>
          @for (item of returnable(); track item.id) {
            @let picked = chosen().has(item.id);
            <div class="rounded-md border border-border p-3" [class.border-primary]="picked">
              <div class="flex items-center gap-3">
                <cyr-checkbox [ariaLabel]="'Return ' + item.name" [value]="picked" (valueChange)="toggleItem(item.id)" />
                <img class="h-14 w-11 rounded object-cover" [src]="image(item.hex)" alt="" />
                <div class="min-w-0 flex-1 text-sm">
                  <p class="font-medium">{{ item.name }}</p>
                  <p class="text-muted-foreground">{{ item.variant }} · Qty {{ unitsLeft(item) }} · {{ fmt(refundOf(item, unitsLeft(item))) }}</p>
                </div>
              </div>
              @if (picked) {
                <div class="mt-3 flex gap-3">
                  @if (unitsLeft(item) > 1) {
                    <cyr-select class="w-24 shrink-0" label="Quantity" [options]="quantities(item)" [value]="'' + quantityOf(item)" (valueChange)="setQuantity(item.id, $event)" />
                  }
                  <cyr-select class="min-w-0 flex-1" label="Reason" placeholder="Choose a reason" [options]="reasons" [value]="reason()[item.id] ?? ''" (valueChange)="setReason(item.id, $event)" />
                </div>
              }
            </div>
          }
          @if (returnError()) {
            <p class="text-sm text-destructive" role="alert">{{ returnError() }}</p>
          }
        </fieldset>
        <cyr-radio-group label="How do you want your money?" [(value)]="resolution">
          @for (option of resolutions; track option.id) {
            <cyr-radio-button [option]="option.id">
              <span>
                <span class="font-medium">{{ option.label }}</span>
                <span class="block text-xs text-muted-foreground">{{ option.detail }}</span>
              </span>
            </cyr-radio-button>
          }
        </cyr-radio-group>
        <cyr-radio-group label="How do you send it?" [(value)]="method">
          <cyr-radio-button option="dropoff">Drop it at any carrier location with a QR code · Free</cyr-radio-button>
          <cyr-radio-button option="pickup">Pickup from your address on Dec 17 · Free</cyr-radio-button>
        </cyr-radio-group>
        <div class="flex items-center justify-between gap-3 rounded-md bg-muted/50 p-3 text-sm">
          <span>{{ resolution() === 'credit' ? 'Store credit' : resolution() === 'exchange' ? 'Exchange value' : 'Refund' }}</span>
          <span class="font-semibold tabular-nums">{{ fmt(refundPreview()) }}</span>
        </div>
        <div class="flex justify-end gap-2">
          <cyr-button type="button" variant="outline" label="Cancel" (click)="returnOpen.set(false)" />
          <cyr-button type="submit" label="Create return" />
        </div>
      </form>
    </cyr-dialog>
    <cyr-toast key="order-tracking" />
  `,
})
export class OrderTrackingBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly shipments = SHIPMENTS;
  protected readonly stages = STAGES;
  protected readonly returnStages = RETURN_STAGES;
  protected readonly reasons = REASONS;
  protected readonly resolutions = RESOLUTIONS;
  protected readonly returnBy = RETURN_BY;
  protected readonly days = ['Wed 16', 'Thu 17', 'Fri 18', 'Sat 19'];
  protected readonly itemsTotal = SHIPMENTS.flatMap((s) => s.items).reduce((sum, i) => sum + i.price * i.quantity, 0);
  protected readonly itemCount = SHIPMENTS.flatMap((s) => s.items).reduce((sum, i) => sum + i.quantity, 0);
  protected readonly discountTotal = cents(SHIPMENTS.flatMap((s) => s.items).reduce((sum, i) => sum + (i.discount ?? 0), 0));
  protected readonly orderTotal = cents(SHIPMENTS.flatMap((s) => s.items).reduce((sum, i) => sum + charged(i), 0));

  protected readonly rescheduleOpen = signal(false);
  protected readonly rescheduled = signal('');
  protected readonly day = signal('Wed 16');
  protected readonly slot = signal('9 am to 1 pm');
  protected readonly holdAtStore = signal(false);

  protected readonly returnOpen = signal(false);
  protected readonly chosen = signal(new Set<string>());
  private readonly quantity = signal<Record<string, number>>({});
  protected readonly reason = signal<Record<string, string>>({});
  protected readonly resolution = signal('refund');
  protected readonly method = signal('dropoff');
  protected readonly returnError = signal('');
  protected readonly returns = signal<ReturnCase[]>([]);

  /** Delivered items that are not final sale, with units that are not in a return yet. */
  protected readonly returnable = computed(() =>
    SHIPMENTS.filter((s) => s.status === 'Delivered')
      .flatMap((s) => s.items)
      .filter((i) => !i.finalSale && this.unitsLeft(i) > 0),
  );
  protected readonly returnableUnits = computed(() => this.returnable().reduce((sum, i) => sum + this.unitsLeft(i), 0));

  protected readonly refundPreview = computed(() => {
    const amount = cents(
      this.returnable()
        .filter((i) => this.chosen().has(i.id))
        .reduce((sum, i) => sum + this.refundOf(i, this.quantityOf(i)), 0),
    );
    return this.resolution() === 'credit' ? cents(amount * 1.1) : amount;
  });

  protected severity(shipment: Shipment): CyrBadgeSeverity {
    return shipment.status === 'Delivered' ? 'success' : shipment.status === 'Delivery attempted' ? 'warn' : 'info';
  }

  /**
   * The latest scan, a dot in the color of the shipment's state inside a soft halo. The halo stays
   * within the marker's box: the accordion's panel clips anything drawn outside it.
   */
  protected latestMarker(shipment: Shipment): { halo: string; dot: string } {
    if (shipment.status === 'Delivered') return { halo: 'bg-green-600/25', dot: 'bg-green-600' };
    return shipment.status === 'Delivery attempted' ? { halo: 'bg-amber-500/30', dot: 'bg-amber-500' } : { halo: 'bg-primary/20', dot: 'bg-primary' };
  }

  /** The returns an item is in, with the units of each. */
  protected inReturns(item: Item): { id: string; quantity: number }[] {
    return this.returns().flatMap((c) => c.lines.filter((l) => l.item.id === item.id).map((l) => ({ id: c.id, quantity: l.quantity })));
  }

  protected unitsLeft(item: Item): number {
    return item.quantity - this.inReturns(item).reduce((sum, part) => sum + part.quantity, 0);
  }

  /**
   * What the next units of an item give back: their share of what was charged, with its discount and tax.
   * It is worked out over the units returned so far, so the cents of every return add up to the line.
   */
  protected refundOf(item: Item, units: number): number {
    const returned = item.quantity - this.unitsLeft(item);
    const share = (count: number) => cents((charged(item) * count) / item.quantity);
    return cents(share(returned + units) - share(returned));
  }

  /** Units of a chosen item that go back: all that are left, unless fewer are picked. */
  protected quantityOf(item: Item): number {
    return Math.min(this.quantity()[item.id] ?? item.quantity, this.unitsLeft(item));
  }

  protected quantities(item: Item): string[] {
    return Array.from({ length: this.unitsLeft(item) }, (_, i) => String(i + 1));
  }

  protected caseItems(item: ReturnCase): string {
    return item.lines.map((l) => `${l.item.name}${l.quantity > 1 ? ` × ${l.quantity}` : ''} (${l.reason.toLowerCase()})`).join(', ');
  }

  protected image(hex: string): string {
    return photo(hex);
  }

  protected fmt(value: number): string {
    return money.format(value);
  }

  protected copy(text: string): void {
    void navigator.clipboard?.writeText(text.replace(/\s/g, ''));
    this.toasts.show({ key: 'order-tracking', title: 'Tracking number copied', severity: 'success', life: 2500 });
  }

  protected reschedule(event: Event): void {
    event.preventDefault();
    this.rescheduled.set(
      this.holdAtStore()
        ? 'Package 2 goes to the Downtown store. Bring an ID to pick it up from Thu, Dec 17.'
        : `Package 2 is rescheduled for ${this.day()}, ${this.slot()}. Someone needs to sign for it.`,
    );
    this.rescheduleOpen.set(false);
  }

  protected openReturn(): void {
    this.chosen.set(new Set());
    this.quantity.set({});
    this.reason.set({});
    this.returnError.set('');
    this.returnOpen.set(true);
  }

  protected toggleItem(id: string): void {
    this.chosen.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected setQuantity(id: string, quantity: string): void {
    this.quantity.update((all) => ({ ...all, [id]: Number(quantity) }));
  }

  protected setReason(id: string, reason: string): void {
    this.reason.update((all) => ({ ...all, [id]: reason }));
  }

  protected sendReturn(event: Event): void {
    event.preventDefault();
    // A second press while the dialog closes must not return the units that are left.
    if (!this.returnOpen()) {
      return;
    }
    const items = this.returnable().filter((i) => this.chosen().has(i.id));
    if (!items.length) {
      this.returnError.set('Choose at least one item.');
      return;
    }
    if (items.some((i) => !this.reason()[i.id])) {
      this.returnError.set('Choose a reason for each item.');
      return;
    }
    const resolution = RESOLUTIONS.find((r) => r.id === this.resolution())?.label ?? '';
    this.returns.update((all) => [
      ...all,
      {
        id: `R-${3120 + all.length}`,
        lines: items.map((item) => ({ item, quantity: this.quantityOf(item), reason: this.reason()[item.id] })),
        resolution,
        method: this.method(),
        amount: this.refundPreview(),
        stage: 1,
      },
    ]);
    this.returnOpen.set(false);
    this.toasts.show({ key: 'order-tracking', title: 'Return created', description: 'We also emailed you the label.', severity: 'success', life: 3500 });
  }
}
