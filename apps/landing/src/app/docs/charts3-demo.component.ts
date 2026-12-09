// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { afterNextRender, Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import {
  CyrBarChartComponent,
  CyrCandlestickChartComponent,
  CyrChartSyncDirective,
  CyrHeatmapChartComponent,
  CyrLineChartComponent,
  CyrTreemapChartComponent,
  type CyrChartAnnotation,
  type CyrChartSeries,
  type CyrChartXAxis,
  type CyrChartYAxis,
  type CyrHeatmapRange,
  type CyrTreemapNode,
} from '@cyrvane/ui';

@Component({
  selector: 'app-heatmap-chart-basic-demo',
  imports: [CyrHeatmapChartComponent],
  template: `
    <cyr-heatmap-chart heading="Library visits by hour" height="22rem" [xLabels]="hours" [yLabels]="days" [data]="visits" />
  `,
})
export class HeatmapChartBasicDemo {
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

@Component({
  selector: 'app-heatmap-chart-ranges-demo',
  imports: [CyrHeatmapChartComponent],
  template: `
    <cyr-heatmap-chart
      heading="Air quality index"
      description="Monthly average by monitoring station."
      height="18rem"
      legend="top"
      [xLabels]="months"
      [yLabels]="stations"
      [data]="index"
      [ranges]="bands"
    />
  `,
})
export class HeatmapChartRangesDemo {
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

@Component({
  selector: 'app-heatmap-chart-scale-demo',
  imports: [CyrHeatmapChartComponent],
  template: `
    <cyr-heatmap-chart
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
    <p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>
  `,
})
export class HeatmapChartScaleDemo {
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

@Component({
  selector: 'app-heatmap-chart-demo',
  imports: [HeatmapChartBasicDemo, HeatmapChartRangesDemo, HeatmapChartScaleDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('ranges') {
        <app-heatmap-chart-ranges-demo />
      }
      @case ('scale') {
        <app-heatmap-chart-scale-demo />
      }
      @default {
        <app-heatmap-chart-basic-demo />
      }
    }
  `,
})
export class HeatmapChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-treemap-chart-basic-demo',
  imports: [CyrTreemapChartComponent],
  template: `
    <cyr-treemap-chart heading="Museum visits by gallery" legend="none" height="20rem" [data]="galleries" />
  `,
})
export class TreemapChartBasicDemo {
  readonly galleries: CyrTreemapNode[] = [
    { label: 'Ancient Egypt', value: 18400 },
    { label: 'Modern art', value: 14100 },
    { label: 'Natural history', value: 12800 },
    { label: 'Maritime', value: 7600 },
    { label: 'Textiles', value: 4900 },
    { label: 'Clocks', value: 3700 },
    { label: 'Coins', value: 2300 },
    { label: 'Maps', value: 1800 },
  ];
}

@Component({
  selector: 'app-treemap-chart-groups-demo',
  imports: [CyrTreemapChartComponent],
  template: `
    <cyr-treemap-chart
      heading="City park budget"
      description="Yearly budget by area and item."
      height="26rem"
      legend="top"
      [data]="budget"
      [valueFormat]="euros"
      (itemClick)="chosen.set($event.label)"
    />
    <p class="mt-2 text-sm text-muted-foreground">Chosen: {{ chosen() || 'none' }}</p>
  `,
})
export class TreemapChartGroupsDemo {
  readonly chosen = signal('');
  readonly euros: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR', notation: 'compact' };
  readonly budget: CyrTreemapNode[] = [
    {
      label: 'Maintenance',
      children: [
        { label: 'Mowing', value: 182000, details: { Crews: 6 } },
        { label: 'Tree care', value: 146000, details: { Crews: 4 } },
        { label: 'Paths', value: 98000 },
        { label: 'Lighting', value: 61000 },
      ],
    },
    {
      label: 'Programs',
      children: [
        { label: 'Concerts', value: 124000, details: { Events: 18 } },
        { label: 'Workshops', value: 57000, details: { Events: 64 } },
        { label: 'Sports', value: 49000 },
      ],
    },
    {
      label: 'Facilities',
      children: [
        { label: 'Playgrounds', value: 132000 },
        { label: 'Restrooms', value: 74000 },
        { label: 'Fountains', value: 38000 },
      ],
    },
    {
      label: 'Nature',
      children: [
        { label: 'Wetlands', value: 88000 },
        { label: 'Pollinator beds', value: 29000 },
      ],
    },
  ];
}

@Component({
  selector: 'app-treemap-chart-demo',
  imports: [TreemapChartBasicDemo, TreemapChartGroupsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('groups') {
        <app-treemap-chart-groups-demo />
      }
      @default {
        <app-treemap-chart-basic-demo />
      }
    }
  `,
})
export class TreemapChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-candlestick-chart-live-demo',
  imports: [CyrCandlestickChartComponent],
  template: `
    <cyr-candlestick-chart
      heading="Lumen / EUR"
      description="Random prices: a new price every 0.6 s and a new candle every five prices."
      height="22rem"
      legend="none"
      [labels]="labels()"
      [series]="series()"
      [yAxis]="yAxis"
      [annotations]="annotations()"
    />
  `,
})
export class CandlestickChartLiveDemo {
  private readonly destroyRef = inject(DestroyRef);
  readonly yAxis: CyrChartYAxis = { format: (value) => `€${value}` };
  readonly candles = signal(this.history(48));
  readonly labels = computed(() => this.candles().map((candle) => candle.time));
  readonly series = computed<CyrChartSeries[]>(() => [
    { name: 'Lumen', data: this.candles().map(({ open, high, low, close }) => ({ open, high, low, close })) },
  ]);
  readonly annotations = computed<CyrChartAnnotation[]>(() => {
    const candles = this.candles();
    const last = candles[candles.length - 1];
    const rising = last.close >= last.open;
    return [
      { type: 'line', value: Math.max(...candles.map((candle) => candle.high)), label: 'Window high', color: '#2f9a62' },
      { type: 'line', value: Math.min(...candles.map((candle) => candle.low)), label: 'Window low', color: '#d0433a' },
      { type: 'line', value: last.close, label: `€${last.close.toFixed(2)}`, color: rising ? '#2f9a62' : '#d0433a', tag: true },
    ];
  });

