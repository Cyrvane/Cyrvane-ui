import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  CYR_TEXTS_EN,
  CyrDiagramComponent,
  CyrDiagramNodeDirective,
  provideCyrvaneUi,
  cyrDiagramLayout,
  cyrDiagramReach,
  type CyrDiagramEdge,
  type CyrDiagramNode,
} from '@cyrvane/ui';

@Component({
  imports: [CyrDiagramComponent, CyrDiagramNodeDirective],
  template: `
    <cyr-diagram
      id="editable"
      ariaLabel="Flow"
      [(nodes)]="nodes"
      [(edges)]="edges"
      [(selectedNodes)]="selected"
      (connect)="made.set($event)"
      (nodeActivate)="opened.set($event.id)"
    >
      <ng-template cyrDiagramNode="card" let-node>
        <span class="card">{{ node.label }}</span>
      </ng-template>
    </cyr-diagram>
    <cyr-diagram id="readonly" [editable]="false" [nodes]="nodes()" [edges]="edges()" [lanes]="lanes" />
  `,
})
class HostComponent {
  readonly nodes = signal<readonly CyrDiagramNode[]>([
    { id: 'a', x: 0, y: 0, label: 'Start', type: 'card' },
    { id: 'b', x: 300, y: 0, label: 'Review', description: 'Check it.' },
    { id: 'c', x: 300, y: 200, label: 'Done' },
  ]);
  readonly edges = signal<readonly CyrDiagramEdge[]>([{ id: 'a-b', source: 'a', target: 'b', label: 'Send' }]);
  readonly selected = signal<readonly string[]>([]);
  readonly made = signal<CyrDiagramEdge | null>(null);
  readonly opened = signal('');
  readonly lanes = [
    { id: 'top', label: 'Team', y: -40, height: 160 },
    { id: 'bottom', label: 'Bots', y: 120, height: 160 },
  ];
}

