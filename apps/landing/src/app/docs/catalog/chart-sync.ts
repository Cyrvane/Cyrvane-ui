import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'chart-sync',
  name: 'Chart Sync',
  category: 'charts',
  descriptionKey: 'components.chart-sync.description',
  importStatement: `import { CyrChartSyncDirective, CyrLineChartComponent, CyrBarChartComponent, CyrCandlestickChartComponent, type CyrChartSeries, type CyrChartAnnotation, type CyrChartXAxis, type CyrChartYAxis } from '@cyrvane/ui';`,
  selector: '[cyrChartSync]',
  usageHtml: `<div cyrChartSync>
  <cyr-line-chart [labels]="labels" [series]="first" />
  <cyr-bar-chart [labels]="labels" [series]="second" />
</div>`,
  api: [
  ],
  emitters: [
    { name: 'activeChange', parameters: 'number | null', descriptionKey: 'components.chart-sync.emitters.activeChange' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.chart-sync.examples.basic.title',
      descriptionKey: 'components.chart-sync.examples.basic.description',
      usageHtml: `<div cyrChartSync class="flex flex-col gap-6">
  <cyr-line-chart heading="Wind farm output" height="12rem" legend="none" [labels]="hours" [series]="output" [yAxis]="megawatts" />
  <cyr-bar-chart heading="Turbines online" height="9rem" legend="none" [labels]="hours" [series]="turbines" />
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrChartSyncDirective, CyrLineChartComponent, CyrBarChartComponent, type CyrChartSeries, type CyrChartYAxis } from '@cyrvane/ui';

@Component({
  selector: 'app-chart-sync-basic-example',
  imports: [CyrChartSyncDirective, CyrLineChartComponent, CyrBarChartComponent],
  templateUrl: './chart-sync-basic-example.html',
})
export class ChartSyncBasicExample {
  readonly hours = Array.from({ length: 24 }, (_, i) => \`\${String(i).padStart(2, '0')}:00\`);
  readonly megawatts: CyrChartYAxis = { format: (value) => \`\${value} MW\` };
  readonly output: CyrChartSeries[] = [
    { name: 'Output', type: 'area', color: '#1d8296', data: [5.4, 11.8, 9.9, 14.1, 17.4, 19, 22.1, 27.6, 29.9, 32.8, 36.3, 33.2, 35.8, 35.3, 28, 28.1, 22.2, 20.4, 19.8, 11.4, 12, 9.8, 8.6, 4.1] },
  ];
  readonly turbines: CyrChartSeries[] = [
    { name: 'Turbines', color: '#b0862a', data: [9, 10, 9, 11, 12, 13, 15, 17, 18, 20, 21, 20, 21, 21, 17, 17, 15, 14, 13, 9, 10, 9, 9, 9] },
  ];
}
`,
      keyboard: [],
    },
    {
      id: 'price-volume',
      titleKey: 'components.chart-sync.examples.price-volume.title',
      descriptionKey: 'components.chart-sync.examples.price-volume.description',
      usageHtml: `<div cyrChartSync class="flex flex-col gap-4" (activeChange)="session.set($event)">
  <cyr-candlestick-chart heading="Arabica" height="16rem" legend="none" [labels]="sessions" [series]="prices" />
  <cyr-bar-chart ariaLabel="Volume" height="7rem" legend="none" [labels]="sessions" [series]="volume" [yAxis]="{ ticks: 2 }" />
</div>
<p class="mt-2 text-sm text-muted-foreground">Active session: {{ session() === null ? 'none' : session()! + 1 }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrChartSyncDirective, CyrBarChartComponent, CyrCandlestickChartComponent, type CyrChartSeries } from '@cyrvane/ui';

@Component({
  selector: 'app-chart-sync-price-volume-example',
  imports: [CyrChartSyncDirective, CyrBarChartComponent, CyrCandlestickChartComponent],
  templateUrl: './chart-sync-price-volume-example.html',
})
export class ChartSyncPriceVolumeExample {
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
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.chart-sync.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
