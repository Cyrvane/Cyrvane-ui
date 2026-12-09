import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'virtual-scroller',
  name: 'Virtual Scroller',
  category: 'data',
  descriptionKey: 'components.virtual-scroller.description',
  importStatement: `import { CyrVirtualScrollerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-virtual-scroller',
  usageHtml: `<cyr-virtual-scroller [items]="rows" [itemSize]="40" height="320px" ariaLabel="Orders">
  <ng-template #item let-row>{{ row.name }}</ng-template>
</cyr-virtual-scroller>`,
  api: [
    { name: 'items', type: `readonly T[]`, defaultValue: `[]`, descriptionKey: 'components.virtual-scroller.api.items' },
    { name: 'itemSize', type: `number`, defaultValue: `40`, descriptionKey: 'components.virtual-scroller.api.itemSize' },
    { name: 'orientation', type: `'vertical' | 'horizontal'`, defaultValue: `'vertical'`, descriptionKey: 'components.virtual-scroller.api.orientation' },
    { name: 'height', type: `string`, defaultValue: `'320px'`, descriptionKey: 'components.virtual-scroller.api.height' },
    { name: 'width', type: `string`, defaultValue: `'100%'`, descriptionKey: 'components.virtual-scroller.api.width' },
    { name: 'buffer', type: `number`, defaultValue: `4`, descriptionKey: 'components.virtual-scroller.api.buffer' },
    { name: 'threshold', type: `number`, defaultValue: `5`, descriptionKey: 'components.virtual-scroller.api.threshold' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.virtual-scroller.api.ariaLabel' },
    { name: 'trackBy', type: `(item: T, index: number) => unknown`, defaultValue: `(item, index) => index`, descriptionKey: 'components.virtual-scroller.api.trackBy' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.virtual-scroller.api.class' },
    { name: 'itemClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.virtual-scroller.api.itemClass' },
  ],
  templates: [
    { name: 'item', type: `TemplateRef<CyrVirtualItemContext<T>>`, descriptionKey: 'components.virtual-scroller.templates.item' },
  ],
  emitters: [
    { name: 'rangeChange', parameters: 'CyrVirtualRange', descriptionKey: 'components.virtual-scroller.emitters.rangeChange' },
    { name: 'endReached', parameters: 'void', descriptionKey: 'components.virtual-scroller.emitters.endReached' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.virtual-scroller.examples.basic.title',
      descriptionKey: 'components.virtual-scroller.examples.basic.description',
      usageHtml: `<cyr-virtual-scroller class="max-w-sm border border-border" ariaLabel="Invoices" [items]="rows" [itemSize]="40" height="280px" itemClass="flex items-center border-b border-border px-3 text-sm" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrVirtualScrollerComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-virtual-scroller-basic-example',
  imports: [CyrVirtualScrollerComponent],
  templateUrl: './virtual-scroller-basic-example.html',
})
export class VirtualScrollerBasicExample {
  readonly rows = Array.from({ length: 10000 }, (_, i) => \`Invoice #\${(i + 1).toString().padStart(5, '0')}\`);
}
`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.virtual-scroller.examples.template.title',
      descriptionKey: 'components.virtual-scroller.examples.template.description',
      usageHtml: `<div class="mb-3 flex gap-2">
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
</cyr-virtual-scroller>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrVirtualScrollerComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-virtual-scroller-template-example',
  imports: [CyrVirtualScrollerComponent, CyrButtonComponent],
  templateUrl: './virtual-scroller-template-example.html',
})
export class VirtualScrollerTemplateExample {
  readonly customers = Array.from({ length: 5000 }, (_, i) => ({
    name: \`Customer \${i + 1}\`,
    city: ['Lisbon', 'Osaka', 'Quito', 'Tunis', 'Oslo'][i % 5],
  }));
}
`,
      keyboard: [],
    },
    {
      id: 'infinite',
      titleKey: 'components.virtual-scroller.examples.infinite.title',
      descriptionKey: 'components.virtual-scroller.examples.infinite.description',
      usageHtml: `<cyr-virtual-scroller class="max-w-sm border border-border" ariaLabel="Activity" [items]="events()" [itemSize]="40" height="240px" itemClass="flex items-center border-b border-border px-3 text-sm" (endReached)="more()" />
<p class="m-0 mt-2 text-sm text-muted-foreground" role="status">{{ events().length }} events loaded</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrVirtualScrollerComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-virtual-scroller-infinite-example',
  imports: [CyrVirtualScrollerComponent],
  templateUrl: './virtual-scroller-infinite-example.html',
})
export class VirtualScrollerInfiniteExample {
  readonly events = signal(this.page(0));

  more(): void {
    if (this.events().length < 300) {
      this.events.update((list) => [...list, ...this.page(list.length)]);
    }
  }

  private page(from: number): string[] {
    return Array.from({ length: 50 }, (_, i) => \`Event \${from + i + 1}\`);
  }
}
`,
      keyboard: [],
    },
    {
      id: 'horizontal',
      titleKey: 'components.virtual-scroller.examples.horizontal.title',
      descriptionKey: 'components.virtual-scroller.examples.horizontal.description',
      usageHtml: `<cyr-virtual-scroller class="h-24 border border-border" orientation="horizontal" ariaLabel="Days" [items]="days" [itemSize]="88" itemClass="flex flex-col items-center justify-center border-e border-border text-sm">
  <ng-template #item let-day>
    <span class="text-xs text-muted-foreground">Day</span>
    <span class="font-semibold">{{ day }}</span>
  </ng-template>
</cyr-virtual-scroller>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrVirtualScrollerComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-virtual-scroller-horizontal-example',
  imports: [CyrVirtualScrollerComponent],
  templateUrl: './virtual-scroller-horizontal-example.html',
})
export class VirtualScrollerHorizontalExample {
  readonly days = Array.from({ length: 365 }, (_, i) => i + 1);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.virtual-scroller.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
