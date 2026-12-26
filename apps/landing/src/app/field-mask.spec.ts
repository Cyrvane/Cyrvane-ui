import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { CyrInputMaskDirective, CyrInputTextComponent } from '@cyrvane/ui';

const PHONE = '(999) 999-9999';

@Component({
  imports: [ReactiveFormsModule, FormsModule, CyrInputTextComponent, CyrInputMaskDirective],
  template: `
    <cyr-input-text cyrInputMask="${PHONE}" label="Phone" [formControl]="control" (onComplete)="completed.push($event.value)" />
    <cyr-input-text cyrInputMask="${PHONE}" label="Phone" [(ngModel)]="model" />
    <cyr-input-text cyrInputMask="${PHONE}" label="Phone" [(value)]="value" />
    <input cyrInputMask="${PHONE}" [formControl]="nativeControl" (onComplete)="completed.push($event.value)" />
    <input cyrInputMask="${PHONE}" [(ngModel)]="nativeModel" />
    <cyr-input-text cyrInputMask="999-999" keepCharPositions label="Account" [formControl]="account" />
  `,
})
class Host {
  readonly control = new FormControl('');
  model = '';
  readonly value = signal('');
  readonly nativeControl = new FormControl('');
  nativeModel = '';
  readonly account = new FormControl('');
  readonly completed: string[] = [];
}

/** The text changes as the browser does it: over the selection, with the caret after it and an input event. */
function edit(input: HTMLInputElement, text: string, inputType = 'insertText', back = 0): void {
  const start = (input.selectionStart ?? 0) - back;
  const end = input.selectionEnd ?? start;
  input.value = input.value.slice(0, start) + text + input.value.slice(end);
  input.setSelectionRange(start + text.length, start + text.length);
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data: text }));
}

/** A virtual keyboard does not tell the character in its keydown. */
function tap(input: HTMLInputElement, text: string): void {
  for (const char of text) {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true, cancelable: true }));
    edit(input, char);
  }
}

function backspace(input: HTMLInputElement): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true, cancelable: true }));
  edit(input, '', 'deleteContentBackward', 1);
}

describe('cyrInputMask: text that comes without its key', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const inputs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    const fields = [
      { name: 'formControl', input: inputs[0], value: () => host.control.value },
      { name: 'ngModel', input: inputs[1], value: () => host.model },
      { name: 'value', input: inputs[2], value: () => host.value() },
      { name: 'native formControl', input: inputs[3], value: () => host.nativeControl.value },
      { name: 'native ngModel', input: inputs[4], value: () => host.nativeModel },
    ];
    return { fixture, host, fields, inputs };
  }

  afterEach(() => document.body.replaceChildren());

  it('gives the same value as the physical keyboard after each character', async () => {
    const { fixture, host, fields } = await setup();
    const steps = ['(5', '(55', '(555', '(555) 1', '(555) 12', '(555) 123', '(555) 123-4', '(555) 123-45', '(555) 123-456', '(555) 123-4567'];
    for (const { name, input, value } of fields) {
      input.focus();
      for (const [index, char] of Array.from('5551234567').entries()) {
        tap(input, char);
        expect(value(), name).toBe(steps[index]);
        fixture.detectChanges();
        expect(value(), name).toBe(steps[index]);
        expect(input.value, name).toBe(steps[index] + '(___) ___-____'.slice(steps[index].length));
      }
      input.blur();
      fixture.detectChanges();
      expect(value(), name).toBe('(555) 123-4567');
      expect(input.value, name).toBe('(555) 123-4567');
    }
    expect(host.control.valid).toBe(true);
    expect(host.nativeControl.valid).toBe(true);
    expect(host.completed).toEqual(['(555) 123-4567', '(555) 123-4567']);
  });

  it('gives a formatted value after an autofill', async () => {
    const { fixture, fields } = await setup();
    for (const { name, input, value } of fields) {
      // The browser fills fields without the focus, with events that have no key.
      input.dispatchEvent(new Event('keydown', { bubbles: true }));
      input.value = '5551234567';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      fixture.detectChanges();
      expect(value(), name).toBe('(555) 123-4567');
      expect(input.value, name).toBe('(555) 123-4567');
    }
  });

  it('never gives the form the text with the empty positions', async () => {
    const { host, inputs } = await setup();
    const seen: (string | null)[] = [];
    host.control.valueChanges.subscribe((value) => seen.push(value));
    host.nativeControl.valueChanges.subscribe((value) => seen.push(value));
    for (const input of [inputs[0], inputs[3]]) {
      input.focus();
      tap(input, '55');
    }
    expect(seen).toEqual(['(5', '(55', '(5', '(55']);
  });

  it('reads the text while it is composed', async () => {
    const { fixture, fields } = await setup();
    for (const { name, input, value } of fields) {
      input.focus();
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      edit(input, '5', 'insertCompositionText');
      expect(value(), name).toBe('(5');
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
      fixture.detectChanges();
      expect(value(), name).toBe('(5');
      expect(input.value, name).toBe('(5__) ___-____');
    }
  });

  it('deletes and corrects in the middle as the physical keyboard, with the caret where it was', async () => {
    const { fixture, host, inputs } = await setup();
    const input = inputs[0];
    input.focus();
    tap(input, '5551234567');
    input.setSelectionRange(8, 8);
    backspace(input);
    expect(input.value).toBe('(555) 134-567_');
    fixture.detectChanges();
    expect(input.selectionStart).toBe(7);
    tap(input, '9');
    fixture.detectChanges();
    expect(input.value).toBe('(555) 193-4567');
    expect(input.selectionStart).toBe(8);
    expect(host.control.value).toBe('(555) 193-4567');
  });

  it('deletes the character before a literal, which always comes back', async () => {
    const { host, inputs } = await setup();
    const input = inputs[0];
    input.focus();
    tap(input, '5551');
    backspace(input);
    expect(host.control.value).toBe('(555');
    backspace(input);
    expect(host.control.value).toBe('(55');
  });

  it('writes over a position with keepCharPositions', async () => {
    const { host, inputs } = await setup();
    const input = inputs[5];
    input.focus();
    tap(input, '123456');
    input.setSelectionRange(1, 1);
    tap(input, '9');
    expect(host.account.value).toBe('193-456');
  });

  it('refuses a character without changing the value', async () => {
    const { host, inputs } = await setup();
    inputs[0].focus();
    tap(inputs[0], 'x');
    expect(inputs[0].value).toBe('(___) ___-____');
    expect(host.control.value).toBe('');
    expect(host.control.dirty).toBe(false);
  });

  it('sends the clean value when the field has already read the event', async () => {
    const { fixture, fields } = await setup();
    // As when the page of the server comes alive: the events are repeated to the listeners of the templates.
    for (const { name, input, value } of fields) {
      input.value = '555123';
      const event = new Event('input');
      Object.defineProperty(event, 'target', { value: input });
      const host = input.closest('cyr-input-text');
      for (const element of host === null ? [input] : [input, host]) {
        fixture.debugElement.query((debug) => debug.nativeElement === element).triggerEventHandler('input', event);
      }
      await Promise.resolve();
      fixture.detectChanges();
      expect(value(), name).toBe('(555) 123');
      expect(input.value, name).toBe('(555) 123');
    }
  });
});

