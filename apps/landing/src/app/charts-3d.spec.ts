import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrBar3dChartComponent,
  CyrFunctionPlotComponent,
  CyrMathError,
  CyrScatter3dChartComponent,
  CyrSurfaceChartComponent,
  provideCyrvaneUi,
  cyrParseMath,
  cyrTryParseMath,
  type CyrPlotFunction,
  type CyrScatter3dSeries,
} from '@cyrvane/ui';

describe('cyrParseMath', () => {
  const value = (source: string, scope: Record<string, number> = {}, names?: string[]) => cyrParseMath(source, names).evaluate(scope);

  it('follows the order of the operators', () => {
    expect(value('1 + 2 * 3')).toBe(7);
    expect(value('(1 + 2) * 3')).toBe(9);
    expect(value('2^3^2')).toBe(512);
    expect(value('-2^2')).toBe(-4);
    expect(value('2^-1')).toBe(0.5);
    expect(value('7 % 4')).toBe(3);
    expect(value('10 / 4 / 5')).toBe(0.5);
  });

  it('reads implicit products, constants and the spellings people paste', () => {
    expect(value('2x', { x: 3 })).toBe(6);
    expect(value('3(x + 1)', { x: 1 })).toBe(6);
    expect(value('(x - 1)(x + 1)', { x: 3 })).toBe(8);
    expect(value('2pi')).toBeCloseTo(Math.PI * 2);
    expect(value('π')).toBeCloseTo(Math.PI);
    expect(value('2 × 3 − 1')).toBe(5);
    expect(value('2 ** 3')).toBe(8);
    // With declared names, a run of them is a product.
    expect(value('xy', { x: 2, y: 5 }, ['x', 'y'])).toBe(10);
  });

  it('calls functions, the absolute value and the factorial', () => {
    expect(value('sin(pi / 2)')).toBeCloseTo(1);
    expect(value('sqrt(16) + abs(-2)')).toBe(6);
    expect(value('log(100)')).toBe(2);
    expect(value('log(8, 2)')).toBeCloseTo(3);
    expect(value('max(1, 7, 3)')).toBe(7);
    expect(value('mod(-1, 3)')).toBe(2);
    expect(value('|x - 5|', { x: 2 })).toBe(3);
    expect(value('4!')).toBe(24);
    expect(value('sin(x)^2 + cos(x)^2', { x: 0.7 })).toBeCloseTo(1);
  });

  it('lists the free names and leaves missing ones as NaN', () => {
    const expression = cyrParseMath('a * x + b');
    expect(expression.names).toEqual(['a', 'x', 'b']);
    expect(expression.evaluate({ a: 2, x: 3 })).toBeNaN();
  });

  it('says what is wrong and where', () => {
    const error = (source: string, names?: string[]) => {
      const result = cyrTryParseMath(source, names);
      return result.error ? [result.error.code, result.error.token, result.error.position] : null;
    };
    expect(error('')).toEqual(['empty', '', 0]);
    expect(error('1 +')).toEqual(['end', '', 3]);
    expect(error('2 * )')).toEqual(['unexpected', ')', 4]);
    expect(error('2 $ 3')).toEqual(['unexpected', '$', 2]);
    expect(error('sin x')).toEqual(['arguments', 'sin', 0]);
    expect(error('pow(2)')).toEqual(['arguments', 'pow', 0]);
    expect(error('foo + x', ['x'])).toEqual(['unknown', 'foo', 0]);
    expect(error('f(2)')).toEqual(['notFunction', 'f', 0]);
    expect(() => cyrParseMath('(')).toThrowError(CyrMathError);
  });
});

