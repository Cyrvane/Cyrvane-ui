import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrInputTextComponent, CyrSelectComponent } from '@cyrvane/ui';

function person(name: string, city: string | null) {
  return new FormGroup({
    name: new FormControl(name, Validators.required),
    city: new FormControl(city, Validators.required),
  });
}

@Component({
  imports: [ReactiveFormsModule, CyrInputTextComponent, CyrSelectComponent],
  template: `
    <form [formGroup]="group()">
      <cyr-input-text id="name" label="Name" formControlName="name" />
      <cyr-select id="city" label="City" [options]="cities" formControlName="city" />
    </form>
    <cyr-input-text id="code" label="Code" [formControl]="code()" />
  `,
})
class HostComponent {
  readonly group = signal(person('', null));
  readonly code = signal(new FormControl(''));
  readonly cities = ['Rosario', 'Córdoba'];
}

describe('fields whose control is replaced', () => {
  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const errors = () => Array.from(root.querySelectorAll('small[id$="-invalid"]'), (item) => item.closest('[id]')?.id);
    return { fixture, root, host: fixture.componentInstance, errors };
  }

  it('drops the errors of the form before when another record is loaded', async () => {
    const { fixture, host, errors } = await setup();
    host.group().markAllAsTouched();
    await fixture.whenStable();
    expect(errors()).toHaveLength(2);
    host.group.set(person('Ana', 'Rosario'));
    await fixture.whenStable();
    expect(host.group().valid).toBe(true);
    expect(errors()).toHaveLength(0);
  });

  it('shows the errors of the new form and follows its changes', async () => {
    const { fixture, host, errors } = await setup();
    const before = host.group();
    const next = person('', 'Rosario');
    next.markAllAsTouched();
    host.group.set(next);
    await fixture.whenStable();
    expect(errors()).toHaveLength(1);
    next.controls.name.setValue('Ana');
    await fixture.whenStable();
    expect(errors()).toHaveLength(0);
    // The one it left no longer counts.
    before.markAllAsTouched();
    await fixture.whenStable();
    expect(errors()).toHaveLength(0);
  });

  it('takes whether it is required from the new control', async () => {
    const { fixture, root, host } = await setup();
    const input = () => root.querySelector<HTMLInputElement>('input#code, #code input')!;
    expect(input().getAttribute('aria-required') ?? String(input().required)).toBe('false');
    host.code.set(new FormControl('', Validators.required));
    await fixture.whenStable();
    expect(input().getAttribute('aria-required') ?? String(input().required)).toBe('true');
  });
});
