import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'bar-chart',
  name: 'Bar Chart',
  category: 'charts',
  descriptionKey: 'components.bar-chart.description',
  importStatement: `import { CyrBarChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-bar-chart',
  usageHtml: `<cyr-bar-chart [labels]="labels" [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.bar-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.bar-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.bar-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.bar-chart.api.yAxis' },
    { name: 'y2Axis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.bar-chart.api.y2Axis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.bar-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.bar-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.bar-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.bar-chart.api.tooltip' },
    { name: 'tooltipMode', type: `'auto' | 'labels' | 'panel'`, defaultValue: `'auto'`, descriptionKey: 'components.bar-chart.api.tooltipMode' },
    { name: 'barRadius', type: `number`, defaultValue: `4`, descriptionKey: 'components.bar-chart.api.barRadius' },
    { name: 'barWidth', type: `number`, defaultValue: `0.7`, descriptionKey: 'components.bar-chart.api.barWidth' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.bar-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.bar-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.bar-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.bar-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'grouped',
      titleKey: 'components.bar-chart.examples.grouped.title',
      descriptionKey: 'components.bar-chart.examples.grouped.description',
      usageHtml: `<cyr-bar-chart heading="Harvest by plot" [labels]="seasons" [series]="series" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrBarChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-bar-chart-grouped-example',
  imports: [CyrBarChartComponent],
  templateUrl: './bar-chart-grouped-example.html',
})
export class BarChartGroupedExample {
  readonly seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
  readonly series: CyrChartSeries[] = [
    { name: 'Orchard', data: [240, 510, 430, 90] },
    { name: 'Greenhouse', data: [310, 360, 340, 290] },
    { name: 'Open field', data: [180, 620, 470, 40] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'stacked',
      titleKey: 'components.bar-chart.examples.stacked.title',
      descriptionKey: 'components.bar-chart.examples.stacked.description',
      usageHtml: `<cyr-bar-chart
  heading="Library loans"
  description="Daily loans by format."
  height="22rem"
  [labels]="days"
  [series]="series"
  [annotations]="annotations"
  [barWidth]="0.6"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrBarChartComponent, type CyrChartSeries, type CyrChartAnnotation } from '@cyrvane/ui';

@Component({
  selector: 'app-bar-chart-stacked-example',
  imports: [CyrBarChartComponent],
  templateUrl: './bar-chart-stacked-example.html',
})
export class BarChartStackedExample {
  readonly days = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));
  readonly series: CyrChartSeries[] = [
    { name: 'Print', stack: 'loans', data: [64, 70, 68, 75, 81, 96, 104, 66, 72, 78, 80, 92, 101, 110] },
    { name: 'E-books', stack: 'loans', data: [26, 29, 31, 27, 35, 41, 44, 30, 32, 36, 34, 42, 47, 51] },
    { name: 'Comics', stack: 'loans', data: [18, 16, 20, 22, 19, 34, 38, 17, 21, 20, 24, 31, 36, 40] },
    { name: 'Audiobooks', stack: 'loans', data: [12, 15, 10, 18, 21, 25, 30, 14, 13, 17, 19, 23, 28, 33] },
  ];
  readonly annotations: CyrChartAnnotation[] = [{ type: 'line', value: 200, label: 'Return desk capacity' }];
}
`,
      keyboard: [],
    },
    {
      id: 'negative',
      titleKey: 'components.bar-chart.examples.negative.title',
      descriptionKey: 'components.bar-chart.examples.negative.description',
      usageHtml: `<cyr-bar-chart heading="Reservoir balance" legend="none" [labels]="months" [series]="series" [yAxis]="yAxis" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrBarChartComponent, type CyrChartSeries, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-bar-chart-negative-example',
  imports: [CyrBarChartComponent],
  templateUrl: './bar-chart-negative-example.html',
})
export class BarChartNegativeExample {
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly yAxis: CyrChartYAxis = { format: (value) => \`\${value} ML\` };
  readonly series: CyrChartSeries[] = [
    {
      name: 'Net inflow',
      data: [42, 35, 18, -6, -24, -38, -45, -31, -12, 9, 27, 46].map((y) => ({ y, color: y < 0 ? '#c43d6b' : '#1d8296' })),
    },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.bar-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.bar-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.bar-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.bar-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.bar-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.bar-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.bar-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
