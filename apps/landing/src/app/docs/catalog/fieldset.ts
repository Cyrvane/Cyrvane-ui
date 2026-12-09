import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'fieldset',
  name: 'Fieldset',
  category: 'layout',
  descriptionKey: 'components.fieldset.description',
  importStatement: `import { CyrFieldsetComponent } from '@cyrvane/ui';`,
  selector: 'cyr-fieldset',
  usageHtml: `<cyr-fieldset legend="Address">...</cyr-fieldset>`,
  api: [
    { name: 'legend', type: `string`, defaultValue: `—`, descriptionKey: 'components.fieldset.api.legend' },
    { name: 'toggleable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.fieldset.api.toggleable' },
    { name: 'collapsed', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.fieldset.api.collapsed' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.fieldset.api.disabled' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.fieldset.api.class' },
    { name: 'contentClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.fieldset.api.contentClass' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.fieldset.examples.basic.title',
      descriptionKey: 'components.fieldset.examples.basic.description',
      usageHtml: `<cyr-fieldset class="max-w-sm" legend="Contact">
  <label class="flex flex-col gap-1 text-sm">Name<input class="h-9 rounded-md border border-border bg-background px-3" /></label>
  <label class="flex flex-col gap-1 text-sm">Email<input type="email" class="h-9 rounded-md border border-border bg-background px-3" /></label>
</cyr-fieldset>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrFieldsetComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-fieldset-basic-example',
  imports: [CyrFieldsetComponent],
  templateUrl: './fieldset-basic-example.html',
})
export class FieldsetBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'toggleable',
      titleKey: 'components.fieldset.examples.toggleable.title',
      descriptionKey: 'components.fieldset.examples.toggleable.description',
      usageHtml: `<cyr-fieldset class="max-w-sm" legend="Billing address" toggleable [collapsed]="true">
  <label class="flex flex-col gap-1 text-sm">Street<input class="h-9 rounded-md border border-border bg-background px-3" /></label>
  <label class="flex flex-col gap-1 text-sm">City<input class="h-9 rounded-md border border-border bg-background px-3" /></label>
</cyr-fieldset>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrFieldsetComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-fieldset-toggleable-example',
  imports: [CyrFieldsetComponent],
  templateUrl: './fieldset-toggleable-example.html',
})
export class FieldsetToggleableExample {}
`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.fieldset.examples.disabled.title',
      descriptionKey: 'components.fieldset.examples.disabled.description',
      usageHtml: `<cyr-fieldset class="max-w-sm" legend="Plan" disabled>
  <label class="flex items-center gap-2 text-sm"><input type="radio" name="plan" checked /> Monthly</label>
  <label class="flex items-center gap-2 text-sm"><input type="radio" name="plan" /> Yearly</label>
</cyr-fieldset>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrFieldsetComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-fieldset-disabled-example',
  imports: [CyrFieldsetComponent],
  templateUrl: './fieldset-disabled-example.html',
})
export class FieldsetDisabledExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.fieldset.accessibility.screenReader',
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.fieldset.accessibility.enter' },
      { key: 'Space', descriptionKey: 'components.fieldset.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
