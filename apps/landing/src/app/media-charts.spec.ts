import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrBarChartComponent,
  CyrCalendarComponent,
  CyrCandlestickChartComponent,
  CyrDiagramComponent,
  CyrGaugeChartComponent,
  CyrHeatmapChartComponent,
  CyrLineChartComponent,
  CyrPieChartComponent,
  CyrPolarChartComponent,
  CyrRadarChartComponent,
  CyrScatterChartComponent,
  CyrTreemapChartComponent,
  CyrWaterfallChartComponent,
  provideCyrvaneUi,
} from '@cyrvane/ui';
import { cyrSafeColor } from '@cyrvane/ui/utils/css-color';

async function render<T>(type: Type<T>) {
  TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
  const fixture = TestBed.createComponent(type);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, root: fixture.nativeElement as HTMLElement };
}

@Component({
  imports: [CyrBarChartComponent, CyrScatterChartComponent, CyrCandlestickChartComponent, CyrPieChartComponent, CyrTreemapChartComponent],
  template: `
    <cyr-bar-chart id="bar" heading="Bars" [labels]="labels" [series]="bars" [animate]="false" (pointClick)="clicks.push('bar ' + $event.index)" />
    <cyr-scatter-chart id="scatter" heading="Points" [series]="points" [animate]="false" (pointClick)="clicks.push('scatter ' + $event.index)" />
    <cyr-candlestick-chart id="candle" heading="Prices" [labels]="labels" [series]="prices" [animate]="false" (pointClick)="clicks.push('candle ' + $event.index)" />
    <cyr-pie-chart id="pie" heading="Slices" [data]="slices" [animate]="false" (itemClick)="clicks.push('pie ' + $event.index)" />
    <cyr-treemap-chart id="treemap" heading="Tiles" [data]="slices" [animate]="false" (itemClick)="clicks.push('treemap ' + $event.index)" />
  `,
})
class PressedComponent {
  readonly labels = ['Ann', 'Ben', 'Cat', 'Dan', 'Eve'];
  readonly bars = [{ name: 'Sales', data: [5, 6, 7, 8, 9] }];
  readonly points = [{ name: 'Sizes', data: [1, 2, 3, 4].map((n) => ({ x: n, y: n, label: `P${n - 1}` })) }];
  readonly prices = [{ name: 'Share', data: [1, 2, 3, 4, 5].map((n) => ({ open: 10 + n, close: 14 + n, low: 8 + n, high: 16 + n })) }];
  readonly slices = [30, 25, 20, 15].map((value, i) => ({ label: `Part ${i}`, value }));
  readonly clicks: string[] = [];
}

