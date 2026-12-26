import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CyrAutocompleteComponent } from '@cyrvane/ui';

const COUNTRIES = [
  { value: 'ar', label: 'Argentina' },
  { value: 'am', label: 'Armenia' },
  { value: 'br', label: 'Brazil' },
];

@Component({
  imports: [CyrAutocompleteComponent],
  template: `
    <cyr-autocomplete
      [(value)]="value"
      [options]="options()"
      [suggestions]="suggestions()"
      [group]="group()"
      [delay]="delay()"
      [dropdown]="true"
      [completeOnFocus]="completeOnFocus()"
      (completeMethod)="searches.push($event.query)"
    />
    <button type="button" id="next">Next</button>
  `,
})
class ValueHostComponent {
  readonly value = signal<unknown>('ar');
  readonly options = signal<readonly unknown[] | undefined>(COUNTRIES);
  readonly suggestions = signal<readonly unknown[] | undefined>(undefined);
  readonly group = signal(false);
  readonly delay = signal(0);
  readonly completeOnFocus = signal(false);
  readonly searches: string[] = [];
}

@Component({
  imports: [CyrAutocompleteComponent, ReactiveFormsModule],
  template: `
    <cyr-autocomplete
      forceSelection
      dataKey="id"
      [formControl]="control"
      [options]="options()"
      [suggestions]="suggestions()"
      [optionLabel]="optionLabel()"
      (onSelect)="selected.push($event.value)"
    />
    <button type="button" id="next">Next</button>
  `,
})
class ForcedHostComponent {
  readonly control = new FormControl<unknown>('ar');
  readonly options = signal<readonly unknown[] | undefined>(COUNTRIES);
  readonly suggestions = signal<readonly unknown[] | undefined>(undefined);
  readonly optionLabel = signal<string | undefined>(undefined);
  readonly selected: unknown[] = [];
}

// jsdom has neither matchMedia, used by the closing animations, nor scrollIntoView.
beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }) });
  }
  Element.prototype.scrollIntoView ??= () => undefined;
});

async function setup<T>(host: new () => T, before?: (instance: T) => void) {
  const fixture: ComponentFixture<T> = TestBed.createComponent(host);
  before?.(fixture.componentInstance);
  fixture.detectChanges();
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const input = element.querySelector('input') as HTMLInputElement;
  const refresh = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  return {
    host: fixture.componentInstance,
    input,
    arrow: element.querySelector('button[aria-label]') as HTMLButtonElement,
    refresh,
    type: async (text: string) => {
      input.focus();
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await refresh();
    },
    key: async (name: string) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      await refresh();
      return event;
    },
    leave: async () => {
      (element.querySelector('#next') as HTMLElement).focus();
      await refresh();
    },
    // The last list: the one that just closed can still be there.
    labels: () =>
      Array.from(Array.from(element.querySelectorAll('[role="listbox"]')).at(-1)?.querySelectorAll('[role="option"]') ?? []).map(
        (option) => option.textContent?.trim(),
      ),
  };
}

