import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrI18n, CyrInputNumberComponent, provideCyrvaneUi } from '@cyrvane/ui';

@Component({
  imports: [CyrInputNumberComponent],
  template: `
    <cyr-input-number label="Price" locale="en-US" mode="currency" currency="USD" [(value)]="price" />
    <cyr-input-number label="Discount" locale="en-US" prefix="-" suffix=" %" [(value)]="discount" (onFocus)="select && selectAll($event)" />
  `,
})
class PriceHost {
  readonly price = signal<number | null>(1095);
  readonly discount = signal<number | null>(1234.5);
  select = false;
  selectAll(event: FocusEvent): void {
    (event.target as HTMLInputElement).select();
  }
}

describe('cyr-input-number: entering the field', () => {
  async function setup() {
    const fixture = TestBed.createComponent(PriceHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const inputs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    return { fixture, host: fixture.componentInstance, inputs };
  }

  const selection = (input: HTMLInputElement) => input.value.slice(input.selectionStart!, input.selectionEnd!);

  afterEach(() => document.body.replaceChildren());

  it('keeps the whole amount selected, as Tab leaves it, so what is typed replaces it', async () => {
    const { fixture, inputs } = await setup();
    expect(inputs[0].value).toBe('$1,095.00');
    for (const input of inputs) {
      input.select();
      input.focus();
      await fixture.whenStable();
      expect(input.value).toMatch(/^[\d.]+$/);
      expect(selection(input)).toBe(input.value);
      input.blur();
      await fixture.whenStable();
    }
    expect(inputs.map((input) => input.value)).toEqual(['$1,095.00', '-1,234.5 %']);
  });

  it('shows the text to edit during the focus event, so the browser places the caret in it', async () => {
    const { inputs } = await setup();
    let seen = '';
    inputs[0].addEventListener('focus', () => (seen = inputs[0].value));
    inputs[0].focus();
    expect(seen).toBe('1095');
  });

  it('leaves the caret alone when only a part was selected', async () => {
    const { fixture, inputs } = await setup();
    inputs[0].setSelectionRange(2, 2);
    inputs[0].focus();
    await fixture.whenStable();
    expect(selection(inputs[0])).toBe('');
  });

  it('keeps the selection made in onFocus', async () => {
    const { fixture, host, inputs } = await setup();
    host.select = true;
    inputs[1].focus();
    await fixture.whenStable();
    expect(selection(inputs[1])).toBe('1234.5');
  });

  it('shows the format again when the focus leaves before the view renders', async () => {
    const { fixture, inputs } = await setup();
    inputs[0].focus();
    inputs[0].blur();
    expect(inputs[0].value).toBe('$1,095.00');
    await fixture.whenStable();
    expect(inputs[0].value).toBe('$1,095.00');
  });
});

describe('cyr-input-number: locale of the app', () => {
  @Component({
    imports: [CyrInputNumberComponent],
    template: `
      <cyr-input-number label="App" [(value)]="amount" />
      <cyr-input-number label="Own" locale="en-US" [(value)]="own" />
    `,
  })
  class LocaleHost {
    readonly amount = signal<number | null>(1234.5);
    readonly own = signal<number | null>(1234.5);
  }

  async function setup(locale?: string) {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ locale })] });
    const fixture = TestBed.createComponent(LocaleHost);
    await fixture.whenStable();
    const inputs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    const type = async (index: number, text: string) => {
      inputs[index].dispatchEvent(new FocusEvent('focus'));
      inputs[index].value = text;
      inputs[index].dispatchEvent(new Event('input', { bubbles: true }));
      inputs[index].dispatchEvent(new FocusEvent('blur'));
      await fixture.whenStable();
    };
    return { fixture, host: fixture.componentInstance, inputs, type };
  }

  // Both, so that one is not the locale of the machine that runs the test.
  for (const [locale, shown, dot, comma] of [
    ['de', '1.234,5', 12345, 12.345],
    ['en-US', '1,234.5', 12.345, 12345],
  ] as const) {
    it(`writes and reads the number with it (${locale})`, async () => {
      const { host, inputs, type } = await setup(locale);
      expect(inputs[0].value).toBe(shown);
      await type(0, '12.345');
      expect(host.amount()).toBe(dot);
      await type(0, '12,345');
      expect(host.amount()).toBe(comma);
    });
  }

  it('prefers its own locale', async () => {
    const { host, inputs, type } = await setup('de');
    expect(inputs[1].value).toBe('1,234.5');
    await type(1, '12.345');
    expect(host.own()).toBe(12.345);
  });

  it('follows the app when its language changes', async () => {
    const { fixture, inputs } = await setup('de');
    TestBed.inject(CyrI18n).use({}, 'en-US');
    await fixture.whenStable();
    expect(inputs[0].value).toBe('1,234.5');
  });

  it('uses the one of the browser without any', async () => {
    const { inputs } = await setup();
    expect(inputs[0].value).toBe(new Intl.NumberFormat().format(1234.5));
  });
});