describe('a press on a chart', () => {
  /** Item 2 of each chart: what receives the press, where it is, and the words its tooltip says. */
  const TARGETS: Record<string, { on: string; center: (root: Element) => [number, number]; says: string }> = {
    bar: { on: 'rect.fill-transparent', center: (chart) => box(chart.querySelectorAll('g rect.transition-opacity, g path.transition-opacity')[2]), says: 'Cat' },
    scatter: { on: 'rect.fill-transparent', center: (chart) => circle(chart.querySelectorAll('circle')[2]), says: 'P2' },
    candle: { on: 'rect.fill-transparent', center: (chart) => box(chart.querySelectorAll('g.transition-opacity rect')[2]), says: 'Cat' },
    pie: { on: 'path.cursor-pointer:nth-of-type(3)', center: () => [200, 100], says: 'Part 2' },
    treemap: { on: 'rect.cursor-pointer', center: () => [200, 100], says: 'Part 2' },
  };
  const number = (element: Element, name: string) => Number(element.getAttribute(name));
  const circle = (element: Element): [number, number] => [number(element, 'cx'), number(element, 'cy')];
  function box(element: Element): [number, number] {
    if (element.tagName === 'path') {
      const [x, y] = /M\s*([\d.]+)[ ,]([\d.]+)/.exec(element.getAttribute('d')!)!.slice(1).map(Number);
      return [x + 1, y - 1];
    }
    return [number(element, 'x') + number(element, 'width') / 2, number(element, 'y') + number(element, 'height') / 2];
  }

  async function setup(id: string) {
    const { fixture, host, root } = await render(PressedComponent);
    const chart = root.querySelector(`#${id}`)!;
    const frame = chart.querySelector<HTMLElement>('[tabindex="0"]')!;
    const all = chart.querySelectorAll(TARGETS[id].on);
    const target = all[Math.min(2, all.length - 1)];
    const [clientX, clientY] = TARGETS[id].center(chart);
    const send = (type: string, init: PointerEventInit = {}) => {
      target.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : MouseEvent)(type, { bubbles: type !== 'pointerleave', cancelable: true, clientX, clientY, ...init }));
      fixture.detectChanges();
    };
    /** What a screen reader hears, which is what the tooltip shows. */
    const said = () => chart.querySelector('[aria-live]')!.textContent!;
    return { fixture, host, frame, send, said };
  }

  afterEach(() => document.body.replaceChildren());

  for (const id of Object.keys(TARGETS)) {
    it(`of the finger gives the item under it, the first time and later: ${id}`, async () => {
      const { host, frame, send, said } = await setup(id);
      for (const round of [1, 2]) {
        // A tap in the order of the browser: the finger is gone before the focus and the click.
        for (const type of ['pointerdown', 'pointerup', 'pointerleave', 'mousedown']) send(type, { pointerType: 'touch' });
        frame.focus();
        send('mouseup');
        send('click', { pointerType: 'touch' });
        expect(host.clicks, `tap ${round}`).toEqual(Array(round).fill(`${id} 2`));
        expect(said(), `tap ${round}`).toContain(TARGETS[id].says);
      }
    });

    it(`of the mouse gives the item under it on a chart without the focus: ${id}`, async () => {
      const { host, frame, send, said } = await setup(id);
      for (const type of ['pointermove', 'pointerdown', 'mousedown']) send(type);
      frame.focus();
      expect(said()).toContain(TARGETS[id].says);
      send('click');
      expect(host.clicks).toEqual([`${id} 2`]);
      expect(said()).toContain(TARGETS[id].says);
    });
  }

  it('does not change what the keyboard does: the focus starts at the first value', async () => {
    const { fixture, host, frame, send, said } = await setup('bar');
    send('mousedown');
    frame.focus();
    fixture.detectChanges();
    expect(said()).toBe('');
    frame.blur();
    await new Promise((resolve) => setTimeout(resolve));
    frame.focus();
    fixture.detectChanges();
    expect(said()).toContain('Ann');
    for (const key of ['ArrowRight', 'Enter']) frame.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
    expect(said()).toContain('Ben');
    expect(host.clicks).toEqual(['bar 1']);
  });
});

const PICTURE = 'url(https://evil.example/pixel.png)';

