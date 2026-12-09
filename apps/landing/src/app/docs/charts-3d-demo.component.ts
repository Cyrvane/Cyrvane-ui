// Live examples of the 3D charts and the function plot. The code of each class is the one shown in the docs.
import { Component, computed, input, signal } from '@angular/core';
import { CyrBar3dChartComponent } from '@cyrvane/ui/bar-3d-chart/public-api';
import { CyrFunctionPlotComponent } from '@cyrvane/ui/function-plot/public-api';
import { CyrInputTextComponent } from '@cyrvane/ui/input-text/public-api';
import { CyrScatter3dChartComponent } from '@cyrvane/ui/scatter-3d-chart/public-api';
import { CyrSliderComponent } from '@cyrvane/ui/slider/public-api';
import { CyrSurfaceChartComponent } from '@cyrvane/ui/surface-chart/public-api';
import type { CyrChart3dAxis, CyrPlotFunction, CyrPlotPoint, CyrScatter3dPoint, CyrScatter3dSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-scatter-3d-chart-basic-demo',
  imports: [CyrScatter3dChartComponent],
  template: `
    <cyr-scatter-3d-chart
      heading="Orchard harvest"
      description="Each point is a tree: soil moisture, average temperature and yield."
      [series]="orchards"
      [xAxis]="moisture"
      [yAxis]="temperature"
      [zAxis]="harvest"
    />
  `,
})
export class Scatter3dChartBasicDemo {
  readonly moisture: CyrChart3dAxis = { title: 'Moisture', format: (value) => `${value}%` };
  readonly temperature: CyrChart3dAxis = { title: 'Temperature', format: (value) => `${value} °C` };
  readonly harvest: CyrChart3dAxis = { title: 'Yield', format: (value) => `${value} kg` };
  readonly orchards: CyrScatter3dSeries[] = ['North', 'River', 'Hill'].map((name, s) => ({
    name,
    data: Array.from({ length: 48 }, (_, i) => {
      const x = 18 + ((i * 37 + s * 11) % 40);
      const y = 14 + ((i * 53 + s * 7) % 16);
      const z = Math.round(24 + x * 0.9 + y * 1.4 - Math.abs(x - 38) * 0.8 + s * 7 + Math.sin(i * 1.7) * 4);
      return { x, y, z, label: `Tree ${i + 1}` };
    }),
  }));
}

@Component({
  selector: 'app-scatter-3d-chart-value-demo',
  imports: [CyrScatter3dChartComponent],
  template: `
    <cyr-scatter-3d-chart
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
    />
  `,
})
export class Scatter3dChartValueDemo {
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

@Component({
  selector: 'app-scatter-3d-chart-demo',
  imports: [Scatter3dChartBasicDemo, Scatter3dChartValueDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('value') {
        <app-scatter-3d-chart-value-demo />
      }
      @default {
        <app-scatter-3d-chart-basic-demo />
      }
    }
  `,
})
export class Scatter3dChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-bar-3d-chart-basic-demo',
  imports: [CyrBar3dChartComponent],
  template: `
    <cyr-bar-3d-chart
      heading="Café orders"
      description="Orders per hour over a week."
      columnsTitle="Hour"
      rowsTitle="Day"
      [columns]="hours"
      [rows]="days"
      [values]="orders"
      [valueAxis]="{ title: 'Orders' }"
    />
  `,
})
export class Bar3dChartBasicDemo {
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

@Component({
  selector: 'app-bar-3d-chart-rows-demo',
  imports: [CyrBar3dChartComponent],
  template: `
    <cyr-bar-3d-chart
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
    <p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>
  `,
})
export class Bar3dChartRowsDemo {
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

@Component({
  selector: 'app-bar-3d-chart-demo',
  imports: [Bar3dChartBasicDemo, Bar3dChartRowsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('rows') {
        <app-bar-3d-chart-rows-demo />
      }
      @default {
        <app-bar-3d-chart-basic-demo />
      }
    }
  `,
})
export class Bar3dChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-surface-chart-basic-demo',
  imports: [CyrSurfaceChartComponent],
  template: `
    <cyr-surface-chart heading="z = sin(x) · cos(y)" expression="sin(x) * cos(y)" [xDomain]="[-3.2, 3.2]" [yDomain]="[-3.2, 3.2]" />
  `,
})
export class SurfaceChartBasicDemo {}

@Component({
  selector: 'app-surface-chart-wireframe-demo',
  imports: [CyrSurfaceChartComponent],
  template: `
    <cyr-surface-chart
      heading="Saddle"
      description="z = x² − y², as a mesh of lines."
      expression="x^2 - y^2"
      mode="wireframe"
      [resolution]="48"
      [xDomain]="[-1, 1]"
      [yDomain]="[-1, 1]"
      [yaw]="40"
      [pitch]="28"
    />
  `,
})
export class SurfaceChartWireframeDemo {}

