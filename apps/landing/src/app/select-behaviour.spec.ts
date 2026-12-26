import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrMultiSelectComponent, CyrSelectComponent, cyrNextLayer } from '@cyrvane/ui';

const COUNTRIES = [
  { value: 'ar', label: 'Argentina' },
  { value: 'br', label: 'Brazil' },
];
/** The value of each option is the label of another one. */
const FLOORS = [
  { value: 0, label: '1' },
  { value: 1, label: '2' },
  { value: 2, label: '3' },
  { value: 3, label: '4' },
];

@Component({
  imports: [CyrSelectComponent],
  template: `<cyr-select editable [(value)]="value" [options]="options()" (onChange)="changes.push($event.value)" /><button id="next">Next</button>`,
})
class EditableHostComponent {
  readonly value = signal<unknown>('');
  readonly options = signal<readonly { value: unknown; label: string }[]>(COUNTRIES);
  readonly changes: unknown[] = [];
}

abstract class FieldHost {
  abstract readonly control: FormControl;
  readonly options = COUNTRIES;
  readonly loading = signal(false);
  readonly filter = signal(true);
  readonly appendTo = signal<'self' | 'body'>('self');
  readonly events: string[] = [];
}

@Component({
  selector: 'app-select-field',
  imports: [CyrSelectComponent, ReactiveFormsModule],
  template: `
    <cyr-select
      label="Country"
      [formControl]="control"
      [options]="options"
      [filter]="filter()"
      [loading]="loading()"
      [appendTo]="appendTo()"
      (onFocus)="events.push('focus')"
      (onBlur)="events.push('blur')"
    />
    <button id="next">Next</button>
  `,
})
class SelectFieldComponent extends FieldHost {
  readonly control = new FormControl('', Validators.required);
}

@Component({
  selector: 'app-multi-select-field',
  imports: [CyrMultiSelectComponent, ReactiveFormsModule],
  template: `
    <cyr-multi-select
      label="Country"
      [formControl]="control"
      [options]="options"
      [filter]="filter()"
      [loading]="loading()"
      [appendTo]="appendTo()"
      (onFocus)="events.push('focus')"
      (onBlur)="events.push('blur')"
    />
    <button id="next">Next</button>
  `,
})
class MultiSelectFieldComponent extends FieldHost {
  readonly control = new FormControl<string[]>([], Validators.required);
}

// jsdom has neither matchMedia, used by the closing animations, nor scrollIntoView.
beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }) });
  }
  Element.prototype.scrollIntoView ??= () => undefined;
});

afterEach(() => {
  document.querySelectorAll('body > .cyr-overlay-panel').forEach((panel) => panel.remove());
});

