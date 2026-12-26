import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CyrContextMenuComponent,
  CyrDialogComponent,
  CyrMenuComponent,
  CyrTieredMenuComponent,
  cyrListenOverlay,
  type CyrMenuItem,
} from '@cyrvane/ui';

/** jsdom has no modal dialogs nor popovers. */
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
    if (selector === ':modal') {
      return modals.has(this);
    }
    return selector === ':popover-open' ? false : matches.call(this, selector);
  } as Element['matches'];
}

async function settle(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }
}

const press = (element: Element) => {
  element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  (element as HTMLElement).click();
};

@Component({
  imports: [CyrDialogComponent, CyrMenuComponent, CyrTieredMenuComponent, CyrContextMenuComponent],
  template: `
    <button id="page" (click)="menu.toggle($event)">On the page</button>
    <cyr-dialog id="dialog" header="Dialog" [(visible)]="visible">
      <button id="menu-trigger" (click)="menu.toggle($event)">Menu</button>
      <button id="tiered-trigger" (click)="tiered.toggle($event)">Tiered</button>
      <button id="last">Last</button>
    </cyr-dialog>
    <div id="outside">
      <cyr-menu #menu popup [items]="items" />
      <cyr-tiered-menu #tiered popup [items]="items" />
      <cyr-context-menu global [items]="items">content</cyr-context-menu>
    </div>
  `,
})
class HostComponent {
  readonly visible = signal(false);
  readonly chosen: string[] = [];
  readonly items: CyrMenuItem[] = [
    { label: 'Copy', command: () => void this.chosen.push('copy') },
    { label: 'More', items: [{ label: 'Inner', command: () => void this.chosen.push('inner') }] },
  ];
  readonly menu = viewChild.required<CyrMenuComponent>('menu');
  readonly tiered = viewChild.required<CyrTieredMenuComponent>('tiered');
}

describe('a menu declared outside the dialog that opens it', () => {
  async function setup(visible = true) {
    stubDialogs();
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    fixture.componentInstance.visible.set(visible);
    await settle(fixture);
    const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
    const item = (label: string) => [...document.querySelectorAll<HTMLElement>('[role=menuitem]')].find((entry) => entry.textContent?.trim() === label)!;
    const dialog = find('#dialog dialog');
    return { fixture, host: fixture.componentInstance, find, item, dialog };
  }

  it('opens inside the dialog, where it can be pressed, and is removed when it closes', async () => {
    const { fixture, host, find, item, dialog } = await setup();
    find('#menu-trigger').click();
    await settle(fixture);
    expect(dialog.contains(item('Copy'))).toBe(true);
    press(item('Copy'));
    await settle(fixture);
    expect(host.chosen).toEqual(['copy']);
    expect(host.visible()).toBe(true);
    expect(document.querySelector('[role=menu]')).toBeNull();
    expect(document.activeElement).toBe(find('#menu-trigger'));
  });

  it('opens a second time, and stays where it is declared for a button of the page', async () => {
    const { fixture, host, find, item, dialog } = await setup();
    for (let i = 0; i < 2; i++) {
      find('#menu-trigger').click();
      await settle(fixture);
      expect(dialog.contains(item('Copy'))).toBe(true);
      find('#menu-trigger').click();
      await settle(fixture);
    }
    host.visible.set(false);
    await settle(fixture);
    find('#page').click();
    await settle(fixture);
    expect(find('#outside').contains(item('Copy'))).toBe(true);
  });

  it('with submenus, opens inside the dialog and is not closed by a press on its items', async () => {
    const { fixture, host, find, item, dialog } = await setup();
    find('#tiered-trigger').click();
    await settle(fixture);
    expect(dialog.contains(item('More'))).toBe(true);
    press(item('More'));
    await settle(fixture);
    expect(host.tiered().open()).toBe(true);
    press(item('Inner'));
    await settle(fixture);
    expect(host.chosen).toEqual(['inner']);
    expect(document.querySelector('[role=menu]')).toBeNull();
  });

  it('with submenus, Tab goes on from the button that opened it', async () => {
    const { fixture, host, find, item } = await setup();
    find('#tiered-trigger').click();
    await settle(fixture);
    item('Copy').focus();
    item('Copy').dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(find('#tiered-trigger'));
    await settle(fixture);
    expect(host.tiered().open()).toBe(false);
  });

  it('closes with the dialog, so the next press opens it', async () => {
    const { fixture, host, find, item } = await setup();
    find('#menu-trigger').click();
    await settle(fixture);
    host.visible.set(false);
    await settle(fixture);
    expect(host.menu().open()).toBe(false);
    host.visible.set(true);
    await settle(fixture);
    find('#menu-trigger').click();
    await settle(fixture);
    expect(item('Copy')).toBeDefined();
  });

  it('opened with a right click in the dialog, it opens in it too', async () => {
    const { fixture, find, item, dialog } = await setup();
    find('#last').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
    await settle(fixture);
    expect(dialog.contains(item('Copy'))).toBe(true);
  });
});

describe('a panel whose holder moves', () => {
  const frames: FrameRequestCallback[] = [];
  const nextFrame = () => frames.splice(0).forEach((frame) => frame(0));
  const animation = (endTime: number) => ({ playState: 'running', effect: { getComputedTiming: () => ({ endTime }) } });

  function setup(running: () => unknown[]) {
    frames.length = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => void (frames.length = 0));
    const holder = document.createElement('div');
    const anchor = document.createElement('button');
    holder.append(anchor);
    document.body.append(holder);
    Object.assign(holder, { getAnimations: running });
    const placed = vi.fn();
    const stop = cyrListenOverlay(document, { inside: () => [anchor], viewportChange: placed });
    return { placed, stop };
  }

  afterEach(() => vi.restoreAllMocks());

  it('is placed again on each frame, and once more when it stops', () => {
    let running: unknown[] = [];
    const { placed, stop } = setup(() => running);
    // The holder starts one frame later than the panel.
    nextFrame();
    expect(placed).not.toHaveBeenCalled();
    running = [animation(150)];
    nextFrame();
    nextFrame();
    expect(placed).toHaveBeenCalledTimes(2);
    running = [];
    nextFrame();
    expect(placed).toHaveBeenCalledTimes(3);
    for (let i = 0; i < 5; i++) {
      nextFrame();
    }
    expect(placed).toHaveBeenCalledTimes(3);
    expect(frames).toHaveLength(0);
    stop();
  });

  it('is left alone when nothing moves, or when what moves never ends', () => {
    const { placed, stop } = setup(() => [animation(Infinity)]);
    for (let i = 0; i < 5; i++) {
      nextFrame();
    }
    expect(placed).not.toHaveBeenCalled();
    expect(frames).toHaveLength(0);
    stop();
  });

  it('is not followed any more once it closes', () => {
    const { placed, stop } = setup(() => [animation(150)]);
    nextFrame();
    stop();
    nextFrame();
    expect(placed).toHaveBeenCalledTimes(1);
  });
});
