import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'waterfall-chart',
  name: 'Waterfall Chart',
  category: 'charts',
  descriptionKey: 'components.waterfall-chart.description',
  importStatement: `import { CyrWaterfallChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-waterfall-chart',
  usageHtml: `<cyr-waterfall-chart [labels]="labels" [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.waterfall-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.waterfall-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.waterfall-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.waterfall-chart.api.yAxis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.waterfall-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.waterfall-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.waterfall-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.waterfall-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.waterfall-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.waterfall-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.waterfall-chart.api.tooltip' },
    { name: 'tooltipMode', type: `'auto' | 'labels' | 'panel'`, defaultValue: `'auto'`, descriptionKey: 'components.waterfall-chart.api.tooltipMode' },
    { name: 'barRadius', type: `number`, defaultValue: `4`, descriptionKey: 'components.waterfall-chart.api.barRadius' },
    { name: 'barWidth', type: `number`, defaultValue: `0.7`, descriptionKey: 'components.waterfall-chart.api.barWidth' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.waterfall-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.waterfall-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.waterfall-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.waterfall-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.waterfall-chart.examples.basic.title',
      descriptionKey: 'components.waterfall-chart.examples.basic.description',
      usageHtml: `<cyr-waterfall-chart
  heading="Café profit bridge"
  description="From last year's profit to this year's, by driver."
  legend="none"
  [labels]="drivers"
  [series]="series"
  [yAxis]="yAxis"
  [annotations]="annotations"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrWaterfallChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-waterfall-chart-basic-example',
  imports: [CyrWaterfallChartComponent],
  templateUrl: './waterfall-chart-basic-example.html',
})
export class WaterfallChartBasicExample {
  readonly drivers = ['Last year', 'Beans', 'Pastry', 'Catering', 'Rent', 'Staff', 'Equipment', 'This year'];
  readonly yAxis: CyrChartYAxis = { format: (value) => \`€\${value}K\` };
  readonly series: CyrChartSeries[] = [
    {
      name: 'Profit',
      data: [{ y: 180, total: true }, 46, 22, 31, -38, -54, -17, { y: 170, total: true }],
    },
  ];
  readonly annotations: CyrChartAnnotation[] = [{ type: 'line', value: 180, label: 'Last year' }];
}
`,
      keyboard: [],
    },
    {
      id: 'budget',
      titleKey: 'components.waterfall-chart.examples.budget.title',
      descriptionKey: 'components.waterfall-chart.examples.budget.description',
      usageHtml: `<cyr-waterfall-chart heading="Expedition budget" legend="none" [labels]="steps" [series]="series" [barWidth]="0.5" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrWaterfallChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-waterfall-chart-budget-example',
  imports: [CyrWaterfallChartComponent],
  templateUrl: './waterfall-chart-budget-example.html',
})
export class WaterfallChartBudgetExample {
  readonly steps = ['Raised', 'Gear', 'Travel', 'Permits', 'Committed', 'Sponsors', 'Insurance', 'Left'];
  readonly series: CyrChartSeries[] = [
    {
      name: 'Budget',
      color: '#7c5cc4',
      data: [{ y: 120, total: true }, -34, -28, -9, { y: 49, total: true }, 22, -14, { y: 57, total: true }],
    },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.waterfall-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.waterfall-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.waterfall-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.waterfall-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.waterfall-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.waterfall-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.waterfall-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
