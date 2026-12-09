import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrGaugeChartComponent,
  CyrPieChartComponent,
  CyrPolarChartComponent,
  CyrRadarChartComponent,
  provideCyrvaneUi,
  type CyrChartItemEvent,
  type CyrChartSeries,
  type CyrGaugeThreshold,
  type CyrPieSlice,
} from '@cyrvane/ui';

@Component({
  imports: [CyrPieChartComponent, CyrGaugeChartComponent, CyrRadarChartComponent, CyrPolarChartComponent],
  template: `
    <cyr-pie-chart id="pie" heading="Plans" [data]="slices" [animate]="false" (itemClick)="clicked.set($event)" />
    <cyr-gauge-chart id="gauge" ariaLabel="Load" [value]="value()" [thresholds]="zones" [animate]="false" />
    <cyr-radar-chart id="radar" heading="Skills" [axes]="axes" [series]="radar" [animate]="false" />
    <cyr-polar-chart id="polar" heading="Runs" [labels]="axes" [series]="polar" [animate]="false" />
  `,
})
class HostComponent {
  readonly slices: CyrPieSlice[] = [
    { label: 'Basic', value: 30 },
    { label: 'Pro', value: 50 },
    { label: 'Team', value: 20 },
  ];
  readonly value = signal(72);
  readonly zones: CyrGaugeThreshold[] = [
    { to: 60, color: 'green', label: 'Normal' },
    { to: 100, color: 'red', label: 'High' },
  ];
  readonly axes = ['Speed', 'Range', 'Cost'];
  readonly radar: CyrChartSeries[] = [{ name: 'Model A', data: [4, 2, 5] }];
  readonly polar: CyrChartSeries[] = [
    { name: 'Auto', data: [3, 4, 5] },
    { name: 'Manual', data: [1, 1, 2] },
  ];
  readonly clicked = signal<CyrChartItemEvent | null>(null);
}

describe('radial charts', () => {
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

  it('lists the slices of a pie with their share and selects one with Enter', async () => {
    const { fixture, root } = await setup();
    expect(rows(root, 'pie')).toEqual([
      ['Basic', '30', '30%'],
      ['Pro', '50', '50%'],
      ['Team', '20', '20%'],
    ]);
    const plot = frame(root, 'pie');
    plot.dispatchEvent(new FocusEvent('focus'));
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(live(root, 'pie')).toContain('Pro');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.clicked()).toEqual({ index: 1, label: 'Pro', value: 50 });
  });

  it('hides a slice from the legend and leaves it out of the total', async () => {
    const { fixture, root } = await setup();
    const toggle = root.querySelector<HTMLButtonElement>('#pie button[aria-pressed]')!;
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(rows(root, 'pie')).toEqual([
      ['Pro', '50', '71.4%'],
      ['Team', '20', '28.6%'],
    ]);
  });

  it('exposes the gauge as a meter with its zone', async () => {
    const { fixture, root } = await setup();
    const meter = root.querySelector('#gauge [role="meter"]')!;
    expect(meter.getAttribute('aria-label')).toBe('Load');
    expect(meter.getAttribute('aria-valuenow')).toBe('72');
    expect(meter.getAttribute('aria-valuetext')).toBe('72, High');
    fixture.componentInstance.value.set(140);
    fixture.detectChanges();
    expect(meter.getAttribute('aria-valuenow')).toBe('100');
  });

  it('announces each radar axis and sums the stacked polar sectors', async () => {
    const { fixture, root } = await setup();
    const radar = frame(root, 'radar');
    radar.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'radar')).toBe('Speed. Model A: 4');
    expect(rows(root, 'polar')).toEqual([
      ['Speed', '3', '1', '4'],
      ['Range', '4', '1', '5'],
      ['Cost', '5', '2', '7'],
    ]);
  });
});
