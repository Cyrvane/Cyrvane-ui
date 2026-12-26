import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrPickListComponent, type CyrOption } from '@cyrvane/ui';

const OPTIONS: CyrOption[] = ['Alpha', 'Beta', 'Gamma', 'Delta'].map((label) => ({ value: label.toLowerCase(), label }));

@Component({
  imports: [CyrPickListComponent],
  template: `
    <cyr-pick-list
      [(source)]="source"
      [(target)]="target"
      sourceHeader="Available"
      targetHeader="Chosen"
      [showReorderControls]="reorder()"
      [showTransferControls]="transfer()"
      [dragdrop]="dragdrop()"
      [filter]="filter()"
    />
  `,
})
class HostComponent {
  readonly source = signal<readonly CyrOption[]>(OPTIONS);
  readonly target = signal<readonly CyrOption[]>([{ value: 'omega', label: 'Omega' }]);
  readonly reorder = signal(true);
  readonly transfer = signal(true);
  readonly dragdrop = signal(true);
  readonly filter = signal(false);
}

describe('cyr-pick-list', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const lists = () => Array.from(root.querySelectorAll('[role="listbox"]')) as HTMLElement[];
    const options = (list: number) => Array.from(lists()[list]?.querySelectorAll('[role="option"]') ?? []) as HTMLElement[];
    const button = (label: string, nth = 0) =>
      (Array.from(root.querySelectorAll(`button[aria-label="${label}"]`)) as HTMLButtonElement[])[nth] as HTMLButtonElement;
    const key = (list: number, name: string, init: KeyboardEventInit = {}) => {
      lists()[list]?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, ...init }));
      fixture.detectChanges();
    };
    return { fixture, root, host: fixture.componentInstance, lists, options, button, key };
  }

  it('lists are multiselectable listboxes named by their headers', async () => {
    const { lists, options } = await setup();
    const [source, target] = lists();
    expect(source?.getAttribute('aria-multiselectable')).toBe('true');
    const header = document.getElementById(source?.getAttribute('aria-labelledby') ?? '');
    expect(header?.textContent?.trim()).toBe('Available');
    expect(target?.getAttribute('aria-labelledby')).not.toBeNull();
    expect(options(0)[0]?.getAttribute('aria-selected')).toBe('false');
  });

  it('selects with clicks and moves the selection with the transfer buttons', async () => {
    const { fixture, host, options, button } = await setup();
    expect(button('Mover a la lista de destino').disabled).toBe(true);
    options(0)[1]?.click();
    options(0)[3]?.click();
    fixture.detectChanges();
    expect(options(0)[1]?.getAttribute('aria-selected')).toBe('true');
    button('Mover a la lista de destino').click();
    fixture.detectChanges();
    expect(host.source().map((o) => o.label)).toEqual(['Alpha', 'Gamma']);
    expect(host.target().map((o) => o.label)).toEqual(['Omega', 'Beta', 'Delta']);

    button('Mover todo a la lista de origen').click();
    fixture.detectChanges();
    expect(host.target()).toEqual([]);
    expect(host.source().length).toBe(5);
  });

  it('double click moves an item to the other list', async () => {
    const { fixture, host, options } = await setup();
    options(1)[0]?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    fixture.detectChanges();
    expect(host.target()).toEqual([]);
    expect(host.source().at(-1)?.label).toBe('Omega');
  });

  it('reorder buttons move the selected items', async () => {
    const { fixture, host, options, button } = await setup();
    options(0)[2]?.click();
    fixture.detectChanges();
    button('Subir').click();
    fixture.detectChanges();
    expect(host.source().map((o) => o.label)).toEqual(['Alpha', 'Gamma', 'Beta', 'Delta']);
    button('Mover al final').click();
    fixture.detectChanges();
    expect(host.source().map((o) => o.label)).toEqual(['Alpha', 'Beta', 'Delta', 'Gamma']);
    button('Mover al principio').click();
    fixture.detectChanges();
    expect(host.source().map((o) => o.label)).toEqual(['Gamma', 'Alpha', 'Beta', 'Delta']);
  });

  it('keyboard: arrows, toggle, shift range, ctrl+a and alt shortcuts', async () => {
    const { fixture, host, lists, options, key } = await setup();
    lists()[0]?.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(lists()[0]?.getAttribute('aria-activedescendant')).toBe(options(0)[0]?.id);
    key(0, 'ArrowDown');
    key(0, ' ');
    expect(options(0)[1]?.getAttribute('aria-selected')).toBe('true');
    key(0, 'ArrowDown', { shiftKey: true });
    expect(options(0)[2]?.getAttribute('aria-selected')).toBe('true');
    key(0, 'a', { ctrlKey: true });
    expect(options(0).every((o) => o.getAttribute('aria-selected') === 'true')).toBe(true);
    key(0, 'a', { ctrlKey: true });
    expect(options(0).some((o) => o.getAttribute('aria-selected') === 'true')).toBe(false);

    key(0, 'End');
    key(0, 'Enter');
    key(0, 'ArrowUp', { altKey: true });
    expect(host.source().map((o) => o.label)).toEqual(['Alpha', 'Beta', 'Delta', 'Gamma']);
    key(0, 'ArrowRight', { altKey: true });
    expect(host.target().map((o) => o.label)).toEqual(['Omega', 'Delta']);
  });

  it('controls can be hidden separately and drag is forced without transfer buttons', async () => {
    const { fixture, host, root, button } = await setup();
    host.reorder.set(false);
    fixture.detectChanges();
    expect(button('Subir')).toBeUndefined();
    expect(button('Mover a la lista de destino')).toBeDefined();

    host.dragdrop.set(false);
    fixture.detectChanges();
    const pickList = fixture.debugElement.children[0]?.componentInstance as CyrPickListComponent;
    expect(pickList.dragEnabled()).toBe(false);

    host.transfer.set(false);
    fixture.detectChanges();
    expect(button('Mover a la lista de destino')).toBeUndefined();
    expect(pickList.dragEnabled()).toBe(true);
    expect(root.querySelectorAll('button').length).toBe(0);
  });

  it('filters each list by label', async () => {
    const { fixture, host, root, options } = await setup();
    host.filter.set(true);
    fixture.detectChanges();
    const input = root.querySelector('input[type="search"]') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Buscar');
    input.value = 'ta';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(options(0).map((o) => o.textContent?.trim())).toEqual(['Beta', 'Delta']);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.textContent).toContain('Sin resultados');
  });

  it('Shift and a click select from the item clicked before, wherever it is now', async () => {
    const { fixture, options, button } = await setup();
    const selected = () => options(0).filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => o.textContent?.trim());
    const click = (index: number, init: MouseEventInit = {}) => {
      options(0)[index]?.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
      fixture.detectChanges();
    };
    click(0);
    button('Mover al final').click();
    fixture.detectChanges();
    click(2, { shiftKey: true });
    expect(selected()).toEqual(['Delta', 'Alpha']);
  });

  it('Shift and a click select only that item when the one clicked before is no longer there', async () => {
    const { fixture, options, button, key } = await setup();
    const selected = () => options(0).filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => o.textContent?.trim());
    options(0)[1]?.click();
    fixture.detectChanges();
    button('Mover a la lista de destino').click();
    fixture.detectChanges();
    options(0)[2]?.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    fixture.detectChanges();
    expect(selected()).toEqual(['Delta']);
    key(0, 'Home');
    key(0, ' ', { shiftKey: true });
    expect(selected()).toEqual(['Alpha', 'Gamma', 'Delta']);
  });

  it('a drag moves only the items that are still in the list', async () => {
    const { fixture, host, root, options } = await setup();
    const panel = root.querySelector('[data-pick-list-side="target"]') as HTMLElement;
    const original = document.elementFromPoint;
    document.elementFromPoint = () => panel;
    try {
      const pointer = (target: EventTarget, type: string, x: number) =>
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, clientX: x, clientY: 5 }));
      options(0)[0]?.click();
      options(0)[1]?.click();
      fixture.detectChanges();
      pointer(options(0)[0] as HTMLElement, 'pointerdown', 0);
      pointer(window, 'pointermove', 50);
      host.source.update((items) => items.filter((item) => item.value !== 'alpha'));
      fixture.detectChanges();
      pointer(window, 'pointerup', 60);
      fixture.detectChanges();
    } finally {
      document.elementFromPoint = original;
    }
    expect(host.source().map((o) => o.label)).toEqual(['Gamma', 'Delta']);
    expect(host.target().map((o) => o.label).sort()).toEqual(['Beta', 'Omega']);
  });
});
