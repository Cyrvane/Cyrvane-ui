// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrGaugeChartComponent,
  CyrPieChartComponent,
  CyrPolarChartComponent,
  CyrRadarChartComponent,
  type CyrChartSeries,
  type CyrGaugeThreshold,
  type CyrPieSlice,
} from '@cyrvane/ui';

@Component({
  selector: 'app-pie-chart-basic-demo',
  imports: [CyrPieChartComponent],
  template: `
    <cyr-pie-chart heading="Energy mix" [data]="sources" />
  `,
})
export class PieChartBasicDemo {
  readonly sources: CyrPieSlice[] = [
    { label: 'Solar', value: 384 },
    { label: 'Wind', value: 271 },
    { label: 'Hydro', value: 163 },
    { label: 'Biomass', value: 98 },
    { label: 'Storage', value: 84 },
  ];
}

@Component({
  selector: 'app-pie-chart-donut-demo',
  imports: [CyrPieChartComponent],
  template: `
    <cyr-pie-chart
      heading="Coffee sales by origin"
      description="Yearly sales of the roastery, by bean origin."
      height="22rem"
      centerLabel="Sales"
      [data]="origins"
      [innerRadius]="0.6"
      [padAngle]="2"
      [cornerRadius]="5"
      [valueFormat]="currency"
    />
  `,
})
export class PieChartDonutDemo {
  readonly currency: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR', notation: 'compact' };
  readonly origins: CyrPieSlice[] = [
    { label: 'Colombia', value: 186000, details: { Lots: 24, 'Cupping score': 86 } },
    { label: 'Ethiopia', value: 142000, details: { Lots: 17, 'Cupping score': 89 } },
    { label: 'Guatemala', value: 97000, details: { Lots: 12, 'Cupping score': 85 } },
    { label: 'Kenya', value: 71000, details: { Lots: 8, 'Cupping score': 88 } },
    { label: 'House blends', value: 58000, details: { Lots: 31, 'Cupping score': 83 } },
  ];
}

@Component({
  selector: 'app-pie-chart-values-demo',
  imports: [CyrPieChartComponent],
  template: `
    <cyr-pie-chart
      heading="Seed bank by crop"
      labels="value"
      legend="top"
      [data]="seeds"
      [valueFormat]="packets"
      (itemClick)="chosen.set($event.label)"
    />
    <p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>
  `,
})
export class PieChartValuesDemo {
  readonly chosen = signal('');
  readonly packets = (value: number) => `${value} packets`;
  readonly seeds: CyrPieSlice[] = [
    { label: 'Grains', value: 1240 },
    { label: 'Legumes', value: 860 },
    { label: 'Brassicas', value: 410 },
    { label: 'Herbs', value: 175 },
  ];
}

@Component({
  selector: 'app-pie-chart-demo',
  imports: [PieChartBasicDemo, PieChartDonutDemo, PieChartValuesDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('donut') {
        <app-pie-chart-donut-demo />
      }
      @case ('values') {
        <app-pie-chart-values-demo />
      }
      @default {
        <app-pie-chart-basic-demo />
      }
    }
  `,
})
export class PieChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-gauge-chart-basic-demo',
  imports: [CyrGaugeChartComponent],
  template: `
    <cyr-gauge-chart heading="Reservoir level" [value]="64" [valueFormat]="percent" height="16rem" />
  `,
})
export class GaugeChartBasicDemo {
  readonly percent = (value: number) => `${value}%`;
}

@Component({
  selector: 'app-gauge-chart-zones-demo',
  imports: [CyrGaugeChartComponent],
  template: `
    <div class="flex flex-col items-center gap-3">
      <cyr-gauge-chart
        heading="Soil moisture"
        description="Irrigation pauses while the field stays in the optimal band."
        height="22rem"
        scale
        [value]="moisture()"
        [thresholds]="zones"
        [valueFormat]="percent"
      />
      <div class="flex gap-2">
        <button type="button" class="rounded-md border border-border px-3 py-1.5 text-sm" (click)="moisture.set(moisture() - 10)">-10</button>
        <button type="button" class="rounded-md border border-border px-3 py-1.5 text-sm" (click)="moisture.set(moisture() + 10)">+10</button>
      </div>
    </div>
  `,
})
export class GaugeChartZonesDemo {
  readonly moisture = signal(46);
  readonly percent = (value: number) => `${value}%`;
  readonly zones: CyrGaugeThreshold[] = [
    { to: 30, color: '#b0862a', label: 'Dry' },
    { to: 70, color: '#3f9061', label: 'Optimal' },
    { to: 100, color: '#3f78c9', label: 'Saturated' },
  ];
}

@Component({
  selector: 'app-gauge-chart-half-demo',
  imports: [CyrGaugeChartComponent],
  template: `
    <cyr-gauge-chart
      ariaLabel="Battery charge"
      status="Battery"
      height="12rem"
      [value]="0.81"
      [max]="1"
      [startAngle]="-90"
      [endAngle]="90"
      [thickness]="0.22"
      [ticks]="false"
      [valueFormat]="{ style: 'percent' }"
    />
  `,
})
export class GaugeChartHalfDemo {}

@Component({
  selector: 'app-gauge-chart-demo',
  imports: [GaugeChartBasicDemo, GaugeChartZonesDemo, GaugeChartHalfDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('zones') {
        <app-gauge-chart-zones-demo />
      }
      @case ('half') {
        <app-gauge-chart-half-demo />
      }
      @default {
        <app-gauge-chart-basic-demo />
      }
    }
  `,
})
export class GaugeChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-radar-chart-basic-demo',
  imports: [CyrRadarChartComponent],
  template: `
    <cyr-radar-chart heading="Coffee tasting profile" [axes]="axes" [series]="series" [max]="10" />
  `,
})
export class RadarChartBasicDemo {
  readonly axes = ['Acidity', 'Body', 'Sweetness', 'Aroma', 'Finish', 'Balance'];
  readonly series: CyrChartSeries[] = [
    { name: 'Washed', data: [9, 5, 7, 9, 7, 8] },
    { name: 'Natural', data: [4, 8, 8, 6, 6, 7] },
  ];
}

