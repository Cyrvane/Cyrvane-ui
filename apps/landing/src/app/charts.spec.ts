import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrBarChartComponent,
  CyrLineChartComponent,
  CyrScatterChartComponent,
  CyrWaterfallChartComponent,
  provideCyrvaneUi,
  type CyrChartPointEvent,
  type CyrChartSeries,
} from '@cyrvane/ui';

@Component({
  imports: [CyrLineChartComponent, CyrBarChartComponent, CyrWaterfallChartComponent, CyrScatterChartComponent],
  template: `
    <cyr-line-chart id="line" heading="Sign-ups" [labels]="days" [series]="lines" [animate]="false" />
    <cyr-bar-chart id="bars" ariaLabel="Orders" [labels]="days" [series]="bars" [animate]="false" />
    <cyr-waterfall-chart id="fall" heading="Bridge" [labels]="steps" [series]="fall" [animate]="false" />
    <cyr-scatter-chart id="dots" heading="Accounts" [series]="dots" [animate]="false" (pointClick)="clicked.set($event)" />
  `,
})
class HostComponent {
  readonly days = ['Mon', 'Tue', 'Wed'];
  readonly steps = ['Open', 'Up', 'Down', 'Close'];
  readonly lines: CyrChartSeries[] = [
    { name: 'Organic', data: [10, 20, 30] },
    { name: 'Referral', data: [5, null, 15] },
  ];
  readonly bars: CyrChartSeries[] = [
    { name: 'North', stack: 'all', data: [3, 4, 5] },
    { name: 'South', stack: 'all', data: [1, 2, 3] },
  ];
  readonly fall: CyrChartSeries[] = [{ name: 'Revenue', data: [{ y: 100, total: true }, 20, -5, { y: 115, total: true }] }];
  readonly dots: CyrChartSeries[] = [{ name: 'Accounts', data: [{ x: 1, y: 2, label: 'Alpha' }, { x: 3, y: 1, label: 'Beta' }] }];
  readonly clicked = signal<CyrChartPointEvent | null>(null);
}

describe('charts', () => {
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

  it('names the chart and lists its data in a table', async () => {
    const { root } = await setup();
    expect(frame(root, 'line').getAttribute('aria-label')).toBe('Sign-ups');
    expect(frame(root, 'line').getAttribute('aria-roledescription')).toBe('chart');
    expect(frame(root, 'bars').getAttribute('aria-label')).toBe('Orders');
    const rows = [...root.querySelectorAll('#line tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent!.trim()));
    expect(rows).toEqual([['Mon', '10', '5'], ['Tue', '20', ''], ['Wed', '30', '15']]);
    expect(root.querySelector('#line svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('moves through the values with the keyboard and announces them', async () => {
    const { fixture, root } = await setup();
    const plot = frame(root, 'line');
    plot.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'line')).toBe('Mon. Organic: 10, Referral: 5');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(live(root, 'line')).toBe('Tue. Organic: 20');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    fixture.detectChanges();
    expect(live(root, 'line')).toContain('Wed');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(live(root, 'line')).toBe('');
  });

  it('labels each line at its value and marks the slot on the X axis', async () => {
    const { fixture, root } = await setup();
    frame(root, 'line').dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    const labels = [...root.querySelectorAll<SVGGElement>('#line svg g.cyr-chart-glide')].filter((group) => group.querySelector('circle'));
    expect(labels.map((group) => group.textContent!.trim())).toEqual(['Organic: 10', 'Referral: 5']);
    // The higher value goes first, and the labels never overlap.
    const heights = labels.map((group) => Number(/,\s*([\d.-]+)px/.exec(group.style.transform)![1]));
    expect(heights[1] - heights[0]).toBeGreaterThanOrEqual(24);
    const mark = [...root.querySelectorAll('#line svg g.cyr-chart-glide')].find((group) => !group.querySelector('circle'));
    expect(mark!.textContent!.trim()).toBe('Mon');
    // With labels there is no panel.
    expect(root.querySelector('#line .min-w-40')).toBeNull();
  });

  it('shows the bars of a slot in one panel', async () => {
    const { fixture, root } = await setup();
    frame(root, 'bars').dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    const panel = root.querySelector<HTMLElement>('#bars .min-w-40')!;
    expect(panel.textContent).toContain('North');
    expect(panel.style.transform).toContain('translate(');
    expect([...root.querySelectorAll('#bars svg g.cyr-chart-glide')].length).toBe(0);
  });

  it('hides a series from the legend', async () => {
    const { fixture, root } = await setup();
    const count = () => root.querySelectorAll('#bars svg rect[rx]').length;
    expect(count()).toBe(6);
    const toggle = root.querySelector<HTMLButtonElement>('#bars button[aria-pressed]')!;
    expect(toggle.getAttribute('aria-label')).toBe('Show or hide North');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(count()).toBe(3);
  });

  it('runs the total of a waterfall', async () => {
    const { fixture, root } = await setup();
    const plot = frame(root, 'fall');
    plot.dispatchEvent(new FocusEvent('focus'));
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(live(root, 'fall')).toBe('Down. Revenue: -5 (Total: 115)');
  });

  it('emits the active point on Enter', async () => {
    const { fixture, root } = await setup();
    const plot = frame(root, 'dots');
    plot.dispatchEvent(new FocusEvent('focus'));
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(live(root, 'dots')).toContain('Beta');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(fixture.componentInstance.clicked()?.datum.label).toBe('Beta');
  });
});
