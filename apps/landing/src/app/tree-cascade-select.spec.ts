import { Component, signal, viewChild, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CyrCascadeSelectComponent, CyrTreeSelectComponent, cyrNextLayer, type CyrTreeSelectNode, type TreeSelectValue } from '@cyrvane/ui';

const TREE: readonly CyrTreeSelectNode[] = [
  { key: 'parent', label: 'Parent', children: [{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }] },
  {
    key: 'top',
    label: 'Top',
    children: [
      {
        key: 'heading',
        label: 'Heading',
        selectable: false,
        children: [{ key: 'h1', label: 'One' }, { key: 'h2', label: 'Two' }],
      },
    ],
  },
  { key: 'perms', label: 'Permissions', children: [{ key: 'locked', label: 'Locked', disabled: true }, { key: 'free', label: 'Free' }] },
];

@Component({
  imports: [CyrTreeSelectComponent],
  template: `
    <cyr-tree-select
      filter
      [filterMode]="mode()"
      [selectionMode]="selection()"
      [options]="tree"
      [expandedKeys]="{ parent: true, top: true, heading: true, perms: true }"
      [(value)]="value"
      (onNodeSelect)="nodes.push($event.node)"
      (onNodeUnselect)="nodes.push($event.node)"
    />
  `,
})
class TreeHostComponent {
  readonly tree = TREE;
  readonly mode = signal<'lenient' | 'strict'>('lenient');
  readonly selection = signal<'single' | 'checkbox'>('checkbox');
  readonly value = signal<TreeSelectValue>([]);
  readonly nodes: CyrTreeSelectNode[] = [];
}

const OPTIONS = [
  { label: 'Group', items: [{ value: 'x', label: 'Ex' }] },
  { value: 'y', label: 'Why' },
];

@Component({
  selector: 'app-tree-field',
  imports: [CyrTreeSelectComponent, ReactiveFormsModule],
  template: `
    <div (keydown.escape)="escapes = escapes + 1">
      <cyr-tree-select label="Item" filter [formControl]="control" [options]="tree" (onFocus)="events.push('focus')" (onBlur)="events.push('blur')" />
    </div>
    <button id="next">Next</button>
  `,
})
class TreeFieldComponent {
  readonly tree = TREE;
  readonly control = new FormControl<unknown>(null, Validators.required);
  readonly events: string[] = [];
  escapes = 0;
}

@Component({
  selector: 'app-cascade-field',
  imports: [CyrCascadeSelectComponent, ReactiveFormsModule],
  template: `
    <div (keydown.escape)="escapes = escapes + 1">
      <cyr-cascade-select label="Place" showClear [formControl]="control" [options]="options" (onHide)="hides = hides + 1" />
    </div>
    <button id="next">Next</button>
  `,
})
class CascadeFieldComponent {
  readonly options = OPTIONS;
  readonly control = new FormControl<unknown>(null, Validators.required);
  readonly cascade = viewChild.required(CyrCascadeSelectComponent);
  escapes = 0;
  hides = 0;
}

// jsdom has neither matchMedia, used by the closing animations, nor scrollIntoView.
beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }) });
  }
  Element.prototype.scrollIntoView ??= () => undefined;
});

