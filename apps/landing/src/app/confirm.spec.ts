import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmationService, CyrConfirmDialogComponent, CyrConfirmPopupComponent, type Confirmation } from '@cyrvane/ui';

/** jsdom has no modal dialogs. As in a browser, the `close` event comes in a later task. */
function stubDialogs(): void {
  const modals = new WeakSet<Element>();
  const proto = HTMLDialogElement.prototype;
  const matches = Element.prototype.matches;
  proto.show = function () {
    this.setAttribute('open', '');
  };
  proto.showModal = function () {
    this.setAttribute('open', '');
    modals.add(this);
  };
  proto.close = function () {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open');
      modals.delete(this);
      setTimeout(() => this.dispatchEvent(new Event('close')));
    }
  };
  proto.matches = function (this: Element, selector: string) {
    return selector === ':modal' ? modals.has(this) : matches.call(this, selector);
  } as Element['matches'];
}

@Component({
  imports: [CyrConfirmDialogComponent, CyrConfirmPopupComponent],
  template: `
    <button id="first">First</button>
    <button id="second">Second</button>
    @if (mounted()) {
      <cyr-confirm-dialog key="dialog" [(visible)]="dialogVisible" (onHide)="hidden($event)" />
      <cyr-confirm-popup key="popup" [(visible)]="popupVisible" (onHide)="hidden($event)" />
    }
    <cyr-confirm-popup message="Of its own"><button id="own">Delete</button></cyr-confirm-popup>
    <cyr-confirm-dialog />
  `,
})
class HostComponent {
  readonly service = inject(ConfirmationService);
  readonly mounted = signal(true);
  readonly dialogVisible = signal(false);
  readonly popupVisible = signal(false);
  hidden: (type: unknown) => void = () => undefined;
}