@Component({
  imports: [
    CyrBarChartComponent, CyrCalendarComponent, CyrCandlestickChartComponent, CyrDiagramComponent, CyrGaugeChartComponent, CyrHeatmapChartComponent, CyrLineChartComponent,
    CyrPieChartComponent, CyrPolarChartComponent, CyrRadarChartComponent, CyrScatterChartComponent, CyrTreemapChartComponent, CyrWaterfallChartComponent,
  ],
  template: `
    @let c = color();
    <cyr-calendar [events]="[{ id: 1, title: 'Call', start: start, end: end, color: c }]" [date]="start" />
    <cyr-calendar view="agenda" [events]="[{ id: 1, title: 'Call', start: start, end: end, color: c }]" [date]="start" />
    <cyr-bar-chart heading="1" [labels]="['a']" [series]="[{ name: 's', color: c, data: [1] }, { name: 't', data: [{ y: 1, color: c }] }]" [annotations]="[{ type: 'line', axis: 'y', value: 1, label: 'x', color: c }, { type: 'point', x: 'a', y: 1, label: 'p', color: c }]" />
    <cyr-line-chart heading="2" [labels]="['a', 'b']" [series]="[{ name: 's', color: c, data: [1, 2] }]" />
    <cyr-scatter-chart heading="3" [series]="[{ name: 's', data: [{ x: 1, y: 1, color: c }] }]" />
    <cyr-candlestick-chart heading="4" [labels]="['a']" [series]="[{ name: 's', data: [{ open: 1, close: 2, low: 0, high: 3, color: c }] }]" />
    <cyr-waterfall-chart heading="5" [labels]="['a']" [series]="[{ name: 's', data: [{ y: 1, color: c }] }]" />
    <cyr-pie-chart heading="6" [data]="[{ label: 'a', value: 1, color: c }]" />
    <cyr-polar-chart heading="7" [labels]="['a', 'b', 'c']" [series]="[{ name: 's', color: c, data: [1, 2, 3] }]" />
    <cyr-radar-chart heading="8" [axes]="['a', 'b', 'c']" [series]="[{ name: 's', color: c, data: [1, 2, 3] }]" />
    <cyr-treemap-chart heading="9" [data]="[{ label: 'a', color: c, children: [{ label: 'b', value: 1, color: c }, { label: 'd', value: 2 }] }]" />
    <cyr-heatmap-chart heading="10" [xLabels]="['a']" [yLabels]="['b']" [data]="[[1]]" [ranges]="[{ to: 5, label: 'low', color: c }]" />
    <cyr-gauge-chart heading="11" [value]="5" [min]="0" [max]="10" [thresholds]="[{ to: 10, color: c }]" />
    <cyr-diagram [nodes]="nodes" [edges]="[{ id: 'e', source: 'a', target: 'b', color: c }]" [edgeTypes]="[{ id: 't', name: 'T', color: c }]" [selectedEdges]="['e']" />
  `,
})
class PaintedComponent {
  readonly color = signal(PICTURE);
  readonly start = new Date(2026, 5, 10, 10);
  readonly end = new Date(2026, 5, 10, 11);
  readonly nodes = [
    { id: 'a', x: 0, y: 0, label: 'A' },
    { id: 'b', x: 300, y: 0, label: 'B' },
  ];
}

describe('a color of the data', () => {
  afterEach(() => document.body.replaceChildren());

  it('is not written when it is a picture of another server', async () => {
    const { root } = await render(PaintedComponent);
    expect(root.querySelectorAll('svg').length).toBeGreaterThan(10);
    expect(root.innerHTML).not.toContain('evil.example');
  });

  it('is written as it is when it is a color', async () => {
    const { fixture, host, root } = await render(PaintedComponent);
    host.color.set('rgb(1, 2, 3)');
    fixture.detectChanges();
    await fixture.whenStable();
    for (const chart of root.querySelectorAll('cyr-calendar, cyr-diagram, [id], :scope > *')) {
      if (chart.parentElement === root) {
        expect(chart.innerHTML, chart.tagName).toContain('rgb(1, 2, 3)');
      }
    }
  });

  it('can be any color of CSS, or a gradient of the page', () => {
    for (const color of [
      '#1d4ed8', '#fffa', 'teal', 'transparent', 'currentColor', 'rgb(1 2 3 / 50%)', 'rgba(1, 2, 3, 0.5)', 'hsl(210deg 40% 50%)', 'oklch(0.7 0.12 250)', 'var(--color-chart-2)',
      'var(--ui-chart-1, #e0560f)', 'color-mix(in oklab, var(--color-primary) 40%, transparent)', 'light-dark(white, black)', 'url(#shade)',
    ]) {
      expect(cyrSafeColor(color), color).toBe(color);
    }
    for (const value of [
      PICTURE, 'URL(//evil.example/a)', 'url("#a")url(//evil.example)', 'red url(x)', 'image-set(\'https://evil.example/a\' 1x)', 'image(//evil.example)', 'red; background: blue', 'red} a { color: red',
      'u\\72l(//evil.example)', 'url/**/(//evil.example)', '', 'x'.repeat(201), undefined, null, 5,
    ]) {
      expect(cyrSafeColor(value), String(value)).toBeUndefined();
    }
  });
});
