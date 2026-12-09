// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrBarChartComponent,
  CyrComboChartComponent,
  CyrLineChartComponent,
  CyrRangeAreaChartComponent,
  CyrScatterChartComponent,
  CyrWaterfallChartComponent,
  type CyrChartAnnotation,
  type CyrChartSeries,
  type CyrChartXAxis,
  type CyrChartYAxis,
} from '@cyrvane/ui';

@Component({
  selector: 'app-line-chart-basic-demo',
  imports: [CyrLineChartComponent],
  template: `
    <cyr-line-chart heading="Weekly bike rentals" [labels]="days" [series]="series" />
  `,
})
export class LineChartBasicDemo {
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly series: CyrChartSeries[] = [
    { name: 'E-bikes', data: [86, 94, 102, 97, 128, 174, 161], markers: true },
    { name: 'Classic', data: [58, 61, 55, 63, 79, 118, 109], markers: true, dash: 'dashed' },
  ];
}

@Component({
  selector: 'app-line-chart-area-demo',
  imports: [CyrLineChartComponent],
  template: `
    <cyr-line-chart
      heading="Solar output"
      description="Monthly generation by site, stacked."
      [labels]="months"
      [series]="series"
      [yAxis]="yAxis"
    />
  `,
})
export class LineChartAreaDemo {
  readonly months = Array.from({ length: 12 }, (_, i) => new Date(2025, i, 1));
  readonly yAxis: CyrChartYAxis = { format: (value) => `${value} MWh` };
  readonly series: CyrChartSeries[] = [
    { name: 'Field array', type: 'area', stack: 'sites', data: [30, 38, 54, 68, 81, 90, 94, 86, 70, 50, 34, 27] },
    { name: 'Rooftops', type: 'area', stack: 'sites', data: [12, 15, 22, 28, 34, 38, 40, 36, 29, 21, 14, 11] },
    { name: 'Carport', type: 'area', stack: 'sites', data: [8, 10, 14, 18, 22, 25, 26, 24, 19, 13, 9, 7] },
  ];
}

@Component({
  selector: 'app-line-chart-annotations-demo',
  imports: [CyrLineChartComponent],
  template: `
    <cyr-line-chart
      heading="City cycling index"
      description="Four mobility metrics indexed to 100, with the pilot, winter and expansion phases."
      height="24rem"
      [labels]="months"
      [series]="series"
      [annotations]="annotations"
    />
  `,
})
export class LineChartAnnotationsDemo {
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

@Component({
  selector: 'app-line-chart-curves-demo',
  imports: [CyrLineChartComponent],
  template: `
    <cyr-line-chart heading="Charging station queue" [labels]="hours" [series]="series" legend="bottom" />
  `,
})
export class LineChartCurvesDemo {
  readonly hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  readonly series: CyrChartSeries[] = [
    { name: 'Chargers free', curve: 'step', data: [12, 11, 9, 6, 5, 7, 8, 6, 4, 3] },
    { name: 'Cars waiting', curve: 'linear', markers: true, data: [0, 1, 3, 6, null, null, 5, 7, 9, 11] },
  ];
}

@Component({
  selector: 'app-line-chart-demo',
  imports: [LineChartBasicDemo, LineChartAreaDemo, LineChartAnnotationsDemo, LineChartCurvesDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('area') {
        <app-line-chart-area-demo />
      }
      @case ('annotations') {
        <app-line-chart-annotations-demo />
      }
      @case ('curves') {
        <app-line-chart-curves-demo />
      }
      @default {
        <app-line-chart-basic-demo />
      }
    }
  `,
})
export class LineChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-range-area-chart-basic-demo',
  imports: [CyrRangeAreaChartComponent],
  template: `
    <cyr-range-area-chart heading="Greenhouse humidity" [labels]="days" [series]="series" [yAxis]="yAxis" />
  `,
})
export class RangeAreaChartBasicDemo {
  readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly yAxis: CyrChartYAxis = { format: (value) => `${value}%` };
  readonly series: CyrChartSeries[] = [
    { name: 'Low to high', data: [{ low: 58, high: 74 }, { low: 61, high: 79 }, { low: 55, high: 70 }, { low: 63, high: 82 }, { low: 66, high: 85 }, { low: 60, high: 76 }, { low: 57, high: 72 }] },
    { name: 'Average', type: 'line', markers: true, data: [66, 70, 62.5, 72.5, 75.5, 68, 64.5] },
  ];
}

@Component({
  selector: 'app-range-area-chart-corridor-demo',
  imports: [CyrRangeAreaChartComponent],
  template: `
    <cyr-range-area-chart
      heading="River level at the north gauge"
      description="Seasonal envelope and normal band of the water level, with the flood alert."
      height="24rem"
      [labels]="days"
      [series]="series"
      [yAxis]="yAxis"
      [annotations]="annotations"
    />
  `,
})
export class RangeAreaChartCorridorDemo {
  readonly days = Array.from({ length: 22 }, (_, i) => new Date(2025, 9, 1 + i));
  readonly yAxis: CyrChartYAxis = { min: 0, max: 6, format: (value) => `${value.toFixed(1)} m` };
  private readonly level = [1.8, 1.9, 2.1, 2, 2.3, 2.7, 3.1, 3.6, 3.9, 3.7, 3.4, 3, 2.8, 2.9, 3.2, 3.5, 3.8, 4.1, 3.9, 3.6, 3.3, 3.1];
  readonly series: CyrChartSeries[] = [
    { name: 'Seasonal envelope', color: '#3f78c9', opacity: 0.18, data: this.level.map((value) => ({ low: value - 0.9, high: value + 1.1 })) },
    { name: 'Normal band', color: '#1d8296', opacity: 0.3, data: this.level.map((value) => ({ low: value - 0.4, high: value + 0.5 })) },
    { name: 'Measured', type: 'line', color: '#e0560f', markers: true, data: this.level.map((value, i) => (i <= 14 ? value : null)) },
    { name: 'Forecast', type: 'line', color: '#7c5cc4', dash: 'dashed', data: this.level.map((value, i) => (i >= 14 ? value : null)) },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'band', from: this.days[5], to: this.days[9], label: 'Gate maintenance', color: '#b0862a' },
    { type: 'line', value: 5, label: 'Flood alert', color: '#c43d6b' },
  ];
}

@Component({
  selector: 'app-range-area-chart-demo',
  imports: [RangeAreaChartBasicDemo, RangeAreaChartCorridorDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('corridor') {
        <app-range-area-chart-corridor-demo />
      }
      @default {
        <app-range-area-chart-basic-demo />
      }
    }
  `,
})
export class RangeAreaChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-bar-chart-grouped-demo',
  imports: [CyrBarChartComponent],
  template: `
    <cyr-bar-chart heading="Harvest by plot" [labels]="seasons" [series]="series" />
  `,
})
export class BarChartGroupedDemo {
  readonly seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
  readonly series: CyrChartSeries[] = [
    { name: 'Orchard', data: [240, 510, 430, 90] },
    { name: 'Greenhouse', data: [310, 360, 340, 290] },
    { name: 'Open field', data: [180, 620, 470, 40] },
  ];
}

