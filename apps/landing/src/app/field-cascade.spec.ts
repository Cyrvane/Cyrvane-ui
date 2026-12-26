import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrCascadeSelectComponent } from '@cyrvane/ui';

const PLACES = Array.from({ length: 60 }, (_, country) => ({
  label: `Country ${country}`,
  items: Array.from({ length: 40 }, (_, city) => ({ label: `City ${country}-${city}`, value: `${country}-${city}` })),
}));

@Component({
  imports: [CyrCascadeSelectComponent],
  template: `<cyr-cascade-select label="Place" [appendTo]="appendTo()" [options]="places" [(value)]="place" />`,
})
class Host {
  readonly appendTo = signal<'self' | 'body'>('self');
  readonly places = PLACES;
  readonly place = signal<string | null>(null);
}

// jsdom has neither matchMedia, used by the closing animations, nor elementFromPoint.
beforeAll(() => {
  document.elementFromPoint ??= () => null;
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }),
    });
  }
});

describe('cyr-cascade-select: long lists', () => {
  const ROW = 30;

  /** jsdom has no layout: a window 700 px high, the field at 300, and rows of 30 px in lists that can scroll. */
  function layout(): void {
    const height = (element: Element): number => {
      if (element.matches('[role="treeitem"], li')) {
        return ROW;
      }
      if (element.matches('[role="tree"], [data-cascade-submenu], ul')) {
        const rows = (element.matches('ul') ? element : element.querySelector('ul'))?.childElementCount ?? 0;
        const box = element.closest<HTMLElement>('[role="tree"], [data-cascade-submenu]')!;
        return Math.min(rows * ROW, parseFloat(box.style.maxHeight) || Infinity);
      }
      return 40;
    };
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(700);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return height(this);
    });
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
      return this === document.documentElement ? 700 : height(this);
    });
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return this.matches('li') ? Array.from(this.parentElement!.children).indexOf(this) * ROW : 0;
    });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      let top = 300;
      if (this instanceof HTMLElement && this.matches('[role="tree"]')) {
        top = 344;
      } else if (this instanceof HTMLElement && this.matches('li')) {
        top = 344 + this.offsetTop - this.parentElement!.scrollTop;
      }
      return new DOMRect(20, top, 200, height(this));
    });
  }

  async function open(before: (host: Host) => void = () => undefined) {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    before(fixture.componentInstance);
    await fixture.whenStable();
    layout();
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await fixture.whenStable();
    };
    const press = async (...keys: string[]) => {
      for (const key of keys) {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        await settle();
      }
    };
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role="combobox"]')!.focus();
    await press('ArrowDown');
    const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
    const submenu = () => tree.querySelector<HTMLElement>('[data-cascade-submenu]');
    const item = (text: string) => Array.from(tree.querySelectorAll<HTMLElement>('[role="treeitem"]')).find((entry) => entry.textContent.trim() === text)!;
    const focused = () => document.activeElement!.textContent.trim();
    return { fixture, host: fixture.componentInstance, tree, submenu, item, focused, press, settle };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('gives each level the room there is, and its list scrolls', async () => {
    for (const appendTo of ['self', 'body'] as const) {
      const { tree, submenu, press } = await open((host) => host.appendTo.set(appendTo));
      // Below the field, which ends at 340, with a margin.
      expect(parseFloat(tree.style.maxHeight)).toBe(348);
      await press('ArrowRight');
      expect(parseFloat(submenu()!.style.maxHeight)).toBe(684);
      for (const list of tree.querySelectorAll('ul')) {
        expect(list.classList).toContain('overflow-y-auto');
      }
      // The next level hangs from the panel around the list: anything between them with a position would cut it.
      for (let element = submenu()!.parentElement!; element !== tree; element = element.parentElement!) {
        expect(element.className).not.toMatch(/\b(relative|absolute|fixed|sticky)\b/);
      }
      vi.restoreAllMocks();
      document.body.replaceChildren();
    }
  });

  it('moves a submenu up to fit, without leaving its item', async () => {
    const { submenu, press } = await open();
    await press('ArrowRight');
    // It would start at 344 with 684 px of height: it goes up to the margin of the window.
    expect(parseFloat(submenu()!.style.top)).toBe(8 - 344);
  });

  it('shows the whole path when it opens on a chosen option', async () => {
    const { focused, item, submenu } = await open((host) => host.place.set('40-30'));
    expect(focused()).toBe('City 40-30');
    expect(submenu()).not.toBeNull();
    const list = item('Country 40').closest('ul')!;
    expect(list.scrollTop).toBeGreaterThan(40 * ROW - 348);
    expect(list.scrollTop).toBeLessThanOrEqual(40 * ROW);
  });

  it('goes on with the keyboard over a mouse that is still, and with the mouse when it moves', async () => {
    const { item, focused, press, submenu, settle } = await open();
    await press('ArrowDown', 'ArrowDown');
    // The list scrolled under the mouse.
    item('Country 9').dispatchEvent(new MouseEvent('mouseenter'));
    await settle();
    expect(submenu()).toBeNull();
    await press('ArrowDown');
    expect(focused()).toBe('Country 3');
    const move = new MouseEvent('mousemove', { bubbles: true });
    Object.defineProperty(move, 'movementY', { value: 4 });
    item('Country 9').dispatchEvent(move);
    await settle();
    expect(submenu()?.textContent).toContain('City 9-0');
    item('Country 5').dispatchEvent(new MouseEvent('mouseenter'));
    await settle();
    expect(submenu()?.textContent).toContain('City 5-0');
  });
});
