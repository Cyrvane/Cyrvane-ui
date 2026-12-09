import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'meter-group',
  name: 'Meter Group',
  category: 'feedback',
  descriptionKey: 'components.meter-group.description',
  importStatement: `import { CyrMeterGroupComponent } from '@cyrvane/ui';`,
  selector: 'cyr-meter-group',
  usageHtml: `<cyr-meter-group [max]="256" unit="GB" legendValue="value" [values]="diskUsage" />`,
  api: [
    { name: 'values', type: `readonly CyrMeterItem[]`, defaultValue: `[]`, descriptionKey: 'components.meter-group.api.values' },
    { name: 'min', type: `number`, defaultValue: `0`, descriptionKey: 'components.meter-group.api.min' },
    { name: 'max', type: `number`, defaultValue: `100`, descriptionKey: 'components.meter-group.api.max' },
    { name: 'orientation', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.meter-group.api.orientation' },
    { name: 'labelPosition', type: `'start' | 'end' | 'none'`, defaultValue: `'end'`, descriptionKey: 'components.meter-group.api.labelPosition' },
    { name: 'legendValue', type: `'percent' | 'value' | 'none'`, defaultValue: `'percent'`, descriptionKey: 'components.meter-group.api.legendValue' },
    { name: 'unit', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.meter-group.api.unit' },
    { name: 'labelOrientation', type: `'horizontal' | 'vertical' | undefined`, defaultValue: `undefined`, descriptionKey: 'components.meter-group.api.labelOrientation' },
  ],
  interfaces: [
    {
      name: 'CyrMeterItem',
      descriptionKey: 'components.meter-group.interfaces.item.description',
      props: [
        { name: 'label', type: `string`, descriptionKey: 'components.meter-group.interfaces.item.label' },
        { name: 'value', type: `number`, descriptionKey: 'components.meter-group.interfaces.item.value' },
        { name: 'color?', type: `string`, descriptionKey: 'components.meter-group.interfaces.item.color' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.meter-group.interfaces.item.icon' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.meter-group.examples.basic.title',
      descriptionKey: 'components.meter-group.examples.basic.description',
      usageHtml: `<cyr-meter-group class="w-full max-w-lg" [max]="256" unit="GB" legendValue="value" [values]="diskUsage" />`,
      keyboard: [],
    },
    {
      id: 'icons',
      titleKey: 'components.meter-group.examples.icons.title',
      descriptionKey: 'components.meter-group.examples.icons.description',
      usageHtml: `<cyr-meter-group class="w-full max-w-lg" [max]="28" legendValue="value" [values]="taskStatus" />`,
      keyboard: [],
    },
    {
      id: 'label',
      titleKey: 'components.meter-group.examples.label.title',
      descriptionKey: 'components.meter-group.examples.label.description',
      usageHtml: `<cyr-meter-group class="w-full max-w-lg" labelPosition="start" labelOrientation="vertical" [values]="trafficSources" />`,
      keyboard: [],
    },
    {
      id: 'card',
      titleKey: 'components.meter-group.examples.card.title',
      descriptionKey: 'components.meter-group.examples.card.description',
      usageHtml: `<div class="w-full max-w-sm rounded-lg border border-border p-4">
  <div class="mb-3 flex items-baseline justify-between">
    <span class="text-sm font-medium">Storage</span>
    <span class="text-xs text-muted-foreground">204 of 256 GB used</span>
  </div>
  <cyr-meter-group labelPosition="none" [max]="256" unit="GB" [values]="diskUsage" />
</div>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.meter-group.examples.vertical.title',
      descriptionKey: 'components.meter-group.examples.vertical.description',
      usageHtml: `<cyr-meter-group class="h-56" orientation="vertical" [max]="80" unit="h" legendValue="value" [values]="sprintHours" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.meter-group.accessibility.screenReader',
    snippet: `<cyr-meter-group [max]="256" unit="GB" [values]="[{ label: 'Photos', value: 74 }, { label: 'Apps', value: 58 }]" />`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
