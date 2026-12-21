import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CyrCheckboxComponent,
  CyrDatepickerComponent,
  CyrFileUploadComponent,
  CyrInputNumberComponent,
  CyrInputTagsComponent,
  CyrInputTextComponent,
  CyrMultiSelectComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrRatingComponent,
  CyrSliderComponent,
  CyrToggleSwitchComponent,
} from '@cyrvane/ui';

@Component({
  imports: [
    ReactiveFormsModule,
    FormsModule,
    CyrCheckboxComponent,
    CyrToggleSwitchComponent,
    CyrInputTextComponent,
    CyrMultiSelectComponent,
    CyrRadioGroupComponent,
    CyrRadioButtonComponent,
    CyrSliderComponent,
    CyrRatingComponent,
    CyrFileUploadComponent,
  ],
  template: `
    <cyr-checkbox id="terms" label="Acepto" helpText="Obligatorio" required [formControl]="terms" />
    <cyr-toggle-switch id="sw" label="Activo" required [formControl]="active" />
    <cyr-input-text id="name" label="Nombre" [formControl]="name" />
    <cyr-multi-select id="ms" label="Tags" helpText="Elegí al menos uno" [options]="opts" [formControl]="tags" />
    <cyr-radio-group id="rg" label="Plan" helpText="Elegí uno" [formControl]="plan">
      <cyr-radio-button value="a" label="A" />
    </cyr-radio-group>
    <cyr-slider id="sl" label="Volumen" helpText="0 a 100" [formControl]="volume" />
    <cyr-rating id="rt" label="Puntaje" [formControl]="score" />
    <cyr-file-upload id="fu" label="Adjuntos" accept=".pdf" [formControl]="files" />
  `,
})
class HostComponent {
  readonly terms = new FormControl(false);
  readonly active = new FormControl(false);
  readonly name = new FormControl('', Validators.required);
  readonly tags = new FormControl<string[]>([], Validators.required);
  readonly plan = new FormControl('', Validators.required);
  readonly volume = new FormControl(10);
  readonly score = new FormControl<number | null>(null);
  readonly files = new FormControl<File[]>([]);
  readonly opts = [
    { label: 'Uno', value: '1' },
    { label: 'Dos', value: '2' },
  ];
}