@Component({
  selector: 'app-bar-chart-stacked-demo',
  imports: [CyrBarChartComponent],
  template: `
    <cyr-bar-chart
      heading="Library loans"
      description="Daily loans by format."
      height="22rem"
      [labels]="days"
      [series]="series"
      [annotations]="annotations"
      [barWidth]="0.6"
    />
  `,
})
export class BarChartStackedDemo {
  readonly days = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));
  readonly series: CyrChartSeries[] = [
    { name: 'Print', stack: 'loans', data: [64, 70, 68, 75, 81, 96, 104, 66, 72, 78, 80, 92, 101, 110] },
    { name: 'E-books', stack: 'loans', data: [26, 29, 31, 27, 35, 41, 44, 30, 32, 36, 34, 42, 47, 51] },
    { name: 'Comics', stack: 'loans', data: [18, 16, 20, 22, 19, 34, 38, 17, 21, 20, 24, 31, 36, 40] },
    { name: 'Audiobooks', stack: 'loans', data: [12, 15, 10, 18, 21, 25, 30, 14, 13, 17, 19, 23, 28, 33] },
  ];
  readonly annotations: CyrChartAnnotation[] = [{ type: 'line', value: 200, label: 'Return desk capacity' }];
}

@Component({
  selector: 'app-bar-chart-negative-demo',
  imports: [CyrBarChartComponent],
  template: `
    <cyr-bar-chart heading="Reservoir balance" legend="none" [labels]="months" [series]="series" [yAxis]="yAxis" />
  `,
})
export class BarChartNegativeDemo {
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly yAxis: CyrChartYAxis = { format: (value) => `${value} ML` };
  readonly series: CyrChartSeries[] = [
    {
      name: 'Net inflow',
      data: [42, 35, 18, -6, -24, -38, -45, -31, -12, 9, 27, 46].map((y) => ({ y, color: y < 0 ? '#c43d6b' : '#1d8296' })),
    },
  ];
}

