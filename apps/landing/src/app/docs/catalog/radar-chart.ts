import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'radar-chart',
  name: 'Radar Chart',
  category: 'charts',
  descriptionKey: 'components.radar-chart.description',
  importStatement: `import { CyrRadarChartComponent, type CyrChartSeries } from '@cyrvane/ui';`,
  selector: 'cyr-radar-chart',
  usageHtml: `<cyr-radar-chart [axes]="axes" [series]="series" />`,
  api: [
    { name: 'axes', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.radar-chart.api.axes' },
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.radar-chart.api.series' },
    { name: 'max', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.radar-chart.api.max' },
    { name: 'levels', type: `number`, defaultValue: `4`, descriptionKey: 'components.radar-chart.api.levels' },
    { name: 'shape', type: `'polygon' | 'circle'`, defaultValue: `'polygon'`, descriptionKey: 'components.radar-chart.api.shape' },
    { name: 'markers', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.radar-chart.api.markers' },
    { name: 'valueFormat', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.radar-chart.api.valueFormat' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.radar-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.radar-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.radar-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.radar-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.radar-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.radar-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.radar-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.radar-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.radar-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.radar-chart.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.radar-chart.examples.basic.title',
      descriptionKey: 'components.radar-chart.examples.basic.description',
      usageHtml: `<cyr-radar-chart heading="Coffee tasting profile" [axes]="axes" [series]="series" [max]="10" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrRadarChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-radar-chart-basic-example',
  imports: [CyrRadarChartComponent],
  templateUrl: './radar-chart-basic-example.html',
})
export class RadarChartBasicExample {
  readonly axes = ['Acidity', 'Body', 'Sweetness', 'Aroma', 'Finish', 'Balance'];
  readonly series: CyrChartSeries[] = [
    { name: 'Washed', data: [9, 5, 7, 9, 7, 8] },
    { name: 'Natural', data: [4, 8, 8, 6, 6, 7] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'benchmark',
      titleKey: 'components.radar-chart.examples.benchmark.title',
      descriptionKey: 'components.radar-chart.examples.benchmark.description',
      usageHtml: `<cyr-radar-chart
  heading="Field robot evaluation"
  description="Prototype against the spec sheet and the previous generation."
  height="24rem"
  shape="circle"
  legend="top"
  [axes]="criteria"
  [series]="series"
  [max]="100"
  [valueFormat]="points"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrRadarChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-radar-chart-benchmark-example',
  imports: [CyrRadarChartComponent],
  templateUrl: './radar-chart-benchmark-example.html',
})
export class RadarChartBenchmarkExample {
  readonly points = (value: number) => \`\${value} pts\`;
  readonly criteria = ['Payload', 'Battery life', 'Navigation', 'Weatherproofing', 'Repairability', 'Noise', 'Cost per hour'];
  readonly series: CyrChartSeries[] = [
    { name: 'Prototype', data: [78, 64, 88, 52, 71, 83, 58] },
    { name: 'Spec sheet', dash: 'dashed', opacity: 0, data: [80, 80, 85, 75, 70, 75, 70] },
    { name: 'Previous generation', data: [62, 48, 70, 66, 44, 59, 72] },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.radar-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.radar-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.radar-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.radar-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.radar-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.radar-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.radar-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
