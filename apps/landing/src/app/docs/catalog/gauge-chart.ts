import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'gauge-chart',
  name: 'Gauge Chart',
  category: 'charts',
  descriptionKey: 'components.gauge-chart.description',
  importStatement: `import { CyrGaugeChartComponent, type CyrGaugeThreshold } from '@cyrvane/ui';`,
  selector: 'cyr-gauge-chart',
  usageHtml: `<cyr-gauge-chart [value]="72" />`,
  api: [
    { name: 'value', type: `number`, defaultValue: `—`, descriptionKey: 'components.gauge-chart.api.value' },
    { name: 'min', type: `number`, defaultValue: `0`, descriptionKey: 'components.gauge-chart.api.min' },
    { name: 'max', type: `number`, defaultValue: `100`, descriptionKey: 'components.gauge-chart.api.max' },
    { name: 'thresholds', type: `CyrGaugeThreshold[]`, defaultValue: `[]`, descriptionKey: 'components.gauge-chart.api.thresholds' },
    { name: 'status', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gauge-chart.api.status' },
    { name: 'valueFormat', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gauge-chart.api.valueFormat' },
    { name: 'startAngle', type: `number`, defaultValue: `-125`, descriptionKey: 'components.gauge-chart.api.startAngle' },
    { name: 'endAngle', type: `number`, defaultValue: `125`, descriptionKey: 'components.gauge-chart.api.endAngle' },
    { name: 'thickness', type: `number`, defaultValue: `0.16`, descriptionKey: 'components.gauge-chart.api.thickness' },
    { name: 'ticks', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.gauge-chart.api.ticks' },
    { name: 'scale', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.gauge-chart.api.scale' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gauge-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gauge-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gauge-chart.api.ariaLabel' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.gauge-chart.api.height' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.gauge-chart.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.gauge-chart.examples.basic.title',
      descriptionKey: 'components.gauge-chart.examples.basic.description',
      usageHtml: `<cyr-gauge-chart heading="Reservoir level" [value]="64" [valueFormat]="percent" height="16rem" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrGaugeChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-gauge-chart-basic-example',
  imports: [CyrGaugeChartComponent],
  templateUrl: './gauge-chart-basic-example.html',
})
export class GaugeChartBasicExample {
  readonly percent = (value: number) => \`\${value}%\`;
}
`,
      keyboard: [],
    },
    {
      id: 'zones',
      titleKey: 'components.gauge-chart.examples.zones.title',
      descriptionKey: 'components.gauge-chart.examples.zones.description',
      usageHtml: `<div class="flex flex-col items-center gap-3">
  <cyr-gauge-chart
    heading="Soil moisture"
    description="Irrigation pauses while the field stays in the optimal band."
    height="22rem"
    scale
    [value]="moisture()"
    [thresholds]="zones"
    [valueFormat]="percent"
  />
  <div class="flex gap-2">
    <button type="button" class="rounded-md border border-border px-3 py-1.5 text-sm" (click)="moisture.set(moisture() - 10)">-10</button>
    <button type="button" class="rounded-md border border-border px-3 py-1.5 text-sm" (click)="moisture.set(moisture() + 10)">+10</button>
  </div>
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrGaugeChartComponent, type CyrGaugeThreshold } from '@cyrvane/ui';

@Component({
  selector: 'app-gauge-chart-zones-example',
  imports: [CyrGaugeChartComponent],
  templateUrl: './gauge-chart-zones-example.html',
})
export class GaugeChartZonesExample {
  readonly moisture = signal(46);
  readonly percent = (value: number) => \`\${value}%\`;
  readonly zones: CyrGaugeThreshold[] = [
    { to: 30, color: '#b0862a', label: 'Dry' },
    { to: 70, color: '#3f9061', label: 'Optimal' },
    { to: 100, color: '#3f78c9', label: 'Saturated' },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'half',
      titleKey: 'components.gauge-chart.examples.half.title',
      descriptionKey: 'components.gauge-chart.examples.half.description',
      usageHtml: `<cyr-gauge-chart
  ariaLabel="Battery charge"
  status="Battery"
  height="12rem"
  [value]="0.81"
  [max]="1"
  [startAngle]="-90"
  [endAngle]="90"
  [thickness]="0.22"
  [ticks]="false"
  [valueFormat]="{ style: 'percent' }"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrGaugeChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-gauge-chart-half-example',
  imports: [CyrGaugeChartComponent],
  templateUrl: './gauge-chart-half-example.html',
})
export class GaugeChartHalfExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.gauge-chart.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
