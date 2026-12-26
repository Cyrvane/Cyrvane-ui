import { type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrBar3dChartComponent,
  CyrBarChartComponent,
  CyrCandlestickChartComponent,
  CyrComboChartComponent,
  CyrGaugeChartComponent,
  CyrHeatmapChartComponent,
  CyrLineChartComponent,
  CyrPieChartComponent,
  CyrPolarChartComponent,
  CyrRadarChartComponent,
  CyrRangeAreaChartComponent,
  CyrScatter3dChartComponent,
  CyrScatterChartComponent,
  CyrSurfaceChartComponent,
  CyrTreemapChartComponent,
  CyrWaterfallChartComponent,
  provideCyrvaneUi,
  type CyrChartAnnotation,
  type CyrChartSeries,
} from '@cyrvane/ui';

type Inputs = Record<string, unknown>;

/** Draws a chart with its inputs, without the entrance animation. */
function draw<T>(type: Type<T>, inputs: Inputs): { fixture: ComponentFixture<T>; root: HTMLElement; set: (next: Inputs) => void } {
  const fixture = TestBed.createComponent(type);
  const set = (next: Inputs) => {
    for (const [name, value] of Object.entries(next)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
  };
  set({ animate: false, ...inputs });
  return { fixture, root: fixture.nativeElement as HTMLElement, set };
}

const frame = (root: HTMLElement) => root.querySelector<HTMLElement>('[role="group"], [role="meter"]')!;
const live = (root: HTMLElement) => root.querySelector('[aria-live]')!.textContent!.trim();
const rows = (root: HTMLElement) => [...root.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent!.trim()));
const numbersOf = (text: string) => [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
/** Texts of the drawing: ticks, labels and names. */
const texts = (root: HTMLElement) => [...root.querySelectorAll('svg text')].map((text) => text.textContent!.trim());
const legend = (root: HTMLElement) => [...root.querySelectorAll<HTMLButtonElement>('ul button[aria-pressed]')];
const press = (element: HTMLElement, key: string) => element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

/** Every attribute and text that shows a number that is not one. */
function broken(root: HTMLElement): string[] {
  const wrong = /NaN|Infinity|undefined|Invalid/;
  const found: string[] = [];
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const attribute of element.attributes) {
      if (wrong.test(attribute.value)) {
        found.push(`${element.tagName} ${attribute.name}="${attribute.value.slice(0, 60)}"`);
      }
    }
    for (const node of element.childNodes) {
      if (node.nodeType === 3 && wrong.test(node.textContent!)) {
        found.push(`${element.tagName}: ${node.textContent!.trim()}`);
      }
    }
  }
  return found;
}

/** Goes over the whole chart as a user does: with the arrows, with the pointer and through the legend. */
function explore({ fixture, root }: { fixture: ComponentFixture<unknown>; root: HTMLElement }): string[] {
  const found = broken(root);
  const plot = frame(root);
  const check = () => {
    fixture.detectChanges();
    found.push(...broken(root));
  };
  plot.dispatchEvent(new FocusEvent('focus'));
  check();
  for (let i = 0; i < 6; i++) {
    press(plot, 'ArrowRight');
    check();
  }
  press(plot, 'Escape');
  for (const target of [...root.querySelectorAll('svg rect, svg path')]) {
    for (const x of [60, 200, 340, 480, 620]) {
      target.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: 120 }));
      check();
    }
  }
  for (const button of legend(root)) {
    button.click();
    check();
    button.click();
    check();
  }
  return found;
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
});