describe('cyr-autocomplete', () => {
  describe('text of the value', () => {
    it('shows the label of the value of [(value)], and follows its changes', async () => {
      const { host, input, refresh } = await setup(ValueHostComponent);
      expect(input.value).toBe('Argentina');
      host.value.set('br');
      await refresh();
      expect(input.value).toBe('Brazil');
      host.value.set('');
      await refresh();
      expect(input.value).toBe('');
    });

    it('shows the label when the options arrive after the value', async () => {
      const { host, input, refresh, leave } = await setup(ForcedHostComponent, (instance) => instance.options.set(undefined));
      expect(input.value).toBe('ar');
      host.options.set(COUNTRIES);
      await refresh();
      expect(input.value).toBe('Argentina');
      input.focus();
      await leave();
      expect(host.control.value).toBe('ar');
      expect(host.control.dirty).toBe(false);
    });

    it('finds the option of the value inside the groups', async () => {
      const { input } = await setup(ValueHostComponent, (instance) => {
        instance.group.set(true);
        instance.options.set([{ label: 'America', items: COUNTRIES }]);
      });
      expect(input.value).toBe('Argentina');
    });

    it('keeps the label when another remote search takes the option out of the list', async () => {
      const { host, input, refresh } = await setup(ValueHostComponent, (instance) => {
        instance.options.set(undefined);
        instance.suggestions.set(COUNTRIES);
      });
      host.suggestions.set([COUNTRIES[2]]);
      await refresh();
      expect(input.value).toBe('Argentina');
    });

    it('does not replace the text being typed, even when it is the value of an option', async () => {
      const { host, input, type } = await setup(ValueHostComponent);
      await type('ar');
      expect(input.value).toBe('ar');
      await type('arm');
      expect(input.value).toBe('arm');
      expect(host.value()).toBe('arm');
    });

    it('takes a value set from outside while typing', async () => {
      const { host, input, type, refresh } = await setup(ValueHostComponent);
      await type('arm');
      host.value.set('');
      await refresh();
      expect(input.value).toBe('');
    });
  });

  describe('forceSelection', () => {
    it('keeps the value when the field is left without typing and its option is not in the list', async () => {
      const ana = { id: 1, name: 'Ana' };
      const { host, input, leave } = await setup(ForcedHostComponent, (instance) => {
        instance.control.setValue(ana);
        instance.optionLabel.set('name');
        instance.options.set(undefined);
        instance.suggestions.set([]);
      });
      expect(input.value).toBe('Ana');
      input.focus();
      await leave();
      expect(host.control.value).toBe(ana);
      expect(input.value).toBe('Ana');
      expect(host.control.dirty).toBe(false);
      expect(host.control.touched).toBe(true);
    });

    it('takes the option whose label was typed, in any case', async () => {
      const { host, input, type, leave } = await setup(ForcedHostComponent);
      await type('brazil');
      await leave();
      expect(host.control.value).toBe('br');
      expect(input.value).toBe('Brazil');
      expect(host.selected).toEqual([COUNTRIES[2]]);
    });

    it('clears the text and the value together when no option has that label', async () => {
      const { host, input, type, leave } = await setup(ForcedHostComponent);
      await type('Argenti');
      await leave();
      expect(input.value).toBe('');
      expect(host.control.value).toBe('');
    });

    it('clears the value when the text is erased', async () => {
      const { host, input, type, leave } = await setup(ForcedHostComponent);
      await type('');
      await leave();
      expect(input.value).toBe('');
      expect(host.control.value).toBe('');
    });

    it('keeps the value when the text ends as it was', async () => {
      const { host, input, type, leave } = await setup(ForcedHostComponent, (instance) => {
        instance.options.set(undefined);
        instance.suggestions.set(COUNTRIES);
      });
      await type('Argentin');
      host.suggestions.set([]);
      await type('Argentina');
      await leave();
      expect(input.value).toBe('Argentina');
      expect(host.control.value).toBe('ar');
    });

    it('Enter with the label of an option typed takes it, before the form is sent', async () => {
      const { host, type, key } = await setup(ForcedHostComponent);
      await type('Brazil');
      const event = await key('Enter');
      expect(event.defaultPrevented).toBe(false);
      expect(host.control.value).toBe('br');
    });

    it('a form reset takes away the text being typed', async () => {
      const { host, input, type, refresh } = await setup(ForcedHostComponent, (instance) => instance.control.setValue(null));
      await type('Bra');
      host.control.reset();
      await refresh();
      expect(input.value).toBe('');
    });
  });

  describe('delayed search', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    async function typeWithDelay() {
      const pending = setup(ValueHostComponent, (instance) => instance.delay.set(300));
      await vi.advanceTimersByTimeAsync(50);
      const context = await pending;
      const typing = context.type('ar');
      await vi.advanceTimersByTimeAsync(50);
      await typing;
      return context;
    }

    it('is cancelled when the field is left', async () => {
      const { host, input, leave } = await typeWithDelay();
      const leaving = leave();
      await vi.advanceTimersByTimeAsync(1000);
      await leaving;
      expect(host.searches).toEqual([]);
      expect(input.getAttribute('aria-expanded')).toBe('false');
    });

    it('is cancelled with Escape', async () => {
      const { host, input, key } = await typeWithDelay();
      const pressing = key('Escape');
      await vi.advanceTimersByTimeAsync(1000);
      await pressing;
      expect(host.searches).toEqual([]);
      expect(input.getAttribute('aria-expanded')).toBe('false');
    });

    it('runs while the field keeps the focus', async () => {
      const { host } = await typeWithDelay();
      await vi.advanceTimersByTimeAsync(1000);
      expect(host.searches).toEqual(['ar']);
    });
  });

  describe('dropdown button', () => {
    it('keeps the focus in the field when pressed, and closes the open panel', async () => {
      const { input, arrow, refresh } = await setup(ValueHostComponent);
      arrow.click();
      await refresh();
      expect(input.getAttribute('aria-expanded')).toBe('true');
      const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      arrow.dispatchEvent(press);
      expect(press.defaultPrevented).toBe(true);
      arrow.click();
      await refresh();
      expect(input.getAttribute('aria-expanded')).toBe('false');
    });

    it('shows every option with a value chosen, also with completeOnFocus', async () => {
      const { host, input, arrow, type, key, refresh, labels } = await setup(ValueHostComponent);
      await type('Arg');
      await key('ArrowDown');
      await key('Enter');
      expect(input.value).toBe('Argentina');
      arrow.click();
      await refresh();
      expect(labels()).toEqual(['Argentina', 'Armenia', 'Brazil']);
      arrow.click();
      await refresh();
      (document.activeElement as HTMLElement).blur();
      host.completeOnFocus.set(true);
      await refresh();
      arrow.click();
      await refresh();
      expect(labels()).toEqual(['Argentina', 'Armenia', 'Brazil']);
    });
  });

  it('typing takes the highlight off, so Tab does not choose another option', async () => {
    const { host, input, type, key } = await setup(ValueHostComponent, (instance) => instance.value.set(''));
    await type('a');
    await key('ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
    await type('ar');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    await key('Tab');
    expect(host.value()).toBe('ar');
  });
});
