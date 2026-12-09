import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'polar-chart',
  name: 'Polar Chart',
  category: 'charts',
  descriptionKey: 'components.polar-chart.description',
  importStatement: `import { CyrPolarChartComponent, type CyrChartSeries } from '@cyrvane/ui';`,
  selector: 'cyr-polar-chart',
  usageHtml: `<cyr-polar-chart [labels]="labels" [series]="series" />`,
  api: [
    { name: 'labels', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.polar-chart.api.labels' },
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.polar-chart.api.series' },
    { name: 'innerRadius', type: `number`, defaultValue: `0.22`, descriptionKey: 'components.polar-chart.api.innerRadius' },
    { name: 'padAngle', type: `number`, defaultValue: `2`, descriptionKey: 'components.polar-chart.api.padAngle' },
    { name: 'cornerRadius', type: `number`, defaultValue: `3`, descriptionKey: 'components.polar-chart.api.cornerRadius' },
    { name: 'max', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.max' },
    { name: 'levels', type: `number`, defaultValue: `4`, descriptionKey: 'components.polar-chart.api.levels' },
    { name: 'centerValue', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.centerValue' },
    { name: 'centerLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.centerLabel' },
    { name: 'valueFormat', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.valueFormat' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.polar-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.polar-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.polar-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.polar-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.polar-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.polar-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.polar-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.polar-chart.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.polar-chart.examples.basic.title',
      descriptionKey: 'components.polar-chart.examples.basic.description',
      usageHtml: `<cyr-polar-chart heading="Rainfall by month" legend="none" [labels]="months" [series]="series" [valueFormat]="millimeters" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPolarChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-polar-chart-basic-example',
  imports: [CyrPolarChartComponent],
  templateUrl: './polar-chart-basic-example.html',
})
export class PolarChartBasicExample {
  readonly millimeters = (value: number) => \`\${value} mm\`;
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly series: CyrChartSeries[] = [{ name: 'Rainfall', data: [78, 64, 52, 38, 22, 9, 4, 7, 18, 41, 66, 84] }];
}
`,
      keyboard: [],
    },
    {
      id: 'stacked',
      titleKey: 'components.polar-chart.examples.stacked.title',
      descriptionKey: 'components.polar-chart.examples.stacked.description',
      usageHtml: `<cyr-polar-chart
  heading="Harbor throughput"
  description="Containers handled per berth, split into import, export and transshipment."
  height="24rem"
  centerValue="48%"
  centerLabel="import"
  [labels]="berths"
  [series]="series"
  [innerRadius]="0.24"
  [valueFormat]="containers"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPolarChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-polar-chart-stacked-example',
  imports: [CyrPolarChartComponent],
  templateUrl: './polar-chart-stacked-example.html',
})
export class PolarChartStackedExample {
  readonly containers: Intl.NumberFormatOptions = { notation: 'compact' };
  readonly berths = ['Berth 1', 'Berth 2', 'Berth 3', 'Berth 4', 'Berth 5', 'Berth 6', 'Berth 7', 'Berth 8'];
  readonly series: CyrChartSeries[] = [
    { name: 'Import', data: [4200, 3800, 5100, 2900, 4600, 3300, 5700, 4000] },
    { name: 'Export', data: [3100, 3600, 2400, 4000, 2800, 3500, 2200, 3000] },
    { name: 'Transshipment', data: [1200, 1800, 900, 2100, 1500, 1100, 1900, 1400] },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.polar-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.polar-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.polar-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.polar-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.polar-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.polar-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.polar-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