describe('charts with values that are not numbers', () => {
  const days = ['Mon', 'Tue', 'Wed', 'Thu'];
  const of = (type: CyrChartSeries['type'], data: unknown[], more: Partial<CyrChartSeries> = {}): CyrChartSeries =>
    ({ name: `A ${type ?? 'series'}`, type, data, ...more }) as CyrChartSeries;

  /** Each chart with `wrong` where one of its numbers goes, next to good ones. */
  const cases: Record<string, (wrong: unknown) => [Type<unknown>, Inputs]> = {
    line: (wrong) => [CyrLineChartComponent, { labels: days, series: [of('line', [1, wrong, 3, 4], { markers: true }), of('area', [wrong, { y: wrong }, 2, 5])] }],
    'stacked bars': (wrong) => [CyrBarChartComponent, { labels: days, series: [of('bar', [1, wrong, 3, 4], { stack: 'a' }), of('bar', [2, 2, { y: wrong }, 2], { stack: 'a' })] }],
    range: (wrong) => [
      CyrRangeAreaChartComponent,
      { labels: days, series: [of('range', [{ low: 1, high: 2 }, { low: wrong, high: 4 }, { low: 1, high: wrong }, { low: 2, high: 3 }])] },
    ],
    waterfall: (wrong) => [CyrWaterfallChartComponent, { labels: days, series: [of('waterfall', [{ y: 10, total: true }, wrong, { y: wrong }, 4])] }],
    candles: (wrong) => [
      CyrCandlestickChartComponent,
      {
        labels: days,
        series: [
          of('candle', [
            { open: 10, high: 12, low: 9, close: 11 },
            { open: wrong, high: 12, low: 9, close: 11 },
            { open: 10, high: wrong, low: 9, close: 11 },
            { open: 10, high: 12, low: 9, close: wrong },
          ]),
        ],
      },
    ],
    bubbles: (wrong) => [
      CyrScatterChartComponent,
      { series: [of('scatter', [{ x: 1, y: 2, size: 4 }, { x: wrong, y: 2, size: 4 }, { x: 2, y: wrong, size: 4 }, { x: 3, y: 3, size: wrong }, { x: 4, y: 3, size: -2 }])] },
    ],
    combo: (wrong) => [CyrComboChartComponent, { labels: days, series: [of('bar', [1, wrong, 3, 4]), of('line', [100, 200, wrong, 400], { axis: 'right' })] }],
    'axis limits': (wrong) => [
      CyrLineChartComponent,
      {
        labels: ['2026-01-05', '2026-01-06', '2026-01-07'],
        xAxis: { type: 'time', min: wrong },
        yAxis: { min: wrong, max: wrong },
        series: [of('line', [1, 2, 3])],
        annotations: [
          { type: 'line', value: wrong, label: 'Goal' },
          { type: 'line', value: wrong, label: 'Price', tag: true },
          { type: 'band', axis: 'y', from: wrong, to: 2 },
          { type: 'point', x: '2026-01-06', y: wrong, label: 'Peak' },
        ],
      },
    ],
    pie: (wrong) => [CyrPieChartComponent, { innerRadius: 0.6, data: [{ label: 'A', value: 10 }, { label: 'B', value: wrong }, { label: 'C', value: 30 }] }],
    treemap: (wrong) => [
      CyrTreemapChartComponent,
      { data: [{ label: 'A', children: [{ label: 'A1', value: 10 }, { label: 'A2', value: wrong }] }, { label: 'B', children: [{ label: 'B1', value: 30 }] }] },
    ],
    heatmap: (wrong) => [CyrHeatmapChartComponent, { xLabels: ['Am', 'Pm'], yLabels: ['Mon', 'Tue'], min: wrong, max: wrong, data: [[5, wrong], [20, 10]] }],
    radar: (wrong) => [CyrRadarChartComponent, { axes: ['A', 'B', 'C'], max: wrong, series: [of(undefined, [80, wrong, 60]), of(undefined, [{ y: wrong }, 20, 10])] }],
    polar: (wrong) => [CyrPolarChartComponent, { labels: ['A', 'B', 'C'], max: wrong, series: [of(undefined, [80, wrong, 60]), of(undefined, [{ y: wrong }, 20, 10])] }],
    gauge: (wrong) => [CyrGaugeChartComponent, { value: wrong, min: wrong, max: wrong, scale: true, thresholds: [{ to: 50, color: 'green', label: 'Low' }, { to: wrong, color: 'red' }] }],
    '3D points': (wrong) => [
      CyrScatter3dChartComponent,
      { series: [{ name: 'A', data: [{ x: 1, y: 2, z: 3, size: 2 }, { x: wrong, y: 2, z: 3 }, { x: 2, y: 2, z: 1, size: wrong }, { x: 3, y: 1, z: wrong }] }], zAxis: { min: wrong } },
    ],
    '3D bars': (wrong) => [CyrBar3dChartComponent, { columns: ['A', 'B'], rows: ['One', 'Two'], values: [[1, wrong], [wrong, 4]], valueAxis: { max: wrong } }],
    surface: (wrong) => [CyrSurfaceChartComponent, { values: [[1, wrong, 3], [2, 4, wrong], [1, 1, 1]], xDomain: [wrong, 4] }],
  };

  for (const [name, build] of Object.entries(cases)) {
    it(`draws the rest of the ${name}`, () => {
      for (const wrong of [NaN, Infinity, -Infinity, null, undefined, new Date(NaN)]) {
        const chart = draw(...build(wrong));
        expect(explore(chart), String(wrong)).toEqual([]);
        chart.fixture.destroy();
      }
    });
  }

  it('leaves a value that is not a number out of the share, the table and the keyboard of a pie', () => {
    const { fixture, root } = draw(CyrPieChartComponent, { data: [{ label: 'A', value: 10 }, { label: 'B', value: NaN }, { label: 'C', value: 30 }] });
    expect(rows(root)).toEqual([['A', '10', '25%'], ['B', '', ''], ['C', '30', '75%']]);
    expect(root.querySelectorAll('svg path').length).toBe(2);
    frame(root).dispatchEvent(new FocusEvent('focus'));
    press(frame(root), 'ArrowRight');
    fixture.detectChanges();
    expect(live(root)).toContain('C');
  });

  it('keeps the other cells of a heatmap and the vertices of a radar where they were', () => {
    const cells = (data: unknown) => [...draw(CyrHeatmapChartComponent, { xLabels: ['Am', 'Pm'], yLabels: ['Mon'], data }).root.querySelectorAll('svg g rect')].map((cell) => cell.getAttribute('fill'));
    expect(cells([[5, NaN]])).toEqual(cells([[5, null]]));
    expect(cells([[5, NaN]])[0]).toContain('100%');
    const shape = (data: unknown) => draw(CyrRadarChartComponent, { axes: ['A', 'B', 'C'], series: [{ name: 'S', data }] }).root.querySelector('svg g path')!.getAttribute('d');
    expect(shape([80, NaN, 60])).toBe(shape([80, null, 60]));
  });

  it('reads a range or a price without its numbers as empty, not as zero', () => {
    const range = draw(CyrRangeAreaChartComponent, { labels: ['A', 'B'], series: [{ name: 'R', data: [{ low: NaN, high: NaN }, { low: 1, high: 2 }] }] });
    expect(rows(range.root)).toEqual([['A', ''], ['B', '1 – 2']]);
    const candles = draw(CyrCandlestickChartComponent, { labels: ['A', 'B'], series: [{ name: 'P', data: [{ open: 1, high: 3, low: 1, close: NaN }, { open: 1, high: 3, low: 1, close: 2 }] }] });
    expect(rows(candles.root)).toEqual([['A', ''], ['B', '2']]);
    const gauge = draw(CyrGaugeChartComponent, { value: NaN });
    expect(frame(gauge.root).getAttribute('aria-valuenow')).toBe('0');
    expect(frame(gauge.root).getAttribute('aria-valuetext')).toBe('–');
  });

  it('gives a total without a value the sum of the steps before it', () => {
    const { fixture, root } = draw(CyrWaterfallChartComponent, { labels: ['Open', 'Up', 'Close'], series: [{ name: 'Revenue', data: [{ y: 100, total: true }, 20, { total: true }] }] });
    expect(rows(root).map((row) => row[1])).toEqual(['100', '+20', '120']);
    expect(root.querySelectorAll('svg rect[rx]').length).toBe(3);
    fixture.destroy();
  });
});

