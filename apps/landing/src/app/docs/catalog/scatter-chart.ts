import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'scatter-chart',
  name: 'Scatter Chart',
  category: 'charts',
  descriptionKey: 'components.scatter-chart.description',
  importStatement: `import { CyrScatterChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-scatter-chart',
  usageHtml: `<cyr-scatter-chart [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.scatter-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.scatter-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.scatter-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.scatter-chart.api.yAxis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.scatter-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.scatter-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.scatter-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.scatter-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.scatter-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.scatter-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.scatter-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.scatter-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.scatter-chart.examples.basic.title',
      descriptionKey: 'components.scatter-chart.examples.basic.description',
      usageHtml: `<cyr-scatter-chart heading="Roast time and bean density" [series]="series" [xAxis]="xAxis" [yAxis]="yAxis" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrScatterChartComponent, type CyrChartSeries, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-scatter-chart-basic-example',
  imports: [CyrScatterChartComponent],
  templateUrl: './scatter-chart-basic-example.html',
})
export class ScatterChartBasicExample {
  readonly xAxis: CyrChartXAxis = { title: 'Roast time (min)' };
  readonly yAxis: CyrChartYAxis = { title: 'Density (g/L)' };
  readonly series: CyrChartSeries[] = [
    { name: 'Light roast', data: [{ x: 9, y: 412 }, { x: 10, y: 405 }, { x: 11, y: 398 }, { x: 12, y: 389 }, { x: 13, y: 381 }, { x: 14, y: 370 }] },
    { name: 'Dark roast', data: [{ x: 11, y: 372 }, { x: 12, y: 361 }, { x: 13, y: 349 }, { x: 14, y: 340 }, { x: 15, y: 328 }, { x: 16, y: 317 }] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'bubbles',
      titleKey: 'components.scatter-chart.examples.bubbles.title',
      descriptionKey: 'components.scatter-chart.examples.bubbles.description',
      usageHtml: `<cyr-scatter-chart
  heading="Store network"
  description="Position shows foot traffic growth and stock-outs; size shows weekly sales."
  height="24rem"
  [series]="series"
  [xAxis]="xAxis"
  [yAxis]="yAxis"
  [annotations]="annotations"
  (pointClick)="selected.set($event.datum.label ?? '')"
/>
<p class="mt-2 text-sm text-muted-foreground">Selected: {{ selected() || 'none' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrScatterChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-scatter-chart-bubbles-example',
  imports: [CyrScatterChartComponent],
  templateUrl: './scatter-chart-bubbles-example.html',
})
export class ScatterChartBubblesExample {
  readonly selected = signal('');
  readonly xAxis: CyrChartXAxis = { title: 'Foot traffic growth', format: { style: 'percent' }, min: 0, max: 0.4 };
  readonly yAxis: CyrChartYAxis = { title: 'Stock-out rate', format: { style: 'percent' }, min: 0, max: 0.2 };
  readonly series: CyrChartSeries[] = [
    {
      name: 'Flagship',
      data: [
        { x: 0.28, y: 0.05, size: 9.2, label: 'Riverside', details: { Region: 'North' } },
        { x: 0.34, y: 0.08, size: 7.6, label: 'Market Hall', details: { Region: 'Center' } },
        { x: 0.22, y: 0.04, size: 8.4, label: 'Harbor Gate', details: { Region: 'East' } },
      ],
    },
    {
      name: 'Neighborhood',
      data: [
        { x: 0.12, y: 0.14, size: 3.1, label: 'Hillcrest', details: { Region: 'North' } },
        { x: 0.08, y: 0.17, size: 2.4, label: 'Linden', details: { Region: 'West' } },
        { x: 0.17, y: 0.11, size: 3.6, label: 'Elm Court', details: { Region: 'Center' } },
        { x: 0.05, y: 0.15, size: 2, label: 'Southpoint', details: { Region: 'South' } },
      ],
    },
    {
      name: 'Pop-up',
      data: [
        { x: 0.38, y: 0.09, size: 1.2, label: 'Dockyard', details: { Region: 'East' } },
        { x: 0.31, y: 0.13, size: 0.9, label: 'Canal Street', details: { Region: 'Center' } },
        { x: 0.26, y: 0.16, size: 1.4, label: 'Old Town', details: { Region: 'West' } },
      ],
    },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'line', value: 0.12, label: 'Stock-out limit', color: '#c43d6b' },
    { type: 'line', axis: 'x', value: 0.2, label: 'Growth goal' },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.scatter-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.scatter-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.scatter-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.scatter-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.scatter-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.scatter-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.scatter-chart.accessibility.escape' },
      { key: 'Enter', descriptionKey: 'components.scatter-chart.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
