import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CyrInputNumberComponent, CyrKnobComponent, CyrSliderComponent } from '@cyrvane/ui';

describe('cyr-input-number: reading and writing with the locale', () => {
  @Component({
    imports: [CyrInputNumberComponent],
    template: `
      <cyr-input-number
        label="Amount"
        showButtons
        [locale]="locale()"
        [mode]="mode()"
        currency="EUR"
        [prefix]="prefix()"
        [suffix]="suffix()"
        [format]="format()"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [(value)]="amount"
      />
    `,
  })
  class Host {
    readonly locale = signal('es-AR');
    readonly mode = signal<'decimal' | 'currency' | 'percent'>('decimal');
    readonly prefix = signal<string | undefined>(undefined);
    readonly suffix = signal<string | undefined>(undefined);
    readonly format = signal(true);
    readonly min = signal<number | null>(null);
    readonly max = signal<number | null>(null);
    readonly step = signal(1);
    readonly amount = signal<number | null>(1.23);
  }

  function setup(changes: (host: Host) => void = () => undefined) {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    changes(host);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input')!;
    const act = (action: () => void) => {
      action();
      fixture.detectChanges();
    };
    /** The whole text of the field, as it is after a key or a paste. */
    const write = (text: string) =>
      act(() => {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    const focus = () => act(() => input.dispatchEvent(new FocusEvent('focus')));
    const leave = () => act(() => input.dispatchEvent(new FocusEvent('blur')));
    const press = (key: string) => act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
    return { host, root, input, write, focus, leave, press, act };
  }

  const locales: [string, string][] = [
    ['es-AR', ','],
    ['de-DE', ','],
    ['fr-FR', ','],
    ['pt-BR', ','],
    ['de-CH', '.'],
    ['en-US', '.'],
    ['en-IN', '.'],
  ];

  for (const [locale, decimal] of locales) {
    it(`goes on from the value with the decimal sign of ${locale}`, () => {
      const { host, input, focus, write, leave } = setup((h) => h.locale.set(locale));
      const shown = input.value;
      focus();
      expect(input.value).toBe(`1${decimal}23`);
      write(`${input.value}5`);
      expect(host.amount()).toBe(1.235);
      write(`1${decimal}2`);
      write(`1${decimal}23`);
      leave();
      expect(input.value).toBe(shown);
    });

    it(`reads back what it shows in ${locale}, also as currency, percent and with a prefix or suffix`, () => {
      for (const mode of ['decimal', 'currency', 'percent'] as const) {
        const { host, input, focus, write, leave } = setup((h) => {
          h.locale.set(locale);
          h.mode.set(mode);
          h.prefix.set(mode === 'decimal' ? '$ ' : undefined);
          h.suffix.set(mode === 'decimal' ? ' kg' : undefined);
          h.amount.set(-1234567.25);
        });
        const shown = input.value;
        host.amount.set(null);
        focus();
        write(shown);
        leave();
        expect(input.value).toBe(shown);
        expect(host.amount()).toBe(mode === 'percent' ? -1234567 : -1234567.25);
      }
    });
  }

  it('keeps the decimal sign with the arrows, the buttons, Home and End', () => {
    const { host, root, input, focus, press, act } = setup((h) => {
      h.min.set(0.5);
      h.max.set(9.5);
      h.step.set(0.001);
      h.amount.set(0.625);
    });
    focus();
    press('ArrowUp');
    expect(input.value).toBe('0,626');
    act(() => root.querySelector<HTMLElement>('button')!.click());
    expect(input.value).toBe('0,627');
    press('End');
    expect(input.value).toBe('9,5');
    press('Home');
    expect(input.value).toBe('0,5');
    expect(host.amount()).toBe(0.5);
  });

  it('shows the same text focused or not without format', () => {
    const { input, focus } = setup((h) => h.format.set(false));
    expect(input.value).toBe('1,23');
    focus();
    expect(input.value).toBe('1,23');
  });

  it('reads pasted numbers', () => {
    const { host, focus, write } = setup();
    focus();
    for (const [text, expected] of [
      ['\u22125', -5],
      ['-0,125', -0.125],
      ['0.125', 0.125],
      ['1.234', 1234],
      ['1.234,56', 1234.56],
      ['1,234.56', 1234.56],
      ['1.234.567', 1234567],
      ['1,234,567', 1234567],
      ['1\u202f234,56 \u20ac', 1234.56],
      ['Rs. 1,234.50', 1234.5],
      ['(1.250,00)', -1250],
      ['1e5', 100000],
      ['2,5e-3', 0.0025],
    ] as const) {
      write(text);
      expect([text, host.amount()]).toEqual([text, expected]);
    }
  });

  it('writes a very small number with its digits', () => {
    const { input, focus } = setup((h) => h.amount.set(1e-7));
    focus();
    expect(input.value).toBe('0,0000001');
  });
});

describe('cyr-input-number: in a form', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrInputNumberComponent],
    template: `<cyr-input-number label="Amount" locale="es-AR" [formControl]="amount" />`,
  })
  class Host {
    readonly amount = new FormControl<number | null>(null);
  }

  it('keeps the text being typed when the form writes the same number back', () => {
    const fixture = TestBed.createComponent(Host);
    const { amount } = fixture.componentInstance;
    amount.valueChanges.subscribe((value) => amount.setValue(value, { emitEvent: false }));
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    input.dispatchEvent(new FocusEvent('focus'));
    for (const text of ['1', '1,', '1,0', '1,05']) {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      expect(input.value).toBe(text);
    }
    expect(amount.value).toBe(1.05);
  });
});

describe('decimal steps', () => {
  @Component({
    imports: [CyrKnobComponent, CyrSliderComponent],
    template: `
      <cyr-knob label="Volume" [min]="min()" [max]="1" [step]="0.1" [(value)]="knob" />
      <cyr-slider label="Volume" [min]="min()" [max]="1" [step]="0.1" [(value)]="slider" />
      <cyr-slider label="Range" range [max]="1" [step]="0.1" [minStepsBetweenHandles]="3" [(value)]="range" />
    `,
  })
  class Host {
    readonly min = signal(0);
    readonly knob = signal(0.2);
    readonly slider = signal<number | readonly [number, number]>(0.2);
    readonly range = signal<number | readonly [number, number]>([0, 0.6]);
  }

  it('add up without the binary remainder', () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const [knob, slider, start] = Array.from(root.querySelectorAll<HTMLElement>('[role="slider"]'));
    const right = (target: HTMLElement) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      fixture.detectChanges();
    };
    right(knob);
    right(slider);
    expect(host.knob()).toBe(0.3);
    expect(host.slider()).toBe(0.3);
    expect(root.querySelector('cyr-knob')!.textContent).toContain('0.3');
    expect(root.querySelector('cyr-knob')!.textContent).not.toContain('0.30000');
    host.min.set(-0.3);
    host.knob.set(-0.1);
    fixture.detectChanges();
    right(knob);
    expect(host.knob()).toBe(0);
    for (let step = 0; step < 5; step += 1) {
      right(start);
    }
    expect(host.range()).toEqual([0.3, 0.6]);
  });
});
