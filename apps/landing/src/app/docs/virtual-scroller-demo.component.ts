// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrButtonComponent,
  CyrVirtualScrollerComponent,
} from '@cyrvane/ui';

@Component({
  selector: 'app-virtual-scroller-basic-demo',
  imports: [CyrVirtualScrollerComponent],
  template: `
    <cyr-virtual-scroller class="max-w-sm border border-border" ariaLabel="Invoices" [items]="rows" [itemSize]="40" height="280px" itemClass="flex items-center border-b border-border px-3 text-sm" />
  `,
})
export class VirtualScrollerBasicDemo {
  readonly rows = Array.from({ length: 10000 }, (_, i) => `Invoice #${(i + 1).toString().padStart(5, '0')}`);
}

@Component({
  selector: 'app-virtual-scroller-template-demo',
  imports: [CyrVirtualScrollerComponent, CyrButtonComponent],
  template: `
    <div class="mb-3 flex gap-2">
      <cyr-button label="Go to 2500" outlined size="sm" (click)="list.scrollToIndex(2499, 'smooth')" />
      <cyr-button label="Back to top" text size="sm" (click)="list.scrollToIndex(0)" />
    </div>
    <cyr-virtual-scroller #list class="max-w-md border border-border" ariaLabel="Customers" [items]="customers" [itemSize]="56" height="300px">
      <ng-template #item let-customer let-index="index">
        <div class="flex h-full items-center gap-3 border-b border-border px-3">
          <span class="w-12 text-xs text-muted-foreground">{{ index + 1 }}</span>
          <div class="min-w-0">
            <div class="truncate text-sm font-medium">{{ customer.name }}</div>
            <div class="truncate text-xs text-muted-foreground">{{ customer.city }}</div>
          </div>
        </div>
      </ng-template>
    </cyr-virtual-scroller>
  `,
})
export class VirtualScrollerTemplateDemo {
  readonly customers = Array.from({ length: 5000 }, (_, i) => ({
    name: `Customer ${i + 1}`,
    city: ['Lisbon', 'Osaka', 'Quito', 'Tunis', 'Oslo'][i % 5],
  }));
}

@Component({
  selector: 'app-virtual-scroller-infinite-demo',
  imports: [CyrVirtualScrollerComponent],
  template: `
    <cyr-virtual-scroller class="max-w-sm border border-border" ariaLabel="Activity" [items]="events()" [itemSize]="40" height="240px" itemClass="flex items-center border-b border-border px-3 text-sm" (endReached)="more()" />
    <p class="m-0 mt-2 text-sm text-muted-foreground" role="status">{{ events().length }} events loaded</p>
  `,
})
export class VirtualScrollerInfiniteDemo {
  readonly events = signal(this.page(0));

  more(): void {
    if (this.events().length < 300) {
      this.events.update((list) => [...list, ...this.page(list.length)]);
    }
  }

  private page(from: number): string[] {
    return Array.from({ length: 50 }, (_, i) => `Event ${from + i + 1}`);
  }
}

@Component({
  selector: 'app-virtual-scroller-horizontal-demo',
  imports: [CyrVirtualScrollerComponent],
  template: `
    <cyr-virtual-scroller class="h-24 border border-border" orientation="horizontal" ariaLabel="Days" [items]="days" [itemSize]="88" itemClass="flex flex-col items-center justify-center border-e border-border text-sm">
      <ng-template #item let-day>
        <span class="text-xs text-muted-foreground">Day</span>
        <span class="font-semibold">{{ day }}</span>
      </ng-template>
    </cyr-virtual-scroller>
  `,
})
export class VirtualScrollerHorizontalDemo {
  readonly days = Array.from({ length: 365 }, (_, i) => i + 1);
}

@Component({
  selector: 'app-virtual-scroller-demo',
  imports: [VirtualScrollerBasicDemo, VirtualScrollerTemplateDemo, VirtualScrollerInfiniteDemo, VirtualScrollerHorizontalDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('template') {
        <app-virtual-scroller-template-demo />
      }
      @case ('infinite') {
        <app-virtual-scroller-infinite-demo />
      }
      @case ('horizontal') {
        <app-virtual-scroller-horizontal-demo />
      }
      @default {
        <app-virtual-scroller-basic-demo />
      }
    }
  `,
})
export class VirtualScrollerDemoComponent {
  readonly example = input('preview');
}
