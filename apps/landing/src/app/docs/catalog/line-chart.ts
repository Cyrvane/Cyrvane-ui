import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'line-chart',
  name: 'Line Chart',
  category: 'charts',
  descriptionKey: 'components.line-chart.description',
  importStatement: `import { CyrLineChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-line-chart',
  usageHtml: `<cyr-line-chart [labels]="labels" [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.line-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.line-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.line-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.line-chart.api.yAxis' },
    { name: 'y2Axis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.line-chart.api.y2Axis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.line-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.line-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.line-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.line-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.line-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.line-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.line-chart.api.tooltip' },
    { name: 'tooltipMode', type: `'auto' | 'labels' | 'panel'`, defaultValue: `'auto'`, descriptionKey: 'components.line-chart.api.tooltipMode' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.line-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.line-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.line-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.line-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.line-chart.examples.basic.title',
      descriptionKey: 'components.line-chart.examples.basic.description',
      usageHtml: `<cyr-line-chart heading="Weekly bike rentals" [labels]="days" [series]="series" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrLineChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-line-chart-basic-example',
  imports: [CyrLineChartComponent],
  templateUrl: './line-chart-basic-example.html',
})
export class LineChartBasicExample {
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly series: CyrChartSeries[] = [
    { name: 'E-bikes', data: [86, 94, 102, 97, 128, 174, 161], markers: true },
    { name: 'Classic', data: [58, 61, 55, 63, 79, 118, 109], markers: true, dash: 'dashed' },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'area',
      titleKey: 'components.line-chart.examples.area.title',
      descriptionKey: 'components.line-chart.examples.area.description',
      usageHtml: `<cyr-line-chart
  heading="Solar output"
  description="Monthly generation by site, stacked."
  [labels]="months"
  [series]="series"
  [yAxis]="yAxis"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrLineChartComponent, type CyrChartSeries, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-line-chart-area-example',
  imports: [CyrLineChartComponent],
  templateUrl: './line-chart-area-example.html',
})
export class LineChartAreaExample {
  readonly months = Array.from({ length: 12 }, (_, i) => new Date(2025, i, 1));
  readonly yAxis: CyrChartYAxis = { format: (value) => \`\${value} MWh\` };
  readonly series: CyrChartSeries[] = [
    { name: 'Field array', type: 'area', stack: 'sites', data: [30, 38, 54, 68, 81, 90, 94, 86, 70, 50, 34, 27] },
    { name: 'Rooftops', type: 'area', stack: 'sites', data: [12, 15, 22, 28, 34, 38, 40, 36, 29, 21, 14, 11] },
    { name: 'Carport', type: 'area', stack: 'sites', data: [8, 10, 14, 18, 22, 25, 26, 24, 19, 13, 9, 7] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'annotations',
      titleKey: 'components.line-chart.examples.annotations.title',
      descriptionKey: 'components.line-chart.examples.annotations.description',
      usageHtml: `<cyr-line-chart
  heading="City cycling index"
  description="Four mobility metrics indexed to 100, with the pilot, winter and expansion phases."
  height="24rem"
  [labels]="months"
  [series]="series"
  [annotations]="annotations"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrLineChartComponent, type CyrChartSeries, type CyrChartAnnotation } from '@cyrvane/ui';

@Component({
  selector: 'app-line-chart-annotations-example',
  imports: [CyrLineChartComponent],
  templateUrl: './line-chart-annotations-example.html',
})
export class LineChartAnnotationsExample {
  readonly months = Array.from({ length: 18 }, (_, i) => new Date(2024, 3 + i, 1));
  readonly series: CyrChartSeries[] = [
    { name: 'Trips', type: 'area', data: [100, 98, 106, 118, 131, 149, 162, 171, 166, 158, 140, 127, 135, 152, 178, 196, 214, 223] },
    { name: 'Active riders', data: [100, 101, 104, 110, 118, 127, 139, 146, 149, 147, 141, 136, 140, 151, 166, 179, 188, 197] },
    { name: 'Station uptime', dash: 'dashed', data: [100, 100, 99, 101, 102, 103, 103, 104, 102, 99, 95, 93, 97, 101, 104, 106, 107, 107] },
    { name: 'Repair tickets', dash: 'dotted', data: [100, 108, 115, 124, 119, 111, 104, 97, 93, 101, 122, 138, 126, 109, 98, 92, 88, 85] },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'band', from: new Date(2024, 3, 1), to: new Date(2024, 6, 1), label: 'Pilot districts', color: '#1d8296' },
    { type: 'band', from: new Date(2024, 10, 1), to: new Date(2025, 2, 1), label: 'Winter service', color: '#3f78c9' },
    { type: 'band', from: new Date(2025, 4, 1), to: new Date(2025, 8, 1), label: 'Network expansion', color: '#b0862a' },
    { type: 'line', value: 100, label: 'Indexed baseline' },
    { type: 'point', x: new Date(2024, 7, 1), y: 131, label: 'New lanes open', detail: '+31 pts', color: '#7c5cc4' },
    { type: 'point', x: new Date(2025, 2, 1), y: 138, label: 'Winter repairs peak', detail: '138 index', color: '#c43d6b' },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'curves',
      titleKey: 'components.line-chart.examples.curves.title',
      descriptionKey: 'components.line-chart.examples.curves.description',
      usageHtml: `<cyr-line-chart heading="Charging station queue" [labels]="hours" [series]="series" legend="bottom" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrLineChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-line-chart-curves-example',
  imports: [CyrLineChartComponent],
  templateUrl: './line-chart-curves-example.html',
})
export class LineChartCurvesExample {
  readonly hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  readonly series: CyrChartSeries[] = [
    { name: 'Chargers free', curve: 'step', data: [12, 11, 9, 6, 5, 7, 8, 6, 4, 3] },
    { name: 'Cars waiting', curve: 'linear', markers: true, data: [0, 1, 3, 6, null, null, 5, 7, 9, 11] },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.line-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.line-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.line-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.line-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.line-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.line-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.line-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
