import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  CyrChatComponent,
  CyrCheckboxComponent,
  CyrInputColorComponent,
  CyrPromptInputComponent,
  CyrRadioButtonComponent,
  CyrSignaturePadComponent,
} from '@cyrvane/ui';

describe('fields that share a form control', () => {
  @Component({
    imports: [ReactiveFormsModule, CyrRadioButtonComponent, CyrCheckboxComponent],
    template: `
      <form [formGroup]="form()">
        <cyr-radio-button value="a" label="A" formControlName="plan" />
        <cyr-radio-button value="b" label="B" formControlName="plan" />
        <cyr-radio-button value="a" label="Other" [formControl]="other" />
      </form>
      <cyr-checkbox [binary]="false" inputValue="a" label="A" [formControl]="list" />
      <cyr-checkbox [binary]="false" inputValue="b" label="B" [formControl]="list" />
      <cyr-checkbox label="Accept" [formControl]="accept" />
      <cyr-checkbox label="Accept too" [formControl]="accept" />
    `,
  })
  class HostComponent {
    readonly form = signal(new FormGroup({ plan: new FormControl('a') }));
    readonly other = new FormControl('a');
    list = new FormControl<string[] | null>([]);
    readonly accept = new FormControl(false);
  }

  function setup(change?: (host: HostComponent) => void) {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    change?.(host);
    fixture.detectChanges();
    const inputs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('input')];
    return {
      fixture,
      host,
      click: (index: number) => {
        inputs[index].click();
        fixture.detectChanges();
      },
      /** What is drawn, and the native state behind it. */
      drawn: (from: number, to: number) =>
        inputs.slice(from, to).map((input) => {
          const shown = input.nextElementSibling?.classList.contains('border-primary') ?? false;
          expect(input.checked).toBe(shown);
          return shown;
        }),
    };
  }

  it('radios: only the picked one is marked, in both directions', () => {
    const { host, click, drawn } = setup();
    const values: unknown[] = [];
    host.form().controls.plan.valueChanges.subscribe((value) => values.push(value));
    expect(drawn(0, 3)).toEqual([true, false, true]);
    click(1);
    expect(drawn(0, 3)).toEqual([false, true, true]);
    click(0);
    expect(drawn(0, 3)).toEqual([true, false, true]);
    expect(values).toEqual(['b', 'a']);
  });

  it('radios: follow the control when the form is replaced', () => {
    const { fixture, host, click, drawn } = setup();
    host.form.set(new FormGroup({ plan: new FormControl('b') }));
    fixture.detectChanges();
    expect(drawn(0, 2)).toEqual([false, true]);
    click(0);
    expect(drawn(0, 2)).toEqual([true, false]);
    expect(host.form().value).toEqual({ plan: 'a' });
  });

  it('radios: are in step before the control takes the value on blur', () => {
    const { host, click, drawn } = setup((it) => it.form.set(new FormGroup({ plan: new FormControl('a', { updateOn: 'blur' }) })));
    click(1);
    expect(host.form().value).toEqual({ plan: 'a' });
    expect(drawn(0, 2)).toEqual([false, true]);
  });

  it('checkboxes: each one adds to the list instead of replacing it', () => {
    const { host, click, drawn, fixture } = setup();
    const values: unknown[] = [];
    host.list.valueChanges.subscribe((value) => values.push(value));
    click(3);
    click(4);
    expect(host.list.value).toEqual(['a', 'b']);
    expect(drawn(3, 5)).toEqual([true, true]);
    click(3);
    expect(host.list.value).toEqual(['b']);
    expect(drawn(3, 5)).toEqual([false, true]);
    expect(values).toEqual([['a'], ['a', 'b'], ['b']]);
    host.list.setValue(['a']);
    fixture.detectChanges();
    expect(drawn(3, 5)).toEqual([true, false]);
  });

  it('checkboxes: wait for the moment the control updates', () => {
    const { host, click, drawn } = setup((it) => (it.list = new FormControl<string[] | null>([], { updateOn: 'submit' })));
    click(3);
    click(4);
    expect(host.list.value).toEqual([]);
    expect(drawn(3, 5)).toEqual([true, true]);
  });

  it('checkboxes: two for the same yes or no show the same', () => {
    const { host, click, drawn } = setup();
    click(5);
    expect(drawn(5, 7)).toEqual([true, true]);
    click(6);
    expect(drawn(5, 7)).toEqual([false, false]);
    expect(host.accept.value).toBe(false);
  });
});

