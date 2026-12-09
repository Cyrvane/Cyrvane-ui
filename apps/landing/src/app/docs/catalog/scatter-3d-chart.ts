import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'scatter-3d-chart',
  name: 'Scatter 3D Chart',
  category: 'charts',
  descriptionKey: 'components.scatter-3d-chart.description',
  importStatement: `import { CyrScatter3dChartComponent, type CyrScatter3dSeries } from '@cyrvane/ui';`,
  selector: 'cyr-scatter-3d-chart',
  usageHtml: `<cyr-scatter-3d-chart [series]="series" />`,
  api: [
    { name: 'series', type: `CyrScatter3dSeries[]`, defaultValue: `[]`, descriptionKey: 'components.scatter-3d-chart.api.series' },
    { name: 'xAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-3d-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-3d-chart.api.yAxis' },
    { name: 'zAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-3d-chart.api.zAxis' },
    { name: 'pointSize', type: `number`, defaultValue: `1`, descriptionKey: 'components.scatter-3d-chart.api.pointSize' },
    { name: 'colorBy', type: `'series' | 'value'`, defaultValue: `'series'`, descriptionKey: 'components.scatter-3d-chart.api.colorBy' },
    { name: 'colorScale', type: `string[]`, defaultValue: `CYR_CHART_3D_SCALE`, descriptionKey: 'components.scatter-3d-chart.api.colorScale' },
    { name: 'yaw', type: `number`, defaultValue: `35`, descriptionKey: 'components.scatter-3d-chart.api.yaw' },
    { name: 'pitch', type: `number`, defaultValue: `24`, descriptionKey: 'components.scatter-3d-chart.api.pitch' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-3d-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-3d-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scatter-3d-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.scatter-3d-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'26rem'`, descriptionKey: 'components.scatter-3d-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.scatter-3d-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.scatter-3d-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.scatter-3d-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.scatter-3d-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.scatter-3d-chart.emitters.itemClick' },
  ],
  methods: [
    { name: 'zoomBy', parameters: `(factor: number)`, descriptionKey: 'components.scatter-3d-chart.methods.zoomBy' },
    { name: 'rotate', parameters: `(dYaw: number, dPitch: number)`, descriptionKey: 'components.scatter-3d-chart.methods.rotate' },
    { name: 'resetView', parameters: `()`, descriptionKey: 'components.scatter-3d-chart.methods.resetView' },
  ],
  interfaces: [
    {
      name: 'CyrScatter3dSeries',
      descriptionKey: 'components.scatter-3d-chart.interfaces.series.description',
      props: [
        { name: 'name', type: `string`, descriptionKey: 'components.scatter-3d-chart.interfaces.series.name' },
        { name: 'data', type: `CyrScatter3dPoint[]`, descriptionKey: 'components.scatter-3d-chart.interfaces.series.data' },
        { name: 'color', type: `string | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.series.color' },
      ],
    },
    {
      name: 'CyrScatter3dPoint',
      descriptionKey: 'components.scatter-3d-chart.interfaces.point.description',
      props: [
        { name: 'x, y, z', type: `number`, descriptionKey: 'components.scatter-3d-chart.interfaces.point.xyz' },
        { name: 'size', type: `number | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.point.size' },
        { name: 'label', type: `string | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.point.label' },
        { name: 'details', type: `Record<string, string | number> | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.point.details' },
      ],
    },
    {
      name: 'CyrChart3dAxis',
      descriptionKey: 'components.scatter-3d-chart.interfaces.axis.description',
      props: [
        { name: 'title', type: `string | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.axis.title' },
        { name: 'min', type: `number | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.axis.min' },
        { name: 'max', type: `number | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.axis.max' },
        { name: 'format', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, descriptionKey: 'components.scatter-3d-chart.interfaces.axis.format' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.scatter-3d-chart.examples.basic.title',
      descriptionKey: 'components.scatter-3d-chart.examples.basic.description',
      usageHtml: `<cyr-scatter-3d-chart
  heading="Orchard harvest"
  description="Each point is a tree: soil moisture, average temperature and yield."
  [series]="orchards"
  [xAxis]="moisture"
  [yAxis]="temperature"
  [zAxis]="harvest"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrScatter3dChartComponent, type CyrChart3dAxis, type CyrScatter3dSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-scatter-3d-chart-basic-example',
  imports: [CyrScatter3dChartComponent],
  templateUrl: './scatter-3d-chart-basic-example.html',
})
export class Scatter3dChartBasicExample {
  readonly moisture: CyrChart3dAxis = { title: 'Moisture', format: (value) => \`\${value}%\` };
  readonly temperature: CyrChart3dAxis = { title: 'Temperature', format: (value) => \`\${value} °C\` };
  readonly harvest: CyrChart3dAxis = { title: 'Yield', format: (value) => \`\${value} kg\` };
  readonly orchards: CyrScatter3dSeries[] = ['North', 'River', 'Hill'].map((name, s) => ({
    name,
    data: Array.from({ length: 48 }, (_, i) => {
      const x = 18 + ((i * 37 + s * 11) % 40);
      const y = 14 + ((i * 53 + s * 7) % 16);
      const z = Math.round(24 + x * 0.9 + y * 1.4 - Math.abs(x - 38) * 0.8 + s * 7 + Math.sin(i * 1.7) * 4);
      return { x, y, z, label: \`Tree \${i + 1}\` };
    }),
  }));
}
`,
      keyboard: [],
    },
    {
      id: 'value',
      titleKey: 'components.scatter-3d-chart.examples.value.title',
      descriptionKey: 'components.scatter-3d-chart.examples.value.description',
      usageHtml: `<cyr-scatter-3d-chart
  heading="Hill survey"
  description="600 survey points, colored by altitude."
  colorBy="value"
  [pointSize]="0.8"
  [yaw]="-30"
  [pitch]="30"
  [series]="survey"
  [xAxis]="{ title: 'East (m)' }"
  [yAxis]="{ title: 'North (m)' }"
  [zAxis]="{ title: 'Altitude (m)' }"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrScatter3dChartComponent, type CyrScatter3dPoint, type CyrScatter3dSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-scatter-3d-chart-value-example',
  imports: [CyrScatter3dChartComponent],
  templateUrl: './scatter-3d-chart-value-example.html',
})
export class Scatter3dChartValueExample {
  readonly survey: CyrScatter3dSeries[] = [
    {
      name: 'Survey',
      // An even spread over the area: steps of two irrational fractions.
      data: Array.from({ length: 600 }, (_, i): CyrScatter3dPoint => {
        const x = Math.round(((i * 0.618034) % 1) * 100);
        const y = Math.round(((i * 0.754878) % 1) * 100);
        const peak = 160 * Math.exp(-((x - 55) ** 2 + (y - 45) ** 2) / 900);
        const knoll = 45 * Math.exp(-((x - 20) ** 2 + (y - 78) ** 2) / 260);
        return { x, y, z: Math.round(40 + peak + knoll) };
      }),
    },
  ];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.scatter-3d-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.scatter-3d-chart.accessibility.arrowright-arrowleft' },
      { key: 'Home / End', descriptionKey: 'components.scatter-3d-chart.accessibility.home-end' },
      { key: 'Shift + Arrows', descriptionKey: 'components.scatter-3d-chart.accessibility.shift-arrows' },
      { key: '+ / -', descriptionKey: 'components.scatter-3d-chart.accessibility.' },
      { key: '0', descriptionKey: 'components.scatter-3d-chart.accessibility.0' },
      { key: 'Enter', descriptionKey: 'components.scatter-3d-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.scatter-3d-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
