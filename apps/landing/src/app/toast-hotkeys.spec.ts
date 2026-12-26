import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrCommandMenuComponent, CyrDialogComponent, CyrHotkeys, CyrToastComponent, CyrToastService, cyrMatchesHotkey, cyrParseHotkey } from '@cyrvane/ui';

/** jsdom has no modal dialogs. As in a browser, the `close` event comes in a later task. */
function stubDialogs(): void {
  const modals = new WeakSet<Element>();
  const proto = HTMLDialogElement.prototype;
  const matches = Element.prototype.matches;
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
  imports: [CyrDialogComponent, CyrToastComponent],
  template: `
    <button id="before">Before</button>
    <cyr-dialog id="outer" header="Outer" [(visible)]="outer">
      <button id="in-outer">In it</button>
      <cyr-dialog id="inner" header="Inner" [(visible)]="inner"><button>In it</button></cyr-dialog>
    </cyr-dialog>
    @if (removable()) {
      <cyr-dialog id="removable" header="Removable" [visible]="true"><button>In it</button></cyr-dialog>
    }
    <cyr-toast [life]="1000" />
  `,
})
class HostComponent {
  readonly outer = signal(false);
  readonly inner = signal(false);
  readonly removable = signal(false);
}

describe('cyr-toast', () => {
  beforeAll(stubDialogs);
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    const stable = async (ms = 0) => {
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(i === 0 ? ms : 0);
      }
      fixture.detectChanges();
    };
    const service = TestBed.inject(CyrToastService);
    service.clear();
    await stable();
    const region = () => document.querySelector('[data-cyr-toasts]') as HTMLElement;
    const titles = () => Array.from(region().querySelectorAll('p')).map((title) => title.textContent);
    const button = (nth = 0) => region().querySelectorAll('button')[nth] as HTMLButtonElement;
    const find = (selector: string) => root.querySelector(selector) as HTMLElement;
    return { host: fixture.componentInstance, root, service, stable, region, titles, button, find };
  }

  it('shows its toasts inside the modal dialog on top, where their action can be used, and back', async () => {
    const { host, service, stable, region, button, find } = await setup();
    let retried = 0;
    const id = service.show({ title: 'Failed', sticky: true, action: { label: 'Retry', run: () => retried++ } });
    await stable();
    const page = find('cyr-toast');
    const toast = region().firstElementChild;
    expect(region().parentElement).toBe(page);

    host.outer.set(true);
    await stable();
    expect(region().parentElement).toBe(find('#outer > dialog'));
    expect(region().getAttribute('popover')).toBe('manual');
    expect(region().firstElementChild).toBe(toast);
    expect(find('#outer > dialog').lastElementChild).toBe(region());

    host.inner.set(true);
    await stable();
    expect(region().parentElement).toBe(find('#inner > dialog'));
    host.inner.set(false);
    await stable();
    expect(region().parentElement).toBe(find('#outer > dialog'));

    button().click();
    await stable(500);
    expect(retried).toBe(1);
    expect(service.toasts().some((item) => item.id === id)).toBe(false);
    expect(host.outer()).toBe(true);

    service.show({ title: 'Another', sticky: true });
    host.outer.set(false);
    await stable();
    expect(region().parentElement).toBe(page);
    expect(region().hasAttribute('popover')).toBe(false);
  });

  it('keeps its toasts when the dialog that holds them is removed', async () => {
    const { host, service, stable, region, titles, find } = await setup();
    host.removable.set(true);
    await stable();
    service.show({ title: 'Saved', sticky: true });
    await stable();
    expect(region().parentElement).toBe(find('#removable > dialog'));
    host.removable.set(false);
    await stable();
    expect(region().parentElement).toBe(find('cyr-toast'));
    expect(titles()).toEqual(['Saved']);
  });

  it('closes the other toasts after one with the focus is closed, and gives the focus back', async () => {
    const { service, stable, titles, button, find } = await setup();
    find('#before').focus();
    service.show({ title: 'One', sticky: true });
    service.show({ title: 'Two' });
    await stable();
    button().focus();
    await stable(3000);
    expect(titles()).toEqual(['One', 'Two']);
    button().click();
    await stable(500);
    expect(titles()).toEqual(['Two']);
    expect(document.activeElement).toBe(find('#before'));
    await stable(1500);
    expect(titles()).toEqual([]);
    service.show({ title: 'Later' });
    await stable(1500);
    await stable(500);
    expect(titles()).toEqual([]);
  });

  it('keeps a toast while the pointer or the focus is on it, however many times they come and go', async () => {
    const { service, stable, region, titles, button } = await setup();
    service.show({ title: 'One' });
    await stable();
    const toast = region().firstElementChild as HTMLElement;
    const enter = () => toast.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    const leave = () => region().dispatchEvent(new MouseEvent('mouseleave'));
    enter();
    button().focus();
    leave();
    await stable(3000);
    expect(titles()).toEqual(['One']);
    button().blur();
    enter();
    await stable(3000);
    expect(titles()).toEqual(['One']);
    leave();
    await stable(1500);
    await stable(500);
    expect(titles()).toEqual([]);
  });
});

