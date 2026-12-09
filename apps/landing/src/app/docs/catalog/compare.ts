import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'compare',
  name: 'Compare',
  category: 'media',
  descriptionKey: 'components.compare.description',
  importStatement: `import { CyrCompareComponent } from '@cyrvane/ui';`,
  selector: 'cyr-compare',
  usageHtml: `<cyr-compare beforeSrc="before.png" afterSrc="after.png" />`,
  api: [
    { name: 'value', type: `number`, defaultValue: `50`, descriptionKey: 'components.compare.api.value' },
    { name: 'orientation', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.compare.api.orientation' },
    { name: 'beforeSrc', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.beforeSrc' },
    { name: 'beforeAlt', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.beforeAlt' },
    { name: 'afterSrc', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.afterSrc' },
    { name: 'afterAlt', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.afterAlt' },
    { name: 'showLabels', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.compare.api.showLabels' },
    { name: 'beforeLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.beforeLabel' },
    { name: 'afterLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.afterLabel' },
    { name: 'hover', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.compare.api.hover' },
    { name: 'step', type: `number`, defaultValue: `5`, descriptionKey: 'components.compare.api.step' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.compare.api.disabled' },
    { name: 'aspectRatio', type: `string | undefined`, defaultValue: `'16 / 9'`, descriptionKey: 'components.compare.api.aspectRatio' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.compare.api.ariaLabel' },
  ],
  emitters: [
    { name: 'valueChange', parameters: 'number', descriptionKey: 'components.compare.emitters.valueChange' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.compare.examples.basic.title',
      descriptionKey: 'components.compare.examples.basic.description',
      usageHtml: `<cyr-compare beforeSrc="/images/aurora.png" beforeAlt="Night sky" afterSrc="/images/lagoon.png" afterAlt="Lagoon" [(value)]="compareValue" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.compare.examples.labels.title',
      descriptionKey: 'components.compare.examples.labels.description',
      usageHtml: `<cyr-compare showLabels beforeSrc="/images/ember.png" beforeAlt="Original photo" afterSrc="/images/meadow.png" afterAlt="Edited photo" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.compare.examples.vertical.title',
      descriptionKey: 'components.compare.examples.vertical.description',
      usageHtml: `<cyr-compare orientation="vertical" showLabels beforeSrc="/images/aurora.png" beforeAlt="Night sky" afterSrc="/images/ember.png" afterAlt="Sunset" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'hover',
      titleKey: 'components.compare.examples.hover.title',
      descriptionKey: 'components.compare.examples.hover.description',
      usageHtml: `<cyr-compare hover beforeSrc="/images/lagoon.png" beforeAlt="Lagoon" afterSrc="/images/meadow.png" afterAlt="Meadow" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'content',
      titleKey: 'components.compare.examples.content.title',
      descriptionKey: 'components.compare.examples.content.description',
      usageHtml: `<cyr-compare showLabels beforeLabel="Light" afterLabel="Dark" aspectRatio="3 / 1" class="w-full max-w-xl">
  <div cyrCompareBefore class="flex size-full items-center justify-center bg-white text-2xl font-semibold text-zinc-900">Plain text</div>
  <div cyrCompareAfter class="flex size-full items-center justify-center bg-zinc-900 text-2xl font-semibold text-white">Plain text</div>
</cyr-compare>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.compare.accessibility.screenReader',
    snippet: `<cyr-compare beforeSrc="before.png" beforeAlt="Original" afterSrc="after.png" afterAlt="Edited" />`,
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.compare.accessibility.arrows' },
      { key: 'PageUp / PageDown', descriptionKey: 'components.compare.accessibility.page' },
      { key: 'Home / End', descriptionKey: 'components.compare.accessibility.homeEnd' },
    ],
    buttonKeyboard: [],
  },
};
