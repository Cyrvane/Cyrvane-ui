import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'collapsible',
  name: 'Collapsible',
  category: 'layout',
  descriptionKey: 'components.collapsible.description',
  importStatement: `import { CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective } from '@cyrvane/ui';`,
  selector: 'cyr-collapsible',
  usageHtml: `<cyr-collapsible>
  <button cyrCollapsibleTrigger type="button">Details</button>
  <cyr-collapsible-content>...</cyr-collapsible-content>
</cyr-collapsible>`,
  api: [
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.collapsible.api.open' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.collapsible.api.disabled' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.collapsible.examples.basic.title',
      descriptionKey: 'components.collapsible.examples.basic.description',
      usageHtml: `<cyr-collapsible class="max-w-sm">
  <button cyrCollapsibleTrigger type="button" class="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
    Release notes
    <span aria-hidden="true">+</span>
  </button>
  <cyr-collapsible-content>
    <ul class="m-0 mt-2 list-disc ps-5 text-sm text-muted-foreground">
      <li>Faster search</li>
      <li>New export to CSV</li>
    </ul>
  </cyr-collapsible-content>
</cyr-collapsible>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-collapsible-basic-example',
  imports: [CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective],
  templateUrl: './collapsible-basic-example.html',
})
export class CollapsibleBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'controlled',
      titleKey: 'components.collapsible.examples.controlled.title',
      descriptionKey: 'components.collapsible.examples.controlled.description',
      usageHtml: `<label class="mb-2 flex items-center gap-2 text-sm"><input type="checkbox" [checked]="open()" (change)="open.set(!open())" /> Show filters</label>
<cyr-collapsible [(open)]="open">
  <button cyrCollapsibleTrigger type="button" class="rounded-md border border-border px-3 py-1.5 text-sm">Filters</button>
  <cyr-collapsible-content>
    <p class="m-0 mt-2 text-sm text-muted-foreground">Price, size and color.</p>
  </cyr-collapsible-content>
</cyr-collapsible>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-collapsible-controlled-example',
  imports: [CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective],
  templateUrl: './collapsible-controlled-example.html',
})
export class CollapsibleControlledExample {
  readonly open = signal(false);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.collapsible.accessibility.screenReader',
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.collapsible.accessibility.enter' },
      { key: 'Space', descriptionKey: 'components.collapsible.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
