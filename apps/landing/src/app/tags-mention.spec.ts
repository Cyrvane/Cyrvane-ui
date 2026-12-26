import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrInputTagsComponent, CyrMentionDirective, cyrNextLayer, type CyrMentionItem } from '@cyrvane/ui';

@Component({
  imports: [CyrInputTagsComponent],
  template: `
    <div (keydown.escape)="escapes = escapes + 1">
      <cyr-input-tags [(value)]="tags" [readonly]="readonly()" [disabled]="disabled()" [suggestions]="suggestions()" [delay]="delay()" />
    </div>
    <button id="next">Next</button>
  `,
})
class TagsHostComponent {
  readonly tags = signal<string[]>(['one']);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly delay = signal(300);
  readonly suggestions = signal<string[] | undefined>(['angular', 'angel', 'react']);
  escapes = 0;
}

@Component({
  imports: [CyrMentionDirective],
  template: `
    <dialog>
      <div (keydown.escape)="escapes = escapes + 1">
        <textarea [cyrMention]="people()" [mentionFilter]="filter()" (mentioned)="mentions.push($event.item.value)"></textarea>
      </div>
    </dialog>
  `,
})
class MentionHostComponent {
  readonly people = signal<readonly CyrMentionItem[]>([{ value: 'joaquin' }, { value: 'josefina' }, { value: 'ana' }]);
  readonly filter = signal(true);
  readonly mentions: string[] = [];
  escapes = 0;
}

// jsdom has neither matchMedia, used by the closing animations, nor scrollIntoView.
beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }) });
  }
  Element.prototype.scrollIntoView ??= () => undefined;
});

