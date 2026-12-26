import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_TEXTS_EN, CyrDiagramComponent, CyrDiagramNodeDirective, provideCyrvaneUi, type CyrDiagramEdge, type CyrDiagramNode } from '@cyrvane/ui';

@Component({
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective],
  template: `
    <cyr-diagram ariaLabel="Flow" [(nodes)]="nodes" [(edges)]="edges" [(selectedNodes)]="selected" [(viewport)]="view" [fit]="false" (nodeActivate)="opened.push($event.id)">
      <ng-template cyrDiagramNode="form" let-node>
        <p class="title">{{ node.label }}</p>
        <input class="text" value="Name" />
        <input class="box" type="checkbox" />
        <div class="rich" contenteditable="true" tabindex="0">Rich</div>
        <button class="go" type="button" (click)="clicks = clicks + 1">Go</button>
        <a class="link" href="#here">Link</a>
        <span class="slider" role="slider" tabindex="0"></span>
      </ng-template>
    </cyr-diagram>
  `,
})
class HostComponent {
  readonly nodes = signal<readonly CyrDiagramNode[]>([
    { id: 'a', x: 0, y: 0, label: 'Start' },
    { id: 'f', x: 300, y: 0, label: 'Form', type: 'form' },
  ]);
  readonly edges = signal<readonly CyrDiagramEdge[]>([{ id: 'a-f', source: 'a', target: 'f' }]);
  readonly selected = signal<readonly string[]>([]);
  readonly view = signal({ x: 0, y: 0, zoom: 1 });
  readonly opened: string[] = [];
  clicks = 0;
}

const FIELDS = ['.text', '.rich', '.slider'];
const CONTROLS = [...FIELDS, '.box', '.go', '.link'];

describe('controls inside a node of the diagram', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
    const key = (target: HTMLElement, name: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
      target.dispatchEvent(event);
      target.dispatchEvent(new KeyboardEvent('keyup', { key: name, bubbles: true, cancelable: true, ...init }));
      fixture.detectChanges();
      return event;
    };
    const mouse = (type: string, target: Element, x: number, y: number, init: MouseEventInit = {}) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init });
      target.dispatchEvent(event);
      fixture.detectChanges();
      return event;
    };
    const select = (ids: string[]) => {
      fixture.componentInstance.selected.set(ids);
      fixture.detectChanges();
    };
    return { fixture, root, find, key, mouse, select, host: fixture.componentInstance };
  }

  afterEach(() => document.body.replaceChildren());

  it('keep their keys: nothing of the diagram changes', async () => {
    const { host, find, key, select } = await setup();
    select(['f']);
    const before = JSON.stringify([host.nodes(), host.edges(), host.view()]);
    for (const selector of CONTROLS) {
      const control = find(selector);
      control.focus();
      for (const name of ['Backspace', 'Delete', ' ', 'Enter', 'Home', 'End', 'ArrowRight', 'ArrowDown', '+', '-', '0', 'c', 'F2', 'Escape', 'Tab']) {
        expect(key(control, name).defaultPrevented, `${selector} ${name}`).toBe(false);
        expect(document.activeElement, `${selector} ${name}`).toBe(control);
      }
      for (const name of ['a', 'd', 'y', 'z']) {
        expect(key(control, name, { ctrlKey: true }).defaultPrevented, `${selector} Ctrl+${name}`).toBe(false);
      }
    }
    expect(JSON.stringify([host.nodes(), host.edges(), host.view()])).toBe(before);
    expect(host.selected()).toEqual(['f']);
    expect(host.opened).toEqual([]);
  });

  it('keep the space key with the pointer over the diagram', async () => {
    const { find, key, mouse } = await setup();
    mouse('pointerenter', find('[role="group"]').parentElement!, 10, 10, { bubbles: false });
    find('.go').focus();
    expect(key(find('.go'), ' ').defaultPrevented).toBe(false);
  });

  it('leave the keys of the node as they were', async () => {
    const { host, find, key, select } = await setup();
    const node = find('[data-node-id="f"]');
    node.focus();
    expect(key(node, 'Enter').defaultPrevented).toBe(true);
    expect(host.opened).toEqual(['f']);
    select(['f']);
    expect(key(node, 'Backspace').defaultPrevented).toBe(true);
    expect(host.nodes().map((item) => item.id)).toEqual(['a']);
  });

  it('are dragged over without moving the node, which is still selected', async () => {
    const { host, find, mouse, select } = await setup();
    for (const selector of FIELDS) {
      select([]);
      mouse('pointerdown', find(selector), 320, 20);
      mouse('pointermove', find(selector), 380, 40);
      mouse('pointerup', find(selector), 380, 40);
      expect(host.nodes()[1], selector).toMatchObject({ x: 300, y: 0 });
      expect(host.selected(), selector).toEqual(['f']);
    }
    mouse('pointerdown', find('.title'), 320, 20);
    mouse('pointermove', find('.title'), 380, 40);
    mouse('pointerup', find('.title'), 380, 40);
    expect(host.nodes()[1].x).toBeGreaterThan(300);
  });

  it('are clicked by a hand that shakes a little', async () => {
    const { find, mouse } = await setup();
    const frame = find('[role="group"]').parentElement!;
    const captured: number[] = [];
    frame.hasPointerCapture = () => false;
    frame.setPointerCapture = (id) => void captured.push(id);
    mouse('pointerdown', find('.go'), 320, 20);
    mouse('pointermove', find('.go'), 321, 21);
    expect(captured.length).toBe(0);
    mouse('pointermove', find('.go'), 330, 21);
    expect(captured.length).toBe(1);
  });

  it('take the focus that the node took from them with the click', async () => {
    const { find, mouse } = await setup();
    find('[data-node-id="f"]').focus();
    mouse('click', find('.go'), 320, 20);
    expect(document.activeElement).toBe(find('.go'));
  });

  it('keep their double click and the menu of their text', async () => {
    const { host, find, mouse } = await setup();
    mouse('dblclick', find('.text'), 320, 20);
    expect(host.opened).toEqual([]);
    mouse('dblclick', find('.title'), 320, 20);
    expect(host.opened).toEqual(['f']);
    expect(mouse('contextmenu', find('.text'), 320, 20, { button: 2 }).defaultPrevented).toBe(false);
    expect(mouse('contextmenu', find('.title'), 320, 20, { button: 2 }).defaultPrevented).toBe(true);
  });
});