describe('dates in charts', () => {
  const series: CyrChartSeries[] = [{ name: 'Visits', data: [1, 2, 3] }];

  it('draws the rest of the points when a date of the labels is not valid', () => {
    for (const labels of [
      ['2026-01-05', 'not a date', '2026-01-07'],
      ['2026-01-05', '2026-02-31', '2026-01-07'],
      [new Date(2026, 0, 5), new Date(NaN), new Date(2026, 0, 7)],
      [new Date(NaN), new Date(2026, 0, 6), new Date(2026, 0, 7)],
      [null, new Date(2026, 0, 6), new Date(2026, 0, 7)],
      [1e20, new Date(2026, 0, 6), new Date(2026, 0, 7)],
      [new Date(NaN), new Date(NaN), new Date(NaN)],
      [],
    ]) {
      for (const type of ['line', 'area', 'bar', 'scatter'] as const) {
        const chart = draw(CyrComboChartComponent, { labels, xAxis: { type: 'time' }, series: [{ ...series[0], type, markers: true }] });
        expect(explore(chart), `${type} ${labels}`).toEqual([]);
        chart.fixture.destroy();
      }
    }
  });

  it('names the slot of a wrong date by its text or its position, and leaves its value out of the plot', () => {
    const { fixture, root } = draw(CyrLineChartComponent, { labels: ['2026-01-05', 'soon', '2026-01-07'], xAxis: { type: 'time' }, series: [{ ...series[0], markers: true }] });
    expect(rows(root).map((row) => row[0])).toEqual([expect.stringContaining('Jan 5, 2026'), 'soon', expect.stringContaining('Jan 7, 2026')]);
    expect(root.querySelectorAll('svg circle').length).toBe(2);
    frame(root).dispatchEvent(new FocusEvent('focus'));
    press(frame(root), 'ArrowRight');
    fixture.detectChanges();
    expect(live(root)).toBe('soon. Visits: 2');
    const dates = draw(CyrBarChartComponent, { labels: [new Date(NaN), new Date(2026, 0, 6)], series: [{ name: 'V', data: [1, 2] }] });
    expect(rows(dates.root).map((row) => row[0])).toEqual(['1', expect.stringContaining('Jan 6, 2026')]);
    expect(dates.root.querySelectorAll('svg rect[rx]').length).toBe(1);
  });

  it('places the points of a time axis by their own dates when there are no labels', () => {
    const data = [5, 6, 8].map((day, i) => ({ x: new Date(2026, 0, day), y: i }));
    const { root } = draw(CyrLineChartComponent, { xAxis: { type: 'time' }, series: [{ name: 'S', data, curve: 'linear' }] });
    const labelled = draw(CyrLineChartComponent, { labels: data.map((datum) => datum.x), series: [{ name: 'S', data: [0, 1, 2], curve: 'linear' }] });
    expect(root.querySelector('svg g path')!.getAttribute('d')).toBe(labelled.root.querySelector('svg g path')!.getAttribute('d'));
  });

  it('reads a text with only a date as that day, in any time zone', () => {
    const { root } = draw(CyrLineChartComponent, { labels: ['2026-01-05', '2026-01-06', '2026-01-07'], xAxis: { type: 'time' }, series });
    expect(rows(root).map((row) => row[0])).toEqual(['Jan 5, 2026', 'Jan 6, 2026', 'Jan 7, 2026'].map((day) => expect.stringContaining(day)));
    // Midnight here: the same place as the Date of that day.
    const line = (labels: unknown) => draw(CyrLineChartComponent, { labels, xAxis: { type: 'time' }, series }).root.querySelector('svg g path')!.getAttribute('d');
    expect(line(['2026-01-05', '2026-01-06', '2026-01-08'])).toBe(line([new Date(2026, 0, 5), new Date(2026, 0, 6), new Date(2026, 0, 8)]));
    const months = draw(CyrLineChartComponent, { labels: ['2026-01', '2026-02', '2026-03'], xAxis: { type: 'time' }, series });
    expect(rows(months.root).map((row) => row[0])).toEqual(['Jan 1, 2026', 'Feb 1, 2026', 'Mar 1, 2026'].map((day) => expect.stringContaining(day)));
    // A text with its own zone still says a moment.
    const moments = [5, 6, 8].map((day) => new Date(Date.UTC(2026, 0, day, 12)));
    expect(line(moments.map((date) => date.toISOString()))).toBe(line(moments));
  });
});

