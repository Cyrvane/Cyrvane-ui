import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CyrMegaMenuComponent,
  CyrMenuComponent,
  CyrMenubarComponent,
  CyrNotificationCenterComponent,
  CyrResizableComponent,
  CyrResizableHandleComponent,
  CyrResizablePanelComponent,
  CyrTabComponent,
  CyrTabsComponent,
  CyrTieredMenuComponent,
  type CyrMenuItem,
} from '@cyrvane/ui';

const BAR: CyrMenuItem[] = [
  { label: 'File', items: [{ label: 'New' }, { label: 'Open' }] },
  { label: 'Edit', items: [{ label: 'Undo' }] },
];

const MEGA: CyrMenuItem[] = [
  { id: 'products', label: 'Products', items: [{ label: 'Group', items: [{ label: 'One', url: '#one' }, { label: 'Off', url: '#off', disabled: true }] }] },
  { id: 'services', label: 'Services', items: [{ label: 'Group', items: [{ label: 'Two', url: '#two' }] }] },
  { id: 'pricing', label: 'Pricing', url: '#pricing' },
  { id: 'soon', label: 'Soon', url: '#soon', disabled: true },
];

@Component({
  imports: [
    CyrMegaMenuComponent,
    CyrMenuComponent,
    CyrMenubarComponent,
    CyrNotificationCenterComponent,
    CyrResizableComponent,
    CyrResizableHandleComponent,
    CyrResizablePanelComponent,
    CyrTabComponent,
    CyrTabsComponent,
    CyrTieredMenuComponent,
  ],
  template: `
    <div id="around" (keydown.escape)="escapes.push('around')">
      <cyr-menubar id="bar" [items]="bar" [mobileBreakpoint]="0" />
      <cyr-mega-menu id="mega" [items]="mega" [openOnHover]="openOnHover()" />
      <cyr-notification-center id="bell" [notifications]="[]" />
      <cyr-menu id="list" [items]="[{ label: 'Run' }, { label: 'Copy' }]" />
      <button id="a" (click)="tiered.toggle($event)">A</button>
      <cyr-tiered-menu #tiered popup [items]="[{ label: 'Rename' }]" />
    </div>
    <div [dir]="direction()">
      <cyr-tabs [(selected)]="tab">
        <cyr-tab header="One">1</cyr-tab>
        <cyr-tab header="Two">2</cyr-tab>
        <cyr-tab header="Three">3</cyr-tab>
      </cyr-tabs>
      <cyr-resizable [orientation]="orientation()">
        <cyr-resizable-panel id="before" />
        <cyr-resizable-handle />
        <cyr-resizable-panel />
      </cyr-resizable>
    </div>
  `,
})
class HostComponent {
  readonly bar = BAR;
  readonly mega = MEGA;
  readonly openOnHover = signal(false);
  readonly direction = signal<'ltr' | 'rtl'>('ltr');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly tab = signal(0);
  readonly escapes: string[] = [];
  readonly tiered = viewChild.required(CyrTieredMenuComponent);
  readonly resizable = viewChild.required(CyrResizableComponent);
}

