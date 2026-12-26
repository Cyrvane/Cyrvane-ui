import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type AbstractControl, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, form, min } from '@angular/forms/signals';
import {
  CyrCheckboxComponent,
  CyrDatepickerComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrSelectComponent,
  provideCyrvaneUi,
} from '@cyrvane/ui';

const silent = { emitEvent: false };

function order(name = '') {
  return new FormGroup({
    name: new FormControl(name, Validators.required),
    amount: new FormControl<number | null>(null, Validators.required),
    city: new FormControl<string | null>(null, Validators.required),
    day: new FormControl<Date | null>(null, Validators.required),
    terms: new FormControl(false, Validators.requiredTrue),
  });
}

@Component({
  imports: [
    ReactiveFormsModule,
    CyrInputTextComponent,
    CyrInputNumberComponent,
    CyrSelectComponent,
    CyrDatepickerComponent,
    CyrCheckboxComponent,
  ],
  template: `
    <form [formGroup]="group()">
      <cyr-input-text label="Name" formControlName="name" />
      <cyr-input-number label="Amount" formControlName="amount" />
      <cyr-select label="City" [options]="['Rosario', 'Quito']" formControlName="city" />
      <cyr-datepicker label="Day" formControlName="day" />
      <cyr-checkbox label="Terms" formControlName="terms" />
    </form>
    <button id="run" (click)="action()">Run</button>
  `,
})
class OrderHost {
  readonly group = signal(order());
  action: () => void = () => undefined;
}

describe('field state after a change without events', () => {
  async function setup() {
    const fixture = TestBed.createComponent(OrderHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const host = fixture.componentInstance;
    /** Runs a change as an app does, in the listener of a button. */
    const run = async (action: () => void) => {
      host.action = action;
      root.querySelector<HTMLButtonElement>('#run')!.click();
      await fixture.whenStable();
    };
    const invalid = () => root.querySelectorAll('[aria-invalid="true"]').length;
    const messages = () => Array.from(root.querySelectorAll('small[id$="-invalid"]'), (item) => item.textContent.trim());
    return { fixture, host, run, invalid, messages, root };
  }

  it('drops the errors when the values become valid, and shows them again when they do not', async () => {
    const { host, run, invalid, messages } = await setup();
    await run(() => host.group().markAllAsTouched(silent));
    expect(invalid()).toBe(5);
    expect(messages().length).toBeGreaterThanOrEqual(4);
    await run(() =>
      host.group().patchValue({ name: 'Ann', amount: 3, city: 'Quito', day: new Date(2026, 0, 5), terms: true }, silent),
    );
    expect(host.group().valid).toBe(true);
    expect(invalid()).toBe(0);
    expect(messages()).toEqual([]);
    await run(() => host.group().patchValue({ name: '' }, silent));
    expect(invalid()).toBe(1);
  });

  it('shows and removes an error set by the app', async () => {
    const { host, run, messages } = await setup();
    const name = host.group().controls.name;
    await run(() => {
      name.setValue('Ann');
      name.markAsTouched();
    });
    expect(messages()).toEqual([]);
    await run(() => name.setErrors({ taken: 'That name is taken.' }, silent));
    expect(messages()).toEqual(['That name is taken.']);
    await run(() => name.setErrors({ taken: 'Still taken.' }, silent));
    expect(messages()).toEqual(['Still taken.']);
    await run(() => name.setErrors(null, silent));
    expect(messages()).toEqual([]);
  });

  it('follows touched, reset and disabled', async () => {
    const { host, run, invalid } = await setup();
    const name = host.group().controls.name;
    expect(invalid()).toBe(0);
    await run(() => name.markAsTouched(silent));
    expect(invalid()).toBe(1);
    await run(() => name.disable(silent));
    expect(invalid()).toBe(0);
    await run(() => name.enable(silent));
    expect(invalid()).toBe(1);
    await run(() => host.group().reset(undefined, silent));
    expect(invalid()).toBe(0);
  });

  it('follows whether it is required', async () => {
    const { host, run, root } = await setup();
    const input = root.querySelector('input')!;
    expect(input.required).toBe(true);
    await run(() => {
      host.group().controls.name.clearValidators();
      host.group().controls.name.updateValueAndValidity(silent);
    });
    expect(input.required).toBe(false);
  });

  it('follows the control that takes the place of another', async () => {
    const { host, run, invalid } = await setup();
    const before = host.group();
    const next = order('Ann');
    await run(() => host.group.set(next));
    await run(() => before.markAllAsTouched(silent));
    expect(invalid()).toBe(0);
    await run(() => next.markAllAsTouched(silent));
    expect(invalid()).toBe(4);
  });

  it('settles after a change: it does not go on rendering', async () => {
    const { host, run, root, fixture } = await setup();
    const name = host.group().controls.name;
    let reads = 0;
    const errors = name.errors;
    await run(() => {
      Object.defineProperty(name, 'errors', { configurable: true, get: () => ((reads += 1), errors) });
      name.markAsTouched();
    });
    const settled = reads;
    await fixture.whenStable();
    expect(reads).toBe(settled);
    expect(reads).toBeLessThan(8);
    expect(root.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('works with ngModel', async () => {
    @Component({
      imports: [FormsModule, CyrInputTextComponent],
      template: `<cyr-input-text label="Name" required [(ngModel)]="name" #model="ngModel" /><button (click)="fill(model.control)">Fill</button>`,
    })
    class ModelHost {
      name = '';
      fill(control: AbstractControl): void {
        control.setValue('Ann', { emitEvent: false, emitViewToModelChange: false } as object);
      }
    }
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input')!;
    input.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    root.querySelector('button')!.click();
    await fixture.whenStable();
    expect(input.value).toBe('Ann');
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });
});

describe('field state with signal forms', () => {
  @Component({
    imports: [FormField, CyrInputNumberComponent],
    template: `<cyr-input-number label="Amount" [formField]="form.amount" />`,
  })
  class SignalHost {
    readonly model = signal<{ amount: number | null }>({ amount: 1 });
    readonly form = form(this.model, (path) => {
      min(path.amount as never, 5);
    });
  }

  it('follows the state of the field', async () => {
    const fixture = TestBed.createComponent(SignalHost);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    expect(input.getAttribute('aria-invalid')).toBeNull();
    input.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    fixture.componentInstance.model.set({ amount: 9 });
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });
});

describe('dates in the messages of a field', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrInputTextComponent],
    template: `<cyr-input-text label="Day" [formControl]="day" />`,
  })
  class DateHost {
    readonly day = new FormControl('x', () => ({ min: { min: new Date(2026, 2, 9) } }));
  }

  it('are written with the locale of the app', async () => {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ locale: 'de' })] });
    const fixture = TestBed.createComponent(DateHost);
    fixture.componentInstance.day.markAsTouched();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('small')!.textContent).toContain('9.3.2026');
  });
});