describe('cyrInputMask: signal forms', () => {
  @Component({
    imports: [FormField, CyrInputTextComponent, CyrInputMaskDirective],
    template: `
      <cyr-input-text cyrInputMask="${PHONE}" label="Phone" [formField]="form.phone" />
      <input cyrInputMask="${PHONE}" [formField]="form.mobile" />
    `,
  })
  class SignalHost {
    readonly data = signal({ phone: '', mobile: '' });
    readonly form = form(this.data);
  }

  it('get only the clean value', async () => {
    const fixture = TestBed.createComponent(SignalHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const [phone, mobile] = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    phone.focus();
    tap(phone, '555');
    mobile.focus();
    tap(mobile, '5551');
    await fixture.whenStable();
    expect(fixture.componentInstance.data()).toEqual({ phone: '(555', mobile: '(555) 1' });
    expect(phone.value).toBe('(555');
    expect(mobile.value).toBe('(555) 1__-____');
    phone.value = '5551234567';
    phone.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.data().phone).toBe('(555) 123-4567');
    document.body.replaceChildren();
  });
});

describe('cyrInputMask: fields that cannot be edited', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrInputTextComponent, CyrInputMaskDirective],
    template: `
      <cyr-input-text cyrInputMask="${PHONE}" autoClear readonly label="Phone" [formControl]="phone" />
      <input cyrInputMask="${PHONE}" autoClear [readOnly]="true" [formControl]="phone" />
      <cyr-input-text cyrInputMask="${PHONE}" autoClear label="Phone" [formControl]="disabled" />
      <cyr-input-text cyrInputMask="${PHONE}" autoClear label="Phone" [readonly]="saving()" [formControl]="late" />
    `,
  })
  class ReadonlyHost {
    readonly phone = new FormControl('55512');
    readonly disabled = new FormControl({ value: '55512', disabled: true });
    readonly late = new FormControl('55512');
    readonly saving = signal(false);
  }

  async function setup() {
    const fixture = TestBed.createComponent(ReadonlyHost);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    const inputs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    return { fixture, host: fixture.componentInstance, inputs };
  }

  afterEach(() => document.body.replaceChildren());

  it('keeps an incomplete value when the focus goes through it', async () => {
    const { fixture, host, inputs } = await setup();
    for (const input of inputs.slice(0, 3)) {
      input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      fixture.detectChanges();
      expect(input.value).toBe('(555) 12');
    }
    expect(host.phone.value).toBe('55512');
    expect(host.phone.dirty).toBe(false);
    expect(host.disabled.value).toBe('55512');
  });

  it('hides the empty positions, and changes nothing, when it becomes read-only while it has the focus', async () => {
    const { fixture, host, inputs } = await setup();
    const input = inputs[3];
    input.focus();
    tap(input, '3');
    expect(input.value).toBe('(555) 123-____');
    host.saving.set(true);
    fixture.detectChanges();
    input.blur();
    expect(input.value).toBe('(555) 123');
    expect(host.late.value).toBe('(555) 123');
  });
});
