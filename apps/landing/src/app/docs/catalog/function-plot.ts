import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'function-plot',
  name: 'Function Plot',
  category: 'charts',
  descriptionKey: 'components.function-plot.description',
  importStatement: `import { CyrFunctionPlotComponent, type CyrPlotFunction } from '@cyrvane/ui';`,
  selector: 'cyr-function-plot',
  usageHtml: `<cyr-function-plot [functions]="[{ expression: 'sin(x)' }]" />`,
  api: [
    { name: 'functions', type: `CyrPlotFunction[]`, defaultValue: `[]`, descriptionKey: 'components.function-plot.api.functions' },
    { name: 'variables', type: `Record<string, number>`, defaultValue: `{}`, descriptionKey: 'components.function-plot.api.variables' },
    { name: 'xDomain', type: `number[]`, defaultValue: `[-10, 10]`, descriptionKey: 'components.function-plot.api.xDomain' },
    { name: 'yDomain', type: `number[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.function-plot.api.yDomain' },
    { name: 'points', type: `CyrPlotPoint[]`, defaultValue: `[]`, descriptionKey: 'components.function-plot.api.points' },
    { name: 'grid', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.function-plot.api.grid' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.function-plot.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.function-plot.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.function-plot.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.function-plot.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'24rem'`, descriptionKey: 'components.function-plot.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.function-plot.api.tooltip' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.function-plot.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.function-plot.templates.tooltip' },
  ],
  emitters: [
    { name: 'viewChange', parameters: 'CyrPlotView', descriptionKey: 'components.function-plot.emitters.viewChange' },
    { name: 'itemClick', parameters: 'CyrChartItemEvent', descriptionKey: 'components.function-plot.emitters.itemClick' },
  ],
  methods: [
    { name: 'zoomBy', parameters: `(factor: number, at?: { x: number; y: number })`, descriptionKey: 'components.function-plot.methods.zoomBy' },
    { name: 'panBy', parameters: `(dx: number, dy: number)`, descriptionKey: 'components.function-plot.methods.panBy' },
    { name: 'resetView', parameters: `()`, descriptionKey: 'components.function-plot.methods.resetView' },
  ],
  interfaces: [
    {
      name: 'CyrPlotFunction',
      descriptionKey: 'components.function-plot.interfaces.function.description',
      props: [
        { name: 'expression', type: `string | ((x: number) => number)`, descriptionKey: 'components.function-plot.interfaces.function.expression' },
        { name: 'name', type: `string | undefined`, descriptionKey: 'components.function-plot.interfaces.function.name' },
        { name: 'color', type: `string | undefined`, descriptionKey: 'components.function-plot.interfaces.function.color' },
        { name: 'dash', type: `'solid' | 'dashed' | 'dotted' | undefined`, descriptionKey: 'components.function-plot.interfaces.function.dash' },
        { name: 'fill', type: `boolean | [number, number] | undefined`, descriptionKey: 'components.function-plot.interfaces.function.fill' },
      ],
    },
    {
      name: 'CyrPlotPoint',
      descriptionKey: 'components.function-plot.interfaces.point.description',
      props: [
        { name: 'x, y', type: `number`, descriptionKey: 'components.function-plot.interfaces.point.xy' },
        { name: 'label', type: `string | undefined`, descriptionKey: 'components.function-plot.interfaces.point.label' },
        { name: 'color', type: `string | undefined`, descriptionKey: 'components.function-plot.interfaces.point.color' },
      ],
    },
    {
      name: 'CyrPlotView',
      descriptionKey: 'components.function-plot.interfaces.view.description',
      props: [
        { name: 'xDomain', type: `[number, number]`, descriptionKey: 'components.function-plot.interfaces.view.xDomain' },
        { name: 'yDomain', type: `[number, number]`, descriptionKey: 'components.function-plot.interfaces.view.yDomain' },
      ],
    },
  ],
  services: [
    {
      name: 'cyrParseMath',
      descriptionKey: 'components.function-plot.parser.description',
      methods: [
        { name: 'cyrParseMath', parameters: `(source: string, names?: string[]): CyrMathExpression`, descriptionKey: 'components.function-plot.parser.cyrParseMath' },
        { name: 'cyrTryParseMath', parameters: `(source: string, names?: string[])`, descriptionKey: 'components.function-plot.parser.cyrTryParseMath' },
        { name: 'evaluate', parameters: `(scope?: Record<string, number>): number`, descriptionKey: 'components.function-plot.parser.evaluate' },
        { name: 'cyrMathErrorText', parameters: `(texts: CyrTexts['math'], error: CyrMathError): string`, descriptionKey: 'components.function-plot.parser.cyrMathErrorText' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.function-plot.examples.basic.title',
      descriptionKey: 'components.function-plot.examples.basic.description',
      usageHtml: `<cyr-function-plot heading="Sine and cosine" [functions]="functions" [xDomain]="[-7, 7]" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrFunctionPlotComponent, type CyrPlotFunction } from '@cyrvane/ui';

@Component({
  selector: 'app-function-plot-basic-example',
  imports: [CyrFunctionPlotComponent],
  templateUrl: './function-plot-basic-example.html',
})
export class FunctionPlotBasicExample {
  readonly functions: CyrPlotFunction[] = [{ expression: 'sin(x)' }, { expression: 'cos(x)', dash: 'dashed' }];
}
`,
      keyboard: [],
    },
    {
      id: 'parameters',
      titleKey: 'components.function-plot.examples.parameters.title',
      descriptionKey: 'components.function-plot.examples.parameters.description',
      usageHtml: `<div class="mb-4 grid gap-4 sm:grid-cols-2">
  <cyr-slider [label]="'a = ' + a()" [min]="0.5" [max]="4" [step]="0.5" [value]="a()" (valueChange)="a.set(+$event)" />
  <cyr-slider [label]="'b = ' + b()" [min]="0.5" [max]="3" [step]="0.25" [value]="b()" (valueChange)="b.set(+$event)" />
</div>
<cyr-function-plot ariaLabel="Wave a · sin(b · x)" [functions]="functions" [variables]="{ a: a(), b: b() }" [xDomain]="[-8, 8]" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrFunctionPlotComponent, CyrSliderComponent, type CyrPlotFunction } from '@cyrvane/ui';

@Component({
  selector: 'app-function-plot-parameters-example',
  imports: [CyrFunctionPlotComponent, CyrSliderComponent],
  templateUrl: './function-plot-parameters-example.html',
})
export class FunctionPlotParametersExample {
  readonly a = signal(2);
  readonly b = signal(1);
  readonly functions: CyrPlotFunction[] = [{ expression: 'a * sin(b * x)', name: 'y = a · sin(b · x)' }];
}
`,
      keyboard: [],
    },
    {
      id: 'integral',
      titleKey: 'components.function-plot.examples.integral.title',
      descriptionKey: 'components.function-plot.examples.integral.description',
      usageHtml: `<cyr-function-plot
  heading="Area under sin(x) from 0 to π"
  description="The shaded area is 2."
  [functions]="functions"
  [points]="points"
  [xDomain]="[-1, 4.5]"
  [yDomain]="[-1.5, 1.5]"
/>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrFunctionPlotComponent, type CyrPlotFunction, type CyrPlotPoint } from '@cyrvane/ui';

@Component({
  selector: 'app-function-plot-integral-example',
  imports: [CyrFunctionPlotComponent],
  templateUrl: './function-plot-integral-example.html',
})
export class FunctionPlotIntegralExample {
  readonly functions: CyrPlotFunction[] = [{ expression: 'sin(x)', fill: [0, Math.PI] }];
  readonly points: CyrPlotPoint[] = [
    { x: 0, y: 0, label: '0' },
    { x: Math.PI, y: 0, label: 'π' },
    { x: Math.PI / 2, y: 1, label: 'max' },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'poles',
      titleKey: 'components.function-plot.examples.poles.title',
      descriptionKey: 'components.function-plot.examples.poles.description',
      usageHtml: `<cyr-function-plot heading="Poles" description="The curves break where they go to infinity." [functions]="functions" [xDomain]="[-6, 6]" [yDomain]="[-6, 6]" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrFunctionPlotComponent, type CyrPlotFunction } from '@cyrvane/ui';

@Component({
  selector: 'app-function-plot-poles-example',
  imports: [CyrFunctionPlotComponent],
  templateUrl: './function-plot-poles-example.html',
})
export class FunctionPlotPolesExample {
  readonly functions: CyrPlotFunction[] = [{ expression: 'tan(x)' }, { expression: '1 / (x - 1)', dash: 'dashed' }, { expression: 'sqrt(x)' }];
}
`,
      keyboard: [],
    },
    {
      id: 'input',
      titleKey: 'components.function-plot.examples.input.title',
      descriptionKey: 'components.function-plot.examples.input.description',
      usageHtml: `<cyr-input-text class="mb-4 block" label="y =" helpText="Try x^3 - 2x, |x| - 2 or 3sin(x)/x." [(value)]="expression" [debounce]="250" />
<cyr-function-plot ariaLabel="Plot of the expression" [functions]="functions()" (viewChange)="view.set($event.xDomain)" />
<p class="mt-2 text-sm text-muted-foreground">x from {{ view()[0].toFixed(2) }} to {{ view()[1].toFixed(2) }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrFunctionPlotComponent, CyrInputTextComponent, type CyrPlotFunction } from '@cyrvane/ui';

@Component({
  selector: 'app-function-plot-input-example',
  imports: [CyrFunctionPlotComponent, CyrInputTextComponent],
  templateUrl: './function-plot-input-example.html',
})
export class FunctionPlotInputExample {
  readonly expression = signal('x^3 / 8 - 2x');
  readonly functions = computed<CyrPlotFunction[]>(() => [{ expression: this.expression() }]);
  readonly view = signal<readonly number[]>([-10, 10]);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.function-plot.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.function-plot.accessibility.arrowright-arrowleft' },
      { key: 'Home / End', descriptionKey: 'components.function-plot.accessibility.home-end' },
      { key: 'Shift + Arrows', descriptionKey: 'components.function-plot.accessibility.shift-arrows' },
      { key: '+ / -', descriptionKey: 'components.function-plot.accessibility.' },
      { key: '0', descriptionKey: 'components.function-plot.accessibility.0' },
      { key: 'Enter', descriptionKey: 'components.function-plot.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.function-plot.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