describe('API de formularios', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  it('checkbox y toggle-switch requeridos son inválidos sin marcar', async () => {
    const { host } = await setup();
    expect(host.terms.hasError('required')).toBe(true);
    expect(host.active.hasError('required')).toBe(true);
    host.terms.setValue(true);
    expect(host.terms.valid).toBe(true);
  });

  it('checkbox muestra helpText enlazado por aria-describedby', async () => {
    const { el } = await setup();
    const input = el.querySelector('#terms input') as HTMLInputElement;
    const help = el.querySelector('#terms small') as HTMLElement;
    expect(help.textContent?.trim()).toBe('Obligatorio');
    expect(input.getAttribute('aria-describedby')).toBe(help.id);
    expect(input.getAttribute('aria-required')).toBe('true');
  });

  it('invalid se refleja solo después de tocar el control', async () => {
    const { fixture, host, el } = await setup();
    const input = el.querySelector('#name input') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.getAttribute('aria-required')).toBe('true');
    host.name.markAsTouched();
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    host.name.setValue('Ana');
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('multi-select tiene label, helpText y estado requerido/inválido', async () => {
    const { fixture, host, el } = await setup();
    const trigger = el.querySelector('#ms button[role="combobox"]') as HTMLButtonElement;
    const label = el.querySelector('#ms label') as HTMLLabelElement;
    expect(label.htmlFor).toBe(trigger.id);
    expect(trigger.getAttribute('aria-describedby')).toBe(el.querySelector('#ms small')?.id);
    expect(trigger.getAttribute('aria-required')).toBe('true');
    host.tags.markAsTouched();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
  });

  it('radio-group usa label y helpText por id', async () => {
    const { el } = await setup();
    const group = el.querySelector('#rg [role="radiogroup"]') as HTMLElement;
    expect(group.getAttribute('aria-labelledby')).toBe(el.querySelector('#rg span')?.id);
    expect(group.getAttribute('aria-describedby')).toBe(el.querySelector('#rg small')?.id);
    expect(group.getAttribute('aria-required')).toBe('true');
  });

  it('slider y rating quedan etiquetados', async () => {
    const { el } = await setup();
    const handle = el.querySelector('#sl [role="slider"]') as HTMLElement;
    expect(handle.getAttribute('aria-labelledby')).toBe(el.querySelector('#sl span')?.id);
    expect(handle.getAttribute('aria-describedby')).toBe(el.querySelector('#sl small')?.id);
    const rating = el.querySelector('#rt [role="radiogroup"]') as HTMLElement;
    expect(rating.getAttribute('aria-labelledby')).toBe(el.querySelector('#rt span')?.id);
  });

  it('file-upload filtra por accept al soltar y permite quitar', async () => {
    const { fixture, host, el } = await setup();
    const upload = fixture.debugElement.query(By.directive(CyrFileUploadComponent))
      .componentInstance as CyrFileUploadComponent;
    const dropped = [
      new File(['a'], 'a.pdf', { type: 'application/pdf' }),
      new File(['b'], 'b.png', { type: 'image/png' }),
    ];
    // jsdom has no DataTransfer: the event is simulated with the file list.
    const fakeDrop = {
      preventDefault: () => undefined,
      dataTransfer: { files: dropped as unknown as FileList },
    } as unknown as DragEvent;
    upload.onDrop(fakeDrop);
    fixture.detectChanges();
    expect(host.files.value?.map((file) => file.name)).toEqual(['a.pdf']);
    const remove = el.querySelector('#fu li button') as HTMLButtonElement;
    remove.click();
    fixture.detectChanges();
    expect(host.files.value).toEqual([]);
  });

  it('file-upload respeta disabled del form', async () => {
    const { fixture, host, el } = await setup();
    host.files.disable();
    fixture.detectChanges();
    const zone = el.querySelector('#fu [role="group"]') as HTMLElement;
    expect(zone.getAttribute('aria-disabled')).toBe('true');
  });
});

describe('fields with values a form can write', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrInputTextComponent, CyrInputNumberComponent, CyrDatepickerComponent, CyrInputTagsComponent],
    template: `
      <cyr-input-text id="t" label="Name" [formControl]="text" />
      <cyr-input-number id="n" label="Amount" [formControl]="amount" />
      <cyr-datepicker id="d" label="Date" [maxDate]="max" [formControl]="date" />
      <cyr-input-tags id="g" label="Tags" readonly [formControl]="tags" />
    `,
  })
  class Host {
    readonly text = new FormControl<string | null | undefined>('Ada');
    readonly amount = new FormControl<number | null | undefined>(4);
    readonly date = new FormControl<Date | string | null>(null);
    readonly tags = new FormControl<string[]>(['one', 'two']);
    readonly max = new Date(2026, 5, 15);
  }

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('shows an empty field when the control has no value', async () => {
    const fixture = await setup();
    fixture.componentInstance.text.setValue(undefined);
    fixture.componentInstance.amount.setValue(undefined);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector<HTMLInputElement>('#t input')?.value).toBe('');
    expect(root.querySelector<HTMLInputElement>('#n input')?.value).toBe('');
  });

  it('does not take a typed date after maxDate', async () => {
    const fixture = await setup();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#d input')!;
    const typeDate = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    typeDate('20/06/2026');
    expect(fixture.componentInstance.date.value).toBeNull();
    typeDate('10/06/2026');
    expect(fixture.componentInstance.date.value).not.toBeNull();
  });

  it('keeps the tags of a read-only field when remove is called', async () => {
    const fixture = await setup();
    fixture.debugElement.query(By.directive(CyrInputTagsComponent)).componentInstance.remove(0);
    expect(fixture.componentInstance.tags.value).toEqual(['one', 'two']);
  });
});
