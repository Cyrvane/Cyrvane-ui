import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrDatepickerComponent, cyrNextLayer } from '@cyrvane/ui';

/** Edits the text as the keyboard does, with a render after each key, as at typing speed. */
class Keyboard {
  constructor(
    private readonly fixture: ComponentFixture<unknown>,
    readonly input: HTMLInputElement,
  ) {}

  caret(start: number, end = start): this {
    this.input.setSelectionRange(start, end);
    return this;
  }

  type(text: string): this {
    for (const char of text) {
      this.edit(char, 'insertText', this.input.selectionStart!, this.input.selectionEnd!, char);
    }
    return this;
  }

  backspace(): this {
    const start = this.input.selectionStart!;
    const end = this.input.selectionEnd!;
    return this.edit('', 'deleteContentBackward', start === end ? start - 1 : start, end);
  }

  delete(): this {
    const start = this.input.selectionStart!;
    const end = this.input.selectionEnd!;
    return this.edit('', 'deleteContentForward', start, start === end ? end + 1 : end);
  }

  paste(text: string): this {
    return this.edit(text, 'insertFromPaste', this.input.selectionStart!, this.input.selectionEnd!);
  }

  private edit(text: string, inputType: string, start: number, end: number, data: string | null = null): this {
    const before = this.input.value;
    this.input.value = before.slice(0, start) + text + before.slice(end);
    this.input.setSelectionRange(start + text.length, start + text.length);
    this.input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
    this.fixture.detectChanges();
    return this;
  }
}