function press(target: Element, type = 'mousedown'): MouseEvent {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function keydown(target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

async function render<T>(host: Type<T>, before?: (instance: T) => void) {
  const fixture = TestBed.createComponent(host);
  before?.(fixture.componentInstance);
  const refresh = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await refresh();
  const element = fixture.nativeElement as HTMLElement;
  return {
    host: fixture.componentInstance,
    refresh,
    trigger: element.querySelector('[role="combobox"]') as HTMLInputElement,
    label: element.querySelector('label') as HTMLLabelElement,
    next: element.querySelector('#next') as HTMLButtonElement,
    panel: () => document.querySelector('.cyr-overlay-panel') as HTMLElement,
    filterInput: () => document.querySelector('.cyr-overlay-panel input') as HTMLInputElement,
    expanded: () => element.querySelector('[role="combobox"]')?.getAttribute('aria-expanded'),
  };
}

describe('editable select', () => {
  async function setup(before?: (instance: EditableHostComponent) => void) {
    const context = await render(EditableHostComponent, before);
    return {
      ...context,
      type: async (text: string) => {
        context.trigger.focus();
        context.trigger.value = text;
        context.trigger.dispatchEvent(new Event('input', { bubbles: true }));
        await context.refresh();
      },
      leave: async () => {
        context.next.focus();
        await context.refresh();
      },
    };
  }

  it('keeps the typed text when it is the value of an option', async () => {
    const { host, trigger, type, leave } = await setup();
    await type('ar');
    expect(trigger.value).toBe('ar');
    expect(document.querySelector('[role="option"][aria-selected="true"]')).toBeNull();
    await type('arm');
    expect(trigger.value).toBe('arm');
    await leave();
    expect(host.value()).toBe('arm');
    expect(trigger.value).toBe('arm');
  });

  it('does not change the value when the field is entered and left without typing', async () => {
    const { host, trigger, leave } = await setup((instance) => {
      instance.options.set(FLOORS);
      instance.value.set(3);
    });
    expect(trigger.value).toBe('4');
    for (let turn = 0; turn < 3; turn += 1) {
      trigger.focus();
      await leave();
    }
    expect(host.value()).toBe(3);
    expect(trigger.value).toBe('4');
    expect(host.changes).toEqual([]);
  });

  it('confirms the text once: leaving again does not take an option that arrived later', async () => {
    const { host, trigger, type, leave } = await setup((instance) => instance.options.set([]));
    await type('Brazil');
    await leave();
    host.options.set(COUNTRIES);
    trigger.focus();
    await leave();
    expect(host.value()).toBe('Brazil');
  });

  it('takes the option whose label was typed, and shows it', async () => {
    const { host, trigger, type, leave } = await setup((instance) => instance.options.set(FLOORS));
    await type('2');
    await leave();
    expect(host.value()).toBe(1);
    expect(trigger.value).toBe('2');
  });

  it('shows the label of an option chosen with its value typed', async () => {
    const { host, trigger, type, refresh } = await setup();
    await type('ar');
    press(document.querySelector('[role="option"]') as Element);
    await refresh();
    expect(host.value()).toBe('ar');
    expect(trigger.value).toBe('Argentina');
  });

  it('follows a value set from outside', async () => {
    const { host, trigger, type, refresh } = await setup();
    await type('arm');
    host.value.set('br');
    await refresh();
    expect(trigger.value).toBe('Brazil');
  });

  it('leaves the keys to the input method while it composes', async () => {
    const { host, trigger, type, refresh, expanded } = await setup();
    await type('b');
    for (const key of ['ArrowDown', 'Enter', 'Escape']) {
      expect(keydown(trigger, key, { isComposing: true }).defaultPrevented).toBe(false);
    }
    await refresh();
    expect(expanded()).toBe('true');
    expect(host.value()).toBe('b');
  });
});

for (const [name, field] of [
  ['select', SelectFieldComponent],
  ['multi-select', MultiSelectFieldComponent],
] as readonly (readonly [string, Type<FieldHost>])[]) {
  describe(`leaving a ${name}`, () => {
    async function open(before?: (instance: FieldHost) => void) {
      const context = await render(field, before);
      context.trigger.focus();
      keydown(context.trigger, 'ArrowDown');
      await context.refresh();
      return context;
    }

    it('moves the focus between the field and its filter without leaving', async () => {
      const { host, trigger, filterInput, refresh, expanded } = await open();
      expect(document.activeElement).toBe(filterInput());
      trigger.focus();
      filterInput().focus();
      await refresh();
      expect(expanded()).toBe('true');
      expect(host.control.touched).toBe(false);
      expect(host.events).toEqual(['focus']);
    });

    it('a press outside closes the panel, marks it as touched and emits blur once', async () => {
      const { host, next, refresh, expanded } = await open();
      press(next, 'pointerdown');
      next.focus();
      await refresh();
      expect(expanded()).toBe('false');
      expect(host.control.touched).toBe(true);
      expect(host.events).toEqual(['focus', 'blur']);
    });

    it('a tap outside leaves the field, though nothing takes the focus', async () => {
      const { host, refresh, expanded } = await open();
      const tap = new MouseEvent('pointerdown', { bubbles: true });
      Object.defineProperty(tap, 'pointerType', { value: 'touch' });
      document.body.dispatchEvent(tap);
      await refresh();
      expect(expanded()).toBe('false');
      expect(host.control.touched).toBe(true);
      expect(host.events).toEqual(['focus', 'blur']);
    });

    it('focus moved from the filter to another field closes the panel', async () => {
      const { host, next, refresh, expanded } = await open();
      next.focus();
      await refresh();
      expect(expanded()).toBe('false');
      expect(host.control.touched).toBe(true);
      expect(host.events).toEqual(['focus', 'blur']);
    });

    it('stays open when the filter loses the focus to nowhere, as with a hidden mobile keyboard', async () => {
      const { host, filterInput, refresh, expanded } = await open();
      filterInput().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      await refresh();
      expect(expanded()).toBe('true');
      expect(host.control.touched).toBe(false);
    });

    for (const appendTo of ['self', 'body'] as const) {
      it(`Tab from the filter goes on from the field (panel in ${appendTo})`, async () => {
        const { host, trigger, next, filterInput, refresh, expanded } = await open((instance) => instance.appendTo.set(appendTo));
        const event = keydown(filterInput(), 'Tab');
        // The browser moves the focus next, from the field.
        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(trigger);
        next.focus();
        await refresh();
        expect(expanded()).toBe('false');
        expect(host.control.touched).toBe(true);
        expect(host.events).toEqual(['focus', 'blur']);
      });
    }

    it('a press on the field keeps the focus, so the click closes the panel', async () => {
      const { host, trigger, label, refresh, expanded } = await open((instance) => instance.filter.set(false));
      const wrap = trigger.parentElement as HTMLElement;
      expect(press(wrap).defaultPrevented).toBe(true);
      expect(press(label).defaultPrevented).toBe(true);
      wrap.click();
      await refresh();
      expect(expanded()).toBe('false');
      expect(document.activeElement).toBe(trigger);
      expect(host.events).toEqual(['focus']);
    });

    it('a press on the panel does not take the focus, except on its fields', async () => {
      const { panel, filterInput } = await open();
      expect(press(panel()).defaultPrevented).toBe(true);
      expect(press(filterInput()).defaultPrevented).toBe(false);
    });

    it('gives the focus back to the field when loading closes the panel', async () => {
      const { host, trigger, panel, refresh, expanded } = await open();
      // The filter keeps the panel open while it is being written in.
      panel().querySelector<HTMLElement>('[role="listbox"]')!.focus();
      host.loading.set(true);
      await refresh();
      expect(expanded()).toBe('false');
      expect(document.activeElement).toBe(trigger);
      expect(host.control.touched).toBe(false);
    });

    it('opens over the panels opened before, whatever they are', async () => {
      const layer = cyrNextLayer();
      const { panel } = await open();
      expect(Number(panel().style.zIndex)).toBeGreaterThan(layer);
    });
  });
}