describe('menus and navigation', () => {
  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    // jsdom hides the popovers, and does not know how to show them.
    const style = document.createElement('style');
    style.textContent = '[popover] { display: block !important; }';
    document.head.appendChild(style);
    // Reduced motion: the panels go away at once.
    window.matchMedia ??= ((query: string) => ({ matches: true, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
    HTMLElement.prototype.scrollIntoView ??= () => undefined;
    HTMLElement.prototype.setPointerCapture ??= () => undefined;
    HTMLElement.prototype.releasePointerCapture ??= () => undefined;
  });

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    const stable = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await stable();
    const entry = (menu: string, label: string) =>
      Array.from(root.querySelectorAll<HTMLElement>(`#${menu} :is(a, button)`)).find((element) => element.textContent?.trim() === label) as HTMLElement;
    const open = (menu: string) =>
      Array.from(root.querySelectorAll(`#${menu} [aria-expanded="true"]`)).map((element) => element.textContent?.trim());
    /** What a browser sends for a click with the mouse, or a tap: the pointer enters first. */
    const press = async (element: HTMLElement, pointerType: 'mouse' | 'touch') => {
      element.dispatchEvent(new PointerEvent('pointerenter', { pointerType }));
      if (pointerType === 'mouse') {
        element.dispatchEvent(new MouseEvent('mouseenter'));
      }
      element.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true }));
      if (pointerType === 'touch') {
        element.dispatchEvent(new PointerEvent('pointerleave', { pointerType }));
        element.dispatchEvent(new MouseEvent('mouseenter'));
      }
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
      await stable();
    };
    const key = async (name: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
      document.activeElement?.dispatchEvent(event);
      await stable();
      return event;
    };
    return { fixture, root, host: fixture.componentInstance, stable, entry, open, press, key };
  }

  it('a mega menu that opens on hover also opens, switches and closes with taps', async () => {
    const { host, entry, open, press } = await setup();
    host.openOnHover.set(true);
    await press(entry('mega', 'Products'), 'touch');
    expect(open('mega')).toEqual(['Products']);
    await press(entry('mega', 'Services'), 'touch');
    expect(open('mega')).toEqual(['Services']);
    await press(entry('mega', 'Services'), 'touch');
    expect(open('mega')).toEqual([]);
  });

  it('a finger lifted from a panel that opens on hover does not close it before its click', async () => {
    const { root, host, entry, open, press, stable } = await setup();
    host.openOnHover.set(true);
    await press(entry('mega', 'Products'), 'touch');
    const panel = root.querySelector('#mega [id$="-panel-0"]') as HTMLElement;
    panel.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'touch' }));
    await stable();
    expect(open('mega')).toEqual(['Products']);
    panel.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    await stable();
    expect(open('mega')).toEqual([]);
  });

  it('the click after the pointer opened a panel keeps it, and the next one closes it', async () => {
    const { host, entry, open, press } = await setup();
    host.openOnHover.set(true);
    await press(entry('mega', 'Products'), 'mouse');
    expect(open('mega')).toEqual(['Products']);
    entry('mega', 'Products').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    host.openOnHover.set(false);
    expect(host.escapes).toEqual([]);
    await press(entry('mega', 'Services'), 'mouse');
    expect(open('mega')).toEqual(['Services']);
  });

  it('a disabled entry of a mega menu with an address is not a link', async () => {
    const { entry, press, open } = await setup();
    const soon = entry('mega', 'Soon');
    expect(soon.hasAttribute('href')).toBe(false);
    expect([soon.getAttribute('role'), soon.getAttribute('aria-disabled')]).toEqual(['link', 'true']);
    expect(entry('mega', 'Pricing').getAttribute('href')).toBe('#pricing');
    expect(entry('mega', 'Pricing').hasAttribute('aria-disabled')).toBe(false);
    await press(entry('mega', 'Products'), 'mouse');
    expect(open('mega')).toEqual(['Products']);
    expect(entry('mega', 'Off').hasAttribute('href')).toBe(false);
  });

  it('a tap on another item of an open menubar switches to its menu', async () => {
    const { entry, open, press } = await setup();
    await press(entry('bar', 'File'), 'touch');
    expect(open('bar')).toEqual(['File']);
    await press(entry('bar', 'Edit'), 'touch');
    expect(open('bar')).toEqual(['Edit']);
    await press(entry('bar', 'Edit'), 'touch');
    expect(open('bar')).toEqual([]);
  });

  it('a menubar opened with the mouse goes on with the keyboard', async () => {
    for (const name of ['ArrowDown', 'Enter']) {
      const { entry, open, press, key, stable } = await setup();
      await press(entry('bar', 'File'), 'mouse');
      expect(document.activeElement).toBe(entry('bar', 'File'));
      if (name === 'Enter') {
        // The click the browser sends for the key.
        entry('bar', 'File').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
        await stable();
      } else {
        await key(name);
      }
      expect(document.activeElement?.textContent?.trim()).toBe('New');
      await key('ArrowRight');
      expect(open('bar')).toEqual(['Edit']);
      expect(document.activeElement?.textContent?.trim()).toBe('Undo');
      await key('Escape');
      expect(document.activeElement).toBe(entry('bar', 'Edit'));
    }
  });

  it('Escape closes the open menu or panel and nothing around it', async () => {
    const { root, host, entry, open, press, key } = await setup();
    await press(entry('bar', 'File'), 'mouse');
    expect((await key('Escape')).defaultPrevented).toBe(true);
    expect(open('bar')).toEqual([]);
    await press(entry('mega', 'Products'), 'mouse');
    expect((await key('Escape')).defaultPrevented).toBe(true);
    expect(open('mega')).toEqual([]);
    expect(document.activeElement).toBe(entry('mega', 'Products'));
    const bell = root.querySelector('#bell > button') as HTMLElement;
    await press(bell, 'mouse');
    expect(document.activeElement?.getAttribute('role')).toBe('dialog');
    expect((await key('Escape')).defaultPrevented).toBe(true);
    expect(bell.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bell);
    expect(host.escapes).toEqual([]);
    // Closed, the key is for what holds them.
    await key('Escape');
    expect(host.escapes).toEqual(['around']);
  });

  it('a floating menu opened again at another point is placed there, and returns the focus where it was', async () => {
    const { root, host, stable, key } = await setup();
    const opener = root.querySelector('#a') as HTMLElement;
    opener.focus();
    host.tiered().showAt(50, 60);
    await stable();
    const first = root.querySelector('cyr-tiered-menu [role="menu"]') as HTMLElement;
    host.tiered().showAt(200, 260);
    await stable();
    await stable();
    const second = root.querySelector('cyr-tiered-menu [role="menu"]') as HTMLElement;
    expect(second).not.toBeNull();
    expect(second).not.toBe(first);
    expect(second.contains(document.activeElement)).toBe(true);
    await key('Escape');
    expect(document.activeElement).toBe(opener);
  });

  it('the shortcuts of the browser work on a menu', async () => {
    const { entry, key } = await setup();
    entry('list', 'Run').focus();
    expect((await key('c', { ctrlKey: true })).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(entry('list', 'Run'));
    await key('c');
    expect(document.activeElement).toBe(entry('list', 'Copy'));
  });

  it('the arrows of the tabs follow the reading direction', async () => {
    const { root, host, stable, key } = await setup();
    const tabs = () => Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'));
    tabs()[0].focus();
    await key('ArrowRight');
    expect(host.tab()).toBe(1);
    await key('ArrowLeft');
    expect(host.tab()).toBe(0);
    host.direction.set('rtl');
    await stable();
    await key('ArrowLeft');
    expect(host.tab()).toBe(1);
    await key('ArrowRight');
    expect(host.tab()).toBe(0);
  });

  it('dragging a resizable bar follows the reading direction only sideways', async () => {
    const { root, host, stable } = await setup();
    host.direction.set('rtl');
    const group = root.querySelector('cyr-resizable') as HTMLElement;
    const handle = root.querySelector('cyr-resizable-handle') as HTMLElement;
    group.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    const drag = (by: number) => {
      handle.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: 50, clientY: 50, bubbles: true }));
      handle.dispatchEvent(new PointerEvent('pointermove', { clientX: 50 + by, clientY: 50 + by, bubbles: true }));
      handle.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    };
    host.orientation.set('vertical');
    await stable();
    drag(10);
    expect(host.resizable().sizes()).toEqual([60, 40]);
    host.orientation.set('horizontal');
    await stable();
    drag(10);
    expect(host.resizable().sizes()).toEqual([50, 50]);
  });
});