describe('axes and annotations of the charts', () => {
  const plot = (root: HTMLElement) => {
    const area = [...root.querySelectorAll('svg > rect')].at(-1)!;
    const value = (name: string) => Number(area.getAttribute(name));
    return { left: value('x'), top: value('y'), right: value('x') + value('width'), bottom: value('y') + value('height') };
  };

  it('fills an area of the right axis down to the base of its own axis', () => {
    const { root } = draw(CyrComboChartComponent, {
      labels: ['A', 'B', 'C'],
      series: [
        { name: 'Left', type: 'line', data: [100, 200, 150] },
        { name: 'Right', type: 'area', axis: 'right', curve: 'linear', data: [4, 8, 6] },
      ],
    });
    const ys = numbersOf(root.querySelector('svg g path')!.getAttribute('d')!).filter((_, i) => i % 2 === 1);
    const { top, bottom } = plot(root);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(top);
    expect(Math.max(...ys)).toBeCloseTo(bottom, 0);
  });

  function annotated(annotations: CyrChartAnnotation[], more: Inputs = {}) {
    const { root } = draw(CyrLineChartComponent, { labels: ['Mon', 'Tue', 'Wed'], series: [{ name: 'S', data: [10, 90, 50] }], annotations, ...more });
    return { root, area: plot(root), bands: [...root.querySelectorAll('svg > rect[fill-opacity="0.08"]')], rules: [...root.querySelectorAll('svg > line[stroke-width="1.25"]')] };
  }

  it('cuts a band to the plot and leaves out the one that is not in it', () => {
    const { area, bands } = annotated([{ type: 'band', axis: 'y', from: 80, to: 400, label: 'Risk' }]);
    expect(Number(bands[0].getAttribute('y'))).toBe(area.top);
    expect(Number(bands[0].getAttribute('y')) + Number(bands[0].getAttribute('height'))).toBeLessThan(area.bottom);
    expect(annotated([{ type: 'band', axis: 'y', from: 300, to: 400, label: 'Risk' }]).bands.length).toBe(0);
    expect(annotated([{ type: 'band', axis: 'y', from: 80, to: Infinity }]).bands.length).toBe(1);
    expect(annotated([{ type: 'band', from: 'Tue', to: 'Wed' }]).bands.length).toBe(1);
    expect(annotated([{ type: 'band', from: 'Sun', to: 'Wed' }]).bands.length).toBe(0);
  });

  it('draws a note only when its category, its date or its axis is in the chart', () => {
    expect(annotated([{ type: 'line', axis: 'x', value: 'Tue', label: 'Launch' }]).rules.length).toBe(1);
    expect(annotated([{ type: 'line', axis: 'x', value: 'Sun', label: 'Launch' }]).rules.length).toBe(0);
    expect(texts(annotated([{ type: 'point', x: 'Sun', y: 50, label: 'Peak' }]).root)).not.toContain('Peak');
    expect(texts(annotated([{ type: 'point', x: 'Tue', y: 50, label: 'Peak' }]).root)).toContain('Peak');
    expect(annotated([{ type: 'line', axis: 'y2', value: 50 }]).rules.length).toBe(0);
    const dates = { labels: ['2026-01-05', '2026-01-06', '2026-01-07'], xAxis: { type: 'time' } };
    expect(annotated([{ type: 'line', axis: 'x', value: '2025-12-01' }], dates).rules.length).toBe(0);
    expect(annotated([{ type: 'line', axis: 'x', value: '2026-01-06' }], dates).rules.length).toBe(1);
  });

  it('leaves out the notes without a value', () => {
    const notes = [
      { type: 'line', value: null, label: 'Goal' },
      { type: 'line', value: NaN, label: 'Price', tag: true },
      { type: 'band', axis: 'y', from: null, to: 50, label: 'Risk' },
      { type: 'point', x: 'Tue', y: null, label: 'Peak' },
    ] as unknown as CyrChartAnnotation[];
    const { root, bands, rules } = annotated(notes);
    expect([bands.length, rules.length]).toEqual([0, 0]);
    expect(texts(root).filter((text) => ['Goal', 'Price', 'Risk', 'Peak'].includes(text))).toEqual([]);
  });

  it('keeps the tag of a value out of range at the edge, without its line', () => {
    const { root, rules } = annotated([{ type: 'line', value: 500, label: 'Price', tag: true }], { yAxis: { min: 0, max: 100 } });
    expect(rules.length).toBe(0);
    expect(texts(root)).toContain('Price');
  });

  const ticks = (root: HTMLElement) => [...root.querySelectorAll('svg > text[text-anchor="end"]')].map((tick) => tick.textContent!.trim());

  it('stands values that are all zero on an axis from 0 to 1', () => {
    for (const data of [[0, 0, 0], [0, null, 0]]) {
      const { root } = draw(CyrBarChartComponent, { labels: ['A', 'B', 'C'], series: [{ name: 'S', data }] });
      expect(ticks(root)[0]).toBe('0');
      expect(ticks(root).at(-1)).toBe('1');
      for (const bar of root.querySelectorAll('svg rect[rx]')) {
        expect(Number(bar.getAttribute('y'))).toBeCloseTo(plot(root).bottom, 0);
      }
    }
    const fixed = draw(CyrBarChartComponent, { labels: ['A'], yAxis: { min: 0 }, series: [{ name: 'S', data: [0] }] });
    expect(ticks(fixed.root).at(-1)).toBe('1');
    const bars = draw(CyrBar3dChartComponent, { columns: ['A'], rows: ['One'], values: [[0]] });
    expect(bars.root.textContent).not.toContain('-1');
  });

  it('writes small values with the decimals their axis needs', () => {
    const { fixture, root } = draw(CyrLineChartComponent, { labels: ['A', 'B', 'C', 'D'], series: [{ name: 'S', data: [0.001, 0.002, 0.0035, 0.004] }] });
    expect(new Set(ticks(root)).size).toBe(ticks(root).length);
    expect(ticks(root)).toContain('0.002');
    expect(rows(root)[2][1]).toBe('0.0035');
    frame(root).dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root)).toBe('A. S: 0.001');
    // Values of a usual size keep their two decimals.
    expect(rows(draw(CyrLineChartComponent, { labels: ['A', 'B'], series: [{ name: 'S', data: [1.23456, 9] }] }).root)[0][1]).toBe('1.23');
  });

  it('scales the heatmap, the radar and the polar to their largest value, however small', () => {
    const heat = draw(CyrHeatmapChartComponent, { xLabels: ['A', 'B'], yLabels: ['R'], data: [[0.01, 0.05]] });
    expect([...heat.root.querySelectorAll('svg g rect')].map((cell) => /(\d+)%/.exec(cell.getAttribute('fill')!)![1])).toEqual(['20', '100']);
    expect(texts(heat.root)).toContain('0.05');
    const reach = (type: Type<unknown>, inputs: Inputs) => {
      const ys = numbersOf(draw(type, inputs).root.querySelector('svg g path')!.getAttribute('d')!).filter((_, i) => i % 2 === 1);
      return 160 - Math.min(...ys);
    };
    expect(reach(CyrRadarChartComponent, { axes: ['A', 'B', 'C'], series: [{ name: 'S', data: [0.05, 0.02, 0.03] }] })).toBeGreaterThan(100);
    expect(reach(CyrPolarChartComponent, { labels: ['A', 'B', 'C'], series: [{ name: 'S', data: [0.05, 0.02, 0.03] }] })).toBeGreaterThan(100);
    const zero = draw(CyrRadarChartComponent, { axes: ['A', 'B', 'C'], series: [{ name: 'S', data: [0, 0, 0] }] });
    expect(texts(zero.root)).toContain('1');
    expect(broken(zero.root)).toEqual([]);
  });

  it('keeps the hole of a donut with one very large slice, and draws that slice in a pie', () => {
    const path = (value: number, innerRadius: number) =>
      draw(CyrPieChartComponent, { innerRadius, data: [{ label: 'Up', value }, { label: 'Down', value: 100 - value }] }).root.querySelector('svg path')!.getAttribute('d')!;
    for (const value of [55, 90, 99, 99.7, 99.95]) {
      // Outer radius 150, so the hole is an arc of radius 90, drawn backwards.
      expect(path(value, 0.6)).toMatch(/A90,90 0 [01] 0 /);
      // The outer arc goes the long way around.
      expect(path(value, 0)).toMatch(/A150,150 0 1 1 /);
      expect(Math.max(...numbersOf(path(value, 0)).filter((n) => n > 0 && n < 1000))).toBeLessThanOrEqual(640);
    }
  });
});

