import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { CyrDatepickerComponent, type DatePickerSelectionMode, type DatePickerView } from '@cyrvane/ui';

async function render<T>(host: new () => T) {
  const fixture = TestBed.createComponent(host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const fields = Array.from(root.querySelectorAll<HTMLElement>('cyr-datepicker'));
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const press = async (field: HTMLElement, name: string | RegExp) => {
    const button = Array.from(field.querySelectorAll<HTMLElement>('button, [role="gridcell"]')).find((item) => {
      const text = item.textContent.trim();
      return !(item as HTMLButtonElement).disabled && (typeof name === 'string' ? text === name : name.test(text));
    });
    button!.click();
    await settle();
  };
  const pick = async (field: HTMLElement, ...names: (string | RegExp)[]) => {
    field.querySelector('input')?.focus();
    await settle();
    for (const name of names) {
      await press(field, name);
    }
  };
  const type = async (field: HTMLElement, text: string) => {
    const input = field.querySelector('input')!;
    input.focus();
    await settle();
    input.value = text;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
    input.blur();
    await settle();
  };
  return { fixture, host: fixture.componentInstance, root, fields, settle, press, pick, type };
}

describe('cyr-datepicker: kind of value without dataType', () => {
  afterEach(() => document.body.replaceChildren());

  @Component({
    imports: [CyrDatepickerComponent, ReactiveFormsModule, FormsModule, FormField],
    template: `
      <cyr-datepicker label="Value" [(value)]="value" />
      <cyr-datepicker label="Not set" [(value)]="unset" />
      <cyr-datepicker label="Form" [formControl]="control" />
      <cyr-datepicker label="Model" [(ngModel)]="model" />
      <cyr-datepicker label="Signal form" [formField]="form.day" />
    `,
  })
  class EmptyHost {
    readonly value = signal<Date | null>(null);
    readonly unset = signal<Date | undefined>(undefined);
    readonly control = new FormControl<Date | null>(null);
    model: Date | null = null;
    readonly data = signal<{ day: Date | null }>({ day: null });
    readonly form = form(this.data);
    values(): unknown[] {
      return [this.value(), this.unset(), this.control.value, this.model, this.data().day];
    }
  }

  it('gives a date to a field that starts empty, picked or typed', async () => {
    const { host, fields, pick, type } = await render(EmptyHost);
    for (const [index, field] of fields.entries()) {
      await pick(field, '15');
      const picked = host.values()[index];
      expect(picked, String(index)).toBeInstanceOf(Date);
      expect((picked as Date).getDate()).toBe(15);
      await type(field, '28/12/2026');
      expect(host.values()[index], String(index)).toEqual(new Date(2026, 11, 28));
      await type(field, '');
      expect(host.values()[index], String(index)).toBeNull();
      await type(field, '05/01/2027');
      expect(host.values()[index], String(index)).toEqual(new Date(2027, 0, 5));
    }
  });

  @Component({
    imports: [CyrDatepickerComponent],
    template: `<cyr-datepicker label="Dates" [selectionMode]="mode()" [(value)]="dates" />`,
  })
  class ListHost {
    readonly mode = signal<DatePickerSelectionMode>('range');
    readonly dates = signal<Date[]>([]);
  }

  it('gives a list of dates to a range and to several dates that start empty', async () => {
    for (const mode of ['range', 'multiple'] as const) {
      const { host, fields, pick, type } = await render(ListHost);
      host.mode.set(mode);
      await pick(fields[0], '10', '12');
      expect(host.dates().map((date) => date.getDate()), mode).toEqual([10, 12]);
      await type(fields[0], '');
      expect(host.dates(), mode).toEqual([]);
      await type(fields[0], mode === 'range' ? '01/12/2026 - 05/12/2026' : '01/12/2026, 05/12/2026');
      expect(host.dates(), mode).toEqual([new Date(2026, 11, 1), new Date(2026, 11, 5)]);
    }
  });

  @Component({
    imports: [CyrDatepickerComponent],
    template: `
      <cyr-datepicker label="Month" [view]="view()" [timeOnly]="timeOnly()" keepInvalid showButtonBar [(value)]="date" />
    `,
  })
  class ViewHost {
    readonly view = signal<DatePickerView>('month');
    readonly timeOnly = signal(false);
    readonly date = signal<Date | null>(null);
  }

  it('gives a date in the month view, with only the time, and with the button for today', async () => {
    const { fixture, host, fields, pick, press, settle } = await render(ViewHost);
    await pick(fields[0], /^(mar|Mar)/);
    expect(host.date()).toBeInstanceOf(Date);
    expect(host.date()!.getMonth()).toBe(2);

    host.date.set(null);
    host.view.set('date');
    host.timeOnly.set(true);
    await fixture.whenStable();
    fields[0].querySelector('input')!.blur();
    await pick(fields[0]);
    fields[0].querySelector<HTMLElement>('[id^="cyr-datepicker-panel"] button')!.click();
    await settle();
    expect(host.date()).toBeInstanceOf(Date);

    host.date.set(null);
    host.timeOnly.set(false);
    await fixture.whenStable();
    await press(fields[0], /^(Hoy|Today)$/);
    expect(host.date()!.toDateString()).toBe(new Date().toDateString());
  });

  it('does not put text that is not a date in a field of dates', async () => {
    const { host, fields, type } = await render(ViewHost);
    host.view.set('date');
    await type(fields[0], '12');
    expect(host.date()).toBeNull();
  });

  @Component({
    imports: [CyrDatepickerComponent, ReactiveFormsModule],
    template: `
      <cyr-datepicker label="Value" [(value)]="value" />
      <cyr-datepicker label="Form" [formControl]="control" />
      <cyr-datepicker label="Text" dataType="string" [formControl]="text" />
    `,
  })
  class TextHost {
    readonly value = signal('');
    readonly control = new FormControl('');
    readonly text = new FormControl<string | null>(null);
  }

  it('gives text to a field whose value is text, also an empty one, and with dataType', async () => {
    const { host, fields, type } = await render(TextHost);
    const values = () => [host.value(), host.control.value, host.text.value];
    for (const [index, field] of fields.entries()) {
      await type(field, '28/12/2026');
      expect(values()[index], String(index)).toBe('28/12/2026');
      await type(field, '');
      expect(values()[index], String(index)).toBe('');
      await type(field, '05/01/2027');
      expect(values()[index], String(index)).toBe('05/01/2027');
    }
  });

  it('goes on with the same kind after the form is reset', async () => {
    const { fixture, host, fields, type } = await render(TextHost);
    for (const control of [host.control, host.text]) {
      control.reset();
    }
    await fixture.whenStable();
    await type(fields[1], '28/12/2026');
    expect(host.control.value).toBe('28/12/2026');
    host.control.reset();
    await fixture.whenStable();
    await type(fields[1], '05/01/2027');
    expect(host.control.value).toBe('05/01/2027');
    // The same field, now with a date.
    host.control.setValue(new Date(2026, 5, 1) as never);
    host.control.reset();
    await type(fields[1], '28/12/2026');
    expect(host.control.value).toEqual(new Date(2026, 11, 28));
  });
});