@Component({
  selector: 'app-bar-chart-demo',
  imports: [BarChartGroupedDemo, BarChartStackedDemo, BarChartNegativeDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('stacked') {
        <app-bar-chart-stacked-demo />
      }
      @case ('negative') {
        <app-bar-chart-negative-demo />
      }
      @default {
        <app-bar-chart-grouped-demo />
      }
    }
  `,
})
export class BarChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-waterfall-chart-basic-demo',
  imports: [CyrWaterfallChartComponent],
  template: `
    <cyr-waterfall-chart
      heading="Café profit bridge"
      description="From last year's profit to this year's, by driver."
      legend="none"
      [labels]="drivers"
      [series]="series"
      [yAxis]="yAxis"
      [annotations]="annotations"
    />
  `,
})
export class WaterfallChartBasicDemo {
  readonly drivers = ['Last year', 'Beans', 'Pastry', 'Catering', 'Rent', 'Staff', 'Equipment', 'This year'];
  readonly yAxis: CyrChartYAxis = { format: (value) => `€${value}K` };
  readonly series: CyrChartSeries[] = [
    {
      name: 'Profit',
      data: [{ y: 180, total: true }, 46, 22, 31, -38, -54, -17, { y: 170, total: true }],
    },
  ];
  readonly annotations: CyrChartAnnotation[] = [{ type: 'line', value: 180, label: 'Last year' }];
}

@Component({
  selector: 'app-waterfall-chart-budget-demo',
  imports: [CyrWaterfallChartComponent],
  template: `
    <cyr-waterfall-chart heading="Expedition budget" legend="none" [labels]="steps" [series]="series" [barWidth]="0.5" />
  `,
})
export class WaterfallChartBudgetDemo {
  readonly steps = ['Raised', 'Gear', 'Travel', 'Permits', 'Committed', 'Sponsors', 'Insurance', 'Left'];
  readonly series: CyrChartSeries[] = [
    {
      name: 'Budget',
      color: '#7c5cc4',
      data: [{ y: 120, total: true }, -34, -28, -9, { y: 49, total: true }, 22, -14, { y: 57, total: true }],
    },
  ];
}

@Component({
  selector: 'app-waterfall-chart-demo',
  imports: [WaterfallChartBasicDemo, WaterfallChartBudgetDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('budget') {
        <app-waterfall-chart-budget-demo />
      }
      @default {
        <app-waterfall-chart-basic-demo />
      }
    }
  `,
})
export class WaterfallChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-scatter-chart-basic-demo',
  imports: [CyrScatterChartComponent],
  template: `
    <cyr-scatter-chart heading="Roast time and bean density" [series]="series" [xAxis]="xAxis" [yAxis]="yAxis" />
  `,
})
export class ScatterChartBasicDemo {
  readonly xAxis: CyrChartXAxis = { title: 'Roast time (min)' };
  readonly yAxis: CyrChartYAxis = { title: 'Density (g/L)' };
  readonly series: CyrChartSeries[] = [
    { name: 'Light roast', data: [{ x: 9, y: 412 }, { x: 10, y: 405 }, { x: 11, y: 398 }, { x: 12, y: 389 }, { x: 13, y: 381 }, { x: 14, y: 370 }] },
    { name: 'Dark roast', data: [{ x: 11, y: 372 }, { x: 12, y: 361 }, { x: 13, y: 349 }, { x: 14, y: 340 }, { x: 15, y: 328 }, { x: 16, y: 317 }] },
  ];
}

@Component({
  selector: 'app-scatter-chart-bubbles-demo',
  imports: [CyrScatterChartComponent],
  template: `
    <cyr-scatter-chart
      heading="Store network"
      description="Position shows foot traffic growth and stock-outs; size shows weekly sales."
      height="24rem"
      [series]="series"
      [xAxis]="xAxis"
      [yAxis]="yAxis"
      [annotations]="annotations"
      (pointClick)="selected.set($event.datum.label ?? '')"
    />
    <p class="mt-2 text-sm text-muted-foreground">Selected: {{ selected() || 'none' }}</p>
  `,
})
export class ScatterChartBubblesDemo {
  readonly selected = signal('');
  readonly xAxis: CyrChartXAxis = { title: 'Foot traffic growth', format: { style: 'percent' }, min: 0, max: 0.4 };
  readonly yAxis: CyrChartYAxis = { title: 'Stock-out rate', format: { style: 'percent' }, min: 0, max: 0.2 };
  readonly series: CyrChartSeries[] = [
    {
      name: 'Flagship',
      data: [
        { x: 0.28, y: 0.05, size: 9.2, label: 'Riverside', details: { Region: 'North' } },
        { x: 0.34, y: 0.08, size: 7.6, label: 'Market Hall', details: { Region: 'Center' } },
        { x: 0.22, y: 0.04, size: 8.4, label: 'Harbor Gate', details: { Region: 'East' } },
      ],
    },
    {
      name: 'Neighborhood',
      data: [
        { x: 0.12, y: 0.14, size: 3.1, label: 'Hillcrest', details: { Region: 'North' } },
        { x: 0.08, y: 0.17, size: 2.4, label: 'Linden', details: { Region: 'West' } },
        { x: 0.17, y: 0.11, size: 3.6, label: 'Elm Court', details: { Region: 'Center' } },
        { x: 0.05, y: 0.15, size: 2, label: 'Southpoint', details: { Region: 'South' } },
      ],
    },
    {
      name: 'Pop-up',
      data: [
        { x: 0.38, y: 0.09, size: 1.2, label: 'Dockyard', details: { Region: 'East' } },
        { x: 0.31, y: 0.13, size: 0.9, label: 'Canal Street', details: { Region: 'Center' } },
        { x: 0.26, y: 0.16, size: 1.4, label: 'Old Town', details: { Region: 'West' } },
      ],
    },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'line', value: 0.12, label: 'Stock-out limit', color: '#c43d6b' },
    { type: 'line', axis: 'x', value: 0.2, label: 'Growth goal' },
  ];
}

