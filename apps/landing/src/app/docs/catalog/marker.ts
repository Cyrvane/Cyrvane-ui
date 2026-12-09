import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'marker',
  name: 'Marker',
  category: 'display',
  descriptionKey: 'components.marker.description',
  importStatement: `import { CyrMarkerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-marker',
  usageHtml: `<cyr-marker variant="separator" label="Today" />`,
  api: [
    { name: 'variant', type: `'default' | 'border' | 'separator'`, defaultValue: `'default'`, descriptionKey: 'components.marker.api.variant' },
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.marker.api.label' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.marker.api.icon' },
    { name: 'live', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.marker.api.live' },
    { name: 'shimmer', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.marker.api.shimmer' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.marker.examples.basic.title',
      descriptionKey: 'components.marker.examples.basic.description',
      usageHtml: `<cyr-marker icon="info" label="Ana joined the conversation" />`,
      keyboard: [],
    },
    {
      id: 'separator',
      titleKey: 'components.marker.examples.separator.title',
      descriptionKey: 'components.marker.examples.separator.description',
      usageHtml: `<cyr-marker class="w-full max-w-md" variant="separator" label="Today" />`,
      keyboard: [],
    },
    {
      id: 'border',
      titleKey: 'components.marker.examples.border.title',
      descriptionKey: 'components.marker.examples.border.description',
      usageHtml: `<cyr-marker class="w-full max-w-md" variant="border" icon="clock" label="Conversation archived after 30 days" />`,
      keyboard: [],
    },
    {
      id: 'status',
      titleKey: 'components.marker.examples.status.title',
      descriptionKey: 'components.marker.examples.status.description',
      usageHtml: `<cyr-marker live shimmer icon="spinner" label="Thinking…" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.marker.accessibility.screenReader',
    snippet: `<cyr-marker live icon="spinner" label="Thinking…" />`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