@Component({
  selector: 'app-radar-chart-benchmark-demo',
  imports: [CyrRadarChartComponent],
  template: `
    <cyr-radar-chart
      heading="Field robot evaluation"
      description="Prototype against the spec sheet and the previous generation."
      height="24rem"
      shape="circle"
      legend="top"
      [axes]="criteria"
      [series]="series"
      [max]="100"
      [valueFormat]="points"
    />
  `,
})
export class RadarChartBenchmarkDemo {
  readonly points = (value: number) => `${value} pts`;
  readonly criteria = ['Payload', 'Battery life', 'Navigation', 'Weatherproofing', 'Repairability', 'Noise', 'Cost per hour'];
  readonly series: CyrChartSeries[] = [
    { name: 'Prototype', data: [78, 64, 88, 52, 71, 83, 58] },
    { name: 'Spec sheet', dash: 'dashed', opacity: 0, data: [80, 80, 85, 75, 70, 75, 70] },
    { name: 'Previous generation', data: [62, 48, 70, 66, 44, 59, 72] },
  ];
}

@Component({
  selector: 'app-radar-chart-demo',
  imports: [RadarChartBasicDemo, RadarChartBenchmarkDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('benchmark') {
        <app-radar-chart-benchmark-demo />
      }
      @default {
        <app-radar-chart-basic-demo />
      }
    }
  `,
})
export class RadarChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-polar-chart-basic-demo',
  imports: [CyrPolarChartComponent],
  template: `
    <cyr-polar-chart heading="Rainfall by month" legend="none" [labels]="months" [series]="series" [valueFormat]="millimeters" />
  `,
})
export class PolarChartBasicDemo {
  readonly millimeters = (value: number) => `${value} mm`;
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly series: CyrChartSeries[] = [{ name: 'Rainfall', data: [78, 64, 52, 38, 22, 9, 4, 7, 18, 41, 66, 84] }];
}

@Component({
  selector: 'app-polar-chart-stacked-demo',
  imports: [CyrPolarChartComponent],
  template: `
    <cyr-polar-chart
      heading="Harbor throughput"
      description="Containers handled per berth, split into import, export and transshipment."
      height="24rem"
      centerValue="48%"
      centerLabel="import"
      [labels]="berths"
      [series]="series"
      [innerRadius]="0.24"
      [valueFormat]="containers"
    />
  `,
})
export class PolarChartStackedDemo {
  readonly containers: Intl.NumberFormatOptions = { notation: 'compact' };
  readonly berths = ['Berth 1', 'Berth 2', 'Berth 3', 'Berth 4', 'Berth 5', 'Berth 6', 'Berth 7', 'Berth 8'];
  readonly series: CyrChartSeries[] = [
    { name: 'Import', data: [4200, 3800, 5100, 2900, 4600, 3300, 5700, 4000] },
    { name: 'Export', data: [3100, 3600, 2400, 4000, 2800, 3500, 2200, 3000] },
    { name: 'Transshipment', data: [1200, 1800, 900, 2100, 1500, 1100, 1900, 1400] },
  ];
}

@Component({
  selector: 'app-polar-chart-demo',
  imports: [PolarChartBasicDemo, PolarChartStackedDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('stacked') {
        <app-polar-chart-stacked-demo />
      }
      @default {
        <app-polar-chart-basic-demo />
      }
    }
  `,
})
export class PolarChartDemoComponent {
  readonly example = input('preview');
}