describe('diagram', () => {
  async function setup() {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const host = fixture.componentInstance;
    const node = (id: string, diagram = 'editable') => root.querySelector<HTMLElement>(`#${diagram} [data-node-id="${id}"]`)!;
    /** The text of the element that describes a node: its lane and its connections. */
    const description = (element: HTMLElement) => document.getElementById(element.getAttribute('aria-describedby')!)!.textContent!.trim();
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const target = document.activeElement as HTMLElement;
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
      target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true, ...init }));
      fixture.detectChanges();
    };
    const live = () => root.querySelector('#editable [aria-live]')!.textContent!.trim();
    return { fixture, root, host, node, description, press, live };
  }

  it('draws the nodes with their templates and names them with their connections', async () => {
    const { root, node, description } = await setup();
    expect(node('a').querySelector('.card')?.textContent).toBe('Start');
    expect(node('b').textContent).toContain('Check it.');
    expect(node('a').hasAttribute('aria-label')).toBe(false);
    expect(description(node('a'))).toBe('To Review.');
    expect(description(node('b'))).toBe('From Start.');
    expect(root.querySelector('#editable [data-edge-id="a-b"][role="button"]')?.getAttribute('aria-label')).toBe('Send: Start to Review');
    const rows = [...root.querySelectorAll('#editable tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent!.trim()));
    expect(rows).toEqual([['Start', 'Review', 'Send']]);
    expect([...root.querySelectorAll('#editable [tabindex="0"]')].map((item) => item.getAttribute('data-key'))).toEqual(['n:a']);
  });

  it('moves through the items with the arrows and moves a node with Shift, with undo', async () => {
    const { host, node, press, live } = await setup();
    node('a').focus();
    press('ArrowRight');
    expect(document.activeElement?.getAttribute('data-key')).toBe('e:a-b');
    press('ArrowRight');
    expect(document.activeElement).toBe(node('b'));
    expect(host.selected()).toEqual(['b']);
    press('ArrowDown', { shiftKey: true });
    expect(host.nodes()[1].y).toBe(20);
    expect(live()).toBe('Review moved to 300, 20');
    press('z', { ctrlKey: true });
    expect(host.nodes()[1].y).toBe(0);
    press('y', { ctrlKey: true });
    expect(host.nodes()[1].y).toBe(20);
  });

  it('connects two nodes with C and Enter, and refuses a repeated connection', async () => {
    const { host, node, press, live } = await setup();
    node('b').focus();
    press('c');
    expect(live()).toContain('Connecting Review');
    press('ArrowDown');
    expect(document.activeElement).toBe(node('c'));
    press('Enter');
    expect(host.made()).toEqual({ id: 'b-c', source: 'b', target: 'c' });
    expect(host.edges().length).toBe(2);
    expect(live()).toBe('Review connected to Done');
    node('a').focus();
    press('c');
    press('ArrowRight');
    press('ArrowRight');
    press('Enter');
    expect(host.edges().length).toBe(2);
    expect(live()).toBe('Start cannot be connected to Review');
  });

  it('deletes a node with its connections, duplicates and undoes', async () => {
    const { fixture, host, node, press } = await setup();
    node('a').focus();
    press(' ');
    expect(host.selected()).toEqual(['a']);
    press('d', { ctrlKey: true });
    expect(host.nodes().map((item) => item.id)).toEqual(['a', 'b', 'c', 'a-copy']);
    expect(host.nodes()[3]).toEqual(expect.objectContaining({ x: 40, y: 40 }));
    expect(host.selected()).toEqual(['a-copy']);
    host.selected.set(['a']);
    fixture.detectChanges();
    press('Delete');
    expect(host.nodes().map((item) => item.id)).toEqual(['b', 'c', 'a-copy']);
    expect(host.edges()).toEqual([]);
    press('z', { ctrlKey: true });
    expect(host.nodes().map((item) => item.id)).toEqual(['a', 'b', 'c', 'a-copy']);
    expect(host.edges().length).toBe(1);
  });

  it('emits nodeActivate with Enter and leaves a read-only diagram unchanged', async () => {
    const { root, host, node, press } = await setup();
    node('c').focus();
    press('Enter');
    expect(host.opened()).toBe('c');
    const buttons = [...root.querySelectorAll('#readonly [role="toolbar"] button')].map((button) => button.getAttribute('aria-label'));
    expect(buttons).toEqual(['Select', 'Move the view', 'Zoom out', 'Zoom: 100%. Back to 100 %', 'Zoom in', 'Fit to view']);
    node('a', 'readonly').focus();
    press(' ');
    press('Delete');
    press('c');
    expect(host.nodes().length).toBe(3);
    expect(root.querySelector('#readonly [data-port-id]')).toBeNull();
  });

  it('finds what a node reaches, forward and backward', () => {
    const edges: CyrDiagramEdge[] = [
      { id: 'x-y', source: 'x', target: 'y' },
      { id: 'y-z', source: 'y', target: 'z' },
      { id: 'w-z', source: 'w', target: 'z' },
    ];
    expect(cyrDiagramReach(edges, 'y').sort()).toEqual(['y', 'y-z', 'z']);
    expect(cyrDiagramReach(edges, 'z', 'backward').sort()).toEqual(['w', 'w-z', 'x', 'x-y', 'y', 'y-z', 'z']);
  });
  it('names the lane of each node and exports the diagram as SVG', async () => {
    const { fixture, node, description } = await setup();
    expect(description(node('a', 'readonly'))).toBe('Lane Team. To Review.');
    expect(description(node('c', 'readonly'))).toBe('Lane Bots.');
    const diagram = fixture.debugElement.children[1].componentInstance as CyrDiagramComponent;
    const svg = diagram.toSvg();
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    for (const text of ['Team', 'Bots', 'Start', 'Review', 'Check it.', 'Done', 'Send']) {
      expect(svg).toContain(`>${text}<`);
    }
  });

  it('arranges the nodes in layers and undoes it', async () => {
    const { fixture, host } = await setup();
    const diagram = fixture.debugElement.children[0].componentInstance as CyrDiagramComponent;
    host.edges.update((edges) => [...edges, { id: 'a-c', source: 'a', target: 'c' }]);
    fixture.detectChanges();
    diagram.arrange();
    fixture.detectChanges();
    const [a, b, c] = host.nodes();
    expect(b.x).toBe(c.x);
    expect(b.x).toBeGreaterThan(a.x);
    expect(a.y + 32).toBe((b.y + c.y + 64) / 2);
    diagram.undo();
    expect(host.nodes().map((item) => [item.x, item.y])).toEqual([
      [0, 0],
      [300, 0],
      [300, 200],
    ]);
  });

  it('lays out layers downwards and survives loops', () => {
    const nodes: CyrDiagramNode[] = [
      { id: 'x', x: 10, y: 10, label: 'X', width: 100, height: 40 },
      { id: 'y', x: 0, y: 0, label: 'Y', width: 100, height: 40 },
      { id: 'z', x: 0, y: 0, label: 'Z', width: 100, height: 40 },
    ];
    const edges: CyrDiagramEdge[] = [
      { id: 'x-y', source: 'x', target: 'y' },
      { id: 'y-z', source: 'y', target: 'z' },
      { id: 'z-x', source: 'z', target: 'x' },
    ];
    const placed = cyrDiagramLayout(nodes, edges, { direction: 'down', layerGap: 50, origin: { x: 0, y: 0 } });
    expect(placed.map((node) => [node.id, node.x, node.y])).toEqual([
      ['x', 0, 0],
      ['y', 0, 90],
      ['z', 0, 180],
    ]);
  });

  it('renames with F2 and resizes with Ctrl + Shift + arrows, with undo', async () => {
    const { fixture, root, host, node, press, live } = await setup();
    node('b').focus();
    press('F2');
    await new Promise((resolve) => setTimeout(resolve));
    const input = root.querySelector<HTMLInputElement>('#editable [data-editor]')!;
    expect(input.value).toBe('Review');
    input.value = 'Approve';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(host.nodes()[1].label).toBe('Approve');
    expect(live()).toBe('Renamed to Approve');
    node('b').focus();
    press('ArrowRight', { ctrlKey: true, shiftKey: true });
    expect(host.nodes()[1]).toEqual(expect.objectContaining({ width: 180, height: 64 }));
    press('z', { ctrlKey: true });
    expect(host.nodes()[1].width).toBeUndefined();
  });

  it('changes the selected connection from the fixed toolbar, and keeps the side a connection starts from', async () => {
    const { fixture, root, host } = await setup();
    const diagram = fixture.debugElement.children[0].componentInstance as CyrDiagramComponent;
    const bar = root.querySelector<HTMLElement>('#editable [role="toolbar"][aria-label="Selected connections"]')!;
    const button = (label: string) => bar.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
    expect(button('Steps').disabled).toBe(true);
    diagram.selectedEdges.set(['a-b']);
    fixture.detectChanges();
    // Start and Review line up, so the connection is straight until it is given a shape.
    expect(button('Straight').getAttribute('aria-pressed')).toBe('true');
    expect(button('Arrow to the target').getAttribute('aria-pressed')).toBe('true');
    button('Steps').click();
    fixture.detectChanges();
    expect(host.edges()[0]).toEqual(expect.objectContaining({ id: 'a-b', kind: 'step' }));
    expect(root.querySelector('#editable [data-elbow="a-b"]')).not.toBeNull();
    button('Arrows both ways').click();
    expect(host.edges()[0]).toEqual(expect.objectContaining({ startMarker: 'arrow', endMarker: 'arrow' }));
    host.edges.update((edges) => [...edges, { id: 'b-c', source: 'b', target: 'c', sourcePort: 'right' }]);
    fixture.detectChanges();
    const path = root.querySelectorAll('#editable svg g')[1].querySelector('path')!.getAttribute('d')!;
    // Review ends at x 460; the line leaves from its right side even though Done is below.
    expect(path.startsWith('M460,')).toBe(true);
  });

  it('draws connections between the same nodes side by side', async () => {
    const { fixture, root, host } = await setup();
    host.edges.update((edges) => [...edges, { id: 'b-a', source: 'b', target: 'a' }]);
    fixture.detectChanges();
    const ys = [...root.querySelectorAll('#editable svg g')].slice(0, 2).map((group) => Number(/^M[\d.-]+,([\d.-]+)/.exec(group.querySelector('path')!.getAttribute('d')!)![1]));
    expect(Math.abs(ys[0] - ys[1])).toBe(14);
  });

  it('routes a connection around a node in its way', async () => {
    const { fixture, root, host } = await setup();
    host.nodes.update((nodes) => [...nodes, { id: 'd', x: 600, y: 0, label: 'Far' }]);
    host.edges.update((edges) => [...edges, { id: 'a-d', source: 'a', target: 'd', kind: 'straight' }]);
    fixture.detectChanges();
    const d = root.querySelector('#editable svg g:nth-of-type(2) path')!.getAttribute('d')!;
    // A straight line would be M…L…; the detour has corners that leave the row of Review.
    expect(d.split('L').length).toBeGreaterThan(2);
    const ys = [...d.matchAll(/[ML][\d.-]+,([\d.-]+)/g)].map((match) => Number(match[1]));
    expect(Math.min(...ys) < -4 || Math.max(...ys) > 68).toBe(true);
  });

  it('keeps the sides of a connection when a node moves', async () => {
    const { host, node, press } = await setup();
    node('b').focus();
    press('ArrowDown', { shiftKey: true });
    expect(host.edges()[0]).toEqual(expect.objectContaining({ sourcePort: 'right', targetPort: 'left' }));
    for (let i = 0; i < 14; i++) {
      press('ArrowDown', { shiftKey: true });
    }
    expect(host.nodes()[1].y).toBe(300);
    expect(host.edges()[0]).toEqual(expect.objectContaining({ sourcePort: 'right', targetPort: 'left' }));
  });

  it('copies a node when it is dragged with Ctrl, and toggles it with a Ctrl click', async () => {
    const { fixture, host, node } = await setup();
    const pointer = (type: string, target: Element, x: number, y: number, ctrlKey = false) =>
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ctrlKey }));
    pointer('pointerdown', node('b'), 10, 10, true);
    pointer('pointerup', node('b'), 10, 10, true);
    fixture.detectChanges();
    expect(host.selected()).toEqual(['b']);
    pointer('pointerdown', node('b'), 10, 10, true);
    pointer('pointermove', node('b'), 50, 10, true);
    pointer('pointerup', node('b'), 50, 10, true);
    fixture.detectChanges();
    expect(host.nodes().map((item) => item.id)).toEqual(['a', 'b', 'c', 'b-copy']);
    expect(host.nodes()[1]).toEqual(expect.objectContaining({ x: 300, y: 0 }));
    expect(host.nodes()[3].x).toBeGreaterThan(300);
    expect(host.selected()).toEqual(['b-copy']);
  });

  /** Presses, moves or lifts a finger. */
  const touch = (type: string, target: Element, pointerId: number, x: number, y: number) =>
    target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }), { pointerId, pointerType: 'touch' }));

  it('ends what one finger was doing when a second one touches the canvas', async () => {
    const { fixture, root, host } = await setup();
    const diagram = fixture.debugElement.children[0].componentInstance as CyrDiagramComponent;
    const frame = root.querySelector('#editable .touch-none')!;
    const pinch = () => {
      touch('pointerdown', frame, 2, 200, 200);
      fixture.detectChanges();
      touch('pointermove', frame, 2, 220, 220);
      touch('pointerup', frame, 1, 60, 60);
      touch('pointerup', frame, 2, 220, 220);
      fixture.detectChanges();
    };
    // Pulling an end of a connection: the line goes back to its place, and its handles are there again.
    diagram.selectedEdges.set(['a-b']);
    fixture.detectChanges();
    touch('pointerdown', root.querySelector('#editable [data-reconnect][data-end="target"]')!, 1, 10, 10);
    touch('pointermove', frame, 1, 60, 60);
    fixture.detectChanges();
    expect(root.querySelectorAll('#editable [data-reconnect]').length).toBe(0);
    pinch();
    expect(root.querySelectorAll('#editable [data-reconnect]').length).toBe(2);
    expect(host.edges()).toEqual([{ id: 'a-b', source: 'a', target: 'b', label: 'Send' }]);
    expect(diagram.canUndo()).toBe(false);
    // Resizing a node, bending a curve and moving an elbow: the change stays, and it can be undone.
    diagram.selectedEdges.set([]);
    host.selected.set(['c']);
    fixture.detectChanges();
    touch('pointerdown', root.querySelector('#editable [data-resize="se"]')!, 1, 10, 10);
    touch('pointermove', frame, 1, 60, 60);
    fixture.detectChanges();
    expect(host.nodes()[2].width).toBeGreaterThan(160);
    pinch();
    expect(diagram.canUndo()).toBe(true);
    diagram.undo();
    expect(host.nodes()[2].width).toBeUndefined();
    for (const [kind, handle] of [['bezier', '[data-curve]'], ['step', '[data-elbow]']] as const) {
      host.edges.set([{ id: 'a-b', source: 'a', target: 'b', kind }]);
      diagram.clearHistory();
      host.selected.set([]);
      diagram.selectedEdges.set(['a-b']);
      fixture.detectChanges();
      touch('pointerdown', root.querySelector(`#editable ${handle}`)!, 1, 10, 10);
      touch('pointermove', frame, 1, 60, 60);
      fixture.detectChanges();
      pinch();
      expect(host.edges()[0][kind === 'step' ? 'elbow' : 'controls'], kind).toBeDefined();
      diagram.undo();
      expect(host.edges()[0], kind).toEqual({ id: 'a-b', source: 'a', target: 'b', kind });
    }
  });

  it('drops the end of a connection with Escape', async () => {
    const { fixture, root, host, node, press } = await setup();
    (fixture.debugElement.children[0].componentInstance as CyrDiagramComponent).selectedEdges.set(['a-b']);
    fixture.detectChanges();
    node('a').focus();
    touch('pointerdown', root.querySelector('#editable [data-reconnect][data-end="target"]')!, 1, 10, 10);
    fixture.detectChanges();
    press('Escape');
    expect(root.querySelectorAll('#editable [data-reconnect]').length).toBe(2);
    touch('pointerup', root.querySelector('#editable .touch-none')!, 1, 300, 230);
    expect(host.edges()[0].target).toBe('b');
  });

  describe('arranging with an animation', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
      // Frames on the clock of the page: here the frames of the window have a clock of their own.
      vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => setTimeout(() => run(performance.now()), 16));
      vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
    });
    afterEach(() => vi.unstubAllGlobals());

    async function arranging() {
      const context = await setup();
      const diagram = context.fixture.debugElement.children[0].componentInstance as CyrDiagramComponent;
      context.host.edges.set([{ id: 'a-b', source: 'a', target: 'b' }, { id: 'a-c', source: 'a', target: 'c' }]);
      context.host.nodes.update((nodes) => nodes.map((node) => (node.id === 'b' ? { ...node, x: 900, y: 500 } : node)));
      context.fixture.detectChanges();
      const places = () => context.host.nodes().map((node) => [node.id, node.x, node.y]);
      const wait = async (ms: number) => {
        await new Promise((resolve) => setTimeout(resolve, ms));
        context.fixture.detectChanges();
      };
      return { ...context, diagram, places, wait, original: places() };
    }

    it('goes back to the first layout after arranging twice in a row', async () => {
      const { diagram, places, wait, original } = await arranging();
      diagram.arrange();
      await wait(120);
      const moving = places();
      expect(moving).not.toEqual(original);
      diagram.arrange();
      await wait(600);
      const arranged = places();
      expect(arranged).not.toEqual(moving);
      diagram.undo();
      expect(places()).toEqual(original);
      expect(diagram.canUndo()).toBe(false);
      diagram.redo();
      expect(places()).toEqual(arranged);
    });

    it('undoes while the nodes are still moving, and they stay there', async () => {
      const { diagram, places, wait, original } = await arranging();
      diagram.arrange();
      await wait(120);
      diagram.undo();
      expect(places()).toEqual(original);
      await wait(500);
      expect(places()).toEqual(original);
      diagram.redo();
      const arranged = places();
      expect(arranged.every((place) => place.slice(1).every((value) => Number.isInteger(value)))).toBe(true);
    });

    it('does not bring back a node deleted while the others move', async () => {
      const { diagram, fixture, host, places, wait } = await arranging();
      diagram.arrange();
      await wait(120);
      host.selected.set(['c']);
      fixture.detectChanges();
      diagram.deleteSelection();
      await wait(600);
      expect(places().map(([id]) => id)).toEqual(['a', 'b']);
      expect(host.edges().map((edge) => edge.id)).toEqual(['a-b']);
      // The app can take a node away too.
      diagram.undo();
      diagram.undo();
      diagram.arrange();
      await wait(120);
      host.nodes.update((nodes) => nodes.filter((node) => node.id !== 'c').map((node) => ({ ...node, label: 'New' })));
      fixture.detectChanges();
      await wait(600);
      expect(host.nodes().map((node) => [node.id, node.label])).toEqual([['a', 'New'], ['b', 'New']]);
    });
  });

  describe('connections among many nodes', () => {
    interface Placed extends CyrDiagramNode {
      width: number;
      height: number;
    }

    /** Nodes out of line with each other, and connections between far ones. */
    function scene(count: number) {
      let seed = 7;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const columns = Math.ceil(Math.sqrt(count));
      const nodes: Placed[] = Array.from({ length: count }, (_, i) => ({
        id: `n${i}`,
        label: `N${i}`,
        x: (i % columns) * 260 + Math.round(random() * 60),
        y: Math.floor(i / columns) * 150 + Math.round(random() * 50),
        width: 160,
        height: 64,
      }));
      const edges: CyrDiagramEdge[] = nodes.map((node, i) => ({ id: `e${i}`, source: node.id, target: `n${(i * 7 + 3) % count}`, kind: 'straight' as const, endMarker: 'none' as const })).filter((edge) => edge.source !== edge.target);
      return { nodes, edges };
    }

    beforeEach(() => TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] }));

    function draw(nodes: readonly Placed[], edges: readonly CyrDiagramEdge[]) {
      const fixture = TestBed.createComponent(CyrDiagramComponent);
      fixture.componentRef.setInput('nodes', nodes);
      fixture.componentRef.setInput('edges', edges);
      fixture.detectChanges();
      const paths = () => new Map([...(fixture.nativeElement as HTMLElement).querySelectorAll('path[data-edge-id]')].map((path) => [path.getAttribute('data-edge-id')!, path.getAttribute('d')!]));
      return { fixture, paths };
    }

    const points = (d: string) => [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));

    it('goes around every node', () => {
      const { nodes, edges } = scene(40);
      const { paths } = draw(nodes, edges);
      let around = 0;
      for (const [id, d] of paths()) {
        const line = points(d);
        const edge = edges.find((item) => item.id === id)!;
        around += line.length > 2 ? 1 : 0;
        for (const node of nodes.filter((item) => item.id !== edge.source && item.id !== edge.target)) {
          for (let i = 1; i < line.length; i++) {
            const [p, q] = [line[i - 1], line[i]];
            if (line.length > 2) {
              const outside = Math.max(p.x, q.x) <= node.x || Math.min(p.x, q.x) >= node.x + node.width || Math.max(p.y, q.y) <= node.y || Math.min(p.y, q.y) >= node.y + node.height;
              expect(outside, `${id} under ${node.id}`).toBe(true);
            }
          }
        }
      }
      expect(around).toBeGreaterThan(20);
    });

    it('draws after each move what it would draw from scratch', () => {
      const { nodes, edges } = scene(24);
      const { fixture, paths } = draw(nodes, edges);
      let current = nodes;
      for (const [index, dx, dy] of [[8, 90, 40], [8, 90, 40], [13, -200, 10], [3, 0, 120], [8, -180, -80], [20, 500, 0]]) {
        current = current.map((node, i) => (i === index ? { ...node, x: node.x + dx, y: node.y + dy } : node));
        fixture.componentRef.setInput('nodes', current);
        fixture.detectChanges();
        const fresh = draw(current, edges);
        expect(paths()).toEqual(fresh.paths());
        fresh.fixture.destroy();
      }
      // A node taken away leaves its place free.
      const left = current.filter((node) => node.id !== 'n9');
      fixture.componentRef.setInput('nodes', left);
      fixture.detectChanges();
      expect(paths()).toEqual(draw(left, edges).paths());
    });

    it('stays fluid with seventy nodes out of line', () => {
      const { nodes, edges } = scene(70);
      const start = performance.now();
      const { fixture } = draw(nodes, edges);
      for (let step = 1; step <= 10; step++) {
        fixture.componentRef.setInput('nodes', nodes.map((node, i) => (i === 35 ? { ...node, x: node.x + step * 9, y: node.y + step * 5 } : node)));
        fixture.detectChanges();
      }
      // It takes a few tenths of a second; searching the whole diagram for each connection took over ten.
      expect(performance.now() - start).toBeLessThan(4000);
    });
  });

  it('zooms with the wheel and moves the view with Shift + wheel', async () => {
    const { fixture, node } = await setup();
    const diagram = fixture.debugElement.query(By.css('#editable')).componentInstance as CyrDiagramComponent;
    const wheel = (init: WheelEventInit) => {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 10, clientY: 10, ...init });
      node('b').dispatchEvent(event);
      fixture.detectChanges();
      return event.defaultPrevented;
    };
    const start = diagram.viewport();
    expect(wheel({ deltaY: -100 })).toBe(true);
    expect(diagram.viewport().zoom).toBeGreaterThan(start.zoom);
    const zoomed = diagram.viewport();
    expect(wheel({ deltaY: 100, shiftKey: true })).toBe(true);
    expect(diagram.viewport()).toEqual({ x: zoomed.x - 100, y: zoomed.y, zoom: zoomed.zoom });
  });
});
