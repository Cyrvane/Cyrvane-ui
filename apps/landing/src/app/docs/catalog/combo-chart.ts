import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'combo-chart',
  name: 'Combo Chart',
  category: 'charts',
  descriptionKey: 'components.combo-chart.description',
  importStatement: `import { CyrComboChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-combo-chart',
  usageHtml: `<cyr-combo-chart [labels]="labels" [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.combo-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.combo-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.combo-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.combo-chart.api.yAxis' },
    { name: 'y2Axis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.combo-chart.api.y2Axis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.combo-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.combo-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.combo-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.combo-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.combo-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.combo-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.combo-chart.api.tooltip' },
    { name: 'tooltipMode', type: `'auto' | 'labels' | 'panel'`, defaultValue: `'auto'`, descriptionKey: 'components.combo-chart.api.tooltipMode' },
    { name: 'barRadius', type: `number`, defaultValue: `4`, descriptionKey: 'components.combo-chart.api.barRadius' },
    { name: 'barWidth', type: `number`, defaultValue: `0.7`, descriptionKey: 'components.combo-chart.api.barWidth' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.combo-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.combo-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.combo-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.combo-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.combo-chart.examples.basic.title',
      descriptionKey: 'components.combo-chart.examples.basic.description',
      usageHtml: `<cyr-combo-chart heading="Rainfall and reservoir level" [labels]="weeks" [series]="series" [y2Axis]="y2Axis" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrComboChartComponent, type CyrChartSeries, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-combo-chart-basic-example',
  imports: [CyrComboChartComponent],
  templateUrl: './combo-chart-basic-example.html',
})
export class ComboChartBasicExample {
  readonly weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'];
  readonly y2Axis: CyrChartYAxis = { format: { style: 'percent' } };
  readonly series: CyrChartSeries[] = [
    { name: 'Rainfall (mm)', data: [34, 12, 48, 61, 9, 27] },
    { name: 'Fill level', type: 'line', axis: 'right', markers: true, data: [0.62, 0.6, 0.66, 0.74, 0.71, 0.72] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'dual-axis',
      titleKey: 'components.combo-chart.examples.dual-axis.title',
      descriptionKey: 'components.combo-chart.examples.dual-axis.description',
      usageHtml: `<cyr-combo-chart
  heading="Roastery operations"
  description="Coffee roasted by line beside roast yield and on-time shipping."
  height="24rem"
  [labels]="months"
  [series]="series"
  [yAxis]="yAxis"
  [y2Axis]="y2Axis"
  [annotations]="annotations"
  [barWidth]="0.55"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrComboChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-combo-chart-dual-axis-example',
  imports: [CyrComboChartComponent],
  templateUrl: './combo-chart-dual-axis-example.html',
})
export class ComboChartDualAxisExample {
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly yAxis: CyrChartYAxis = { title: 'Roasted', format: (value) => \`\${value / 1000} t\` };
  readonly y2Axis: CyrChartYAxis = { title: 'Yield and on-time', min: 0.7, max: 1, format: { style: 'percent' } };
  readonly series: CyrChartSeries[] = [
    { name: 'Espresso', stack: 'roast', data: [3200, 3350, 3600, 3480, 3900, 4100, 4300, 4250, 4050, 4600, 4800, 5200] },
    { name: 'Filter', stack: 'roast', data: [1800, 1900, 2050, 2200, 2400, 2550, 2700, 2650, 2500, 2900, 3050, 3300] },
    { name: 'Decaf', stack: 'roast', data: [400, 420, 460, 450, 500, 540, 580, 560, 530, 610, 650, 720] },
    { name: 'Roast yield', type: 'line', axis: 'right', data: [0.82, 0.83, 0.83, 0.84, 0.85, 0.84, 0.86, 0.86, 0.85, 0.87, 0.87, 0.88] },
    { name: 'On-time shipping', type: 'line', axis: 'right', dash: 'dashed', data: [0.88, 0.9, 0.86, 0.91, 0.93, 0.92, 0.94, 0.9, 0.89, 0.95, 0.96, 0.97] },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'band', from: 'Oct', to: 'Dec', label: 'Holiday season', color: '#b0862a' },
    { type: 'line', axis: 'y2', value: 0.9, label: 'Shipping goal' },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.combo-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.combo-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.combo-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.combo-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.combo-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.combo-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.combo-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
