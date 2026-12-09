import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'treemap-chart',
  name: 'Treemap Chart',
  category: 'charts',
  descriptionKey: 'components.treemap-chart.description',
  importStatement: `import { CyrTreemapChartComponent, type CyrTreemapNode } from '@cyrvane/ui';`,
  selector: 'cyr-treemap-chart',
  usageHtml: `<cyr-treemap-chart [data]="nodes" />`,
  api: [
    { name: 'data', type: `CyrTreemapNode[]`, defaultValue: `[]`, descriptionKey: 'components.treemap-chart.api.data' },
    { name: 'gap', type: `number`, defaultValue: `3`, descriptionKey: 'components.treemap-chart.api.gap' },
    { name: 'tileRadius', type: `number`, defaultValue: `4`, descriptionKey: 'components.treemap-chart.api.tileRadius' },
    { name: 'valueFormat', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.treemap-chart.api.valueFormat' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.treemap-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.treemap-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.treemap-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.treemap-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.treemap-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.treemap-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.treemap-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.treemap-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.treemap-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.treemap-chart.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.treemap-chart.examples.basic.title',
      descriptionKey: 'components.treemap-chart.examples.basic.description',
      usageHtml: `<cyr-treemap-chart heading="Museum visits by gallery" legend="none" height="20rem" [data]="galleries" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrTreemapChartComponent, type CyrTreemapNode } from '@cyrvane/ui';

@Component({
  selector: 'app-treemap-chart-basic-example',
  imports: [CyrTreemapChartComponent],
  templateUrl: './treemap-chart-basic-example.html',
})
export class TreemapChartBasicExample {
  readonly galleries: CyrTreemapNode[] = [
    { label: 'Ancient Egypt', value: 18400 },
    { label: 'Modern art', value: 14100 },
    { label: 'Natural history', value: 12800 },
    { label: 'Maritime', value: 7600 },
    { label: 'Textiles', value: 4900 },
    { label: 'Clocks', value: 3700 },
    { label: 'Coins', value: 2300 },
    { label: 'Maps', value: 1800 },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'groups',
      titleKey: 'components.treemap-chart.examples.groups.title',
      descriptionKey: 'components.treemap-chart.examples.groups.description',
      usageHtml: `<cyr-treemap-chart
  heading="City park budget"
  description="Yearly budget by area and item."
  height="26rem"
  legend="top"
  [data]="budget"
  [valueFormat]="euros"
  (itemClick)="chosen.set($event.label)"
/>
<p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrTreemapChartComponent, type CyrTreemapNode } from '@cyrvane/ui';

@Component({
  selector: 'app-treemap-chart-groups-example',
  imports: [CyrTreemapChartComponent],
  templateUrl: './treemap-chart-groups-example.html',
})
export class TreemapChartGroupsExample {
  readonly chosen = signal('');
  readonly euros: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR', notation: 'compact' };
  readonly budget: CyrTreemapNode[] = [
    {
      label: 'Maintenance',
      children: [
        { label: 'Mowing', value: 182000, details: { Crews: 6 } },
        { label: 'Tree care', value: 146000, details: { Crews: 4 } },
        { label: 'Paths', value: 98000 },
        { label: 'Lighting', value: 61000 },
      ],
    },
    {
      label: 'Programs',
      children: [
        { label: 'Concerts', value: 124000, details: { Events: 18 } },
        { label: 'Workshops', value: 57000, details: { Events: 64 } },
        { label: 'Sports', value: 49000 },
      ],
    },
    {
      label: 'Facilities',
      children: [
        { label: 'Playgrounds', value: 132000 },
        { label: 'Restrooms', value: 74000 },
        { label: 'Fountains', value: 38000 },
      ],
    },
    {
      label: 'Nature',
      children: [
        { label: 'Wetlands', value: 88000 },
        { label: 'Pollinator beds', value: 29000 },
      ],
    },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.treemap-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.treemap-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.treemap-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.treemap-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.treemap-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.treemap-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.treemap-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
