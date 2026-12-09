import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'table-of-contents',
  name: 'Table of Contents',
  category: 'navigation',
  descriptionKey: 'components.table-of-contents.description',
  importStatement: `import { CyrTableOfContentsComponent } from '@cyrvane/ui';`,
  selector: 'cyr-table-of-contents',
  usageHtml: `<article #article>...</article>
<cyr-table-of-contents [container]="article" />`,
  api: [
    { name: 'container', type: `HTMLElement | null`, defaultValue: `null`, descriptionKey: 'components.table-of-contents.api.container' },
    { name: 'items', type: `readonly CyrTocItem[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table-of-contents.api.items' },
    { name: 'levels', type: `readonly number[]`, defaultValue: `[2, 3]`, descriptionKey: 'components.table-of-contents.api.levels' },
    { name: 'offset', type: `number`, defaultValue: `80`, descriptionKey: 'components.table-of-contents.api.offset' },
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.table-of-contents.api.label' },
    { name: 'showTitle', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.table-of-contents.api.showTitle' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.table-of-contents.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.table-of-contents.examples.basic.title',
      descriptionKey: 'components.table-of-contents.examples.basic.description',
      usageHtml: `<div class="grid gap-6 md:grid-cols-[1fr_12rem]">
  <div #article class="text-sm text-muted-foreground">
    <h2 class="mt-0 text-lg font-semibold text-foreground">Getting started</h2>
    <p class="h-40">Create an account and pick a plan that fits your team.</p>
    <h3 class="text-base font-semibold text-foreground">Invite people</h3>
    <p class="h-40">Send invites by email; they join with the role you choose.</p>
    <h2 class="text-lg font-semibold text-foreground">Billing</h2>
    <p class="h-40">Invoices arrive on the first day of each month.</p>
    <h2 class="text-lg font-semibold text-foreground">Security</h2>
    <p class="h-40">Turn on two-step sign in for every member.</p>
  </div>
  <cyr-table-of-contents class="md:sticky md:top-20 md:self-start" [container]="article" />
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrTableOfContentsComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-table-of-contents-basic-example',
  imports: [CyrTableOfContentsComponent],
  templateUrl: './table-of-contents-basic-example.html',
})
export class TableOfContentsBasicExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.table-of-contents.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