function press(target: Element, type = 'mousedown'): MouseEvent {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function keydown(target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

async function render<T>(host: Type<T>, before?: (instance: T) => void) {
  const fixture = TestBed.createComponent(host);
  before?.(fixture.componentInstance);
  const element = fixture.nativeElement as HTMLElement;
  const refresh = async (): Promise<void> => {
    fixture.detectChanges();
    // The panels move the focus in a later task.
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  await refresh();
  return {
    host: fixture.componentInstance,
    element,
    refresh,
    trigger: element.querySelector('[role="combobox"]') as HTMLButtonElement,
    next: element.querySelector('#next') as HTMLButtonElement,
    panel: () => element.querySelector('.cyr-overlay-panel') as HTMLElement,
    expanded: () => element.querySelector('[role="combobox"]')?.getAttribute('aria-expanded'),
  };
}

describe('selection of a tree-select', () => {
  async function open(before?: (instance: TreeHostComponent) => void) {
    const context = await render(TreeHostComponent, before);
    context.trigger.click();
    await context.refresh();
    const row = (label: string): HTMLElement =>
      Array.from(context.element.querySelectorAll<HTMLElement>('[role="treeitem"]')).find(
        (item) => item.textContent?.trim() === label,
      ) as HTMLElement;
    return {
      ...context,
      row,
      keys: () => (context.host.value() as readonly CyrTreeSelectNode[]).map((node) => node.key).sort(),
      click: async (label: string) => {
        row(label).click();
        await context.refresh();
      },
      filter: async (text: string) => {
        const input = context.element.querySelector('input[role="searchbox"]') as HTMLInputElement;
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await context.refresh();
      },
    };
  }

  it('checking a filtered parent takes all its children, also the hidden ones', async () => {
    const { host, keys, click, filter } = await open();
    await filter('Alpha');
    await click('Parent');
    expect(keys()).toEqual(['a', 'b', 'parent']);
    expect(host.nodes[0]).toBe(TREE[0]);
  });

  it('while filtering, a parent is mixed when a hidden child is checked', async () => {
    const { row, click, filter } = await open();
    await click('Beta');
    await filter('Alpha');
    expect(row('Parent').getAttribute('aria-checked')).toBe('mixed');
  });

  it('gives the node of the options, not the filtered copy', async () => {
    const { host, click, filter } = await open((instance) => {
      instance.selection.set('single');
      instance.mode.set('strict');
      instance.value.set(null);
    });
    await filter('Parent');
    await click('Parent');
    expect(host.value()).toBe(TREE[0]);
  });

  it('a node that cannot be selected never enters the value, and lets its parent in', async () => {
    const { keys, click } = await open();
    await click('One');
    expect(keys()).toEqual(['h1']);
    await click('Two');
    expect(keys()).toEqual(['h1', 'h2', 'top']);
    await click('One');
    expect(keys()).toEqual(['h2']);
  });

  it('a disabled child stays as it was when its parent changes', async () => {
    const perms = TREE[2];
    const [locked, free] = perms.children ?? [];
    const { keys, click } = await open((instance) => instance.value.set([perms, locked, free]));
    await click('Permissions');
    expect(keys()).toEqual(['locked']);
    await click('Permissions');
    expect(keys()).toEqual(['free', 'locked', 'perms']);
  });
});

for (const [name, field] of [
  ['tree-select', TreeFieldComponent],
  ['cascade-select', CascadeFieldComponent],
] as readonly (readonly [string, Type<TreeFieldComponent | CascadeFieldComponent>])[]) {
  describe(`leaving a ${name}`, () => {
    async function open() {
      const context = await render(field);
      context.trigger.focus();
      keydown(context.trigger, 'ArrowDown');
      await context.refresh();
      await context.refresh();
      expect(context.expanded()).toBe('true');
      expect(context.panel().contains(document.activeElement)).toBe(true);
      return context;
    }

    it('a press outside closes the panel and marks it as touched', async () => {
      const { host, next, refresh, expanded } = await open();
      expect(host.control.touched).toBe(false);
      press(next, 'pointerdown');
      next.focus();
      await refresh();
      expect(expanded()).toBe('false');
      expect(host.control.touched).toBe(true);
      if (host instanceof TreeFieldComponent) {
        expect(host.events).toEqual(['focus', 'blur']);
      }
    });

    it('focus moved from the panel to another field closes the panel', async () => {
      const { host, next, refresh, expanded } = await open();
      next.focus();
      await refresh();
      expect(expanded()).toBe('false');
      expect(host.control.touched).toBe(true);
    });

    it('focus moved from the panel to the field does not leave', async () => {
      const { host, trigger, refresh, expanded } = await open();
      trigger.focus();
      await refresh();
      expect(expanded()).toBe('true');
      expect(host.control.touched).toBe(false);
    });

    it('is touched when the closed field is left', async () => {
      const { host, trigger, next } = await render(field);
      trigger.focus();
      expect(host.control.touched).toBe(false);
      next.focus();
      expect(host.control.touched).toBe(true);
    });

    it('Escape closes the panel and does not reach what holds the field', async () => {
      const { host, trigger, refresh, expanded } = await open();
      keydown(document.activeElement as Element, 'Escape');
      await refresh();
      expect(expanded()).toBe('false');
      expect(document.activeElement).toBe(trigger);
      expect(host.escapes).toBe(0);
      keydown(trigger, 'Escape');
      expect(host.escapes).toBe(1);
    });

    it('Escape from the field, with the panel open, does not reach it either', async () => {
      const { host, trigger, refresh, expanded } = await open();
      trigger.focus();
      keydown(trigger, 'Escape');
      await refresh();
      expect(expanded()).toBe('false');
      expect(host.escapes).toBe(0);
    });

    it('opens over the panels opened before, whatever they are', async () => {
      const layer = cyrNextLayer();
      const { panel } = await open();
      expect(Number(panel().style.zIndex)).toBeGreaterThan(layer);
    });
  });
}

it('tree-select: Escape and Tab in the filter belong to the input method while it composes', async () => {
  const { trigger, element, refresh, expanded } = await render(TreeFieldComponent);
  trigger.click();
  await refresh();
  const filter = element.querySelector('input[role="searchbox"]') as HTMLInputElement;
  for (const key of ['Escape', 'Tab']) {
    expect(keydown(filter, key, { isComposing: true }).defaultPrevented).toBe(false);
  }
  await refresh();
  expect(expanded()).toBe('true');
});

describe('value of a cascade-select', () => {
  const clearButton = (element: HTMLElement): HTMLButtonElement | undefined =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('cyr-cascade-select button')).find(
      (button) => button.getAttribute('role') !== 'combobox' && button.getAttribute('role') !== 'treeitem',
    );

  it('cannot be cleared while disabled', async () => {
    const { host, element, refresh } = await render(CascadeFieldComponent, (instance) => instance.control.setValue('y'));
    expect(clearButton(element)).toBeDefined();
    host.control.disable();
    await refresh();
    expect(clearButton(element)).toBeUndefined();
    host.cascade().clear(new Event('click'));
    expect(host.control.value).toBe('y');
  });

  it('closes its panel when disabled, so no option can be chosen', async () => {
    const { host, element, trigger, refresh, expanded } = await render(CascadeFieldComponent, (instance) => instance.control.setValue('y'));
    trigger.click();
    await refresh();
    const option = element.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')[1];
    host.control.disable();
    option.click();
    expect(host.control.value).toBe('y');
    await refresh();
    expect(expanded()).toBe('false');
    expect(host.hides).toBe(1);
  });

  it('clearing with the keyboard gives the focus back to the field', async () => {
    const { host, element, trigger, refresh } = await render(CascadeFieldComponent, (instance) => instance.control.setValue('y'));
    const clear = clearButton(element) as HTMLButtonElement;
    clear.focus();
    clear.click();
    await refresh();
    expect(host.control.value).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('an empty text or undefined is not a value', async () => {
    const { host, element, refresh } = await render(CascadeFieldComponent, (instance) => instance.control.setValue(''));
    expect(clearButton(element)).toBeUndefined();
    host.control.setValue(undefined);
    await refresh();
    expect(clearButton(element)).toBeUndefined();
  });
});
