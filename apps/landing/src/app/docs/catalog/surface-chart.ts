import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'surface-chart',
  name: 'Surface Chart',
  category: 'charts',
  descriptionKey: 'components.surface-chart.description',
  importStatement: `import { CyrSurfaceChartComponent } from '@cyrvane/ui';`,
  selector: 'cyr-surface-chart',
  usageHtml: `<cyr-surface-chart expression="sin(x) * cos(y)" />`,
  api: [
    { name: 'expression', type: `string`, defaultValue: `''`, descriptionKey: 'components.surface-chart.api.expression' },
    { name: 'variables', type: `Record<string, number>`, defaultValue: `{}`, descriptionKey: 'components.surface-chart.api.variables' },
    { name: 'values', type: `(number | null)[][]`, defaultValue: `[]`, descriptionKey: 'components.surface-chart.api.values' },
    { name: 'xDomain', type: `number[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.xDomain' },
    { name: 'yDomain', type: `number[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.yDomain' },
    { name: 'resolution', type: `number`, defaultValue: `40`, descriptionKey: 'components.surface-chart.api.resolution' },
    { name: 'mode', type: `'surface' | 'wireframe' | 'both'`, defaultValue: `'both'`, descriptionKey: 'components.surface-chart.api.mode' },
    { name: 'xAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.yAxis' },
    { name: 'zAxis', type: `CyrChart3dAxis | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.zAxis' },
    { name: 'colorScale', type: `string[]`, defaultValue: `CYR_CHART_3D_SCALE`, descriptionKey: 'components.surface-chart.api.colorScale' },
    { name: 'yaw', type: `number`, defaultValue: `35`, descriptionKey: 'components.surface-chart.api.yaw' },
    { name: 'pitch', type: `number`, defaultValue: `24`, descriptionKey: 'components.surface-chart.api.pitch' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.surface-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.surface-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'26rem'`, descriptionKey: 'components.surface-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.surface-chart.api.tooltip' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.surface-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.surface-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.surface-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.surface-chart.emitters.itemClick' },
  ],
  methods: [
    { name: 'zoomBy', parameters: `(factor: number)`, descriptionKey: 'components.surface-chart.methods.zoomBy' },
    { name: 'rotate', parameters: `(dYaw: number, dPitch: number)`, descriptionKey: 'components.surface-chart.methods.rotate' },
    { name: 'resetView', parameters: `()`, descriptionKey: 'components.surface-chart.methods.resetView' },
  ],
  interfaces: [
    {
      name: 'CyrChart3dAxis',
      descriptionKey: 'components.surface-chart.interfaces.axis.description',
      props: [
        { name: 'title', type: `string | undefined`, descriptionKey: 'components.surface-chart.interfaces.axis.title' },
        { name: 'min', type: `number | undefined`, descriptionKey: 'components.surface-chart.interfaces.axis.min' },
        { name: 'max', type: `number | undefined`, descriptionKey: 'components.surface-chart.interfaces.axis.max' },
        { name: 'format', type: `Intl.NumberFormatOptions | ((value: number) => string) | undefined`, descriptionKey: 'components.surface-chart.interfaces.axis.format' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.surface-chart.examples.basic.title',
      descriptionKey: 'components.surface-chart.examples.basic.description',
      usageHtml: `<cyr-surface-chart heading="z = sin(x) · cos(y)" expression="sin(x) * cos(y)" [xDomain]="[-3.2, 3.2]" [yDomain]="[-3.2, 3.2]" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrSurfaceChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-surface-chart-basic-example',
  imports: [CyrSurfaceChartComponent],
  templateUrl: './surface-chart-basic-example.html',
})
export class SurfaceChartBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'wireframe',
      titleKey: 'components.surface-chart.examples.wireframe.title',
      descriptionKey: 'components.surface-chart.examples.wireframe.description',
      usageHtml: `<cyr-surface-chart
  heading="Saddle"
  description="z = x² − y², as a mesh of lines."
  expression="x^2 - y^2"
  mode="wireframe"
  [resolution]="48"
  [xDomain]="[-1, 1]"
  [yDomain]="[-1, 1]"
  [yaw]="40"
  [pitch]="28"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrSurfaceChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-surface-chart-wireframe-example',
  imports: [CyrSurfaceChartComponent],
  templateUrl: './surface-chart-wireframe-example.html',
})
export class SurfaceChartWireframeExample {}
`,
      keyboard: [],
    },
    {
      id: 'values',
      titleKey: 'components.surface-chart.examples.values.title',
      descriptionKey: 'components.surface-chart.examples.values.description',
      usageHtml: `<cyr-surface-chart
  heading="Valley floor"
  description="Elevation measured every 100 m."
  mode="surface"
  [values]="elevation"
  [xDomain]="[0, 2300]"
  [yDomain]="[0, 2300]"
  [xAxis]="{ title: 'East (m)' }"
  [yAxis]="{ title: 'North (m)' }"
  [zAxis]="{ title: 'Elevation (m)' }"
  [colorScale]="['#2f6b4f', '#7da55a', '#d8c27a', '#a86b3c', '#f4efe6']"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrSurfaceChartComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-surface-chart-values-example',
  imports: [CyrSurfaceChartComponent],
  templateUrl: './surface-chart-values-example.html',
})
export class SurfaceChartValuesExample {
  // 24 by 24 measures: a river valley between two ridges.
  readonly elevation = Array.from({ length: 24 }, (_, row) =>
    Array.from({ length: 24 }, (_, column) => {
      const river = 11 + Math.sin(row / 4) * 3;
      const valley = Math.min(1, Math.abs(column - river) / 9);
      const ridges = 0.35 * Math.sin(row / 3.1) * Math.cos(column / 2.7);
      return Math.round(420 + 380 * valley * valley + 90 * ridges + row * 6);
    }),
  );
}
`,
      keyboard: [],
    },
    {
      id: 'expression',
      titleKey: 'components.surface-chart.examples.expression.title',
      descriptionKey: 'components.surface-chart.examples.expression.description',
      usageHtml: `<div class="mb-4 grid gap-4 sm:grid-cols-[1fr_14rem]">
  <cyr-input-text label="z =" [(value)]="expression" [debounce]="250" />
  <cyr-slider [label]="'a = ' + a()" [min]="0.5" [max]="3" [step]="0.5" [value]="a()" (valueChange)="a.set(+$event)" />
</div>
<cyr-surface-chart ariaLabel="Surface of the expression" [expression]="expression()" [variables]="{ a: a() }" [xDomain]="[-3, 3]" [yDomain]="[-3, 3]" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSurfaceChartComponent, CyrInputTextComponent, CyrSliderComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-surface-chart-expression-example',
  imports: [CyrSurfaceChartComponent, CyrInputTextComponent, CyrSliderComponent],
  templateUrl: './surface-chart-expression-example.html',
})
export class SurfaceChartExpressionExample {
  readonly expression = signal('a * exp(-(x^2 + y^2) / 3) * cos(2x)');
  readonly a = signal(1.5);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.surface-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.surface-chart.accessibility.arrowright-arrowleft' },
      { key: 'ArrowUp / ArrowDown', descriptionKey: 'components.surface-chart.accessibility.arrowup-arrowdown' },
      { key: 'Home / End', descriptionKey: 'components.surface-chart.accessibility.home-end' },
      { key: 'Shift + Arrows', descriptionKey: 'components.surface-chart.accessibility.shift-arrows' },
      { key: '+ / -', descriptionKey: 'components.surface-chart.accessibility.' },
      { key: '0', descriptionKey: 'components.surface-chart.accessibility.0' },
      { key: 'Enter', descriptionKey: 'components.surface-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.surface-chart.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