describe('keyboard shortcuts', () => {
  const press = (key: string | undefined, code: string, init: KeyboardEventInit = {}): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init });
    Object.defineProperty(event, 'key', { value: key });
    return event;
  };
  const matches = (hotkey: string, event: KeyboardEvent) => cyrMatchesHotkey(event, cyrParseHotkey(hotkey));

  it('use the physical key when the layout types another alphabet', () => {
    expect(matches('ctrl+k', press('л', 'KeyK', { ctrlKey: true }))).toBe(true);
    expect(matches('ctrl+k', press('ن', 'KeyK', { ctrlKey: true }))).toBe(true);
    expect(matches('ctrl+shift+k', press('Л', 'KeyK', { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(matches('ctrl+j', press('л', 'KeyK', { ctrlKey: true }))).toBe(false);
  });

  it('use the typed letter when the layout has it, wherever its key is', () => {
    // On a French keyboard the key of the A types a Q.
    expect(matches('ctrl+shift+a', press('Q', 'KeyA', { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(matches('ctrl+shift+q', press('Q', 'KeyA', { ctrlKey: true, shiftKey: true }))).toBe(true);
    // And the key of the M, a comma.
    expect(matches('ctrl+m', press(',', 'KeyM', { ctrlKey: true }))).toBe(false);
    expect(matches('ctrl+1', press('&', 'Digit1', { ctrlKey: true }))).toBe(true);
    expect(matches('alt+k', press('˚', 'KeyK', { altKey: true }))).toBe(true);
  });

  it('prefer the shortcut of the character typed to the one of its physical key', () => {
    const hotkeys = TestBed.inject(CyrHotkeys);
    const ran: string[] = [];
    const remove = [hotkeys.register('ctrl+-', () => ran.push('minus')), hotkeys.register('ctrl+6', () => ran.push('six'))];
    document.body.dispatchEvent(press('-', 'Digit6', { ctrlKey: true }));
    document.body.dispatchEvent(press('6', 'Digit6', { ctrlKey: true }));
    remove.forEach((stop) => stop());
    expect(ran).toEqual(['minus', 'six']);
  });

  it('ignore the key events without a key, and open the command menu in any layout', async () => {
    expect(matches('ctrl+k', press(undefined, ''))).toBe(false);
    stubDialogs();
    const fixture = TestBed.createComponent(CyrCommandMenuComponent);
    fixture.componentRef.setInput('items', [{ label: 'Go' }]);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    expect(() => document.body.dispatchEvent(press(undefined, '', { ctrlKey: true }))).not.toThrow();
    expect(fixture.componentInstance.visible()).toBe(false);
    document.body.dispatchEvent(press('л', 'KeyK', { ctrlKey: true }));
    expect(fixture.componentInstance.visible()).toBe(true);
  });
});
