import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type AbstractControl, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, email, form, required } from '@angular/forms/signals';
import { CyrCheckboxComponent, CyrInputTextComponent, CyrSelectComponent } from '@cyrvane/ui';

function usernameTaken(control: AbstractControl): { usernameTaken: string } | null {
  return control.value === 'admin' ? { usernameTaken: 'This username is already taken.' } : null;
}

@Component({
  imports: [ReactiveFormsModule, FormField, CyrInputTextComponent, CyrCheckboxComponent, CyrSelectComponent],
  template: `
    <cyr-input-text
      id="name"
      label="Name"
      helpText="Your username."
      invalidText="Check the username."
      [showInvalidText]="showErrors()"
      [formControl]="name"
    />
    <cyr-input-text id="code" label="Code" invalidText="Check the code." [formControl]="code" />
    <cyr-checkbox id="terms" label="I accept" [invalid]="termsInvalid()" invalidText="You must accept the terms." />
    <cyr-select id="city" label="City" [options]="cities" invalid invalidText="Select a city." />
    <cyr-input-text id="email" label="Email" [formField]="account.email" />
  `,
})
class InvalidTextHostComponent {
  readonly name = new FormControl('', [Validators.required, Validators.minLength(4), usernameTaken]);
  readonly code = new FormControl('', (control) => (control.value === 'x' ? { unknownRule: true } : null));
  readonly showErrors = signal(true);
  readonly termsInvalid = signal(true);
  readonly cities = ['Rosario', 'Córdoba'];
  private readonly model = signal({ email: '' });
  readonly account = form(this.model, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email);
  });
}

describe('invalidText', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [InvalidTextHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(InvalidTextHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement, host: fixture.componentInstance };
  }

  function errorOf(field: HTMLElement): HTMLElement | null {
    return (Array.from(field.querySelectorAll('small')) as HTMLElement[]).find((el) => el.id.endsWith('-invalid')) ?? null;
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('blur'));
  }

  it('Reactive Forms: the validation message replaces invalidText once touched', async () => {
    const { fixture, root, host } = await setup();
    const field = root.querySelector('#name') as HTMLElement;
    const input = field.querySelector('input') as HTMLInputElement;
    expect(errorOf(field)).toBeNull();

    host.name.markAsTouched();
    fixture.detectChanges();
    const error = errorOf(field) as HTMLElement;
    expect(error.textContent?.trim()).toBe('Este campo es obligatorio.');
    const help = field.querySelector('small:not([id$="-invalid"])') as HTMLElement;
    expect(input.getAttribute('aria-describedby')).toBe(`${error.id} ${help.id}`);

    type(input, 'ab');
    fixture.detectChanges();
    expect(errorOf(field)?.textContent?.trim()).toBe('Debe tener al menos 4 caracteres.');

    type(input, 'admin');
    fixture.detectChanges();
    expect(errorOf(field)?.textContent?.trim()).toBe('This username is already taken.');

    type(input, 'valid-name');
    fixture.detectChanges();
    expect(errorOf(field)).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBe(help.id);
  });

  it('showInvalidText hides the message but keeps the invalid state', async () => {
    const { fixture, root, host } = await setup();
    const field = root.querySelector('#name') as HTMLElement;
    host.name.markAsTouched();
    host.showErrors.set(false);
    fixture.detectChanges();
    expect(errorOf(field)).toBeNull();
    expect(field.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('an error without a known message uses invalidText', async () => {
    const { fixture, root } = await setup();
    const field = root.querySelector('#code') as HTMLElement;
    type(field.querySelector('input') as HTMLInputElement, 'x');
    fixture.detectChanges();
    expect(errorOf(field)?.textContent?.trim()).toBe('Check the code.');
  });

  it('without a form it follows the invalid input', async () => {
    const { fixture, root, host } = await setup();
    const field = root.querySelector('#terms') as HTMLElement;
    const error = errorOf(field) as HTMLElement;
    expect(error.textContent?.trim()).toBe('You must accept the terms.');
    expect(field.querySelector('input')?.getAttribute('aria-describedby')).toBe(error.id);

    host.termsInvalid.set(false);
    fixture.detectChanges();
    expect(errorOf(field)).toBeNull();

    const city = root.querySelector('#city') as HTMLElement;
    const cityError = errorOf(city) as HTMLElement;
    const described = Array.from(city.querySelectorAll('[aria-describedby]')).map((el) => el.getAttribute('aria-describedby'));
    expect(described.some((ids) => ids?.split(' ').includes(cityError.id))).toBe(true);
  });

  it('Signal Forms: shows the validator message after the field is touched', async () => {
    const { fixture, root } = await setup();
    const field = root.querySelector('#email') as HTMLElement;
    const input = field.querySelector('input') as HTMLInputElement;
    expect(errorOf(field)).toBeNull();
    expect(input.getAttribute('aria-invalid')).not.toBe('true');

    type(input, '');
    fixture.detectChanges();
    expect(errorOf(field)?.textContent?.trim()).toBe('Enter your email.');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    type(input, 'not-an-email');
    fixture.detectChanges();
    expect(errorOf(field)?.textContent?.trim()).toBe('El email no es válido.');

    type(input, 'ana@example.com');
    fixture.detectChanges();
    expect(errorOf(field)).toBeNull();
  });
});
