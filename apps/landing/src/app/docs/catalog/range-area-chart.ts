import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'range-area-chart',
  name: 'Range Area Chart',
  category: 'charts',
  descriptionKey: 'components.range-area-chart.description',
  importStatement: `import { CyrRangeAreaChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-range-area-chart',
  usageHtml: `<cyr-range-area-chart [labels]="labels" [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.range-area-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.range-area-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.range-area-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.range-area-chart.api.yAxis' },
    { name: 'y2Axis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.range-area-chart.api.y2Axis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.range-area-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.range-area-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.range-area-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.range-area-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.range-area-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.range-area-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.range-area-chart.api.tooltip' },
    { name: 'tooltipMode', type: `'auto' | 'labels' | 'panel'`, defaultValue: `'auto'`, descriptionKey: 'components.range-area-chart.api.tooltipMode' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.range-area-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.range-area-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.range-area-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.range-area-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.range-area-chart.examples.basic.title',
      descriptionKey: 'components.range-area-chart.examples.basic.description',
      usageHtml: `<cyr-range-area-chart heading="Greenhouse humidity" [labels]="days" [series]="series" [yAxis]="yAxis" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrRangeAreaChartComponent, type CyrChartSeries, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-range-area-chart-basic-example',
  imports: [CyrRangeAreaChartComponent],
  templateUrl: './range-area-chart-basic-example.html',
})
export class RangeAreaChartBasicExample {
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly yAxis: CyrChartYAxis = { format: (value) => \`\${value}%\` };
  readonly series: CyrChartSeries[] = [
    { name: 'Low to high', data: [{ low: 58, high: 74 }, { low: 61, high: 79 }, { low: 55, high: 70 }, { low: 63, high: 82 }, { low: 66, high: 85 }, { low: 60, high: 76 }, { low: 57, high: 72 }] },
    { name: 'Average', type: 'line', markers: true, data: [66, 70, 62.5, 72.5, 75.5, 68, 64.5] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'corridor',
      titleKey: 'components.range-area-chart.examples.corridor.title',
      descriptionKey: 'components.range-area-chart.examples.corridor.description',
      usageHtml: `<cyr-range-area-chart
  heading="River level at the north gauge"
  description="Seasonal envelope and normal band of the water level, with the flood alert."
  height="24rem"
  [labels]="days"
  [series]="series"
  [yAxis]="yAxis"
  [annotations]="annotations"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrRangeAreaChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-range-area-chart-corridor-example',
  imports: [CyrRangeAreaChartComponent],
  templateUrl: './range-area-chart-corridor-example.html',
})
export class RangeAreaChartCorridorExample {
  readonly days = Array.from({ length: 22 }, (_, i) => new Date(2025, 9, 1 + i));
  readonly yAxis: CyrChartYAxis = { min: 0, max: 6, format: (value) => \`\${value.toFixed(1)} m\` };
  private readonly level = [1.8, 1.9, 2.1, 2, 2.3, 2.7, 3.1, 3.6, 3.9, 3.7, 3.4, 3, 2.8, 2.9, 3.2, 3.5, 3.8, 4.1, 3.9, 3.6, 3.3, 3.1];
  readonly series: CyrChartSeries[] = [
    { name: 'Seasonal envelope', color: '#3f78c9', opacity: 0.18, data: this.level.map((value) => ({ low: value - 0.9, high: value + 1.1 })) },
    { name: 'Normal band', color: '#1d8296', opacity: 0.3, data: this.level.map((value) => ({ low: value - 0.4, high: value + 0.5 })) },
    { name: 'Measured', type: 'line', color: '#e0560f', markers: true, data: this.level.map((value, i) => (i <= 14 ? value : null)) },
    { name: 'Forecast', type: 'line', color: '#7c5cc4', dash: 'dashed', data: this.level.map((value, i) => (i >= 14 ? value : null)) },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'band', from: this.days[5], to: this.days[9], label: 'Gate maintenance', color: '#b0862a' },
    { type: 'line', value: 5, label: 'Flood alert', color: '#c43d6b' },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.range-area-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.range-area-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.range-area-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.range-area-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.range-area-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.range-area-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.range-area-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
