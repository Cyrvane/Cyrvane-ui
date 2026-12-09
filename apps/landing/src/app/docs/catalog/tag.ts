import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tag',
  name: 'Tag',
  category: 'feedback',
  descriptionKey: 'components.tag.description',
  importStatement: `import { CyrTagComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tag',
  usageHtml: `<cyr-tag label="New" />`,
  api: [
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tag.api.label' },
    { name: 'severity', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, defaultValue: `'primary'`, descriptionKey: 'components.tag.api.severity' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tag.api.icon' },
    { name: 'rounded', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tag.api.rounded' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tag.examples.basic.title',
      descriptionKey: 'components.tag.examples.basic.description',
      usageHtml: `<cyr-tag label="Primary" />`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.tag.examples.severity.title',
      descriptionKey: 'components.tag.examples.severity.description',
      usageHtml: `<cyr-tag label="Primary" />
<cyr-tag label="Secondary" severity="secondary" />
<cyr-tag label="Success" severity="success" />
<cyr-tag label="Info" severity="info" />
<cyr-tag label="Warn" severity="warn" />
<cyr-tag label="Danger" severity="danger" />
<cyr-tag label="Contrast" severity="contrast" />`,
      keyboard: [],
    },
    {
      id: 'pill',
      titleKey: 'components.tag.examples.pill.title',
      descriptionKey: 'components.tag.examples.pill.description',
      usageHtml: `<cyr-tag label="Primary" rounded />
<cyr-tag label="Success" severity="success" rounded />
<cyr-tag label="Danger" severity="danger" rounded />`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.tag.examples.icon.title',
      descriptionKey: 'components.tag.examples.icon.description',
      usageHtml: `<cyr-tag label="Approved" icon="check" severity="success" />
<cyr-tag label="Favorite" icon="star" severity="warn" />
<cyr-tag label="Removed" icon="times" severity="danger" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.tag.examples.template.title',
      descriptionKey: 'components.tag.examples.template.description',
      usageHtml: `<cyr-tag severity="secondary" rounded>
  <span class="size-2 rounded-full bg-emerald-500"></span>
  Online
</cyr-tag>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tag.accessibility.screenReader',
    snippet: `<cyr-tag label="Paid" severity="success" />
<span class="sr-only">Order status:</span> <cyr-tag label="Shipped" severity="info" />`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
