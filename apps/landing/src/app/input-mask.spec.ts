import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CyrInputMaskDirective, CyrInputTextComponent } from '@cyrvane/ui';

@Component({
  imports: [ReactiveFormsModule, CyrInputTextComponent, CyrInputMaskDirective],
  template: `
    <cyr-input-text
      #mask="cyrInputMask"
      cyrInputMask="(999) 999-9999"
      label="Phone"
      [formControl]="phone"
      (onComplete)="completed = $event.unmaskedValue"
    />
    <cyr-input-text cyrInputMask="99-999999" autoClear label="Serial" [formControl]="serial" />
  `,
})
class HostComponent {
  readonly phone = new FormControl('');
  readonly serial = new FormControl('');
  completed = '';
}

function press(input: HTMLInputElement, keys: string): void {
  for (const key of keys) {
    input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  }
}

describe('cyrInputMask', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const [input, serialInput] = Array.from(fixture.nativeElement.querySelectorAll('input')) as HTMLInputElement[];
    return { fixture, input, serialInput, host: fixture.componentInstance };
  }

  it('da formato a lo que se escribe y actualiza el form control', async () => {
    const { input, host } = await setup();
    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    press(input, '555123');
    expect(input.value).toBe('(555) 123-____');
    expect(host.phone.value).toBe('(555) 123-____');
    expect(host.phone.hasError('inputMask')).toBe(true);
  });

  it('emite onComplete y deja el control válido al completar', async () => {
    const { input, host } = await setup();
    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    press(input, '5551234567');
    expect(host.completed).toBe('5551234567');
    expect(host.phone.value).toBe('(555) 123-4567');
    expect(host.phone.valid).toBe(true);
  });

  it('conserva un valor incompleto al salir del campo', async () => {
    const { input, host } = await setup();
    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    press(input, '5551');
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(input.value).toBe('(555) 1');
    expect(host.phone.value).toBe('(555) 1');
    expect(host.phone.hasError('inputMask')).toBe(true);
  });

  it('con autoClear borra un valor incompleto al salir del campo', async () => {
    const { serialInput, host } = await setup();
    serialInput.focus();
    serialInput.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    press(serialInput, '12');
    serialInput.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(serialInput.value).toBe('');
    expect(host.serial.value).toBe('');
  });

  it('escribe y pega en la primera posición vacía aunque el cursor esté al final', async () => {
    const { input, host } = await setup();
    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    input.setSelectionRange(input.value.length, input.value.length);
    press(input, '5');
    expect(input.value).toBe('(5__) ___-____');

    input.setSelectionRange(0, input.value.length);
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '(555) 123-4567' } });
    input.dispatchEvent(paste);
    expect(host.phone.value).toBe('(555) 123-4567');
    expect(host.completed).toBe('5551234567');
  });

  it('no marca el control como modificado si solo se enfoca y se sale', async () => {
    const { input, host } = await setup();
    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(host.phone.dirty).toBe(false);
  });

  it('con showMask muestra la máscara como placeholder y conserva las posiciones vacías', async () => {
    await TestBed.configureTestingModule({ imports: [ShowMaskHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(ShowMaskHostComponent);
    fixture.detectChanges();
    const [input, floating] = Array.from(fixture.nativeElement.querySelectorAll('input')) as HTMLInputElement[];
    expect(input.placeholder).toBe('(___) ___-____');
    // With a floating label at rest, the label takes the placeholder's place.
    expect(floating.placeholder).toBe('');

    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    press(input, '5551');
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(input.value).toBe('(555) 1__-____');
    expect(fixture.componentInstance.phone.value).toBe('(555) 1__-____');
  });
});

@Component({
  imports: [ReactiveFormsModule, CyrInputTextComponent, CyrInputMaskDirective],
  template: `
    <cyr-input-text cyrInputMask="(999) 999-9999" showMask placeholder="Phone" label="Phone" [formControl]="phone" />
    <cyr-input-text cyrInputMask="(999) 999-9999" showMask label="Phone" labelType="in" />
  `,
})
class ShowMaskHostComponent {
  readonly phone = new FormControl('');
}
