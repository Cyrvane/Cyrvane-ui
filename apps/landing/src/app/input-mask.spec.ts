import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CyrInputMaskDirective, CyrInputNumberComponent, CyrInputTextComponent, CyrKeyFilterDirective } from '@cyrvane/ui';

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
    // The empty positions are only shown: they are not part of the value.
    expect(host.phone.value).toBe('(555) 123');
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
    expect(fixture.componentInstance.phone.value).toBe('(555) 1');
  });
});

describe('cyrInputMask: value and state', () => {
  @Component({
    imports: [ReactiveFormsModule, FormsModule, CyrInputTextComponent, CyrInputMaskDirective],
    template: `
      <cyr-input-text #mask="cyrInputMask" [cyrInputMask]="pattern()" label="Phone" [formControl]="phone" />
      <input #native="cyrInputMask" cyrInputMask="(999) 999-9999" [formControl]="phone" />
      <cyr-input-text #model="cyrInputMask" cyrInputMask="(999) 999-9999" label="Phone" [(ngModel)]="stored" />
    `,
  })
  class Host {
    readonly pattern = signal('(999) 999-9999? x99999');
    readonly phone = new FormControl('');
    stored = '5551234567';
    readonly mask = viewChild.required<CyrInputMaskDirective>('mask');
    readonly native = viewChild.required<CyrInputMaskDirective>('native');
    readonly model = viewChild.required<CyrInputMaskDirective>('model');
  }

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const [input, native, model] = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    return { fixture, input, native, model, host: fixture.componentInstance };
  }

  afterEach(() => document.body.replaceChildren());

  it('leaves the empty optional positions out of the value, and shows them while it is edited', async () => {
    const { fixture, input, host } = await setup();
    input.focus();
    for (const key of '5551234567') {
      press(input, key);
      fixture.detectChanges();
    }
    expect(host.phone.value).toBe('(555) 123-4567');
    expect(host.phone.valid).toBe(true);
    expect(input.value).toBe('(555) 123-4567 x_____');
    expect(input.selectionStart).toBe('(555) 123-4567 x'.length);
  });

  it('keeps the caret in the middle after the field renders', async () => {
    const { fixture, input } = await setup();
    input.focus();
    press(input, '5551234567');
    fixture.detectChanges();
    input.setSelectionRange(3, 3);
    press(input, '9');
    fixture.detectChanges();
    expect(input.value).toBe('(559) 512-3456 x7____');
    expect(input.selectionStart).toBe(6);
  });

  it('is not complete while it is empty', async () => {
    const { host } = await setup();
    expect(host.mask().complete()).toBe(false);
    expect(host.native().complete()).toBe(false);
  });

  it('follows a value written by the form', async () => {
    const { fixture, input, native, host } = await setup();
    host.phone.setValue('4441112222');
    fixture.detectChanges();
    expect(input.value).toBe('(444) 111-2222');
    expect(native.value).toBe('(444) 111-2222');
    expect(host.mask().unmaskedValue()).toBe('4441112222');
    expect(host.native().complete()).toBe(true);
    host.phone.reset('');
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(host.mask().unmaskedValue()).toBe('');
    expect(host.native().complete()).toBe(false);
    expect(host.phone.dirty).toBe(false);
  });

  it('shows with the mask the first value of ngModel, without changing it', async () => {
    const { model, host } = await setup();
    expect(model.value).toBe('(555) 123-4567');
    expect(host.model().unmaskedValue()).toBe('5551234567');
    expect(host.stored).toBe('5551234567');
  });

  it('gives a native input the value without the empty positions after an autofill', async () => {
    const { native, host } = await setup();
    native.focus();
    native.value = '555123';
    native.dispatchEvent(new Event('input', { bubbles: true }));
    expect(host.phone.value).toBe('(555) 123');
    await Promise.resolve();
    expect(native.value).toBe('(555) 123-____');
    expect(host.phone.value).toBe('(555) 123');
  });

  it('writes the text again when the mask changes', async () => {
    const { fixture, input, host } = await setup();
    host.phone.setValue('5551234567');
    fixture.detectChanges();
    host.pattern.set('999-999-9999');
    fixture.detectChanges();
    expect(input.value).toBe('555-123-4567');
  });
});

describe('cyrKeyFilter', () => {
  @Component({
    imports: [FormsModule, CyrInputNumberComponent, CyrKeyFilterDirective],
    template: `
      <cyr-input-number cyrKeyFilter="num" [(ngModel)]="amount" />
      <input cyrKeyFilter="int" [(ngModel)]="code" [ngModelOptions]="{ updateOn: 'blur' }" />
      <input [cyrKeyFilter]="letters" (onFilteredInput)="text = $event" />
    `,
  })
  class Host {
    amount: number | null = 1;
    code = '';
    text = '';
    readonly letters = /[a-z]/g;
  }

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const inputs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    return { host: fixture.componentInstance, inputs };
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('leaves the value of ngModel to the field: a number stays a number', async () => {
    const { host, inputs } = await setup();
    type(inputs[0], '25');
    expect(host.amount).toBe(25);
  });

  it('respects updateOn', async () => {
    const { host, inputs } = await setup();
    type(inputs[1], '25');
    expect(host.code).toBe('');
    inputs[1].dispatchEvent(new Event('blur'));
    expect(host.code).toBe('25');
  });

  it('reads every character with an expression that has the g flag, and tells the filtered text', async () => {
    const { host, inputs } = await setup();
    type(inputs[2], 'ab1cd');
    expect(inputs[2].value).toBe('abcd');
    expect(host.text).toBe('abcd');
    const keys = ['a', 'b', 'c'].map((key) => new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    keys.forEach((event) => inputs[2].dispatchEvent(event));
    expect(keys.some((event) => event.defaultPrevented)).toBe(false);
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
