import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CyrAutocompleteComponent, CyrMultiSelectComponent, CyrSelectComponent } from '@cyrvane/ui';

const CITIES = [
  { value: 'bue', label: 'Buenos Aires' },
  { value: 'bcn', label: 'Barcelona' },
  { value: 'mad', label: 'Madrid' },
  { value: 'mex', label: 'Mexico City' },
];
const search = (text: string) => CITIES.filter((city) => city.label.toLowerCase().includes(text.toLowerCase()));

// jsdom has neither matchMedia, used by the closing animations, nor scrollIntoView.
beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }),
    });
  }
  Element.prototype.scrollIntoView ??= () => undefined;
});

afterEach(() => document.body.replaceChildren());

const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

async function render<T>(host: Type<T>, before: (instance: T) => void = () => undefined) {
  const fixture = TestBed.createComponent(host);
  document.body.append(fixture.nativeElement);
  before(fixture.componentInstance);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const settle = async (ms = 0) => {
    await wait(ms);
    await fixture.whenStable();
  };
  const press = async (key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(event);
    await settle();
    return event;
  };
  const write = async (text: string) => {
    const input = document.activeElement as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  };
  const options = () => Array.from(document.querySelectorAll('.cyr-overlay-panel [role="option"]'), (item) => item.textContent.trim());
  const highlighted = () => {
    const id = document.activeElement!.getAttribute('aria-activedescendant');
    return id === null ? null : (document.getElementById(id)?.textContent.trim() ?? 'missing');
  };
  return { fixture, host: fixture.componentInstance, root, settle, press, write, options, highlighted };
}

abstract class FilterHost {
  abstract readonly control: FormControl<unknown>;
  readonly cities = signal(CITIES);
  readonly loading = signal(false);
  search(): void {
    this.loading.set(true);
  }
  answer(text: string): void {
    this.cities.set(search(text));
    this.loading.set(false);
  }
}

@Component({
  imports: [CyrSelectComponent, ReactiveFormsModule],
  template: `<cyr-select filter label="City" [options]="cities()" [loading]="loading()" [formControl]="control" (onFilter)="search()" />`,
})
class SelectHost extends FilterHost {
  readonly control = new FormControl<unknown>('');
}

@Component({
  imports: [CyrMultiSelectComponent, ReactiveFormsModule],
  template: `<cyr-multi-select filter label="City" [options]="cities()" [loading]="loading()" [formControl]="control" (onFilter)="search()" />`,
})
class MultiSelectHost extends FilterHost {
  readonly control = new FormControl<unknown>([]);
}

