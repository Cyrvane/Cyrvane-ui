import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'aspect-ratio',
  name: 'Aspect Ratio',
  category: 'layout',
  descriptionKey: 'components.aspect-ratio.description',
  importStatement: `import { CyrAspectRatioComponent } from '@cyrvane/ui';`,
  selector: 'cyr-aspect-ratio',
  usageHtml: `<cyr-aspect-ratio ratio="16:9"><img src="..." alt="..." /></cyr-aspect-ratio>`,
  api: [
    { name: 'ratio', type: `number | string`, defaultValue: `1`, descriptionKey: 'components.aspect-ratio.api.ratio' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.aspect-ratio.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.aspect-ratio.examples.basic.title',
      descriptionKey: 'components.aspect-ratio.examples.basic.description',
      usageHtml: `<cyr-aspect-ratio ratio="16:9" class="max-w-md rounded-md">
  <div class="flex items-center justify-center bg-gradient-to-br from-indigo-700 to-teal-700 text-sm text-white">16:9</div>
</cyr-aspect-ratio>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrAspectRatioComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-aspect-ratio-basic-example',
  imports: [CyrAspectRatioComponent],
  templateUrl: './aspect-ratio-basic-example.html',
})
export class AspectRatioBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'ratios',
      titleKey: 'components.aspect-ratio.examples.ratios.title',
      descriptionKey: 'components.aspect-ratio.examples.ratios.description',
      usageHtml: `<div class="grid max-w-lg grid-cols-3 gap-3">
  @for (ratio of ratios; track ratio) {
    <cyr-aspect-ratio [ratio]="ratio" class="rounded-md">
      <div class="flex items-center justify-center bg-muted text-sm">{{ ratio }}</div>
    </cyr-aspect-ratio>
  }
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrAspectRatioComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-aspect-ratio-ratios-example',
  imports: [CyrAspectRatioComponent],
  templateUrl: './aspect-ratio-ratios-example.html',
})
export class AspectRatioRatiosExample {
  readonly ratios = ['1:1', '4:3', '3:4'];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.aspect-ratio.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