describe('cyr-signature-pad', () => {
  /** Images asked for by the pad, which answer when the test says so. */
  class FakeImage {
    static made: FakeImage[] = [];
    crossOrigin: string | null = null;
    src = '';
    naturalWidth = 200;
    naturalHeight = 80;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor() {
      FakeImage.made.push(this);
    }
  }

  @Component({
    imports: [ReactiveFormsModule, CyrSignaturePadComponent],
    template: `<cyr-signature-pad label="Sign" [formControl]="control" />`,
  })
  class HostComponent {
    readonly pad = viewChild.required(CyrSignaturePadComponent);
    readonly control = new FormControl('');
  }

  const original = { image: globalThis.Image, resize: globalThis.ResizeObserver };
  const SAVED = 'data:image/png;base64,AAAA';

  beforeEach(() => {
    FakeImage.made = [];
    globalThis.Image = FakeImage as unknown as typeof Image;
    globalThis.ResizeObserver ??= class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    globalThis.Image = original.image;
    globalThis.ResizeObserver = original.resize;
  });

  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    const { control } = fixture.componentInstance;
    fixture.detectChanges();
    const pad = fixture.componentInstance.pad();
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas') as HTMLCanvasElement;
    // jsdom does not draw.
    canvas.getContext = () => null;
    pad.toDataUrl = () => 'data:image/png;base64,NEW';
    const stroke = () => {
      canvas.setPointerCapture = () => undefined;
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', button: 0 }));
      }
      fixture.detectChanges();
    };
    return { control, pad, stroke, image: (index: number) => FakeImage.made[index] };
  }

  it('stays empty when a saved signature loads after the value was cleared', () => {
    const { control, pad, image } = setup();
    control.setValue(SAVED);
    control.setValue('');
    image(0).onload?.();
    expect(pad.empty()).toBe(true);
  });

  it('shows the last signature given, whatever loads first', () => {
    const { control, pad, image } = setup();
    control.setValue(SAVED);
    control.setValue(`${SAVED}B`);
    image(1).onload?.();
    expect(pad.empty()).toBe(false);
    control.setValue('');
    image(0).onload?.();
    expect(pad.empty()).toBe(true);
  });

  it('takes away the previous signature when the new one cannot be shown', () => {
    const { control, pad, image } = setup();
    control.setValue(SAVED);
    image(0).onload?.();
    expect(pad.empty()).toBe(false);
    control.setValue('data:image/png;base64,broken');
    image(1).onerror?.();
    expect(pad.empty()).toBe(true);
  });

  it('keeps out of the drawing a signature that loads after a stroke', () => {
    const { control, pad, stroke, image } = setup();
    control.setValue(SAVED);
    stroke();
    expect(control.value).toBe('data:image/png;base64,NEW');
    image(0).onload?.();
    pad.undo();
    expect(pad.empty()).toBe(true);
    expect(control.value).toBe('');
  });

  it('asks another site for permission to read its image, and only shows it without it', () => {
    const { control, pad, stroke, image } = setup();
    control.setValue('https://example.com/signature.png');
    expect(image(0).crossOrigin).toBe('anonymous');
    image(0).onerror?.();
    expect(image(1).crossOrigin).toBeNull();
    image(1).onload?.();
    expect(pad.empty()).toBe(false);
    // The value cannot include that image, so the first stroke takes its place.
    stroke();
    expect(control.value).toBe('data:image/png;base64,NEW');
    pad.undo();
    expect(pad.empty()).toBe(true);
  });

  it('clears a value that is still loading', () => {
    const { control, pad, image } = setup();
    control.setValue(SAVED);
    pad.clear();
    image(0).onload?.();
    expect(control.value).toBe('');
    expect(pad.empty()).toBe(true);
  });
});

describe('cyr-input-color', () => {
  @Component({
    imports: [CyrInputColorComponent],
    template: `<cyr-input-color showAlpha [disabled]="disabled()" [(value)]="value" (onValueChangeEnd)="ends = ends + 1" />`,
  })
  class HostComponent {
    readonly disabled = signal(false);
    readonly value = signal('#ff0000ff');
    ends = 0;
  }

  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const sliders = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="slider"]')];
    const area = sliders[0];
    area.setPointerCapture = () => undefined;
    area.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    const pointer = (type: string, x: number, y: number, pointerId = 1) => {
      area.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: 'touch', clientX: x, clientY: y }));
      fixture.detectChanges();
    };
    return { fixture, host: fixture.componentInstance, sliders, pointer };
  }

  it('ends the drag when the system cancels it', () => {
    const { host, pointer } = setup();
    pointer('pointerdown', 50, 0);
    pointer('pointermove', 100, 0);
    pointer('pointercancel', 100, 0);
    expect(host.ends).toBe(1);
    const picked = host.value();
    pointer('pointermove', 0, 100);
    pointer('pointerup', 0, 100);
    expect(host.value()).toBe(picked);
    expect(host.ends).toBe(1);
  });

  it('follows only the finger that started the drag', () => {
    const { host, pointer } = setup();
    pointer('pointerdown', 100, 0);
    const picked = host.value();
    pointer('pointermove', 0, 100, 2);
    pointer('pointerup', 0, 100, 2);
    expect(host.value()).toBe(picked);
    expect(host.ends).toBe(0);
  });

  it('keeps the touch for itself, except when it is disabled', () => {
    const { fixture, host, sliders } = setup();
    const kept = () => sliders.map((slider) => slider.classList.contains('touch-none'));
    expect(kept()).toEqual([true, true, true]);
    host.disabled.set(true);
    fixture.detectChanges();
    expect(kept()).toEqual([false, false, false]);
  });
});

describe('Enter that confirms a composition', () => {
  @Component({
    imports: [CyrPromptInputComponent, CyrChatComponent],
    template: `
      <cyr-prompt-input [(value)]="prompt" (submitted)="sent.push('prompt')" />
      <cyr-chat [messages]="[]" currentUserId="me" [(draft)]="draft" (send)="sent.push('chat')" />
    `,
  })
  class HostComponent {
    readonly prompt = signal('にほん');
    readonly draft = signal('にほん');
    readonly sent: string[] = [];
  }

  it('does not send the text, also when the browser only says it with the key code', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const press = (init: KeyboardEventInit) => {
      const events = [...(fixture.nativeElement as HTMLElement).querySelectorAll('textarea')].map((field) => {
        const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init });
        field.dispatchEvent(event);
        return event;
      });
      fixture.detectChanges();
      return events.some((event) => event.defaultPrevented);
    };
    expect(press({ keyCode: 229 })).toBe(false);
    expect(press({ isComposing: true })).toBe(false);
    expect(fixture.componentInstance.sent).toEqual([]);
    expect(press({ keyCode: 13 })).toBe(true);
    expect(fixture.componentInstance.sent).toEqual(['prompt', 'chat']);
  });
});