for (const [name, host, empty, chosen] of [
  ['cyr-select', SelectHost, '', 'mad'],
  ['cyr-multi-select', MultiSelectHost, [], ['mad']],
] as const) {
  describe(`${name}: filter with the options of a server`, () => {
    async function open() {
      const context = await render<FilterHost>(host as Type<FilterHost>);
      const trigger = context.root.querySelector<HTMLElement>('[role="combobox"]')!;
      trigger.focus();
      await context.press('ArrowDown');
      await context.settle();
      const filter = document.querySelector<HTMLInputElement>('.cyr-overlay-panel input')!;
      expect(document.activeElement).toBe(filter);
      return { ...context, trigger, filter };
    }

    it('keeps the panel and the focus in the filter while the options load', async () => {
      const { host: instance, trigger, filter, write, options, settle, highlighted, press } = await open();
      await write('m');
      expect(instance.loading()).toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(filter);
      expect(filter.isConnected).toBe(true);
      expect(options()).toEqual([]);
      expect(document.querySelector('.cyr-overlay-panel')!.textContent).toMatch(/Loading|Cargando/);
      await write('ma');
      expect(filter.value).toBe('ma');
      instance.answer('ma');
      await settle();
      expect(options()).toEqual(['Madrid']);
      expect(instance.control.value).toEqual(empty);
      if (name === 'cyr-multi-select') {
        expect(highlighted()).toBe('Madrid');
      }
      await press('Enter');
      expect(instance.control.value).toEqual(chosen);
    });

    it('chooses nothing with the keyboard while the options load', async () => {
      const { host: instance, trigger, write, press } = await open();
      await write('b');
      for (const key of ['ArrowDown', 'Enter']) {
        await press(key);
      }
      expect(instance.control.value).toEqual(empty);
      expect(instance.control.dirty).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      await press('Escape');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(trigger);
      for (const key of ['m', 'a', ' ', 'Enter']) {
        await press(key);
      }
      expect(instance.control.value).toEqual(empty);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('chooses by typing on the closed field only when the options are there', async () => {
      const { host: instance, root, press, settle } = await render<FilterHost>(host as Type<FilterHost>);
      root.querySelector<HTMLElement>('[role="combobox"]')!.focus();
      instance.loading.set(true);
      await settle();
      await press('m');
      expect(instance.control.value).toEqual(empty);
    });
  });
}

describe('cyr-autocomplete: options of an older search', () => {
  @Component({
    imports: [CyrAutocompleteComponent],
    template: `
      <form (submit)="submitted = submitted + 1; $event.preventDefault()">
        <cyr-autocomplete
          label="City"
          [suggestions]="cities()"
          [loading]="loading()"
          [delay]="delay()"
          [autoHighlight]="auto()"
          [(value)]="city"
          (completeMethod)="queries.push($event.query)"
        />
        <button id="next">Send</button>
      </form>
    `,
  })
  class AutoHost {
    readonly cities = signal<readonly (typeof CITIES)[number][]>([]);
    readonly loading = signal(false);
    readonly delay = signal(0);
    readonly auto = signal(false);
    readonly city = signal('');
    readonly queries: string[] = [];
    submitted = 0;
  }

  async function open(before: (host: AutoHost) => void = () => undefined) {
    const context = await render(AutoHost, before);
    const input = context.root.querySelector('input')!;
    input.focus();
    await context.write('b');
    await context.settle(context.host.delay() + 5);
    context.host.cities.set(search('b'));
    await context.settle();
    expect(context.options()).toEqual(['Buenos Aires', 'Barcelona']);
    return { ...context, input };
  }

  it('chooses none while the results load, with the arrows, Enter or Tab', async () => {
    for (const auto of [false, true]) {
      const { host, input, write, press, highlighted, options, settle } = await open((item) => item.auto.set(auto));
      host.loading.set(true);
      await write('mad');
      expect(options()).toEqual([]);
      for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'End', 'Home']) {
        await press(key);
        expect(highlighted()).toBeNull();
      }
      // It was meant for the list: the form is not sent either.
      expect((await press('Enter')).defaultPrevented).toBe(true);
      expect(host.city()).toBe('mad');
      host.cities.set(search('mad'));
      host.loading.set(false);
      await settle();
      expect(highlighted()).toBe(auto ? 'Madrid' : null);
      host.loading.set(true);
      await settle();
      await press('Tab');
      expect(host.city()).toBe('mad');
      expect(input.getAttribute('aria-expanded')).toBe('false');
      document.body.replaceChildren();
    }
  });

  it('lets Enter send the form while the results load, when nothing was looked for in the list', async () => {
    const { host, write, press } = await open();
    host.loading.set(true);
    await write('mad');
    expect((await press('Enter')).defaultPrevented).toBe(false);
  });

  it('chooses none during the delay, though the list of before is still there', async () => {
    const { host, write, press, highlighted, options, settle } = await open((item) => {
      item.auto.set(true);
      item.delay.set(40);
    });
    expect(highlighted()).toBe('Buenos Aires');
    await write('mex');
    expect(options()).toHaveLength(2);
    expect(highlighted()).toBeNull();
    await press('ArrowDown');
    expect((await press('Enter')).defaultPrevented).toBe(true);
    expect(host.city()).toBe('mex');
    await settle(45);
    expect(host.queries).toEqual(['b', 'mex']);
    host.cities.set(search('mex'));
    await settle();
    expect(highlighted()).toBe('Mexico City');
    await press('Enter');
    expect(host.city()).toBe('mex');
    expect(document.activeElement!.getAttribute('aria-expanded')).toBe('false');
  });

  it('highlights only what has the text until the results arrive, also without loading', async () => {
    const { host, write, press, highlighted, settle } = await open((item) => item.auto.set(true));
    await write('mex');
    expect(highlighted()).toBeNull();
    expect((await press('Enter')).defaultPrevented).toBe(true);
    expect(host.city()).toBe('mex');
    await write('bar');
    expect(highlighted()).toBe('Barcelona');
    host.cities.set(search('mex'));
    await settle();
    expect(highlighted()).toBe('Mexico City');
  });

  it('drops the highlight when a late answer changes the list, and keeps it on an option that is still there', async () => {
    const { host, write, press, highlighted, settle } = await open();
    await write('ma');
    host.cities.set(search('ma'));
    await settle();
    await press('ArrowDown');
    expect(highlighted()).toBe('Madrid');
    host.cities.set(search('b'));
    await settle();
    expect(highlighted()).toBeNull();
    await press('Enter');
    expect(host.city()).toBe('ma');

    await press('ArrowDown');
    await press('ArrowDown');
    expect(highlighted()).toBe('Barcelona');
    host.cities.set([CITIES[2], CITIES[1]]);
    await settle();
    expect(highlighted()).toBe('Barcelona');
  });

  @Component({
    imports: [CyrAutocompleteComponent],
    template: `<cyr-autocomplete label="City" autoHighlight [delay]="30" [options]="cities" [(value)]="city" />`,
  })
  class LocalHost {
    readonly cities = CITIES;
    readonly city = signal('');
  }

  it('chooses from its own options right away, also during the delay', async () => {
    const { host, root, write, press, highlighted, settle } = await render(LocalHost);
    root.querySelector('input')!.focus();
    await write('b');
    await settle(35);
    expect(highlighted()).toBe('Buenos Aires');
    await write('mex');
    expect(highlighted()).toBe('Mexico City');
    await press('Enter');
    expect(host.city()).toBe('mex');
  });
});
