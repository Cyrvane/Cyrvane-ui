import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'infinite-scroll',
  name: 'Infinite Scroll',
  category: 'utility',
  descriptionKey: 'components.infinite-scroll.description',
  importStatement: `import { CyrInfiniteScrollDirective, CyrScrollAreaComponent } from '@cyrvane/ui';`,
  selector: '[cyrInfiniteScroll]',
  usageHtml: `<div cyrInfiniteScroll [infiniteScrollDisabled]="loading()" (scrolled)="loadMore()"></div>`,
  api: [
    { name: 'infiniteScrollDistance', type: `number`, defaultValue: `200`, descriptionKey: 'components.infinite-scroll.api.infiniteScrollDistance' },
    { name: 'infiniteScrollDisabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.infinite-scroll.api.infiniteScrollDisabled' },
    { name: 'infiniteScrollRoot', type: `Element | null`, defaultValue: `null`, descriptionKey: 'components.infinite-scroll.api.infiniteScrollRoot' },
  ],
  emitters: [
    { name: 'scrolled', parameters: 'void', descriptionKey: 'components.infinite-scroll.emitters.scrolled' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.infinite-scroll.examples.basic.title',
      descriptionKey: 'components.infinite-scroll.examples.basic.description',
      usageHtml: `<cyr-scroll-area class="max-w-sm border border-border" maxHeight="240px" label="Activity">
  @for (item of items(); track item) {
    <p class="m-0 border-b border-border px-3 py-2 text-sm">Activity {{ item }}</p>
  }
  <div cyrInfiniteScroll [infiniteScrollDisabled]="loading() || items().length >= 60" (scrolled)="loadMore()"></div>
  <p class="m-0 px-3 py-2 text-xs text-muted-foreground" role="status">
    {{ loading() ? 'Loading…' : items().length >= 60 ? 'No more activity.' : items().length + ' items' }}
  </p>
</cyr-scroll-area>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrInfiniteScrollDirective, CyrScrollAreaComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-infinite-scroll-basic-example',
  imports: [CyrInfiniteScrollDirective, CyrScrollAreaComponent],
  templateUrl: './infinite-scroll-basic-example.html',
})
export class InfiniteScrollBasicExample {
  readonly items = signal(Array.from({ length: 15 }, (_, i) => i + 1));
  readonly loading = signal(false);

  loadMore(): void {
    this.loading.set(true);
    setTimeout(() => {
      const next = this.items().length;
      this.items.set([...this.items(), ...Array.from({ length: 15 }, (_, i) => next + i + 1)]);
      this.loading.set(false);
    }, 600);
  }
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.infinite-scroll.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
