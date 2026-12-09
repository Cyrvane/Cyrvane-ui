import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'scroll-area',
  name: 'Scroll Area',
  category: 'layout',
  descriptionKey: 'components.scroll-area.description',
  importStatement: `import { CyrScrollAreaComponent } from '@cyrvane/ui';`,
  selector: 'cyr-scroll-area',
  usageHtml: `<cyr-scroll-area maxHeight="200px" label="Changelog">...</cyr-scroll-area>`,
  api: [
    { name: 'orientation', type: `'vertical' | 'horizontal' | 'both'`, defaultValue: `'vertical'`, descriptionKey: 'components.scroll-area.api.orientation' },
    { name: 'maxHeight', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scroll-area.api.maxHeight' },
    { name: 'height', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scroll-area.api.height' },
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scroll-area.api.label' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.scroll-area.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.scroll-area.examples.basic.title',
      descriptionKey: 'components.scroll-area.examples.basic.description',
      usageHtml: `<cyr-scroll-area class="max-w-sm border border-border p-3" maxHeight="180px" label="Release history">
  @for (version of versions; track version) {
    <p class="m-0 border-b border-border py-2 text-sm">Version {{ version }}: fixes and small improvements.</p>
  }
</cyr-scroll-area>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrScrollAreaComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-scroll-area-basic-example',
  imports: [CyrScrollAreaComponent],
  templateUrl: './scroll-area-basic-example.html',
})
export class ScrollAreaBasicExample {
  readonly versions = ['3.4', '3.3', '3.2', '3.1', '3.0', '2.9', '2.8', '2.7'];
}
`,
      keyboard: [],
    },
    {
      id: 'horizontal',
      titleKey: 'components.scroll-area.examples.horizontal.title',
      descriptionKey: 'components.scroll-area.examples.horizontal.description',
      usageHtml: `<cyr-scroll-area orientation="horizontal" label="Color swatches" class="max-w-md">
  <div class="flex w-max gap-3 p-1">
    @for (color of colors; track color) {
      <div class="h-20 w-28 shrink-0 rounded-md" [style.background]="color"></div>
    }
  </div>
</cyr-scroll-area>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrScrollAreaComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-scroll-area-horizontal-example',
  imports: [CyrScrollAreaComponent],
  templateUrl: './scroll-area-horizontal-example.html',
})
export class ScrollAreaHorizontalExample {
  readonly colors = ['#0f766e', '#1d4ed8', '#7e22ce', '#be185d', '#b45309', '#15803d', '#475569', '#9f1239'];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.scroll-area.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowDown', descriptionKey: 'components.scroll-area.accessibility.arrowdown' },
      { key: 'ArrowUp', descriptionKey: 'components.scroll-area.accessibility.arrowup' },
    ],
    buttonKeyboard: [],
  },
};
