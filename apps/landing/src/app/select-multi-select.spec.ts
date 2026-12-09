import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrMultiSelectComponent, CyrSelectComponent } from '@cyrvane/ui';

const CITIES = [
  { label: 'New York', value: 'NY' },
  { label: 'Buenos Aires', value: 'BA' },
  { label: 'Barcelona', value: 'BCN' },
];

const ITEMS = Array.from({ length: 10000 }, (_, i) => `Item ${i + 1}`);

@Component({
  imports: [CyrSelectComponent],
  template: `
    <cyr-select [(value)]="city" [options]="cities" optionLabel="label" optionValue="value" label="City" editable />
    <cyr-select [options]="items" label="Item" virtualScroll [virtualScrollItemSize]="36" />
  `,
})
class SelectHostComponent {
  readonly cities = CITIES;
  readonly items = ITEMS;
  readonly city = signal<string | null>(null);
}

@Component({
  imports: [CyrMultiSelectComponent],
  template: `
    <cyr-multi-select [(value)]="cities" [options]="options" optionLabel="label" optionValue="value" label="Cities" display="chip" />
    <cyr-multi-select [options]="items" label="Items" virtualScroll [virtualScrollItemSize]="36" />
  `,
})
class MultiSelectHostComponent {
  readonly options = CITIES;
  readonly items = ITEMS;
  readonly cities = signal<string[]>(['NY', 'BA', 'BCN']);
}

// jsdom does not implement matchMedia, used by the panels' closing animations.
beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
  }
});

function key(target: HTMLElement, keyName: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function visibleOptionLabels(): string[] {
  return Array.from(document.querySelectorAll('[role="option"]')).map((el) => el.textContent?.trim() ?? '');
}

describe('cyr-select', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [SelectHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(SelectHostComponent);
    fixture.detectChanges();
    const [editableEl, virtualEl] = Array.from(fixture.nativeElement.querySelectorAll('cyr-select')) as HTMLElement[];
    return { fixture, editableEl, virtualEl, host: fixture.componentInstance };
  }

  afterEach(() => {
    document.querySelectorAll('[role="listbox"]').forEach((el) => el.closest('body > *')?.remove());
  });

  it('editable: el texto filtra las opciones sin resaltar ninguna', async () => {
    const { fixture, editableEl } = await setup();
    const input = editableEl.querySelector('input[role="combobox"]') as HTMLInputElement;
    type(input, 'bar');
    fixture.detectChanges();
    expect(visibleOptionLabels()).toEqual(['Barcelona']);
    expect(input.getAttribute('aria-activedescendant')).toBeFalsy();
  });

  it('editable: Enter con el texto exacto de una opción usa su valor', async () => {
    const { fixture, editableEl, host } = await setup();
    const input = editableEl.querySelector('input[role="combobox"]') as HTMLInputElement;
    type(input, 'buenos aires');
    fixture.detectChanges();
    expect(key(input, 'Enter').defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(host.city()).toBe('BA');
  });

  it('editable: Enter con texto libre lo conserva', async () => {
    const { fixture, editableEl, host } = await setup();
    const input = editableEl.querySelector('input[role="combobox"]') as HTMLInputElement;
    type(input, 'Madrid');
    fixture.detectChanges();
    key(input, 'Enter');
    fixture.detectChanges();
    expect(host.city()).toBe('Madrid');
  });

  it('virtualScroll: solo renderiza las opciones visibles', async () => {
    const { fixture, virtualEl } = await setup();
    const trigger = virtualEl.querySelector('[role="combobox"]') as HTMLElement;
    key(trigger, 'ArrowDown');
    fixture.detectChanges();
    const options = document.querySelectorAll('[role="option"]');
    expect(options.length).toBeGreaterThan(0);
    expect(options.length).toBeLessThan(50);
    expect(options[0]?.getAttribute('aria-setsize')).toBe('10000');
    expect(options[0]?.getAttribute('aria-posinset')).toBe('1');
  });
});

describe('cyr-multi-select', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [MultiSelectHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(MultiSelectHostComponent);
    fixture.detectChanges();
    const [chipsEl, virtualEl] = Array.from(fixture.nativeElement.querySelectorAll('cyr-multi-select')) as HTMLElement[];
    return { fixture, chipsEl, virtualEl };
  }

  afterEach(() => {
    document.querySelectorAll('[role="listbox"]').forEach((el) => el.closest('body > *')?.remove());
  });

  it('con chips, el campo tiene un alto mínimo en vez de fijo', async () => {
    const { chipsEl } = await setup();
    const combobox = chipsEl.querySelector('[role="combobox"]') as HTMLElement;
    const trigger = combobox.parentElement as HTMLElement;
    expect(trigger.className).toContain('min-h-ui-control-md');
    expect(trigger.className.split(' ')).not.toContain('h-ui-control-md');
    expect(combobox.classList.contains('truncate')).toBe(false);
  });

  it('virtualScroll: solo renderiza las opciones visibles', async () => {
    const { fixture, virtualEl } = await setup();
    const trigger = virtualEl.querySelector('[role="combobox"]') as HTMLElement;
    key(trigger, 'ArrowDown');
    fixture.detectChanges();
    const options = document.querySelectorAll('[role="option"]');
    expect(options.length).toBeGreaterThan(0);
    expect(options.length).toBeLessThan(50);
    expect(options[0]?.getAttribute('aria-setsize')).toBe('10000');
  });
});