@Component({
  imports: [CyrFunctionPlotComponent, CyrSurfaceChartComponent, CyrScatter3dChartComponent, CyrBar3dChartComponent],
  template: `
    <cyr-function-plot id="plot" heading="Waves" [functions]="functions()" [variables]="{ a: 2 }" [xDomain]="[-4, 4]" />
    <cyr-surface-chart id="surface" heading="Bowl" [expression]="expression()" [resolution]="4" [xDomain]="[-2, 2]" [yDomain]="[-2, 2]" [animate]="false" />
    <cyr-scatter-3d-chart id="points" heading="Points" [series]="series" [animate]="false" />
    <cyr-bar-3d-chart id="bars" heading="Bars" [columns]="['A', 'B']" [rows]="['One', 'Two']" [values]="[[1, 2], [3, null]]" [animate]="false" />
  `,
})
class HostComponent {
  readonly functions = signal<CyrPlotFunction[]>([{ expression: 'a * x' }, { expression: 'x^2', name: 'Square' }]);
  readonly expression = signal('x^2 + y^2');
  readonly series: CyrScatter3dSeries[] = [
    { name: 'North', data: [{ x: 1, y: 2, z: 3, label: 'Alpha' }, { x: 2, y: 1, z: 5 }] },
    { name: 'South', data: [{ x: 3, y: 3, z: 1 }] },
  ];
}

describe('3D charts and function plot', () => {
  async function setup() {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  const frame = (root: HTMLElement, id: string) => root.querySelector<HTMLElement>(`#${id} [role="group"]`)!;
  const live = (root: HTMLElement, id: string) => root.querySelector(`#${id} [aria-live]`)!.textContent!.trim();
  const press = (element: HTMLElement, key: string, shiftKey = false) => element.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }));
  const rows = (root: HTMLElement, id: string) =>
    [...root.querySelectorAll(`#${id} tbody tr`)].map((row) => [...row.children].map((cell) => cell.textContent!.trim()));

  it('plots the functions and reads them at the cursor', async () => {
    const { fixture, root } = await setup();
    const plot = frame(root, 'plot');
    expect(plot.getAttribute('aria-label')).toBe('Waves');
    expect(root.querySelector('#plot [id$="-hint"]')!.textContent).toContain('Shift + arrows to move the plot');
    expect([...root.querySelectorAll('#plot button[aria-pressed]')].map((button) => button.textContent!.trim())).toEqual(['y = a * x', 'Square']);
    plot.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'plot')).toBe('x = 0. y = a * x: 0, Square: 0');
    // One minor division of the grid per press: 0.5 here.
    press(plot, 'ArrowRight');
    press(plot, 'ArrowRight');
    fixture.detectChanges();
    expect(live(root, 'plot')).toBe('x = 1. y = a * x: 2, Square: 1');
    expect(rows(root, 'plot')[0]).toEqual(['-4', '-8', '16']);
  });

  it('shows the error of a malformed expression and moves the view', async () => {
    const { fixture, root } = await setup();
    fixture.componentInstance.functions.set([{ expression: 'x +* 2' }]);
    fixture.detectChanges();
    expect(root.querySelector('#plot [role="status"]')!.textContent).toContain('Unexpected "*" at position 4.');
    const plot = frame(root, 'plot');
    const component = fixture.debugElement.query((node) => node.nativeElement.id === 'plot').componentInstance as CyrFunctionPlotComponent;
    const seen: (readonly number[])[] = [];
    component.viewChange.subscribe((view) => seen.push(view.xDomain));
    press(plot, 'ArrowRight', true);
    press(plot, '+');
    press(plot, '0');
    expect(seen[0][0]).toBeCloseTo(-3.2);
    expect(seen[0][1]).toBeCloseTo(4.8);
    expect(seen[1][1] - seen[1][0]).toBeCloseTo(6.4);
    expect(seen[2]).toEqual([-4, 4]);
  });

  it('samples a surface and moves over its grid with the arrows', async () => {
    const { fixture, root } = await setup();
    const surface = frame(root, 'surface');
    // There is no WebGL here: the chart says so and keeps the table.
    expect(root.querySelector('#surface [role="status"]')!.textContent).toContain('cannot draw 3D charts');
    expect(rows(root, 'surface')[0]).toEqual(['-2', '8', '5', '4', '5', '8']);
    surface.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'surface')).toBe('x = -2, y = -2. z: 8');
    press(surface, 'ArrowRight');
    press(surface, 'ArrowUp');
    fixture.detectChanges();
    expect(live(root, 'surface')).toBe('x = -1, y = -1. z: 2');
    fixture.componentInstance.expression.set('x +');
    fixture.detectChanges();
    expect(root.querySelector('#surface [role="status"]')!.textContent).toContain('The expression ends too soon.');
  });

  it('lists the points of the visible series and hides one from the legend', async () => {
    const { fixture, root } = await setup();
    expect(rows(root, 'points')).toEqual([
      ['Alpha', '1', '2', '3'],
      ['North', '2', '1', '5'],
      ['South', '3', '3', '1'],
    ]);
    const points = frame(root, 'points');
    points.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(live(root, 'points')).toBe('Alpha · North. x: 1, y: 2, z: 3');
    root.querySelectorAll<HTMLButtonElement>('#points button[aria-pressed]')[0].click();
    fixture.detectChanges();
    expect(rows(root, 'points')).toEqual([['South', '3', '3', '1']]);
    // The view buttons have names.
    expect([...root.querySelectorAll('#points button[aria-label]:not([aria-pressed])')].map((button) => button.getAttribute('aria-label'))).toEqual([
      'Zoom in',
      'Zoom out',
      'Back to the starting view',
    ]);
  });

  it('reads the bars row by row and skips the empty cells', async () => {
    const { fixture, root } = await setup();
    expect(rows(root, 'bars')).toEqual([
      ['One', '1', '2'],
      ['Two', '3', ''],
    ]);
    const bars = frame(root, 'bars');
    bars.dispatchEvent(new FocusEvent('focus'));
    press(bars, 'End');
    fixture.detectChanges();
    expect(live(root, 'bars')).toBe('Two · A. Value: 3');
  });
});

