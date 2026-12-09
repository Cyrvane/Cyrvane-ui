import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'card',
  name: 'Card',
  category: 'layout',
  descriptionKey: 'components.card.description',
  importStatement: `import { CyrCardComponent } from '@cyrvane/ui';`,
  selector: 'cyr-card',
  usageHtml: `<cyr-card header="Weekly report" subheader="Updated today">Sales grew in every region.</cyr-card>`,
  api: [
    { name: 'header', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.card.api.header' },
    { name: 'subheader', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.card.api.subheader' },
    { name: 'headingLevel', type: `number`, defaultValue: `3`, descriptionKey: 'components.card.api.headingLevel' },
    { name: 'variant', type: `'outline' | 'elevated' | 'filled'`, defaultValue: `'outline'`, descriptionKey: 'components.card.api.variant' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.card.api.class' },
    { name: 'bodyClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.card.api.bodyClass' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.card.examples.basic.title',
      descriptionKey: 'components.card.examples.basic.description',
      usageHtml: `<cyr-card class="max-w-sm" header="Weekly report" subheader="Updated today">
  Sales grew in every region, led by the north with a 12% rise.
</cyr-card>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCardComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-card-basic-example',
  imports: [CyrCardComponent],
  templateUrl: './card-basic-example.html',
})
export class CardBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'slots',
      titleKey: 'components.card.examples.slots.title',
      descriptionKey: 'components.card.examples.slots.description',
      usageHtml: `<cyr-card class="max-w-sm" header="Mountain cabin" subheader="Two nights, four guests">
  <div cyrCardMedia class="h-32 bg-gradient-to-br from-emerald-700 to-sky-800" role="img" aria-label="Green valley under a blue sky"></div>
  <cyr-button cyrCardActions label="Save" size="small" outlined />
  A wooden cabin by the lake, with a fireplace and a view of the valley.
  <div cyrCardFooter class="flex justify-end gap-2">
    <cyr-button label="Book" size="small" />
  </div>
</cyr-card>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCardComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-card-slots-example',
  imports: [CyrCardComponent, CyrButtonComponent],
  templateUrl: './card-slots-example.html',
})
export class CardSlotsExample {}
`,
      keyboard: [],
    },
    {
      id: 'variants',
      titleKey: 'components.card.examples.variants.title',
      descriptionKey: 'components.card.examples.variants.description',
      usageHtml: `<div class="grid gap-3 sm:grid-cols-3">
  <cyr-card header="Outline">Border only.</cyr-card>
  <cyr-card header="Elevated" variant="elevated">Border and shadow.</cyr-card>
  <cyr-card header="Filled" variant="filled">Filled background.</cyr-card>
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCardComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-card-variants-example',
  imports: [CyrCardComponent],
  templateUrl: './card-variants-example.html',
})
export class CardVariantsExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.card.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