  constructor() {
    // The timer runs only in the browser.
    afterNextRender(() => {
      let ticks = 0;
      const timer = setInterval(() => {
        ticks++;
        this.candles.update((candles) => {
          const last = candles[candles.length - 1];
          if (ticks % 5 === 0) {
            const time = new Date(last.time.getTime() + 5000);
            return [...candles.slice(1), { time, open: last.close, high: last.close, low: last.close, close: last.close }];
          }
          const close = this.round(last.close + (Math.random() - 0.5) * 0.9 + (120 - last.close) * 0.01);
          return [...candles.slice(0, -1), { ...last, close, high: Math.max(last.high, close), low: Math.min(last.low, close) }];
        });
      }, 600);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  private history(count: number) {
    let open = 120;
    const start = Date.now() - count * 5000;
    return Array.from({ length: count }, (_, i) => {
      const close = this.round(open + (Math.random() - 0.5) * 3 + (120 - open) * 0.05);
      const candle = {
        time: new Date(start + i * 5000),
        open,
        high: this.round(Math.max(open, close) + Math.random() * 1.2),
        low: this.round(Math.min(open, close) - Math.random() * 1.2),
        close,
      };
      open = close;
      return candle;
    });
  }

  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}

@Component({
  selector: 'app-candlestick-chart-average-demo',
  imports: [CyrCandlestickChartComponent],
  template: `
    <cyr-candlestick-chart
      heading="Arabica with its 5-session average"
      height="22rem"
      [labels]="sessions"
      [series]="series"
      [yAxis]="yAxis"
      [annotations]="annotations"
      (pointClick)="chosen.set($event.datum.close ?? null)"
    />
    <p class="mt-2 text-sm text-muted-foreground">Chosen close: {{ chosen() ?? 'none' }}</p>
  `,
})
export class CandlestickChartAverageDemo {
  readonly chosen = signal<number | null>(null);
  readonly sessions = Array.from({ length: 22 }, (_, i) => new Date(2025, 10, 3 + i));
  readonly yAxis: CyrChartYAxis = { format: (value) => `${value}¢` };
  private readonly prices = [
    [212, 213.2, 210.8, 212.3], [212.3, 217.2, 211, 213.4], [213.4, 216.7, 211.7, 216.1], [216.1, 220.5, 212.7, 218.6],
    [218.6, 219.1, 214, 214.6], [214.6, 219.7, 211.8, 218.1], [218.1, 219.7, 214.2, 216.5], [216.5, 222.1, 214.1, 219.2],
    [219.2, 222.7, 218.8, 221.3], [221.3, 222.5, 216.8, 219.6], [219.6, 222.4, 215.7, 220.7], [220.7, 222.4, 217.6, 218.1],
    [218.1, 221.5, 218, 220.6], [220.6, 222.8, 218.8, 219.5], [219.5, 219.5, 215.4, 218.8], [218.8, 220.9, 216.8, 220.3],
    [220.3, 223.8, 219.7, 220.9], [220.9, 224.3, 218.7, 222], [222, 224.6, 217, 219.4], [219.4, 224.1, 215.8, 222.8],
    [222.8, 226.5, 218.4, 221], [221, 225.2, 218.9, 224.8],
  ];
  readonly series: CyrChartSeries[] = [
    { name: 'Arabica', data: this.prices.map(([open, high, low, close]) => ({ open, high, low, close })) },
    {
      name: '5-session average',
      type: 'line',
      color: '#3f78c9',
      data: this.prices.map((_, i) => (i < 4 ? null : Math.round((this.prices.slice(i - 4, i + 1).reduce((sum, price) => sum + price[3], 0) / 5) * 10) / 10)),
    },
  ];
  readonly annotations: CyrChartAnnotation[] = [{ type: 'line', value: 216, label: 'Support' }];
}

@Component({
  selector: 'app-candlestick-chart-demo',
  imports: [CandlestickChartLiveDemo, CandlestickChartAverageDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('average') {
        <app-candlestick-chart-average-demo />
      }
      @default {
        <app-candlestick-chart-live-demo />
      }
    }
  `,
})
export class CandlestickChartDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-chart-sync-basic-demo',
  imports: [CyrChartSyncDirective, CyrLineChartComponent, CyrBarChartComponent],
  template: `
    <div cyrChartSync class="flex flex-col gap-6">
      <cyr-line-chart heading="Wind farm output" height="12rem" legend="none" [labels]="hours" [series]="output" [yAxis]="megawatts" />
      <cyr-bar-chart heading="Turbines online" height="9rem" legend="none" [labels]="hours" [series]="turbines" />
    </div>
  `,
})
export class ChartSyncBasicDemo {
  readonly hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
  readonly megawatts: CyrChartYAxis = { format: (value) => `${value} MW` };
  readonly output: CyrChartSeries[] = [
    { name: 'Output', type: 'area', color: '#1d8296', data: [5.4, 11.8, 9.9, 14.1, 17.4, 19, 22.1, 27.6, 29.9, 32.8, 36.3, 33.2, 35.8, 35.3, 28, 28.1, 22.2, 20.4, 19.8, 11.4, 12, 9.8, 8.6, 4.1] },
  ];
  readonly turbines: CyrChartSeries[] = [
    { name: 'Turbines', color: '#b0862a', data: [9, 10, 9, 11, 12, 13, 15, 17, 18, 20, 21, 20, 21, 21, 17, 17, 15, 14, 13, 9, 10, 9, 9, 9] },
  ];
}

@Component({
  selector: 'app-chart-sync-price-volume-demo',
  imports: [CyrChartSyncDirective, CyrBarChartComponent, CyrCandlestickChartComponent],
  template: `
    <div cyrChartSync class="flex flex-col gap-4" (activeChange)="session.set($event)">
      <cyr-candlestick-chart heading="Arabica" height="16rem" legend="none" [labels]="sessions" [series]="prices" />
      <cyr-bar-chart ariaLabel="Volume" height="7rem" legend="none" [labels]="sessions" [series]="volume" [yAxis]="{ ticks: 2 }" />
    </div>
    <p class="mt-2 text-sm text-muted-foreground">Active session: {{ session() === null ? 'none' : session()! + 1 }}</p>
  `,
})
export class ChartSyncPriceVolumeDemo {
  readonly session = signal<number | null>(null);
  readonly sessions = Array.from({ length: 22 }, (_, i) => new Date(2025, 10, 3 + i));
  private readonly ohlc = [
    [212, 213.2, 210.8, 212.3], [212.3, 217.2, 211, 213.4], [213.4, 216.7, 211.7, 216.1], [216.1, 220.5, 212.7, 218.6],
    [218.6, 219.1, 214, 214.6], [214.6, 219.7, 211.8, 218.1], [218.1, 219.7, 214.2, 216.5], [216.5, 222.1, 214.1, 219.2],
    [219.2, 222.7, 218.8, 221.3], [221.3, 222.5, 216.8, 219.6], [219.6, 222.4, 215.7, 220.7], [220.7, 222.4, 217.6, 218.1],
    [218.1, 221.5, 218, 220.6], [220.6, 222.8, 218.8, 219.5], [219.5, 219.5, 215.4, 218.8], [218.8, 220.9, 216.8, 220.3],
    [220.3, 223.8, 219.7, 220.9], [220.9, 224.3, 218.7, 222], [222, 224.6, 217, 219.4], [219.4, 224.1, 215.8, 222.8],
    [222.8, 226.5, 218.4, 221], [221, 225.2, 218.9, 224.8],
  ];
  readonly prices: CyrChartSeries[] = [{ name: 'Arabica', data: this.ohlc.map(([open, high, low, close]) => ({ open, high, low, close })) }];
  readonly volume: CyrChartSeries[] = [
    { name: 'Lots', color: '#9a7454', data: [135, 165, 277, 165, 242, 285, 219, 279, 156, 246, 163, 129, 263, 232, 181, 165, 125, 255, 298, 298, 287, 297] },
  ];
}

@Component({
  selector: 'app-chart-sync-demo',
  imports: [ChartSyncBasicDemo, ChartSyncPriceVolumeDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('price-volume') {
        <app-chart-sync-price-volume-demo />
      }
      @default {
        <app-chart-sync-basic-demo />
      }
    }
  `,
})
export class ChartSyncDemoComponent {
  readonly example = input('preview');
}