async function render<T>(host: new () => T) {
  const fixture = TestBed.createComponent(host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const input = root.querySelector('input')!;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const focus = (caret: number) => {
    input.focus();
    fixture.detectChanges();
    return keyboard.caret(caret);
  };
  const leave = () => {
    input.blur();
    fixture.detectChanges();
  };
  const keyboard = new Keyboard(fixture, input);
  return { fixture, host: fixture.componentInstance, root, input, keyboard, settle, focus, leave };
}

afterEach(() => document.body.replaceChildren());

describe('cyr-datepicker: typing with a mask', () => {
  @Component({
    imports: [CyrDatepickerComponent],
    template: `<cyr-datepicker label="Date" [showOnFocus]="false" [dateFormat]="format()" [value]="date()" (valueChange)="date.set($event); changes.push($event)" />`,
  })
  class Host {
    readonly format = signal('dd/mm/yyyy');
    readonly date = signal('25/12/2026');
    readonly changes: string[] = [];
  }

  it('deletes a digit of the day without touching the month, the year or the value', async () => {
    const { input, host, focus } = await render(Host);
    focus(2).backspace();
    expect(input.value).toBe('2/12/2026');
    expect(input.selectionStart).toBe(1);
    expect(host.changes).toEqual([]);
  });

  it('takes the date again when the segment is complete, and goes on to the next one', async () => {
    const { input, host, focus, keyboard } = await render(Host);
    focus(2).backspace().type('4');
    expect(host.changes).toEqual(['24/12/2026']);
    expect(input.value).toBe('24/12/2026');
    expect(input.selectionStart).toBe(3);
    keyboard.type('0').type('2');
    expect(host.changes).toEqual(['24/12/2026', '24/02/2026']);
  });

  it('writes over a complete date from its start without passing through other dates', async () => {
    const { host, focus } = await render(Host);
    focus(0).type('10112027');
    expect(host.changes).toEqual(['10/12/2026', '10/11/2026', '10/11/2027']);
  });

  it('goes over the separators instead of deleting them', async () => {
    const { input, focus, keyboard } = await render(Host);
    focus(3).backspace();
    expect(input.value).toBe('25/12/2026');
    expect(input.selectionStart).toBe(2);
    keyboard.delete();
    expect(input.value).toBe('25/12/2026');
    expect(input.selectionStart).toBe(3);
  });

  it('empties the selected segments and keeps the others', async () => {
    const { input, host, focus, keyboard } = await render(Host);
    focus(0).caret(3, 5).backspace();
    expect(input.value).toBe('25//2026');
    keyboard.type('4');
    expect(input.value).toBe('25/04/2026');
    keyboard.caret(1, 4).backspace();
    expect(input.value).toBe('2/4/2026');
    expect(host.date()).toBe('25/04/2026');
  });

  it('goes back to the last date when it is left unfinished', async () => {
    const { input, host, focus, leave } = await render(Host);
    focus(2).backspace();
    leave();
    expect(input.value).toBe('25/12/2026');
    expect(host.changes).toEqual([]);
  });

  it('pads single digits, writes the separators and accepts them typed', async () => {
    const { input, focus, keyboard } = await render(Host);
    focus(0).caret(0, 10).type('4');
    expect(input.value).toBe('04/');
    keyboard.caret(0, 3).type('1/5/2028');
    expect(input.value).toBe('01/05/2028');
  });

  it('pastes a date with the year first, with the format of the field or with other separators', async () => {
    const { input, host, focus, keyboard } = await render(Host);
    focus(0);
    for (const [text, expected] of [
      ['2027-03-04', '04/03/2027'],
      ['31/01/2027', '31/01/2027'],
      ['5.1.2027', '05/01/2027'],
      ['2027/3/4', '04/03/2027'],
      ['06122026', '06/12/2026'],
      ['20271224', '24/12/2027'],
    ]) {
      keyboard.caret(0, input.value.length).paste(text);
      expect(input.value).toBe(expected);
      expect(host.date()).toBe(expected);
    }
  });

  it('does not mix up a pasted text that is not a date of the field', async () => {
    const { input, host, fixture, focus, keyboard } = await render(Host);
    host.format.set('mm/dd/yyyy');
    host.date.set('12/25/2026');
    fixture.detectChanges();
    focus(0);
    keyboard.caret(0, 10).paste('25/12/2026');
    expect(input.value).toBe('12/25/2026');
    keyboard.caret(0, 10).paste('Dec 3, 2026');
    expect(input.value).toBe('12/25/2026');
    expect(host.changes).toEqual([]);
  });
});

describe('cyr-datepicker: typing the time', () => {
  @Component({
    imports: [CyrDatepickerComponent],
    template: `
      <cyr-datepicker
        label="Date"
        [showOnFocus]="false"
        [showTime]="!timeOnly()"
        [timeOnly]="timeOnly()"
        [showSeconds]="seconds()"
        [hourFormat]="hours()"
        [timeSeparator]="separator()"
        [value]="date()"
        (valueChange)="date.set($event); changes.push($event)"
      />
    `,
  })
  class Host {
    readonly timeOnly = signal(false);
    readonly seconds = signal(false);
    readonly hours = signal<'12' | '24'>('24');
    readonly separator = signal(':');
    readonly date = signal('');
    readonly changes: string[] = [];
  }

  it('keeps the text as it is typed and takes the date with its time', async () => {
    const { input, host, focus, leave } = await render(Host);
    focus(0).type('25/12/2026 14:30');
    expect(input.value).toBe('25/12/2026 14:30');
    expect(host.changes).toEqual(['25/12/2026 14:30']);
    leave();
    expect(input.value).toBe('25/12/2026 14:30');
    expect(host.date()).toBe('25/12/2026 14:30');
  });

  it('reads AM and PM, and the seconds', async () => {
    const { input, host, focus, leave, keyboard } = await render(Host);
    host.timeOnly.set(true);
    host.hours.set('12');
    focus(0).type('02:30 PM');
    expect(host.changes).toEqual(['02:30 PM']);
    host.hours.set('24');
    host.seconds.set(true);
    keyboard.caret(0, input.value.length).type('14:30:15');
    expect(host.date()).toBe('14:30:15');
    leave();
    expect(input.value).toBe('14:30:15');
  });

  it('completes on leaving, or with Enter, a date without time', async () => {
    const { input, host, focus, leave, keyboard } = await render(Host);
    focus(0).type('25/12/2026');
    expect(host.changes).toEqual([]);
    leave();
    expect(input.value).toBe('25/12/2026 00:00');
    expect(host.date()).toBe('25/12/2026 00:00');
    focus(0);
    keyboard.caret(0, input.value.length).type('26/12/2026');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(host.date()).toBe('26/12/2026 00:00');
  });

  it('edits the day in the middle without moving the caret or losing the time', async () => {
    const { input, host, fixture, focus } = await render(Host);
    host.date.set('25/12/2026 14:30');
    fixture.detectChanges();
    focus(2).backspace().type('4');
    expect(input.value).toBe('24/12/2026 14:30');
    expect(input.selectionStart).toBe(2);
    expect(host.date()).toBe('24/12/2026 14:30');
  });

  it('reads back the value written with another time separator', async () => {
    const { input, host, fixture, focus, keyboard } = await render(Host);
    host.separator.set('.');
    host.date.set('15/12/2026 14.30');
    fixture.detectChanges();
    expect(input.value).toBe('15/12/2026 14.30');
    focus(0);
    keyboard.caret(0, 16).type('16/12/2026 08.05');
    expect(host.date()).toBe('16/12/2026 08.05');
  });
});

describe('cyr-datepicker: typing several dates', () => {
  @Component({
    imports: [CyrDatepickerComponent],
    template: `
      <cyr-datepicker
        label="Dates"
        [showOnFocus]="false"
        [selectionMode]="mode()"
        [maxDateCount]="2"
        [keepInvalid]="keepInvalid()"
        [(value)]="dates"
      />
    `,
  })
  class Host {
    readonly mode = signal<'single' | 'range' | 'multiple'>('range');
    readonly keepInvalid = signal(false);
    readonly dates = signal('');
  }

  it('reads a range, also written backwards', async () => {
    const { host, input, focus, keyboard } = await render(Host);
    focus(0).type('01/12/2026 - 05/12/2026');
    expect(host.dates()).toBe('01/12/2026 - 05/12/2026');
    keyboard.caret(0, input.value.length).type('09/12/2026 - 07/12/2026');
    expect(host.dates()).toBe('07/12/2026 - 09/12/2026');
  });

  it('stops at the most dates allowed', async () => {
    const { host, focus } = await render(Host);
    host.mode.set('multiple');
    focus(0).type('01/12/2026, 05/12/2026, 07/12/2026');
    expect(host.dates()).toBe('01/12/2026, 05/12/2026');
  });

  it('keeps the text that is not a date with keepInvalid, and lets it be emptied', async () => {
    const { host, input, focus, leave, keyboard } = await render(Host);
    host.mode.set('single');
    host.keepInvalid.set(true);
    focus(0).type('25/12/202');
    leave();
    expect(host.dates()).toBe('25/12/202');
    expect(input.value).toBe('25/12/202');
    focus(0);
    keyboard.caret(0, 9).backspace();
    expect(host.dates()).toBe('');
  });
});

describe('cyr-datepicker: leaving the field from the calendar', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrDatepickerComponent],
    template: `<cyr-datepicker label="Date" showTime [inline]="inline()" [appendTo]="appendTo()" [formControl]="date" (onBlur)="blurs = blurs + 1" /><button type="button">Other</button>`,
  })
  class Host {
    readonly inline = signal(false);
    readonly appendTo = signal<'self' | 'body'>('self');
    readonly date = new FormControl('', { updateOn: 'blur', validators: Validators.required });
    blurs = 0;
  }

  const pressOutside = () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

  for (const appendTo of ['self', 'body'] as const) {
    it(`touches the control and gives it the date after a press outside (${appendTo})`, async () => {
      const { host, input, focus, settle } = await render(Host);
      host.appendTo.set(appendTo);
      focus(0);
      await settle();
      const day = document.querySelector<HTMLElement>('[data-date$="-15"]')!;
      day.focus();
      day.click();
      await settle();
      expect(host.date.touched).toBe(false);
      pressOutside();
      await settle();
      expect(host.date.value).toMatch(/^15\//);
      expect(host.date.touched).toBe(true);
      expect(host.blurs).toBe(1);
      host.date.setValue('');
      await settle();
      expect(input.value).toBe('');
    });
  }

  it('shows the error of a required field when nothing was picked', async () => {
    const { input, focus, settle } = await render(Host);
    focus(0);
    await settle();
    document.querySelector<HTMLElement>('[data-calendar-panel]')!.focus();
    pressOutside();
    await settle();
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('leaves an inline calendar when the focus goes to another element', async () => {
    const { host, root, fixture, settle } = await render(Host);
    host.inline.set(true);
    fixture.detectChanges();
    const day = root.querySelector<HTMLElement>('[data-date$="-15"]')!;
    day.focus();
    day.click();
    await settle();
    expect(host.date.touched).toBe(false);
    root.querySelector<HTMLElement>(':scope > button')!.focus();
    await settle();
    expect(host.date.touched).toBe(true);
    expect(host.date.value).toMatch(/^15\//);
  });

  it('takes a layer over the panels that are already open', async () => {
    const { focus, settle } = await render(Host);
    const layer = cyrNextLayer();
    focus(0);
    await settle();
    expect(Number(document.querySelector<HTMLElement>('[data-calendar-panel]')!.style.zIndex)).toBeGreaterThan(layer);
  });
});

describe('cyr-datepicker: disabled inline calendar', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrDatepickerComponent],
    template: `<cyr-datepicker label="Date" inline showTime showButtonBar hourFormat="12" [formControl]="date" />`,
  })
  class Host {
    readonly date = new FormControl({ value: '01/12/2026 10:00 AM', disabled: true });
  }

  it('turns off its buttons and does not change the value', async () => {
    const { host, root, fixture } = await render(Host);
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-calendar-panel] button'));
    expect(buttons.length).toBeGreaterThan(40);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    const calendar = fixture.debugElement.children[0].componentInstance as CyrDatepickerComponent;
    calendar.selectDate(new Date(2026, 11, 15), new Event('click'));
    calendar.adjustTime('hour', 1, new Event('click'));
    calendar.toggleMeridiem(new Event('click'));
    calendar.selectToday(new Event('click'));
    calendar.clearValue(new Event('click'));
    expect(host.date.value).toBe('01/12/2026 10:00 AM');
    host.date.enable();
    fixture.detectChanges();
    root.querySelector<HTMLElement>('[data-date="2026-12-15"]')!.click();
    expect(host.date.value).toBe('15/12/2026 10:00 AM');
  });
});