@Component({
  selector: 'app-surface-chart-values-demo',
  imports: [CyrSurfaceChartComponent],
  template: `
    <cyr-surface-chart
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
    />
  `,
})
export class SurfaceChartValuesDemo {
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

@Component({
  selector: 'app-surface-chart-expression-demo',
  imports: [CyrSurfaceChartComponent, CyrInputTextComponent, CyrSliderComponent],
  template: `
    <div class="mb-4 grid gap-4 sm:grid-cols-[1fr_14rem]">
      <cyr-input-text label="z =" [(value)]="expression" [debounce]="250" />
      <cyr-slider [label]="'a = ' + a()" [min]="0.5" [max]="3" [step]="0.5" [value]="a()" (valueChange)="a.set(+$event)" />
    </div>
    <cyr-surface-chart ariaLabel="Surface of the expression" [expression]="expression()" [variables]="{ a: a() }" [xDomain]="[-3, 3]" [yDomain]="[-3, 3]" />
  `,
})
export class SurfaceChartExpressionDemo {
  readonly expression = signal('a * exp(-(x^2 + y^2) / 3) * cos(2x)');
  readonly a = signal(1.5);
}

@Component({
  selector: 'app-surface-chart-demo',
  imports: [SurfaceChartBasicDemo, SurfaceChartWireframeDemo, SurfaceChartValuesDemo, SurfaceChartExpressionDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('wireframe') {
        <app-surface-chart-wireframe-demo />
      }
      @case ('values') {
        <app-surface-chart-values-demo />
      }
      @case ('expression') {
        <app-surface-chart-expression-demo />
      }
      @default {
        <app-surface-chart-basic-demo />
      }
    }
  `,
})
export class SurfaceChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-function-plot-basic-demo',
  imports: [CyrFunctionPlotComponent],
  template: `
    <cyr-function-plot heading="Sine and cosine" [functions]="functions" [xDomain]="[-7, 7]" />
  `,
})
export class FunctionPlotBasicDemo {
  readonly functions: CyrPlotFunction[] = [{ expression: 'sin(x)' }, { expression: 'cos(x)', dash: 'dashed' }];
}

@Component({
  selector: 'app-function-plot-parameters-demo',
  imports: [CyrFunctionPlotComponent, CyrSliderComponent],
  template: `
    <div class="mb-4 grid gap-4 sm:grid-cols-2">
      <cyr-slider [label]="'a = ' + a()" [min]="0.5" [max]="4" [step]="0.5" [value]="a()" (valueChange)="a.set(+$event)" />
      <cyr-slider [label]="'b = ' + b()" [min]="0.5" [max]="3" [step]="0.25" [value]="b()" (valueChange)="b.set(+$event)" />
    </div>
    <cyr-function-plot ariaLabel="Wave a · sin(b · x)" [functions]="functions" [variables]="{ a: a(), b: b() }" [xDomain]="[-8, 8]" />
  `,
})
export class FunctionPlotParametersDemo {
  readonly a = signal(2);
  readonly b = signal(1);
  readonly functions: CyrPlotFunction[] = [{ expression: 'a * sin(b * x)', name: 'y = a · sin(b · x)' }];
}

@Component({
  selector: 'app-function-plot-integral-demo',
  imports: [CyrFunctionPlotComponent],
  template: `
    <cyr-function-plot
      heading="Area under sin(x) from 0 to π"
      description="The shaded area is 2."
      [functions]="functions"
      [points]="points"
      [xDomain]="[-1, 4.5]"
      [yDomain]="[-1.5, 1.5]"
    />
  `,
})
export class FunctionPlotIntegralDemo {
  readonly functions: CyrPlotFunction[] = [{ expression: 'sin(x)', fill: [0, Math.PI] }];
  readonly points: CyrPlotPoint[] = [
    { x: 0, y: 0, label: '0' },
    { x: Math.PI, y: 0, label: 'π' },
    { x: Math.PI / 2, y: 1, label: 'max' },
  ];
}

@Component({
  selector: 'app-function-plot-poles-demo',
  imports: [CyrFunctionPlotComponent],
  template: `
    <cyr-function-plot heading="Poles" description="The curves break where they go to infinity." [functions]="functions" [xDomain]="[-6, 6]" [yDomain]="[-6, 6]" />
  `,
})
export class FunctionPlotPolesDemo {
  readonly functions: CyrPlotFunction[] = [{ expression: 'tan(x)' }, { expression: '1 / (x - 1)', dash: 'dashed' }, { expression: 'sqrt(x)' }];
}

@Component({
  selector: 'app-function-plot-input-demo',
  imports: [CyrFunctionPlotComponent, CyrInputTextComponent],
  template: `
    <cyr-input-text class="mb-4 block" label="y =" helpText="Try x^3 - 2x, |x| - 2 or 3sin(x)/x." [(value)]="expression" [debounce]="250" />
    <cyr-function-plot ariaLabel="Plot of the expression" [functions]="functions()" (viewChange)="view.set($event.xDomain)" />
    <p class="mt-2 text-sm text-muted-foreground">x from {{ view()[0].toFixed(2) }} to {{ view()[1].toFixed(2) }}</p>
  `,
})
export class FunctionPlotInputDemo {
  readonly expression = signal('x^3 / 8 - 2x');
  readonly functions = computed<CyrPlotFunction[]>(() => [{ expression: this.expression() }]);
  readonly view = signal<readonly number[]>([-10, 10]);
}

@Component({
  selector: 'app-function-plot-demo',
  imports: [FunctionPlotBasicDemo, FunctionPlotParametersDemo, FunctionPlotIntegralDemo, FunctionPlotPolesDemo, FunctionPlotInputDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('parameters') {
        <app-function-plot-parameters-demo />
      }
      @case ('integral') {
        <app-function-plot-integral-demo />
      }
      @case ('poles') {
        <app-function-plot-poles-demo />
      }
      @case ('input') {
        <app-function-plot-input-demo />
      }
      @default {
        <app-function-plot-basic-demo />
      }
    }
  `,
})
export class FunctionPlotDemoComponent {
  readonly example = input('preview');
}
