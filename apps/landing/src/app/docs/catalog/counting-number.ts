import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'counting-number',
  name: 'Counting Number',
  category: 'display',
  descriptionKey: 'components.counting-number.description',
  importStatement: `import { CyrCountingNumberComponent } from '@cyrvane/ui';`,
  selector: 'cyr-counting-number',
  usageHtml: `<cyr-counting-number [value]="12840" />`,
  api: [
    { name: 'value', type: `number`, defaultValue: `—`, descriptionKey: 'components.counting-number.api.value' },
    { name: 'from', type: `number`, defaultValue: `0`, descriptionKey: 'components.counting-number.api.from' },
    { name: 'duration', type: `number`, defaultValue: `1200`, descriptionKey: 'components.counting-number.api.duration' },
    { name: 'decimals', type: `number`, defaultValue: `0`, descriptionKey: 'components.counting-number.api.decimals' },
    { name: 'prefix', type: `string`, defaultValue: `''`, descriptionKey: 'components.counting-number.api.prefix' },
    { name: 'suffix', type: `string`, defaultValue: `''`, descriptionKey: 'components.counting-number.api.suffix' },
    { name: 'grouping', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.counting-number.api.grouping' },
    { name: 'startOnView', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.counting-number.api.startOnView' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.counting-number.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.counting-number.examples.basic.title',
      descriptionKey: 'components.counting-number.examples.basic.description',
      usageHtml: `<p class="m-0 text-4xl font-semibold"><cyr-counting-number [value]="12840" /></p>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCountingNumberComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-counting-number-basic-example',
  imports: [CyrCountingNumberComponent],
  templateUrl: './counting-number-basic-example.html',
})
export class CountingNumberBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'format',
      titleKey: 'components.counting-number.examples.format.title',
      descriptionKey: 'components.counting-number.examples.format.description',
      usageHtml: `<div class="flex flex-wrap items-center gap-6">
  <span class="text-3xl font-semibold"><cyr-counting-number prefix="$" [value]="revenue()" [decimals]="2" /></span>
  <span class="text-3xl font-semibold"><cyr-counting-number suffix="%" [value]="98.6" [decimals]="1" /></span>
  <span class="text-3xl font-semibold"><cyr-counting-number prefix="$" [value]="-1840" /></span>
  <cyr-button label="Add sale" outlined (click)="revenue.set(revenue() + 1250.5)" />
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrCountingNumberComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-counting-number-format-example',
  imports: [CyrCountingNumberComponent, CyrButtonComponent],
  templateUrl: './counting-number-format-example.html',
})
export class CountingNumberFormatExample {
  readonly revenue = signal(48210.75);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.counting-number.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