describe('cyr-datepicker: limits', () => {
  @Component({
    imports: [CyrDatepickerComponent],
    template: `
      <cyr-datepicker
        label="Date"
        inline
        [view]="view()"
        [showTime]="view() === 'date'"
        [dateFormat]="format()"
        [minDate]="min()"
        [maxDate]="max()"
        [disabledDays]="blocked()"
        [selectionMode]="mode()"
        [(value)]="date"
      />
    `,
  })
  class Host {
    readonly view = signal<'date' | 'month' | 'year'>('date');
    readonly mode = signal<'single' | 'range'>('single');
    readonly format = signal('dd/mm/yyyy');
    readonly min = signal<Date | null>(null);
    readonly max = signal<Date | null>(null);
    readonly blocked = signal<number[]>([]);
    readonly date = signal('');
  }

  async function setup(changes: (host: Host) => void) {
    const view = await render(Host);
    changes(view.host);
    view.fixture.detectChanges();
    const calendar = view.fixture.debugElement.children[0].componentInstance as CyrDatepickerComponent;
    return { ...view, calendar };
  }

  it('picks the month of minDate, and a month that starts on a blocked weekday', async () => {
    const { host, root, calendar, fixture } = await setup((host) => {
      host.view.set('month');
      host.format.set('mm/yyyy');
      host.min.set(new Date(2027, 5, 15));
    });
    calendar.visibleMonth.set(new Date(2027, 0, 1));
    fixture.detectChanges();
    const month = (index: number) => root.querySelector<HTMLElement>(`[data-month="2027-${index}"]`)!;
    expect(month(4).getAttribute('aria-disabled')).toBe('true');
    month(5).click();
    expect(host.date()).toBe('06/2027');
    host.min.set(null);
    host.blocked.set([0, 6]);
    fixture.detectChanges();
    month(4).click();
    expect(host.date()).toBe('05/2027');
  });

  it('picks the year of minDate and shows the ones before it disabled', async () => {
    const { host, root, calendar, fixture } = await setup((host) => {
      host.view.set('year');
      host.format.set('yyyy');
      host.min.set(new Date(2026, 5, 15));
    });
    calendar.decadeStart.set(2020);
    fixture.detectChanges();
    const year = (value: number) => root.querySelector<HTMLElement>(`[data-year="${value}"]`)!;
    expect(year(2025).getAttribute('aria-disabled')).toBe('true');
    year(2025).click();
    expect(host.date()).toBe('');
    year(2026).click();
    expect(host.date()).toBe('2026');
  });

  it('goes round the hours of the day instead of passing maxDate', async () => {
    const { host, calendar } = await setup((host) => {
      host.max.set(new Date(2026, 11, 25));
      host.date.set('25/12/2026 23:00');
    });
    calendar.adjustTime('hour', 1, new Event('click'));
    expect(host.date()).toBe('25/12/2026 00:00');
    calendar.adjustTime('minute', -1, new Event('click'));
    expect(host.date()).toBe('25/12/2026 23:59');
  });

  it('starts from the closest day that can be picked when the field is empty', async () => {
    const { host, calendar } = await setup((host) => {
      host.min.set(new Date(2099, 5, 6));
      // June 6, 2099 is a Saturday.
      host.blocked.set([0, 6]);
    });
    calendar.adjustTime('hour', 1, new Event('click'));
    expect(host.date()).toMatch(/^08\/06\/2099 /);
  });

  it('does not put the end of a range before its start', async () => {
    const { host, calendar } = await setup((host) => {
      host.mode.set('range');
      host.date.set('25/12/2026 22:00 - 25/12/2026 23:30');
    });
    calendar.adjustTime('hour', 1, new Event('click'));
    expect(host.date()).toBe('25/12/2026 22:00 - 25/12/2026 23:30');
  });
});
