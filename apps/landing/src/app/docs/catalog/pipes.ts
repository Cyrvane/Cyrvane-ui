import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'pipes',
  name: 'Pipes',
  category: 'utility',
  descriptionKey: 'components.pipes.description',
  importStatement: `import { CyrCurrencyPipe, CyrFileSizePipe, CyrNumberPipe, CyrRelativeTimePipe } from '@cyrvane/ui';`,
  selector: 'cyrRelativeTime, cyrNumber, cyrCurrency, cyrFileSize',
  usageHtml: `{{ updatedAt | cyrRelativeTime }}
{{ 1536000 | cyrFileSize }}`,
  api: [
    { name: 'cyrRelativeTime', type: `(value: Date | string | number, locale?) => string`, defaultValue: `—`, descriptionKey: 'components.pipes.api.cyrRelativeTime' },
    { name: 'cyrNumber', type: `(value: number, options?: Intl.NumberFormatOptions, locale?) => string`, defaultValue: `—`, descriptionKey: 'components.pipes.api.cyrNumber' },
    { name: 'cyrCurrency', type: `(value: number, currency: string, display?: 'symbol' | 'narrowSymbol' | 'code' | 'name', locale?) => string`, defaultValue: `—`, descriptionKey: 'components.pipes.api.cyrCurrency' },
    { name: 'cyrFileSize', type: `(bytes: number, decimals = 1, binary = false) => string`, defaultValue: `—`, descriptionKey: 'components.pipes.api.cyrFileSize' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.pipes.examples.basic.title',
      descriptionKey: 'components.pipes.examples.basic.description',
      usageHtml: `<dl class="m-0 grid max-w-md grid-cols-2 gap-x-6 gap-y-2 text-sm">
  <dt class="text-muted-foreground">Edited</dt>
  <dd class="m-0">{{ edited | cyrRelativeTime }}</dd>
  <dt class="text-muted-foreground">Release</dt>
  <dd class="m-0">{{ release | cyrRelativeTime }}</dd>
  <dt class="text-muted-foreground">Visits</dt>
  <dd class="m-0">{{ 1284903 | cyrNumber }}</dd>
  <dt class="text-muted-foreground">Followers</dt>
  <dd class="m-0">{{ 1284903 | cyrNumber: { notation: 'compact' } }}</dd>
  <dt class="text-muted-foreground">Price</dt>
  <dd class="m-0">{{ 1499.9 | cyrCurrency: 'EUR' }}</dd>
  <dt class="text-muted-foreground">Upload</dt>
  <dd class="m-0">{{ 3481231 | cyrFileSize }} ({{ 3481231 | cyrFileSize: 2 : true }})</dd>
</dl>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCurrencyPipe, CyrFileSizePipe, CyrNumberPipe, CyrRelativeTimePipe } from '@cyrvane/ui';

@Component({
  selector: 'app-pipes-basic-example',
  imports: [CyrCurrencyPipe, CyrFileSizePipe, CyrNumberPipe, CyrRelativeTimePipe],
  templateUrl: './pipes-basic-example.html',
})
export class PipesBasicExample {
  readonly edited = Date.now() - 3 * 60 * 60 * 1000;
  readonly release = Date.now() + 5 * 24 * 60 * 60 * 1000;
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.pipes.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
