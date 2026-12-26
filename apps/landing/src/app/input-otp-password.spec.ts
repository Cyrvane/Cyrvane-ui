import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrInputOtpComponent, CyrInputPasswordComponent } from '@cyrvane/ui';

@Component({
  imports: [CyrInputOtpComponent],
  template: `
    <cyr-input-otp [(value)]="code" label="Code" [separatorInterval]="3" />
    <cyr-input-otp value="1234" label="PIN" [length]="4" mask />
  `,
})
class OtpHostComponent {
  readonly code = signal('123456');
}

@Component({
  imports: [ReactiveFormsModule, CyrInputPasswordComponent],
  template: `<cyr-input-password label="Password" requirements [formControl]="password" />`,
})
class PasswordHostComponent {
  readonly password = new FormControl('');
}

function key(target: HTMLElement, keyName: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe('cyr-input-otp', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [OtpHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OtpHostComponent);
    fixture.detectChanges();
    const [codeEl, pinEl] = Array.from(fixture.nativeElement.querySelectorAll('cyr-input-otp')) as HTMLElement[];
    return { fixture, codeEl, pinEl, host: fixture.componentInstance };
  }

  it('enmascara sin usar inputs de contraseña', async () => {
    const { pinEl } = await setup();
    const inputs = Array.from(pinEl.querySelectorAll('input'));
    expect(inputs.every((input) => input.type === 'text')).toBe(true);
    expect(inputs.every((input) => input.getAttribute('autocomplete') === 'off')).toBe(true);
    expect(inputs.map((input) => input.value).join('')).toBe('••••');
  });

  it('muestra un separador decorativo cada separatorInterval casillas', async () => {
    const { codeEl } = await setup();
    const separators = codeEl.querySelectorAll('[role="group"] > span[aria-hidden="true"]');
    expect(separators.length).toBe(1);
    expect(separators[0]?.textContent?.trim()).toBe('-');
  });

  it('Ctrl+A selecciona todo y Backspace lo borra', async () => {
    const { fixture, codeEl, host } = await setup();
    const inputs = codeEl.querySelectorAll('input');
    const third = inputs[2] as HTMLInputElement;
    expect(key(third, 'a', { ctrlKey: true }).defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(third.hasAttribute('data-selected')).toBe(true);
    key(third, 'Backspace');
    fixture.detectChanges();
    expect(host.code()).toBe('');
    expect(third.hasAttribute('data-selected')).toBe(false);
  });

  it('con todo seleccionado, escribir reemplaza el código desde la primera casilla', async () => {
    const { fixture, codeEl, host } = await setup();
    const fourth = codeEl.querySelectorAll('input')[3] as HTMLInputElement;
    key(fourth, 'a', { metaKey: true });
    key(fourth, '9');
    fixture.detectChanges();
    expect(host.code()).toBe('9');
  });

  it('una flecha termina la selección sin borrar', async () => {
    const { fixture, codeEl, host } = await setup();
    const first = codeEl.querySelector('input') as HTMLInputElement;
    key(first, 'a', { ctrlKey: true });
    key(first, 'ArrowRight');
    key(first, 'Backspace');
    fixture.detectChanges();
    // Only the character in the box is deleted, not the whole code.
    expect(host.code()).toBe('23456');
    expect(Array.from(codeEl.querySelectorAll('input'), (input) => input.value)).toEqual(['', '2', '3', '4', '5', '6']);
  });
});

describe('cyr-input-otp: gaps', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrInputOtpComponent],
    template: `<cyr-input-otp label="Code" [formControl]="code" />`,
  })
  class Host {
    readonly code = new FormControl('123456', { validators: Validators.minLength(6) });
  }

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const inputs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    return { fixture, inputs, code: fixture.componentInstance.code, shown: () => inputs.map((input) => input.value).join('|') };
  }

  it('a box emptied in the middle does not count as a character', async () => {
    const { fixture, inputs, code, shown } = await setup();
    key(inputs[2], 'Backspace');
    fixture.detectChanges();
    expect(code.value).toBe('12456');
    expect(code.valid).toBe(false);
    expect(shown()).toBe('1|2||4|5|6');
    inputs[2].value = '9';
    inputs[2].dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '9' }));
    fixture.detectChanges();
    expect(code.value).toBe('129456');
    expect(code.valid).toBe(true);
  });

  it('a value from the form fills the boxes from the first one', async () => {
    const { fixture, inputs, code, shown } = await setup();
    key(inputs[0], 'Delete');
    code.setValue('');
    code.setValue('23456');
    fixture.detectChanges();
    expect(shown()).toBe('2|3|4|5|6|');
  });
});

describe('cyr-input-password requirements', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [PasswordHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(PasswordHostComponent);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    return { fixture, input, host: fixture.componentInstance };
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('muestra los requisitos por defecto vinculados al campo', async () => {
    const { fixture, input } = await setup();
    const list = fixture.nativeElement.querySelector('ul') as HTMLUListElement;
    expect(list.querySelectorAll('li').length).toBe(4);
    expect(input.getAttribute('aria-describedby')).toContain(list.id);
  });

  it('marca los requisitos cumplidos y valida el control', async () => {
    const { fixture, input, host } = await setup();
    type(input, 'abc1');
    fixture.detectChanges();
    expect(host.password.errors).toEqual({ passwordRequirements: { unmet: ['minLength', 'uppercase'] } });
    const items = Array.from(fixture.nativeElement.querySelectorAll('li')) as HTMLElement[];
    const met = items.filter((item) => item.className.includes('text-green-700'));
    expect(met.length).toBe(2);

    type(input, 'Abcdefg1');
    fixture.detectChanges();
    expect(host.password.valid).toBe(true);
  });

  it('un valor vacío no da el error de requisitos', async () => {
    const { host } = await setup();
    expect(host.password.hasError('passwordRequirements')).toBe(false);
  });
});