function keyboard(target: Element, type: 'keydown' | 'keyup', key: string): KeyboardEvent {
  const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('cyr-input-tags', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function setup(before?: (instance: TagsHostComponent) => void) {
    const fixture = TestBed.createComponent(TagsHostComponent);
    before?.(fixture.componentInstance);
    const element = fixture.nativeElement as HTMLElement;
    const refresh = async (time = 20): Promise<void> => {
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(time);
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(20);
    };
    await refresh();
    const input = element.querySelector('input') as HTMLInputElement;
    return {
      host: fixture.componentInstance,
      input,
      refresh,
      next: element.querySelector('#next') as HTMLButtonElement,
      panel: () => element.querySelector<HTMLElement>('[role="listbox"]'),
      type: async (text: string, time?: number) => {
        input.focus();
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await refresh(time);
      },
      paste: async (text: string) => {
        const event = new Event('paste', { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
        input.dispatchEvent(event);
        await refresh();
        return event;
      },
    };
  }

  it('does not add tags pasted in a read-only or disabled field', async () => {
    const { host, paste } = await setup((instance) => instance.readonly.set(true));
    expect((await paste('x,y')).defaultPrevented).toBe(false);
    expect(host.tags()).toEqual(['one']);
    host.readonly.set(false);
    host.disabled.set(true);
    await paste('x,y');
    expect(host.tags()).toEqual(['one']);
  });

  it('keeps the text that was typed when pasting tags', async () => {
    const { host, input, paste, type } = await setup();
    await type('foo ');
    await paste('x,y');
    expect(host.tags()).toEqual(['one', 'x', 'y']);
    expect(input.value).toBe('foo ');
  });

  it('a paste replaces the selected text', async () => {
    const { host, input, paste, type } = await setup();
    await type('foo');
    input.setSelectionRange(0, 3);
    await paste('x,y');
    expect(host.tags()).toEqual(['one', 'x', 'y']);
    expect(input.value).toBe('');
  });

  it('opens the suggestions after the delay', async () => {
    const { panel, type } = await setup();
    await type('ang', 400);
    expect(panel()?.textContent).toContain('angular');
  });

  it('adding a tag cancels the search that was waiting', async () => {
    const { host, input, panel, refresh, type } = await setup();
    await type('foo');
    keyboard(input, 'keydown', 'Enter');
    await refresh(1000);
    expect(host.tags()).toEqual(['one', 'foo']);
    expect(panel()).toBeNull();
  });

  it('leaving the field cancels the search that was waiting', async () => {
    const { next, panel, refresh, type } = await setup();
    await type('ang');
    next.focus();
    await refresh(1000);
    expect(panel()).toBeNull();
  });

  it('Escape closes the suggestions, and only then reaches what holds the field', async () => {
    const { host, input, panel, refresh, type } = await setup();
    await type('ang', 400);
    expect(panel()).not.toBeNull();
    expect(keyboard(input, 'keydown', 'Escape').defaultPrevented).toBe(true);
    await refresh();
    expect(panel()).toBeNull();
    expect(host.escapes).toBe(0);
    expect(input.value).toBe('ang');
    keyboard(input, 'keydown', 'Escape');
    expect(host.escapes).toBe(1);
  });

  it('Escape with no suggestion to show reaches what holds the field', async () => {
    const { host, input, type } = await setup();
    await type('zzz', 400);
    keyboard(input, 'keydown', 'Escape');
    expect(host.escapes).toBe(1);
  });

  it('opens the suggestions over the panels opened before', async () => {
    const layer = cyrNextLayer();
    const { panel, type } = await setup();
    await type('ang', 400);
    expect(Number(panel()?.style.zIndex)).toBeGreaterThan(layer);
  });
});

describe('cyrMention', () => {
  async function setup(modal = false) {
    const fixture = TestBed.createComponent(MentionHostComponent);
    const element = fixture.nativeElement as HTMLElement;
    const dialog = element.querySelector('dialog') as HTMLDialogElement;
    dialog.setAttribute('open', '');
    if (modal) {
      // jsdom does not know the modal state.
      Object.defineProperty(dialog, 'matches', { value: (selector: string) => selector === ':modal' });
    }
    fixture.detectChanges();
    await fixture.whenStable();
    const field = element.querySelector('textarea') as HTMLTextAreaElement;
    return {
      host: fixture.componentInstance,
      dialog,
      field,
      refresh: async () => {
        fixture.detectChanges();
        await fixture.whenStable();
      },
      panel: () => document.querySelector<HTMLElement>('cyr-mention-panel'),
      options: () => Array.from(document.querySelectorAll('cyr-mention-panel [role="option"]')).map((option) => option.textContent?.trim()),
      type: (text: string) => {
        field.focus();
        field.value = text;
        field.setSelectionRange(text.length, text.length);
        field.dispatchEvent(new Event('input', { bubbles: true }));
      },
    };
  }

  it('closes when a key takes the caret away from the mention', async () => {
    const { field, panel, type } = await setup();
    type('hi @jo');
    expect(panel()).not.toBeNull();
    field.setSelectionRange(0, 0);
    keyboard(field, 'keyup', 'Home');
    expect(panel()).toBeNull();
  });

  it('Enter inserts nothing when the caret is not after the mention any more', async () => {
    const { host, field, panel, type } = await setup();
    type('hi @jo');
    field.setSelectionRange(0, 0);
    expect(keyboard(field, 'keydown', 'Enter').defaultPrevented).toBe(false);
    expect(field.value).toBe('hi @jo');
    expect(host.mentions).toEqual([]);
    expect(panel()).toBeNull();
  });

  it('follows the caret inside the mention', async () => {
    const { field, options, type } = await setup();
    type('@jos');
    expect(options()).toEqual(['josefina']);
    field.setSelectionRange(3, 3);
    keyboard(field, 'keyup', 'ArrowLeft');
    expect(options()).toEqual(['joaquin', 'josefina']);
  });

  it('replaces only the text of the mention when an option is pressed with everything selected', async () => {
    const { field, type } = await setup();
    type('hi @jo');
    field.setSelectionRange(0, 6);
    document.querySelector<HTMLElement>('cyr-mention-panel [role="option"]')?.click();
    expect(field.value).toBe('hi @joaquin ');
  });

  it('Escape does not open the list again when the key is released', async () => {
    const { host, field, panel, type } = await setup();
    type('@jo');
    keyboard(field, 'keydown', 'Escape');
    keyboard(field, 'keyup', 'Escape');
    expect(panel()).toBeNull();
    expect(host.escapes).toBe(0);
    keyboard(field, 'keydown', 'Escape');
    expect(host.escapes).toBe(1);
  });

  it('takes the first suggestion when a shorter list arrives', async () => {
    const { host, field, type, refresh } = await setup();
    host.filter.set(false);
    await refresh();
    type('@');
    keyboard(field, 'keydown', 'ArrowDown');
    keyboard(field, 'keydown', 'ArrowDown');
    host.people.set([{ value: 'pablo' }]);
    await refresh();
    expect(field.getAttribute('aria-activedescendant')).toMatch(/-0$/);
    keyboard(field, 'keydown', 'Enter');
    expect(field.value).toBe('@pablo ');
    expect(host.mentions).toEqual(['pablo']);
  });

  it('goes into the open modal dialog of its field, and to the body without one', async () => {
    const inside = await setup(true);
    inside.type('@jo');
    expect(inside.panel()?.parentElement).toBe(inside.dialog);
    expect(inside.dialog.querySelector(':scope > [aria-live]')).not.toBeNull();
    TestBed.resetTestingModule();
    const outside = await setup();
    outside.type('@jo');
    expect(outside.panel()?.parentElement).toBe(document.body);
  });

  it('is placed from the corner of the dialog when the dialog holds fixed boxes', async () => {
    const { dialog, panel, type } = await setup(true);
    type('@jo');
    const plain = panel()?.style.left;
    keyboard(document.activeElement as Element, 'keydown', 'Escape');
    dialog.style.transform = 'translate(10px, 10px)';
    dialog.getBoundingClientRect = () => new DOMRect(100, 50, 300, 200);
    type('@jo');
    expect(Number.parseFloat(panel()?.style.left ?? '')).toBe(Number.parseFloat(plain ?? '') - 100);
  });

  it('opens over the panels opened before', async () => {
    const layer = cyrNextLayer();
    const { panel, type } = await setup();
    type('@jo');
    expect(Number(panel()?.style.zIndex)).toBeGreaterThan(layer);
  });
});
