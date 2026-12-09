import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrBarChartComponent,
  CyrCandlestickChartComponent,
  CyrChartSyncDirective,
  CyrHeatmapChartComponent,
  CyrLineChartComponent,
  CyrTreemapChartComponent,
  provideCyrvaneUi,
  type CyrChartItemEvent,
  type CyrChartPointEvent,
  type CyrChartSeries,
  type CyrHeatmapRange,
  type CyrTreemapNode,
} from '@cyrvane/ui';

@Component({
  imports: [CyrHeatmapChartComponent, CyrTreemapChartComponent, CyrCandlestickChartComponent, CyrChartSyncDirective, CyrLineChartComponent, CyrBarChartComponent],
  template: `
    <cyr-heatmap-chart id="heat" heading="Visits" [xLabels]="columns" [yLabels]="rows" [data]="grid" [ranges]="bands" [animate]="false" (itemClick)="cell.set($event)" />
    <cyr-treemap-chart id="tree" heading="Budget" [data]="nodes" [animate]="false" />
    <cyr-candlestick-chart id="candles" heading="Prices" [labels]="days" [series]="prices" [animate]="false" (pointClick)="candle.set($event)" />
    <div cyrChartSync (activeChange)="synced.set($event)">
      <cyr-line-chart id="first" heading="First" [labels]="days" [series]="first" [animate]="false" />
      <cyr-bar-chart id="second" heading="Second" [labels]="days" [series]="second" [animate]="false" />
    </div>
  `,
})
class HostComponent {
  readonly columns = ['Am', 'Pm'];
  readonly rows = ['Mon', 'Tue'];
  readonly grid = [
    [10, 40],
    [70, null],
  ];
  readonly bands: CyrHeatmapRange[] = [
    { to: 50, color: 'green', label: 'Low' },
    { to: 100, color: 'red', label: 'High' },
  ];
  readonly nodes: CyrTreemapNode[] = [
    { label: 'Parks', children: [{ label: 'Trees', value: 30 }, { label: 'Paths', value: 10 }] },
    { label: 'Events', children: [{ label: 'Music', value: 60 }] },
  ];
  readonly days = ['D1', 'D2'];
  readonly prices: CyrChartSeries[] = [{ name: 'Beans', data: [{ open: 10, high: 12, low: 9, close: 11 }, { open: 11, high: 11.5, low: 8, close: 9 }] }];
  readonly first: CyrChartSeries[] = [{ name: 'Wind', data: [3, 5] }];
  readonly second: CyrChartSeries[] = [{ name: 'Turbines', data: [7, 8] }];
  readonly cell = signal<CyrChartItemEvent | null>(null);
  readonly candle = signal<CyrChartPointEvent | null>(null);
  readonly synced = signal<number | null>(null);
}

describe('heatmap, treemap, candlestick and sync', () => {
  async function setup() {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  const frame = (root: HTMLElement, id: string) => root.querySelector<HTMLElement>(`#${id} [role="group"]`)!;
  const live = (root: HTMLElement, id: string) => root.querySelector(`#${id} [aria-live]`)!.textContent!.trim();
  const rows = (root: HTMLElement, id: string) =>
    [...root.querySelectorAll(`#${id} tbody tr`)].map((row) => [...row.children].map((cell) => cell.textContent!.trim()));
  const key = (element: HTMLElement, name: string) => element.dispatchEvent(new KeyboardEvent('keydown', { key: name }));

  it('moves through the heatmap by row and column and names the band', async () => {
    const { fixture, root } = await setup();
    expect(rows(root, 'heat')).toEqual([
      ['Mon', '10', '40'],
      ['Tue', '70', ''],
    ]);
    const grid = frame(root, 'heat');
    grid.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'heat')).toBe('Mon · Am. Low: 10');
    key(grid, 'ArrowDown');
    fixture.detectChanges();
    expect(live(root, 'heat')).toBe('Tue · Am. High: 70');
    key(grid, 'Enter');
    expect(fixture.componentInstance.cell()).toEqual({ index: 2, label: 'Tue · Am', value: 70 });
  });

  it('lists the treemap leaves with their group and share, and hides a group', async () => {
    const { fixture, root } = await setup();
    expect(rows(root, 'tree')).toEqual([
      ['Trees', 'Parks', '30', '30%'],
      ['Paths', 'Parks', '10', '10%'],
      ['Music', 'Events', '60', '60%'],
    ]);
    root.querySelector<HTMLButtonElement>('#tree button[aria-pressed]')!.click();
    fixture.detectChanges();
    expect(rows(root, 'tree')).toEqual([['Music', 'Events', '60', '100%']]);
  });

  it('announces open, high, low and close and emits the candle with Enter', async () => {
    const { fixture, root } = await setup();
    const plot = frame(root, 'candles');
    plot.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'candles')).toBe('D1. Beans · Close: 11 (Open: 10, High: 12, Low: 9)');
    key(plot, 'ArrowRight');
    key(plot, 'Enter');
    expect(fixture.componentInstance.candle()?.index).toBe(1);
    expect(fixture.componentInstance.candle()?.datum.close).toBe(9);
  });

  it('shows the same slot in every synced chart and announces it once', async () => {
    const { fixture, root } = await setup();
    const first = frame(root, 'first');
    first.dispatchEvent(new FocusEvent('focus'));
    key(first, 'ArrowRight');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.synced()).toBe(1);
    expect(live(root, 'first')).toBe('D2. Wind: 5');
    expect(root.querySelector('#second .absolute.z-10')?.textContent).toContain('8');
    expect(live(root, 'second')).toBe('');
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.synced()).toBeNull();
    expect(root.querySelector('#second .absolute.z-10')).toBeNull();
  });
});
