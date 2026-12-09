import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'candlestick-chart',
  name: 'Candlestick Chart',
  category: 'charts',
  descriptionKey: 'components.candlestick-chart.description',
  importStatement: `import { CyrCandlestickChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: 'cyr-candlestick-chart',
  usageHtml: `<cyr-candlestick-chart [labels]="days" [series]="series" />`,
  api: [
    { name: 'series', type: `CyrChartSeries[]`, defaultValue: `[]`, descriptionKey: 'components.candlestick-chart.api.series' },
    { name: 'labels', type: `(string | number | Date)[]`, defaultValue: `[]`, descriptionKey: 'components.candlestick-chart.api.labels' },
    { name: 'xAxis', type: `CyrChartXAxis`, defaultValue: `{}`, descriptionKey: 'components.candlestick-chart.api.xAxis' },
    { name: 'yAxis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.candlestick-chart.api.yAxis' },
    { name: 'y2Axis', type: `CyrChartYAxis`, defaultValue: `{}`, descriptionKey: 'components.candlestick-chart.api.y2Axis' },
    { name: 'annotations', type: `CyrChartAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.candlestick-chart.api.annotations' },
    { name: 'heading', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.candlestick-chart.api.heading' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.candlestick-chart.api.description' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.candlestick-chart.api.ariaLabel' },
    { name: 'legend', type: `'top' | 'bottom' | 'none'`, defaultValue: `'top'`, descriptionKey: 'components.candlestick-chart.api.legend' },
    { name: 'height', type: `string`, defaultValue: `'20rem'`, descriptionKey: 'components.candlestick-chart.api.height' },
    { name: 'tooltip', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.candlestick-chart.api.tooltip' },
    { name: 'tooltipMode', type: `'auto' | 'labels' | 'panel'`, defaultValue: `'auto'`, descriptionKey: 'components.candlestick-chart.api.tooltipMode' },
    { name: 'barRadius', type: `number`, defaultValue: `4`, descriptionKey: 'components.candlestick-chart.api.barRadius' },
    { name: 'barWidth', type: `number`, defaultValue: `0.7`, descriptionKey: 'components.candlestick-chart.api.barWidth' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.candlestick-chart.api.animate' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.candlestick-chart.api.class' },
  ],
  templates: [
    { name: 'tooltip', type: `TemplateRef<CyrChartTooltipContext>`, descriptionKey: 'components.candlestick-chart.templates.tooltip' },
  ],
  emitters: [
    { name: 'pointClick', parameters: 'CyrChartPointEvent', descriptionKey: 'components.candlestick-chart.emitters.pointClick' },
  ],
  examples: [
    {
      id: 'live',
      titleKey: 'components.candlestick-chart.examples.live.title',
      descriptionKey: 'components.candlestick-chart.examples.live.description',
      usageHtml: `<cyr-candlestick-chart
  heading="Lumen / EUR"
  description="Random prices: a new price every 0.6 s and a new candle every five prices."
  height="22rem"
  legend="none"
  [labels]="labels()"
  [series]="series()"
  [yAxis]="yAxis"
  [annotations]="annotations()"
/>`,
      usageTs: `import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { CyrCandlestickChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-candlestick-chart-live-example',
  imports: [CyrCandlestickChartComponent],
  templateUrl: './candlestick-chart-live-example.html',
})
export class CandlestickChartLiveExample {
  private readonly destroyRef = inject(DestroyRef);
  readonly yAxis: CyrChartYAxis = { format: (value) => \`€\${value}\` };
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
      { type: 'line', value: last.close, label: \`€\${last.close.toFixed(2)}\`, color: rising ? '#2f9a62' : '#d0433a', tag: true },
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
`,
      keyboard: [],
    },
    {
      id: 'average',
      titleKey: 'components.candlestick-chart.examples.average.title',
      descriptionKey: 'components.candlestick-chart.examples.average.description',
      usageHtml: `<cyr-candlestick-chart
  heading="Arabica with its 5-session average"
  height="22rem"
  [labels]="sessions"
  [series]="series"
  [yAxis]="yAxis"
  [annotations]="annotations"
  (pointClick)="chosen.set($event.datum.close ?? null)"
/>
<p class="mt-2 text-sm text-muted-foreground">Chosen close: {{ chosen() ?? 'none' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrCandlestickChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-candlestick-chart-average-example',
  imports: [CyrCandlestickChartComponent],
  templateUrl: './candlestick-chart-average-example.html',
})
export class CandlestickChartAverageExample {
  readonly chosen = signal<number | null>(null);
  readonly sessions = Array.from({ length: 22 }, (_, i) => new Date(2025, 10, 3 + i));
  readonly yAxis: CyrChartYAxis = { format: (value) => \`\${value}¢\` };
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
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.candlestick-chart.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.candlestick-chart.accessibility.arrowright' },
      { key: 'ArrowLeft', descriptionKey: 'components.candlestick-chart.accessibility.arrowleft' },
      { key: 'Home', descriptionKey: 'components.candlestick-chart.accessibility.home' },
      { key: 'End', descriptionKey: 'components.candlestick-chart.accessibility.end' },
      { key: 'Enter', descriptionKey: 'components.candlestick-chart.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.candlestick-chart.accessibility.escape' },
      { key: 'Enter', descriptionKey: 'components.candlestick-chart.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
