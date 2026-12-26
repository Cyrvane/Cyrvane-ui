import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CyrCommandMenuComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrDrawerComponent,
  CyrPopoverComponent,
  CyrTableComponent,
} from '@cyrvane/ui';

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

/** Lets the pending tasks (the late `close` event) and the changes they cause run. */
async function settle(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }
}

function escape(target: Element, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

@Component({
  imports: [CyrDialogComponent, CyrDrawerComponent, CyrCommandMenuComponent],
  template: `
    <button id="opener">Open</button>
    <cyr-dialog
      id="dialog"
      header="Dialog"
      draggable
      [closeOnEscape]="closeOnEscape()"
      [closeGuard]="guard()"
      [(visible)]="dialog"
      (onHide)="onHide()"
    >
      <input id="file" type="file" />
      <button id="inside">Inside</button>
      <cyr-drawer id="drawer" header="Drawer" [closeOnEscape]="drawerEscape()" [(visible)]="drawer" (closed)="closed.push('drawer')">
        <input id="drawer-file" type="file" />
        <button id="in-drawer">In the drawer</button>
      </cyr-drawer>
      <cyr-command-menu id="commands" [items]="[{ label: 'Go' }]" [(visible)]="commands" />
    </cyr-dialog>
    @if (removable()) {
      <cyr-dialog id="removable" header="Removable" [(visible)]="removable"><button id="in-removable">In it</button></cyr-dialog>
    }
    @if (removableDrawer()) {
      <cyr-drawer id="removable-drawer" header="Removable" [(visible)]="removableDrawer"><button id="in-removable-drawer">In it</button></cyr-drawer>
    }
  `,
})
class HostComponent {
  readonly closeOnEscape = signal(true);
  readonly drawerEscape = signal(true);
  readonly guard = signal<(() => boolean) | undefined>(undefined);
  readonly dialog = signal(false);
  readonly drawer = signal(false);
  readonly commands = signal(false);
  readonly removable = signal(false);
  readonly removableDrawer = signal(false);
  readonly closed: string[] = [];
  onHide = (): void => void this.closed.push('dialog');
}

@Component({
  imports: [CyrDatepickerComponent, CyrDialogComponent, CyrDrawerComponent, CyrPopoverComponent, CyrTableComponent],
  template: `
    <cyr-dialog id="form" header="Form" [(visible)]="dialog">
      <cyr-datepicker id="date" label="Date" />
      <cyr-table editMode="cell" [rows]="rows" [columns]="columns" />
      <input id="used" (keydown.escape)="$event.preventDefault()" />
    </cyr-dialog>
    <cyr-drawer id="side" header="Side" [(visible)]="drawer"><input id="used-in-drawer" (keydown.escape)="$event.preventDefault()" /></cyr-drawer>
    <button id="anchor">Anchor</button>
    <cyr-popover #popover appendTo="body">
      <ng-template #content><input id="used-in-popover" (keydown.escape)="$event.preventDefault()" /></ng-template>
    </cyr-popover>
  `,
})
class ContentHostComponent {
  readonly dialog = signal(false);
  readonly drawer = signal(false);
  readonly rows = [{ id: 1, name: 'Ana' }];
  readonly columns = [{ key: 'name', header: 'Name', editor: 'text' as const }];
  readonly popover = viewChild.required<CyrPopoverComponent>('popover');
}

describe('Escape used by the content', () => {
  async function setup() {
    stubDialogs();
    const fixture = TestBed.createComponent(ContentHostComponent);
    document.body.append(fixture.nativeElement);
    await settle(fixture);
    const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
    return { fixture, host: fixture.componentInstance, find };
  }

  it('closes the calendar of a date field, and only then its dialog', async () => {
    const { fixture, host, find } = await setup();
    host.dialog.set(true);
    await settle(fixture);
    const input = find<HTMLInputElement>('#date input, input#date');
    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await settle(fixture);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    escape(input);
    await settle(fixture);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(host.dialog()).toBe(true);
    escape(input);
    await settle(fixture);
    expect(host.dialog()).toBe(false);
  });

  it('cancels the edit of a cell without closing the dialog', async () => {
    const { fixture, host, find } = await setup();
    host.dialog.set(true);
    await settle(fixture);
    const cell = Array.from(document.querySelectorAll<HTMLElement>('tbody td, tbody td *')).find((element) => element.textContent?.trim() === 'Ana')!;
    cell.click();
    cell.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle(fixture);
    const editor = find<HTMLInputElement>('tbody input');
    escape(editor);
    await settle(fixture);
    expect(find('tbody input')).toBeNull();
    expect(host.dialog()).toBe(true);
  });

  it('leaves dialogs, drawers and popovers open when the page already used the key', async () => {
    const { fixture, host, find } = await setup();
    host.dialog.set(true);
    await settle(fixture);
    escape(find('#used'));
    await settle(fixture);
    expect(host.dialog()).toBe(true);
    host.dialog.set(false);
    host.drawer.set(true);
    await settle(fixture);
    escape(find('#used-in-drawer'));
    await settle(fixture);
    expect(host.drawer()).toBe(true);
    host.drawer.set(false);
    host.popover().show(undefined, find('#anchor'));
    await settle(fixture);
    escape(find('#used-in-popover'));
    await settle(fixture);
    expect(host.popover().isOpen()).toBe(true);
  });
});

describe('modal dialogs', () => {
  beforeAll(stubDialogs);

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    const host = fixture.componentInstance;
    const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector) as T;
    const dialogOf = (id: string) => find<HTMLDialogElement>(`#${id} > dialog`);
    await settle(fixture);
    find('#opener').focus();
    return { fixture, root, host, find, dialogOf, stable: () => settle(fixture) };
  }

  it('stay open when the picker of a file field inside them is cancelled', async () => {
    const { host, find, dialogOf, stable } = await setup();
    host.dialog.set(true);
    host.drawer.set(true);
    await stable();
    find('#file').dispatchEvent(new Event('cancel', { bubbles: true }));
    find('#drawer-file').dispatchEvent(new Event('cancel', { bubbles: true }));
    await stable();
    expect(host.dialog()).toBe(true);
    expect(host.drawer()).toBe(true);
    // Their own cancel still closes them.
    dialogOf('drawer').dispatchEvent(new Event('cancel', { cancelable: true }));
    dialogOf('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    await stable();
    expect(host.dialog()).toBe(false);
    expect(host.drawer()).toBe(false);
  });

  it('keep Escape from the browser while closeOnEscape is false, with the focus lost to the page', async () => {
    const { host, dialogOf, stable } = await setup();
    host.closeOnEscape.set(false);
    host.dialog.set(true);
    await stable();
    expect(dialogOf('dialog').getAttribute('closedby')).toBe('none');
    for (let i = 0; i < 3; i++) {
      expect(escape(document.body).defaultPrevented).toBe(true);
    }
    await stable();
    expect(host.dialog()).toBe(true);
    host.closeOnEscape.set(true);
    await stable();
    expect(dialogOf('dialog').hasAttribute('closedby')).toBe(false);
    escape(document.body);
    await stable();
    expect(host.dialog()).toBe(false);
    // Closed, the keys of the page are its own again.
    expect(escape(document.body).defaultPrevented).toBe(false);
  });

  it('ask closeGuard on every Escape, wherever the focus is', async () => {
    const { host, find, stable } = await setup();
    let asked = 0;
    let allow = false;
    host.guard.set(() => {
      asked++;
      return allow;
    });
    host.dialog.set(true);
    await stable();
    for (const target of [find('#inside'), document.body, document.body]) {
      expect(escape(target).defaultPrevented).toBe(true);
      await stable();
    }
    expect(asked).toBe(3);
    expect(host.dialog()).toBe(true);
    allow = true;
    escape(document.body);
    await stable();
    expect(host.dialog()).toBe(false);
  });

  it('open again when the browser closes them against closeGuard or closeOnEscape', async () => {
    const { host, find, dialogOf, stable } = await setup();
    let asked = 0;
    host.guard.set(() => {
      asked++;
      return false;
    });
    host.dialog.set(true);
    await stable();
    const force = (dialog: HTMLDialogElement) => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: false }));
      dialog.close();
    };
    find('#inside').focus();
    force(dialogOf('dialog'));
    await stable();
    expect(host.dialog()).toBe(true);
    expect(dialogOf('dialog').open).toBe(true);
    expect(document.activeElement).toBe(find('#inside'));
    expect(asked).toBe(1);

    host.drawerEscape.set(false);
    host.drawer.set(true);
    await stable();
    force(dialogOf('drawer'));
    await stable();
    expect(host.drawer()).toBe(true);
    expect(dialogOf('drawer').open).toBe(true);
  });

  it('close when their own form or the application closes the element', async () => {
    const { host, dialogOf, stable } = await setup();
    host.closeOnEscape.set(false);
    host.dialog.set(true);
    await stable();
    dialogOf('dialog').close();
    await stable();
    expect(host.dialog()).toBe(false);
    expect(host.closed).toEqual(['dialog']);
  });

  it('give Escape only to the one on top', async () => {
    const { host, find, stable } = await setup();
    host.dialog.set(true);
    await stable();
    host.drawer.set(true);
    await stable();
    const event = escape(find('#in-drawer'));
    expect(event.defaultPrevented).toBe(true);
    await stable();
    expect([host.dialog(), host.drawer()]).toEqual([true, false]);

    host.drawer.set(true);
    await stable();
    escape(document.body);
    await stable();
    expect([host.dialog(), host.drawer()]).toEqual([true, false]);

    host.commands.set(true);
    await stable();
    escape(find('#commands input'));
    await stable();
    expect([host.dialog(), host.commands()]).toEqual([true, false]);
  });

  it('leave Escape to a dialog of the application that opened over them, and take it when it is under', async () => {
    const { root, host, stable } = await setup();
    const native = root.appendChild(document.createElement('dialog'));
    host.dialog.set(true);
    await stable();
    native.showModal();
    expect(escape(document.body).defaultPrevented).toBe(false);
    await stable();
    expect(host.dialog()).toBe(true);
    host.drawer.set(true);
    await stable();
    expect(escape(document.body).defaultPrevented).toBe(true);
    await stable();
    expect([host.dialog(), host.drawer()]).toEqual([true, false]);
  });

  it('leave Escape to the input method while it composes', async () => {
    const { host, find, stable } = await setup();
    host.dialog.set(true);
    host.drawer.set(true);
    await stable();
    escape(find('#in-drawer'), { isComposing: true });
    escape(find('#inside'), { isComposing: true });
    escape(document.body, { isComposing: true });
    await stable();
    expect([host.dialog(), host.drawer()]).toEqual([true, true]);
  });

  it('stay open when they open again before the browser tells they closed', async () => {
    const { host, find, dialogOf, stable } = await setup();
    let record = 1;
    host.onHide = () => {
      if (record < 3) {
        record++;
        host.dialog.set(true);
      }
    };
    host.dialog.set(true);
    await stable();
    escape(find('#inside'));
    await stable();
    expect(record).toBe(2);
    expect(host.dialog()).toBe(true);
    expect(dialogOf('dialog').open).toBe(true);
  });

  it('a drawer closed and opened in the same task stays open and gives the scroll back once', async () => {
    const { fixture, host, dialogOf, stable } = await setup();
    host.drawer.set(true);
    await stable();
    expect(document.documentElement.style.overflow).toBe('hidden');
    host.drawer.set(false);
    fixture.detectChanges();
    host.drawer.set(true);
    fixture.detectChanges();
    await stable();
    expect(host.drawer()).toBe(true);
    expect(dialogOf('drawer').open).toBe(true);
    host.drawer.set(false);
    await stable();
    expect(document.documentElement.style.overflow).toBe('');
    expect(host.closed).toEqual(['drawer', 'drawer']);
  });

  it('a command menu opened again before the browser tells it closed stays open', async () => {
    const { fixture, host, dialogOf, stable } = await setup();
    host.commands.set(true);
    await stable();
    host.commands.set(false);
    fixture.detectChanges();
    host.commands.set(true);
    await stable();
    expect(host.commands()).toBe(true);
    expect(dialogOf('commands').open).toBe(true);
  });

  it('give the focus and the scroll back when they are removed while open', async () => {
    const { host, find, stable } = await setup();
    for (const [visible, inside] of [
      [host.removable, '#in-removable'],
      [host.removableDrawer, '#in-removable-drawer'],
    ] as const) {
      visible.set(true);
      await stable();
      find(inside).focus();
      escape(find(inside));
      await stable();
      expect(find(inside)).toBeNull();
      expect(document.activeElement).toBe(find('#opener'));
      expect(document.documentElement.style.overflow).toBe('');
    }
  });

  it('move with their offsets, which do not hold the floating panels inside them', async () => {
    const { host, dialogOf, stable } = await setup();
    HTMLElement.prototype.setPointerCapture = () => undefined;
    host.dialog.set(true);
    await stable();
    const dialog = dialogOf('dialog');
    const header = dialog.querySelector('.cursor-move') as HTMLElement;
    dialog.getBoundingClientRect = () => new DOMRect(100, 100, 200, 200);
    header.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: 110, clientY: 110 }));
    header.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: 150, clientY: 130 }));
    await stable();
    expect(dialog.style.getPropertyValue('--ui-dialog-x')).toBe('40px');
    expect(dialog.style.getPropertyValue('--ui-dialog-y')).toBe('20px');
    expect(dialog.style.transform).toBe('');
    expect(dialog.style.translate ?? '').toBe('');
  });
});