describe('legend of the charts when the data changes', () => {
  const shown = (root: HTMLElement) => legend(root).map((button) => `${button.textContent!.trim()} ${button.getAttribute('aria-pressed')}`);

  it('keeps the hidden series after a refresh, a new one and a moment without data', () => {
    const series = (...names: string[]): CyrChartSeries[] => names.map((name) => ({ name, data: [Math.random(), 2, 3] }));
    const { fixture, root, set } = draw(CyrLineChartComponent, { labels: ['A', 'B', 'C'], series: series('Heat', 'Rain') });
    legend(root)[0].click();
    fixture.detectChanges();
    expect(shown(root)).toEqual(['Heat false', 'Rain true']);
    set({ series: series('Heat', 'Rain') });
    expect(shown(root)).toEqual(['Heat false', 'Rain true']);
    set({ series: series('Wind', 'Heat', 'Rain') });
    expect(shown(root)).toEqual(['Wind true', 'Heat false', 'Rain true']);
    set({ series: [] });
    set({ series: series('Heat', 'Rain') });
    expect(shown(root)).toEqual(['Heat false', 'Rain true']);
    legend(root)[0].click();
    set({ series: series('Heat', 'Rain') });
    expect(shown(root)).toEqual(['Heat true', 'Rain true']);
  });

  it('follows the app when it changes `hidden`, and tells series with the same name apart', () => {
    const { fixture, root, set } = draw(CyrBarChartComponent, { labels: ['A'], series: [{ name: 'S', data: [1], hidden: true }, { name: 'S', data: [2] }] });
    expect(shown(root)).toEqual(['S false', 'S true']);
    legend(root)[0].click();
    fixture.detectChanges();
    set({ series: [{ name: 'S', data: [3], hidden: true }, { name: 'S', data: [4] }] });
    expect(shown(root)).toEqual(['S true', 'S true']);
    set({ series: [{ name: 'S', data: [3] }, { name: 'S', data: [4], hidden: true }] });
    expect(shown(root)).toEqual(['S true', 'S false']);
  });

  it('keeps what is hidden in the other charts too', () => {
    const cases: [Type<unknown>, () => Inputs][] = [
      [CyrPieChartComponent, () => ({ data: [{ label: 'A', value: Math.random() }, { label: 'B', value: 2 }] })],
      [CyrTreemapChartComponent, () => ({ data: [{ label: 'A', value: Math.random() }, { label: 'B', value: 2 }] })],
      [CyrRadarChartComponent, () => ({ axes: ['X', 'Y', 'Z'], series: [{ name: 'A', data: [Math.random(), 1, 1] }, { name: 'B', data: [1, 2, 3] }] })],
      [CyrPolarChartComponent, () => ({ labels: ['X', 'Y', 'Z'], series: [{ name: 'A', data: [Math.random(), 1, 1] }, { name: 'B', data: [1, 2, 3] }] })],
      [CyrScatter3dChartComponent, () => ({ series: [{ name: 'A', data: [{ x: Math.random(), y: 1, z: 1 }] }, { name: 'B', data: [{ x: 1, y: 2, z: 3 }] }] })],
      // The first band has no name of its own: the one it gets follows the smallest value.
      [CyrHeatmapChartComponent, () => ({ xLabels: ['X'], yLabels: ['Y', 'Z'], data: [[-Math.random()], [80]], ranges: [{ to: 50, color: 'green' }, { to: 100, color: 'red' }] })],
    ];
    for (const [type, inputs] of cases) {
      const { fixture, root, set } = draw(type, inputs());
      legend(root)[0].click();
      fixture.detectChanges();
      set(inputs());
      expect(legend(root).map((button) => button.getAttribute('aria-pressed')), type.name).toEqual(['false', 'true']);
    }
  });
});