describe('WebGL context of the 3D charts', () => {
  /** How many times each function of the graphics context was called. */
  let calls: Record<string, number>;

  beforeEach(() => {
    calls = {};
    const count = (name: string) => (calls[name] = (calls[name] ?? 0) + 1);
    const context = new Proxy(
      {},
      {
        get: (_, name) =>
          typeof name !== 'string' || /^[A-Z0-9_]+$/.test(name)
            ? name
            : () => {
                count(name);
                if (name === 'getImageData') return { data: [0, 0, 0, 255] };
                if (name === 'getExtension') return { loseContext: () => count('loseContext') };
                return /^create|^getUniformLocation/.test(name) ? { name } : name === 'getAttribLocation' ? 0 : /Parameter$/.test(name) ? true : undefined;
              },
      },
    );
    vi.stubGlobal('WebGL2RenderingContext', class {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => context) as never);
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const wait = () => new Promise((resolve) => setTimeout(resolve, 60));

  async function show() {
    const fixture = TestBed.createComponent(CyrBar3dChartComponent);
    for (const [name, value] of Object.entries({ columns: ['A', 'B'], rows: ['One'], values: [[1, 2]], animate: false })) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    await wait();
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('gives the context back when the chart is removed, and not when it is moved', async () => {
    const { fixture, root } = await show();
    expect(calls['drawElementsInstanced']).toBeGreaterThan(0);
    const place = document.createElement('section');
    document.body.append(place);
    place.append(root);
    await wait();
    expect(calls['loseContext']).toBeUndefined();
    fixture.destroy();
    await wait();
    expect(calls['loseContext']).toBe(1);
    place.remove();
  });

  it('draws again when the browser takes the context away and gives it back', async () => {
    const { fixture, root } = await show();
    const canvas = root.querySelector('canvas')!;
    const lost = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    const before = calls['drawElementsInstanced'];
    fixture.componentRef.setInput('values', [[4, 5]]);
    fixture.detectChanges();
    await wait();
    expect(calls['drawElementsInstanced']).toBe(before);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    await wait();
    expect(calls['createProgram']).toBe(4);
    expect(calls['drawElementsInstanced']).toBeGreaterThan(before);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('');
  });
});
