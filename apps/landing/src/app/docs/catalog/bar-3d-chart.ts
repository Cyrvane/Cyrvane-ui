import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'bar-3d-chart',
  name: 'Bar 3D Chart',
  category: 'charts',
  descriptionKey: 'components.bar-3d-chart.description',
  importStatement: `import { CyrBar3dChartComponent } from '@cyrvane/ui';`,
  selector: 'cyr-bar-3d-chart',
  usageHtml: `<cyr-bar-3d-chart [columns]="columns" [rows]="rows" [values]="values" />`,
  api: [
    { name: 'columns', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.bar-3d-chart.api.columns' },
    { name: 'rows', type: `string[]`, defaultValue: `[]`, descriptionKey: 'components.bar-3d-chart.api.rows' },
    { name: 'values', type: `(number | null)[][]`, defaultValue: `[]`, descriptionKey: 'components.bar-3d-chart.api.values' },
    { name: 'columnsTitle', type: `string`, defaultValue: `''`, descriptionKey: 'components.bar-3d-chart.api.columnsTitle' },
    { name: 'rowsTitle', type: `string`, defaultValue: `''`, descriptionKey: 'components.bar-3d-chart.api.rowsTitle' },
    { name: 'valueAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-3d-chart.api.valueAxis' },
    { name: 'colorBy', type: `'series' | 'value'`, defaultValue: `'value'`, descriptionKey: 'components.bar-3d-chart.api.colorBy' },
    { name: 'colorScale', type: `string[]`, defaultValue: `CYR_CHART_3D_SCALE`, descriptionKey: 'components.bar-3d-chart.api.colorScale' },
    { name: 'barSize', type: `number`, defaultValue: `0.7`, descriptionKey: 'components.bar-3d-chart.api.barSize' },
    { name: 'yaw', type: `number`, defaultValue: `35`, descriptionKey: 'components.bar-3d-chart.api.yaw' },
    { name: 'pitch', type: `number`, defaultValue: `24`, descriptionKey: 'components.bar-3d-chart.api.pitch' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-3d-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-3d-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bar-3d-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.bar-3d-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'26rem'`, descriptionKey: 'components.bar-3d-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.bar-3d-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.bar-3d-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.bar-3d-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.bar-3d-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.bar-3d-chart.emitters.itemClick' },
  ],
  methods: [
    { name: 'zoomBy', parameters: `(factor: number)`, descriptionKey: 'components.bar-3d-chart.methods.zoomBy' },
    { name: 'rotate', parameters: `(dYaw: number, dPitch: number)`, descriptionKey: 'components.bar-3d-chart.methods.rotate' },
    { name: 'resetView', parameters: `()`, descriptionKey: 'components.bar-3d-chart.methods.resetView' },
  ],
  interfaces: [
    {
      name: 'CyrChart3dAxis',
      descriptionKey: 'components.bar-3d-chart.interfaces.axis.description',
      props: [
        { name: 'title', type: `string | undefined`, descriptionKey: 'components.bar-3d-chart.interfaces.axis.title' },
        { name: 'min', type: `number | undefined`, descriptionKey: 'components.bar-3d-chart.interfaces.axis.min' },
        { name: 'max', type: `number | undefined`, descriptionKey: 'components.bar-3d-chart.interfaces.axis.max' },
        { name: 'format', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, descriptionKey: 'components.bar-3d-chart.interfaces.axis.format' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.bar-3d-chart.examples.basic.title',
      descriptionKey: 'components.bar-3d-chart.examples.basic.description',
      usageHtml: `<cyr-bar-3d-chart
  heading="Café orders"
  description="Orders per hour over a week."
  columnsTitle="Hour"
  rowsTitle="Day"
  [columns]="hours"
  [rows]="days"
  [values]="orders"
  [valueAxis]="{ title: 'Orders' }"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrBar3dChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-bar-3d-chart-basic-example',
  imports: [CyrBar3dChartComponent],
  templateUrl: './bar-3d-chart-basic-example.html',
})
export class Bar3dChartBasicExample {
  readonly hours = ['7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18'];
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  // A breakfast and a lunch rush; at the weekend both come later and the morning is busier.
  readonly orders = this.days.map((_, day) =>
    this.hours.map((_, hour) => {
      const weekend = day >= 5;
      const breakfast = Math.exp(-((hour - (weekend ? 3 : 1)) ** 2) / 2) * (weekend ? 70 : 55);
      const lunch = Math.exp(-((hour - (weekend ? 7 : 6)) ** 2) / 1.5) * 48;
      return Math.round(8 + breakfast + lunch + ((day * 7 + hour * 3) % 6));
    }),
  );
}
`,
      keyboard: [],
    },
    {
      id: 'rows',
      titleKey: 'components.bar-3d-chart.examples.rows.title',
      descriptionKey: 'components.bar-3d-chart.examples.rows.description',
      usageHtml: `<cyr-bar-3d-chart
  heading="Sales by region"
  colorBy="series"
  columnsTitle="Quarter"
  [barSize]="0.55"
  [columns]="quarters"
  [rows]="regions"
  [values]="sales"
  [valueAxis]="{ title: 'Sales', format: { style: 'currency', currency: 'USD', notation: 'compact' } }"
  (itemClick)="chosen.set($event.label)"
/>
<p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrBar3dChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-bar-3d-chart-rows-example',
  imports: [CyrBar3dChartComponent],
  templateUrl: './bar-3d-chart-rows-example.html',
})
export class Bar3dChartRowsExample {
  readonly chosen = signal('');
  readonly quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  readonly regions = ['North', 'South', 'East', 'West'];
  readonly sales = [
    [182000, 204000, 231000, 268000],
    [145000, 139000, 162000, 190000],
    [98000, 121000, 134000, 151000],
    [76000, 88000, 97000, 124000],
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.bar-3d-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.bar-3d-chart.accessibility.arrowright-arrowleft' },
      { key: 'Home / End', descriptionKey: 'components.bar-3d-chart.accessibility.home-end' },
      { key: 'Shift + Arrows', descriptionKey: 'components.bar-3d-chart.accessibility.shift-arrows' },
      { key: '+ / -', descriptionKey: 'components.bar-3d-chart.accessibility.' },
      { key: '0', descriptionKey: 'components.bar-3d-chart.accessibility.0' },
      { key: 'Enter', descriptionKey: 'components.bar-3d-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.bar-3d-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
