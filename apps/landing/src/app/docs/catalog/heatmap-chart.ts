import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'heatmap-chart',
  name: 'Heatmap Chart',
  category: 'charts',
  descriptionKey: 'components.heatmap-chart.description',
  importStatement: `import { CyrHeatmapChartComponent, type CyrHeatmapRange } from '@cyrvane/ui';`,
  selector: 'cyr-heatmap-chart',
  usageHtml: `<cyr-heatmap-chart [xLabels]="columns" [yLabels]="rows" [data]="values" />`,
  api: [
    { name: 'xLabels', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.heatmap-chart.api.xLabels' },
    { name: 'yLabels', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.heatmap-chart.api.yLabels' },
    { name: 'data', type: `(number | null)[][]`, defaultValue: `[]`, descriptionKey: 'components.heatmap-chart.api.data' },
    { name: 'ranges', type: `CyrHeatmapRange[]`, defaultValue: `[]`, descriptionKey: 'components.heatmap-chart.api.ranges' },
    { name: 'colors', type: `[string, string]`, defaultValue: `['var(--color-muted)', palette 1]`, descriptionKey: 'components.heatmap-chart.api.colors' },
    { name: 'min', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.heatmap-chart.api.min' },
    { name: 'max', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.heatmap-chart.api.max' },
    { name: 'values', type: `'auto' | 'always' | 'never'`, defaultValue: `'auto'`, descriptionKey: 'components.heatmap-chart.api.values' },
    { name: 'gap', type: `number`, defaultValue: `2`, descriptionKey: 'components.heatmap-chart.api.gap' },
    { name: 'cellRadius', type: `number`, defaultValue: `3`, descriptionKey: 'components.heatmap-chart.api.cellRadius' },
    { name: 'valueFormat', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.heatmap-chart.api.valueFormat' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.heatmap-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.heatmap-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.heatmap-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.heatmap-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.heatmap-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.heatmap-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.heatmap-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.heatmap-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.heatmap-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.heatmap-chart.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.heatmap-chart.examples.basic.title',
      descriptionKey: 'components.heatmap-chart.examples.basic.description',
      usageHtml: `<cyr-heatmap-chart heading="Library visits by hour" height="22rem" [xLabels]="hours" [yLabels]="days" [data]="visits" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrHeatmapChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-heatmap-chart-basic-example',
  imports: [CyrHeatmapChartComponent],
  templateUrl: './heatmap-chart-basic-example.html',
})
export class HeatmapChartBasicExample {
  readonly hours = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly visits = [
    [10, 23, 35, 32, 48, 43, 22],
    [12, 24, 37, 31, 48, 58, 22],
    [9, 23, 41, 36, 48, 50, 18],
    [12, 26, 49, 37, 49, 66, 23],
    [13, 30, 45, 37, 57, 54, 26],
    [17, 42, 55, 48, 79, 85, 32],
    [11, 37, 45, 42, 56, 61, 24],
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'ranges',
      titleKey: 'components.heatmap-chart.examples.ranges.title',
      descriptionKey: 'components.heatmap-chart.examples.ranges.description',
      usageHtml: `<cyr-heatmap-chart
  heading="Air quality index"
  description="Monthly average by monitoring station."
  height="18rem"
  legend="top"
  [xLabels]="months"
  [yLabels]="stations"
  [data]="index"
  [ranges]="bands"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrHeatmapChartComponent, type CyrHeatmapRange } from '@cyrvane/ui';

@Component({
  selector: 'app-heatmap-chart-ranges-example',
  imports: [CyrHeatmapChartComponent],
  templateUrl: './heatmap-chart-ranges-example.html',
})
export class HeatmapChartRangesExample {
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly stations = ['Harbor', 'Old Town', 'Airport', 'Riverside', 'Hills'];
  readonly bands: CyrHeatmapRange[] = [
    { to: 50, color: '#3f9061', label: 'Good' },
    { to: 100, color: '#b0862a', label: 'Moderate' },
    { to: 150, color: '#e0560f', label: 'Sensitive groups' },
    { to: 200, color: '#c43d6b', label: 'Unhealthy' },
  ];
  readonly index = [
    [126, 123, 120, 81, 79, 85, 110, 98, 84, 89, 127, 138],
    [137, 111, 97, 76, 64, 70, 81, 84, 66, 81, 113, 135],
    [136, 150, 124, 92, 93, 104, 122, 99, 90, 102, 147, 191],
    [110, 100, 71, 58, 58, 61, 59, 60, 54, 61, 94, 116],
    [66, 64, 56, 38, 34, 45, 44, 45, 44, 53, 58, 64],
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'scale',
      titleKey: 'components.heatmap-chart.examples.scale.title',
      descriptionKey: 'components.heatmap-chart.examples.scale.description',
      usageHtml: `<cyr-heatmap-chart
  heading="Ferry punctuality"
  values="always"
  height="14rem"
  [xLabels]="days"
  [yLabels]="routes"
  [data]="onTime"
  [colors]="['var(--color-muted)', '#1d8296']"
  [min]="0.6"
  [max]="1"
  [valueFormat]="{ style: 'percent' }"
  (itemClick)="chosen.set($event.label)"
/>
<p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrHeatmapChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-heatmap-chart-scale-example',
  imports: [CyrHeatmapChartComponent],
  templateUrl: './heatmap-chart-scale-example.html',
})
export class HeatmapChartScaleExample {
  readonly chosen = signal('');
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly routes = ['North pier', 'Island loop', 'Bay express', 'Night line'];
  readonly onTime = [
    [0.63, 0.85, 0.72, 0.65, 0.94, 0.66, 0.88],
    [0.98, 0.69, 0.95, 0.95, 0.67, 0.89, 0.8],
    [0.79, 0.72, 0.82, 0.77, 0.86, 0.76, 0.77],
    [0.62, 0.89, 0.78, 0.85, 0.97, 0.65, null],
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.heatmap-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.heatmap-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.heatmap-chart.accessibility.arrowleft' },
      { key: 'ArrowDown', descriptionKey: 'components.heatmap-chart.accessibility.arrowdown' },
      { key: 'ArrowUp', descriptionKey: 'components.heatmap-chart.accessibility.arrowup' },
      { key: 'Home', descriptionKey: 'components.heatmap-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.heatmap-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.heatmap-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.heatmap-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