@Component({
  selector: 'app-scatter-chart-demo',
  imports: [ScatterChartBasicDemo, ScatterChartBubblesDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('bubbles') {
        <app-scatter-chart-bubbles-demo />
      }
      @default {
        <app-scatter-chart-basic-demo />
      }
    }
  `,
})
export class ScatterChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-combo-chart-basic-demo',
  imports: [CyrComboChartComponent],
  template: `
    <cyr-combo-chart heading="Rainfall and reservoir level" [labels]="weeks" [series]="series" [y2Axis]="y2Axis" />
  `,
})
export class ComboChartBasicDemo {
  readonly weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'];
  readonly y2Axis: CyrChartYAxis = { format: { style: 'percent' } };
  readonly series: CyrChartSeries[] = [
    { name: 'Rainfall (mm)', data: [34, 12, 48, 61, 9, 27] },
    { name: 'Fill level', type: 'line', axis: 'right', markers: true, data: [0.62, 0.6, 0.66, 0.74, 0.71, 0.72] },
  ];
}

@Component({
  selector: 'app-combo-chart-dual-axis-demo',
  imports: [CyrComboChartComponent],
  template: `
    <cyr-combo-chart
      heading="Roastery operations"
      description="Coffee roasted by line beside roast yield and on-time shipping."
      height="24rem"
      [labels]="months"
      [series]="series"
      [yAxis]="yAxis"
      [y2Axis]="y2Axis"
      [annotations]="annotations"
      [barWidth]="0.55"
    />
  `,
})
export class ComboChartDualAxisDemo {
  readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  readonly yAxis: CyrChartYAxis = { title: 'Roasted', format: (value) => `${value / 1000} t` };
  readonly y2Axis: CyrChartYAxis = { title: 'Yield and on-time', min: 0.7, max: 1, format: { style: 'percent' } };
  readonly series: CyrChartSeries[] = [
    { name: 'Espresso', stack: 'roast', data: [3200, 3350, 3600, 3480, 3900, 4100, 4300, 4250, 4050, 4600, 4800, 5200] },
    { name: 'Filter', stack: 'roast', data: [1800, 1900, 2050, 2200, 2400, 2550, 2700, 2650, 2500, 2900, 3050, 3300] },
    { name: 'Decaf', stack: 'roast', data: [400, 420, 460, 450, 500, 540, 580, 560, 530, 610, 650, 720] },
    { name: 'Roast yield', type: 'line', axis: 'right', data: [0.82, 0.83, 0.83, 0.84, 0.85, 0.84, 0.86, 0.86, 0.85, 0.87, 0.87, 0.88] },
    { name: 'On-time shipping', type: 'line', axis: 'right', dash: 'dashed', data: [0.88, 0.9, 0.86, 0.91, 0.93, 0.92, 0.94, 0.9, 0.89, 0.95, 0.96, 0.97] },
  ];
  readonly annotations: CyrChartAnnotation[] = [
    { type: 'band', from: 'Oct', to: 'Dec', label: 'Holiday season', color: '#b0862a' },
    { type: 'line', axis: 'y2', value: 0.9, label: 'Shipping goal' },
  ];
}

@Component({
  selector: 'app-combo-chart-demo',
  imports: [ComboChartBasicDemo, ComboChartDualAxisDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('dual-axis') {
        <app-combo-chart-dual-axis-demo />
      }
      @default {
        <app-combo-chart-basic-demo />
      }
    }
  `,
})
export class ComboChartDemoComponent {
  readonly example = input('preview');
}