describe.each(['dialog', 'popup'] as const)('confirmations in a %s', (kind) => {
  beforeAll(stubDialogs);

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    const host = fixture.componentInstance;
    const answers: string[] = [];
    // The pending tasks (the late `close` event) and the changes they cause.
    const stable = async () => {
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
      }
    };
    const panel = () => document.querySelector<HTMLElement>(kind === 'dialog' ? 'cyr-confirm-dialog dialog[open]' : '.cyr-confirm-popup-panel');
    const shown = () => panel()?.querySelector('p')?.textContent ?? null;
    const press = async (which: 'accept' | 'reject') => {
      const buttons = Array.from(panel()?.querySelectorAll('button') ?? []);
      buttons.at(which === 'accept' ? -1 : -2)?.click();
      await stable();
    };
    const visible = kind === 'dialog' ? host.dialogVisible : host.popupVisible;
    const ask = (message: string, options: { onAccept?: () => void; onReject?: () => void } & Partial<Confirmation> = {}) => {
      const { onAccept, onReject, ...rest } = options;
      host.service.confirm({
        key: kind,
        message,
        target: root.querySelector('#first') ?? undefined,
        accept: () => {
          answers.push(`${message}: yes`);
          onAccept?.();
        },
        reject: (type) => {
          answers.push(`${message}: no ${type}`);
          onReject?.();
        },
        ...rest,
      });
    };
    await stable();
    return { fixture, root, host, answers, stable, panel, shown, press, visible, ask };
  }

  it('shows and answers the one opened from accept, reject or onHide of another', async () => {
    const { host, answers, stable, shown, press, ask } = await setup();
    ask('A', { onAccept: () => ask('B', { onReject: () => ask('C') }) });
    await stable();
    await press('accept');
    expect(shown()).toBe('B');
    await press('reject');
    expect(shown()).toBe('C');
    let asked = false;
    host.hidden = () => {
      if (!asked) {
        asked = true;
        ask('D');
      }
    };
    await press('accept');
    expect(shown()).toBe('D');
    await press('accept');
    expect(shown()).toBeNull();
    expect(answers).toEqual(['A: yes', 'B: no 1', 'C: yes', 'D: yes']);
  });

  it('shows and answers the one asked after waiting for another', async () => {
    const { answers, stable, shown, press, ask } = await setup();
    const wait = (message: string) => new Promise<void>((resolve) => ask(message, { onAccept: resolve }));
    const done = (async () => {
      await wait('A');
      await wait('B');
    })();
    await stable();
    await press('accept');
    expect(shown()).toBe('B');
    await press('accept');
    await done;
    expect(answers).toEqual(['A: yes', 'B: yes']);
  });

  it('cancels the one that another replaces', async () => {
    const { root, answers, stable, shown, press, ask } = await setup();
    ask('A');
    await stable();
    ask('B', { target: root.querySelector('#second') ?? undefined });
    await stable();
    expect(answers).toEqual(['A: no 2']);
    expect(shown()).toBe('B');
    await press('accept');
    expect(answers).toEqual(['A: no 2', 'B: yes']);
    expect(document.activeElement).toBe(root.querySelector('#second'));
  });

  it('answers each one when a cancelled one asks again', async () => {
    const { answers, stable, shown, press, ask } = await setup();
    ask('A', { onReject: () => ask('again') });
    await stable();
    ask('B');
    await stable();
    expect(shown()).toBe('again');
    await press('accept');
    expect(answers).toEqual(['A: no 2', 'B: no 2', 'again: yes']);
  });

  it('answers twice the same object sent twice', async () => {
    const { host, answers, stable, press } = await setup();
    const confirmation: Confirmation = {
      key: kind,
      message: 'Same',
      accept: () => answers.push('yes'),
      reject: (type) => answers.push(`no ${type}`),
    };
    host.service.confirm(confirmation);
    await stable();
    host.service.confirm(confirmation);
    await stable();
    await press('accept');
    expect(answers).toEqual(['no 2', 'yes']);
  });

  it('cancels the one closed by the service, by visible or because the component goes away', async () => {
    const { root, host, answers, stable, panel, visible, ask } = await setup();
    const closings: (() => void)[] = [() => host.service.close(), () => visible.set(false), () => host.mounted.set(false)];
    for (const close of closings) {
      answers.length = 0;
      (root.querySelector('#first') as HTMLElement).focus();
      ask('A');
      await stable();
      close();
      await stable();
      expect(answers).toEqual(['A: no 2']);
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(root.querySelector('#first'));
      expect(document.documentElement.style.overflow).toBe('');
    }
  });

  it('cancels once with Escape, and leaves the key to the input method while it composes', async () => {
    const { answers, stable, panel, ask } = await setup();
    ask('A');
    await stable();
    const escape = (init: KeyboardEventInit = {}) =>
      panel()?.querySelector('button')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init }));
    escape({ isComposing: true });
    await stable();
    expect(answers).toEqual([]);
    escape();
    await stable();
    expect(answers).toEqual(['A: no 2']);
  });
});

describe('confirmations', () => {
  beforeAll(stubDialogs);

  it('have one answer when a dialog and a popup with the same key show them', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    const stable = async () => {
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
      }
    };
    await stable();
    const answers: string[] = [];
    fixture.componentInstance.service.confirm({ message: 'A', accept: () => answers.push('yes'), reject: () => answers.push('no') });
    await stable();
    const accept = Array.from(document.querySelectorAll('cyr-confirm-dialog dialog[open] button')).at(-1) as HTMLElement;
    accept.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    accept.click();
    await stable();
    expect(answers).toEqual(['yes']);
    expect(document.querySelector('.cyr-confirm-popup-panel')).toBeNull();
  });

  it('closeOnEscape false holds the popup without giving the key to a dialog around it', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    fixture.componentInstance.service.confirm({ key: 'popup', message: 'A', closeOnEscape: false });
    fixture.detectChanges();
    await fixture.whenStable();
    let reached = false;
    document.body.addEventListener('keydown', () => (reached = true), { once: true });
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.querySelector('.cyr-confirm-popup-panel button')?.dispatchEvent(event);
    fixture.detectChanges();
    expect([reached, event.defaultPrevented]).toEqual([false, true]);
    expect(document.querySelector('.cyr-confirm-popup-panel')).not.toBeNull();
  });
});
