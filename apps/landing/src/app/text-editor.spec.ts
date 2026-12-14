import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrTextEditorComponent, type TextEditorToolbar } from '@cyrvane/ui';

@Component({
  imports: [CyrTextEditorComponent],
  template: `
    <cyr-text-editor [(value)]="content" label="Content" helpText="Help" [toolbar]="toolbar" />
    <cyr-text-editor value="<p>Read only</p>" label="Article" readonly />
  `,
})
class EditorHostComponent {
  readonly content = signal('<p>Hello <b onclick="alert(1)">world</b></p><script>alert(2)</script><a href="javascript:alert(3)">x</a>');
  readonly toolbar: TextEditorToolbar = [['bold', 'italic'], ['link']];
}

@Component({
  imports: [ReactiveFormsModule, CyrTextEditorComponent],
  template: `<cyr-text-editor label="Body" [formControl]="body" />`,
})
class FormHostComponent {
  readonly body = new FormControl('', Validators.required);
}

function key(target: HTMLElement, keyName: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('cyr-text-editor', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [EditorHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(EditorHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const [editorEl, readonlyEl] = Array.from(fixture.nativeElement.querySelectorAll('cyr-text-editor')) as HTMLElement[];
    const area = editorEl.querySelector('[role="textbox"]') as HTMLElement;
    return { fixture, editorEl, readonlyEl, area, host: fixture.componentInstance };
  }

  it('sanea el valor: quita scripts, atributos de eventos y enlaces inseguros', async () => {
    const { area } = await setup();
    expect(area.querySelector('script')).toBeNull();
    expect(area.querySelector('b')?.getAttribute('onclick')).toBeNull();
    expect(area.querySelector('b')?.textContent).toBe('world');
    expect(area.querySelector('a')?.hasAttribute('href')).toBe(false);
  });

  it('vincula la etiqueta, la ayuda y la barra con el área de edición', async () => {
    const { editorEl, area } = await setup();
    const label = editorEl.querySelector('label') as HTMLElement;
    const toolbar = editorEl.querySelector('[role="toolbar"]') as HTMLElement;
    expect(area.getAttribute('aria-labelledby')).toBe(label.id);
    expect(area.getAttribute('aria-describedby')).toBe(editorEl.querySelector('small')?.id);
    expect(area.getAttribute('aria-multiline')).toBe('true');
    expect(toolbar.getAttribute('aria-controls')).toBe(area.id);
    const labels = Array.from(toolbar.querySelectorAll('[data-tool]')).map((el) => el.getAttribute('aria-label'));
    expect(labels).toEqual(['Negrita', 'Cursiva', 'Enlace']);
  });

  it('emite el HTML al escribir y queda vacío sin texto', async () => {
    const { fixture, area, host } = await setup();
    area.innerHTML = '<p>Nuevo</p>';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(host.content()).toBe('<p>Nuevo</p>');
    area.innerHTML = '<p><br></p>';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(host.content()).toBe('');
  });

  it('la barra tiene una sola parada de tabulación y se recorre con flechas', async () => {
    const { editorEl } = await setup();
    const tools = Array.from(editorEl.querySelectorAll('[role="toolbar"] [data-tool]')) as HTMLElement[];
    expect(tools.map((el) => el.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    tools[0]?.focus();
    expect(key(tools[0] as HTMLElement, 'ArrowRight').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(tools[1]);
    key(tools[1] as HTMLElement, 'End');
    expect(document.activeElement).toBe(tools[2]);
    key(tools[2] as HTMLElement, 'ArrowRight');
    expect(document.activeElement).toBe(tools[0]);
  });

  it('rechaza enlaces con javascript:', async () => {
    const { fixture, editorEl, area } = await setup();
    (editorEl.querySelector('[aria-label="Enlace"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const input = editorEl.querySelector('input[type="url"]') as HTMLInputElement;
    input.value = 'javascript:alert(1)';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(input, 'Enter');
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(area.innerHTML).not.toContain('javascript');
    key(input, 'Escape');
    fixture.detectChanges();
    expect(editorEl.querySelector('input[type="url"]')).toBeNull();
  });

  it('readonly no es editable y desactiva la barra', async () => {
    const { readonlyEl } = await setup();
    const area = readonlyEl.querySelector('[role="textbox"]') as HTMLElement;
    expect(area.getAttribute('contenteditable')).toBe('false');
    expect(area.getAttribute('aria-readonly')).toBe('true');
    expect(area.getAttribute('tabindex')).toBe('0');
    // The block style and the colors are library controls: their control is inside them.
    const tools = Array.from(readonlyEl.querySelectorAll<HTMLElement>('[data-tool]')).map(
      (el) =>
        (el.tagName === 'CYR-SELECT'
          ? el.querySelector('[role="combobox"]')
          : el.tagName === 'CYR-INPUT-COLOR'
            ? el.querySelector(':scope > button')
            : el) as HTMLButtonElement,
    );
    expect(tools.length).toBeGreaterThan(0);
    expect(tools.every((el) => el.disabled)).toBe(true);
  });
});

describe('cyr-text-editor con formularios', () => {
  it('required marca el control como inválido mientras está vacío', async () => {
    await TestBed.configureTestingModule({ imports: [FormHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FormHostComponent);
    fixture.detectChanges();
    const control = fixture.componentInstance.body;
    expect(control.hasError('required')).toBe(true);
    const area = fixture.nativeElement.querySelector('[role="textbox"]') as HTMLElement;
    area.innerHTML = '<p>Texto</p>';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(control.value).toBe('<p>Texto</p>');
    expect(control.valid).toBe(true);
    expect(area.getAttribute('aria-required')).toBe('true');
  });
});
