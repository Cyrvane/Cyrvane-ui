import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrButtonComponent, CyrConfig, CyrInputTextComponent, CyrRippleDirective, provideCyrvaneUi } from '@cyrvane/ui';

@Component({
  imports: [ReactiveFormsModule, CyrButtonComponent, CyrInputTextComponent, CyrRippleDirective],
  template: `
    <cyr-button id="save" label="Save" />
    <cyr-button id="off" label="Off" disabled />
    <button id="own" type="button" cyrRipple rippleColor="red" [rippleDuration]="900" rippleCentered>Own</button>
    <button id="own-off" type="button" [cyrRipple]="false">Own off</button>
    <button id="own-disabled" type="button" cyrRipple disabled>Own disabled</button>
    <div id="outer" cyrRipple><cyr-button id="inner" label="Inner" /></div>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <cyr-input-text id="name" label="Name" formControlName="name" />
      <cyr-input-text id="email" label="Email" formControlName="email" />
      <button id="send" type="submit">Send</button>
    </form>
  `,
})
class HostComponent {
  readonly form = new FormGroup({
    name: new FormControl('Ana'),
    email: new FormControl('', Validators.required),
  });
  readonly submitted = signal(false);

  submit(): void {
    this.form.markAllAsTouched();
    this.submitted.set(true);
  }
}

function press(target: Element): void {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 10, clientY: 10 }));
}

describe('provideCyrvaneUi global options', () => {
  async function setup(options: Parameters<typeof provideCyrvaneUi>[0]) {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideCyrvaneUi(options)],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('ripple: draws a wave on enabled buttons only', async () => {
    const { root } = await setup({ ripple: { buttons: true } });
    const save = root.querySelector('#save button') as HTMLButtonElement;
    press(save);
    expect(save.querySelector('.cyr-ripple-container .cyr-ripple')).not.toBeNull();
    expect(save.querySelector('.cyr-ripple-container')?.getAttribute('aria-hidden')).toBe('true');

    const off = root.querySelector('#off button') as HTMLButtonElement;
    press(off);
    expect(off.querySelector('.cyr-ripple')).toBeNull();
  });

  it('ripple: off by default and can be changed at runtime', async () => {
    const { root } = await setup({});
    const save = root.querySelector('#save button') as HTMLButtonElement;
    press(save);
    expect(save.querySelector('.cyr-ripple')).toBeNull();

    TestBed.inject(CyrConfig).configure({ ripple: true });
    press(save);
    expect(save.querySelector('.cyr-ripple')).not.toBeNull();
  });

  it('cyrRipple: draws its own wave without the global option', async () => {
    const { root } = await setup({});
    const own = root.querySelector('#own') as HTMLButtonElement;
    press(own);
    const wave = own.querySelector<HTMLElement>('.cyr-ripple-container .cyr-ripple');
    expect(wave).not.toBeNull();
    expect(wave?.style.backgroundColor).toBe('red');
    expect(wave?.style.animationDuration).toBe('900ms');
    expect(own.getAttribute('data-cyr-ripple-own')).toBe('');
  });

  it('cyrRipple: off when false or disabled, and inner marked elements win', async () => {
    const { root } = await setup({ ripple: true });
    for (const id of ['#own-off', '#own-disabled']) {
      const button = root.querySelector(id) as HTMLButtonElement;
      press(button);
      expect(button.querySelector('.cyr-ripple')).toBeNull();
    }
    const outer = root.querySelector('#outer') as HTMLElement;
    const inner = root.querySelector('#inner button') as HTMLButtonElement;
    press(inner);
    expect(inner.querySelector('.cyr-ripple')).not.toBeNull();
    expect(outer.querySelector(':scope > .cyr-ripple-container')).toBeNull();
    press(outer);
    expect(outer.querySelector(':scope > .cyr-ripple-container .cyr-ripple')).not.toBeNull();
  });

  it('size: controls without their own size take the global one, and follow its changes', async () => {
    const { fixture, root } = await setup({ size: 'sm' });
    const save = root.querySelector('#save button') as HTMLButtonElement;
    const name = root.querySelector('#name input') as HTMLInputElement;
    expect(save.className).toContain('h-ui-control-sm');
    expect(name.className).toContain('h-ui-control-sm');
    TestBed.inject(CyrConfig).configure({ size: 'lg' });
    fixture.detectChanges();
    expect(save.className).toContain('h-ui-control-lg');
    expect(name.className).toContain('h-ui-control-lg');
    // Other options do not reset it.
    TestBed.inject(CyrConfig).configure({ ripple: false });
    fixture.detectChanges();
    expect(save.className).toContain('h-ui-control-lg');
  });

  it('size: md by default', async () => {
    const { root } = await setup({});
    expect((root.querySelector('#save button') as HTMLButtonElement).className).toContain('h-ui-control-md');
    expect(TestBed.inject(CyrConfig).size()).toBe('md');
  });

  it('scrollToInvalid: focuses the first invalid field after submit', async () => {
    const scrolled: Element[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    try {
      const { fixture, root } = await setup({ scrollToInvalid: true });
      (root.querySelector('#send') as HTMLButtonElement).click();
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 50));
      const email = root.querySelector('#email') as HTMLElement;
      expect(scrolled).toEqual([email]);
      expect(document.activeElement).toBe(email.querySelector('input'));
      expect(email.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });
});
