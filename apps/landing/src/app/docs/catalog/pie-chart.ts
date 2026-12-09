import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'pie-chart',
  name: 'Pie Chart',
  category: 'charts',
  descriptionKey: 'components.pie-chart.description',
  importStatement: `import { CyrPieChartComponent, type CyrPieSlice } from '@cyrvane/ui';`,
  selector: 'cyr-pie-chart',
  usageHtml: `<cyr-pie-chart [data]="slices" />`,
  api: [
    { name: 'data', type: `CyrPieSlice[]`, defaultValue: `[]`, descriptionKey: 'components.pie-chart.api.data' },
    { name: 'innerRadius', type: `number`, defaultValue: `0`, descriptionKey: 'components.pie-chart.api.innerRadius' },
    { name: 'padAngle', type: `number`, defaultValue: `1`, descriptionKey: 'components.pie-chart.api.padAngle' },
    { name: 'cornerRadius', type: `number`, defaultValue: `3`, descriptionKey: 'components.pie-chart.api.cornerRadius' },
    { name: 'labels', type: `'percent' | 'value' | 'none'`, defaultValue: `'percent'`, descriptionKey: 'components.pie-chart.api.labels' },
    { name: 'centerLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pie-chart.api.centerLabel' },
    { name: 'valueFormat', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pie-chart.api.valueFormat' },
    { name: 'startAngle', type: `number`, defaultValue: `0`, descriptionKey: 'components.pie-chart.api.startAngle' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pie-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pie-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pie-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.pie-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.pie-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pie-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pie-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.pie-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.pie-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.pie-chart.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.pie-chart.examples.basic.title',
      descriptionKey: 'components.pie-chart.examples.basic.description',
      usageHtml: `<cyr-pie-chart heading="Energy mix" [data]="sources" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPieChartComponent, type CyrPieSlice } from '@cyrvane/ui';

@Component({
  selector: 'app-pie-chart-basic-example',
  imports: [CyrPieChartComponent],
  templateUrl: './pie-chart-basic-example.html',
})
export class PieChartBasicExample {
  readonly sources: CyrPieSlice[] = [
    { label: 'Solar', value: 384 },
    { label: 'Wind', value: 271 },
    { label: 'Hydro', value: 163 },
    { label: 'Biomass', value: 98 },
    { label: 'Storage', value: 84 },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'donut',
      titleKey: 'components.pie-chart.examples.donut.title',
      descriptionKey: 'components.pie-chart.examples.donut.description',
      usageHtml: `<cyr-pie-chart
  heading="Coffee sales by origin"
  description="Yearly sales of the roastery, by bean origin."
  height="22rem"
  centerLabel="Sales"
  [data]="origins"
  [innerRadius]="0.6"
  [padAngle]="2"
  [cornerRadius]="5"
  [valueFormat]="currency"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPieChartComponent, type CyrPieSlice } from '@cyrvane/ui';

@Component({
  selector: 'app-pie-chart-donut-example',
  imports: [CyrPieChartComponent],
  templateUrl: './pie-chart-donut-example.html',
})
export class PieChartDonutExample {
  readonly currency: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR', notation: 'compact' };
  readonly origins: CyrPieSlice[] = [
    { label: 'Colombia', value: 186000, details: { Lots: 24, 'Cupping score': 86 } },
    { label: 'Ethiopia', value: 142000, details: { Lots: 17, 'Cupping score': 89 } },
    { label: 'Guatemala', value: 97000, details: { Lots: 12, 'Cupping score': 85 } },
    { label: 'Kenya', value: 71000, details: { Lots: 8, 'Cupping score': 88 } },
    { label: 'House blends', value: 58000, details: { Lots: 31, 'Cupping score': 83 } },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'values',
      titleKey: 'components.pie-chart.examples.values.title',
      descriptionKey: 'components.pie-chart.examples.values.description',
      usageHtml: `<cyr-pie-chart
  heading="Seed bank by crop"
  labels="value"
  legend="top"
  [data]="seeds"
  [valueFormat]="packets"
  (itemClick)="chosen.set($event.label)"
/>
<p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrPieChartComponent, type CyrPieSlice } from '@cyrvane/ui';

@Component({
  selector: 'app-pie-chart-values-example',
  imports: [CyrPieChartComponent],
  templateUrl: './pie-chart-values-example.html',
})
export class PieChartValuesExample {
  readonly chosen = signal('');
  readonly packets = (value: number) => \`\${value} packets\`;
  readonly seeds: CyrPieSlice[] = [
    { label: 'Grains', value: 1240 },
    { label: 'Legumes', value: 860 },
    { label: 'Brassicas', value: 410 },
    { label: 'Herbs', value: 175 },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.pie-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.pie-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.pie-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.pie-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.pie-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.pie-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.pie-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
