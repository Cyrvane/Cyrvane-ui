import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';
import { RichTextAssistantBlock } from '@cyrvane/blocks/rich-text-assistant/rich-text-assistant.block';
import { RichTextCommentsBlock } from '@cyrvane/blocks/rich-text-comments/rich-text-comments.block';
import { RichTextContractBlock } from '@cyrvane/blocks/rich-text-contract/rich-text-contract.block';

const PARAGRAPHS = 'p, h3, li';

// jsdom has no layout to scroll.
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});

async function render<T>(type: Type<T>) {
  await TestBed.configureTestingModule({
    imports: [type],
    providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
  }).compileComponents();
  const fixture = TestBed.createComponent(type);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  const root = fixture.nativeElement as HTMLElement;
  const editor = () => root.querySelector<HTMLElement>('[contenteditable]')!;
  const paragraphs = () => [...editor().querySelectorAll(PARAGRAPHS)].map((item) => item.textContent!);
  return { fixture, block: fixture.componentInstance, root, editor, paragraphs, settle };
}

/** Selects from one character to another, counted in the text of one paragraph each. */
function select(editor: HTMLElement, from: [number, number], to: [number, number]): void {
  const items = editor.querySelectorAll(PARAGRAPHS);
  const range = document.createRange();
  range.setStart(...place(items[from[0]], from[1], true));
  range.setEnd(...place(items[to[0]], to[1], false));
  document.getSelection()!.removeAllRanges();
  document.getSelection()!.addRange(range);
}

/** The text node of a character: between two nodes, the next one for a start and the previous one for an end. */
function place(paragraph: Element, offset: number, start: boolean): [Node, number] {
  const texts = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  let left = offset;
  let last: [Node, number] = [paragraph, 0];
  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    last = [text, text.length];
    if (start ? left < text.length : left <= text.length) return [text, left];
    left -= text.length;
  }
  return last;
}

/** Numbers that look random and are the same in every run. */
function numbers(seed: number): (max: number) => number {
  let state = seed * 7919 + 17;
  return (max) => {
    state = (state * 48271) % 2147483647;
    return state % max;
  };
}

describe('contract block', () => {
  const CLAUSE = 'limited to the fees paid in the three/twelve months before the claim.';

  /** A character of the agreement, with the change that adds it and the ones that delete it. */
  interface Char {
    char: string;
    added: string | null;
    deleted: Set<string>;
  }

  /** The agreement as plain characters: what each decision has to leave, without any markup. */
  class Agreement {
    constructor(public paragraphs: Char[][]) {}

    static read(editor: HTMLElement): Agreement {
      const mark = (node: Node, tag: string) => node.parentElement!.closest(tag)?.getAttribute('data-suggestion') ?? null;
      return new Agreement(
        [...editor.querySelectorAll(PARAGRAPHS)].map((paragraph) => {
          const chars: Char[] = [];
          const texts = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
          while (texts.nextNode()) {
            const deleted = mark(texts.currentNode, 'del');
            for (const char of (texts.currentNode as Text).data) {
              chars.push({ char, added: mark(texts.currentNode, 'ins'), deleted: new Set(deleted ? [deleted] : []) });
            }
          }
          return chars;
        }),
      );
    }

    suggest(id: string, from: [number, number], to: [number, number], text = ''): void {
      let pending = text;
      for (let i = from[0]; i <= to[0]; i++) {
        const chars = this.paragraphs[i];
        const start = i === from[0] ? from[1] : 0;
        const end = i === to[0] ? to[1] : chars.length;
        chars.slice(start, end).forEach((item) => item.deleted.add(id));
        if (end > start && pending) {
          chars.splice(end, 0, ...[...pending].map((char) => ({ char, added: id, deleted: new Set<string>() })));
          pending = '';
        }
      }
    }

    decide(id: string, accept: boolean): void {
      this.keep((item) => (accept ? !item.deleted.has(id) : item.added !== id));
      for (const item of this.paragraphs.flat()) {
        if (item.added === id) item.added = null;
        item.deleted.delete(id);
      }
    }

    private keep(stays: (item: Char) => boolean): void {
      this.paragraphs = this.paragraphs.map((chars) => chars.filter(stays)).filter((chars, i) => chars.length > 0 || this.paragraphs[i].length === 0);
    }

    text(stays: (item: Char) => boolean = () => true): string[] {
      return this.paragraphs.map((chars) => chars.filter(stays).map((item) => item.char).join('')).filter(Boolean);
    }

    ids(): string[] {
      return [...new Set(this.paragraphs.flat().flatMap((item) => [...(item.added ? [item.added] : []), ...item.deleted]))].sort();
    }
  }

  /** A deletion over the whole of a pending replacement, as "three" to "twelve" in the liability clause. */
  async function withDeletionOverAChange() {
    const view = await render(RichTextContractBlock);
    const index = view.paragraphs().findIndex((text) => text.includes('limited to'));
    const text = view.paragraphs()[index];
    expect(text.replace('threetwelve', 'three/twelve')).toContain(CLAUSE);
    select(view.editor(), [index, text.indexOf('fees paid')], [index, text.indexOf(' before the claim')]);
    view.block.selectionChanged();
    view.block.suggestDeletion();
    await view.settle();
    return { ...view, clause: () => view.paragraphs()[index] };
  }

  it('deletes a text that holds another change, and drops that change with it', async () => {
    const { block, clause, settle } = await withDeletionOverAChange();
    expect(block.changes().map((change) => change.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'you-1', 'c5']);
    expect(block.changes().find((change) => change.id === 'you-1')!.removed).toBe('fees paid in the twelve months');
    block.decide('you-1', 'accept');
    await settle();
    expect(clause()).toContain('is limited to the  before the claim.');
    expect(block.changes().map((change) => change.id)).toEqual(['c1', 'c2', 'c3', 'c4']);
    expect(block.html()).toContain('limited to the  before the claim.</p>');
  });

  it('keeps the other change when the deletion around it is rejected', async () => {
    const { block, clause, settle } = await withDeletionOverAChange();
    block.decide('you-1', 'reject');
    block.decide('c5', 'accept');
    await settle();
    expect(clause()).toContain('fees paid in the twelve months before the claim.');
    expect(block.changes().map((change) => change.id)).toEqual(['c1', 'c2', 'c3', 'c4']);
  });

  it('shows the final and the original text with changes inside each other', async () => {
    const { block, clause, settle } = await withDeletionOverAChange();
    block.view.set('Final');
    await settle();
    expect(clause()).toContain('is limited to the  before the claim.');
    block.view.set('Original');
    await settle();
    expect(clause()).toContain('fees paid in the three months before the claim.');
  });

  it('keeps the paragraphs as they were when a deletion over several is rejected', async () => {
    const { block, editor, paragraphs, settle } = await render(RichTextContractBlock);
    const before = paragraphs();
    select(editor(), [1, 4], [4, 10]);
    block.selectionChanged();
    block.suggestDeletion();
    await settle();
    expect(paragraphs()).toEqual(before);
    expect(editor().querySelectorAll('del p, del h3, ins p, ins h3').length).toBe(0);
    block.decide('you-1', 'reject');
    await settle();
    expect(paragraphs()).toEqual(before);
  });

  it('leaves the agreed text whatever the order and the overlap of the changes', async () => {
    const { block, editor, paragraphs, settle } = await render(RichTextContractBlock);
    let overlaps = 0;
    for (let round = 0; round < 25; round++) {
      const next = numbers(round + 1);
      block.html.set(
        '<p>One two <strong>three four</strong> five.</p>\n<h3>Title</h3>\n' +
          '<p>Due in <del data-suggestion="c1">30 days</del><ins data-suggestion="c1">45 <em>days</em></ins> of receipt.</p>\n' +
          '<ul><li>First<ins data-suggestion="c2"> line</ins></li><li>Second</li></ul>',
      );
      await settle();
      const agreed = Agreement.read(editor());
      const trail: string[] = [];
      const check = () => {
        const seen = `round ${round}: ${trail.join(', ')}`;
        expect(paragraphs().filter(Boolean), seen).toEqual(agreed.text());
        expect(block.changes().map((change) => change.id).sort(), seen).toEqual(agreed.ids());
      };
      const suggest = async () => {
        const last = agreed.paragraphs.length - 1;
        const a = next(last + 1);
        const b = next(3) === 0 ? Math.min(last, a + 1 + next(2)) : a;
        const from: [number, number] = [a, next(agreed.paragraphs[a].length)];
        const to: [number, number] = [b, a === b ? from[1] + 1 + next(agreed.paragraphs[b].length - from[1]) : 1 + next(agreed.paragraphs[b].length)];
        select(editor(), from, to);
        if (!block['editor']().selectedText().trim()) return;
        block.selectionChanged();
        const id = `you-${block['sequence']}`;
        const text = next(2) === 0 ? `<new ${next(100)}>` : '';
        trail.push(`${id} ${from}-${to} ${text}`);
        if (text) {
          block.startReplacement();
          block.model.set({ text });
          block.addReplacement(new Event('submit'));
          await Promise.resolve();
        } else {
          block.suggestDeletion();
        }
        agreed.suggest(id, from, to, text);
        await settle();
        check();
      };
      const decide = async () => {
        const ids = agreed.ids();
        if (ids.length === 0) return;
        const id = ids[next(ids.length)];
        const accept = next(2) === 0;
        trail.push(`${accept ? 'accept' : 'reject'} ${id}`);
        block.decide(id, accept ? 'accept' : 'reject');
        agreed.decide(id, accept);
        await settle();
        check();
      };
      for (let step = 0; step < 6; step++) await (next(3) === 0 ? decide() : suggest());
      for (const view of ['Final', 'Original'] as const) {
        block.view.set(view);
        await settle();
        expect(paragraphs().filter(Boolean), `round ${round}, ${view}: ${trail.join(', ')}`).toEqual(
          agreed.text((item) => (view === 'Final' ? item.deleted.size === 0 : item.added === null)),
        );
      }
      block.view.set('All markup');
      await settle();
      overlaps += editor().querySelectorAll('ins del, del ins, del del').length;
      while (agreed.ids().length > 0) await decide();
      expect(editor().querySelectorAll('ins, del').length, trail.join(', ')).toBe(0);
    }
    expect(overlaps).toBeGreaterThan(50);
  }, 30_000);

  it('copies the final text as text, not as markup', async () => {
    const { block } = await render(RichTextContractBlock);
    const written: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void written.push(text) } });
    block.html.set('<p>Smith &amp; Sons, <ins data-suggestion="c1">&lt;State&gt;</ins> law.</p>');
    block.exportItems[0].command();
    expect(written).toEqual(['Smith & Sons, <State> law.']);
  }, 30_000);
});

/** Puts new text in the editor as a person would type it: the content changes from the page. */
async function type(view: { editor: () => HTMLElement; settle: () => Promise<void> }, change: (editor: HTMLElement) => void): Promise<void> {
  change(view.editor());
  view.editor().dispatchEvent(new Event('input', { bubbles: true }));
  await view.settle();
}

const typeAtTheEnd = (text: string) => (editor: HTMLElement) => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  editor.append(paragraph);
};

const typeInto = (index: number, text: string) => (editor: HTMLElement) => {
  editor.querySelectorAll(PARAGRAPHS)[index].append(text);
};

describe('assistant block', () => {
  afterEach(() => vi.useRealTimers());

  async function withTask() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const view = await render(RichTextAssistantBlock);
    const run = async (id: string) => {
      view.block.run(view.block.tasks.find((task) => task.id === id)!);
      vi.advanceTimersByTime(5000);
      await view.settle();
    };
    const text = () => view.paragraphs().join('\n');
    return { ...view, run, text };
  }

  it('does not suggest again what is already waiting for a review', async () => {
    const { block, run, text, settle } = await withTask();
    await run('spelling');
    await run('spelling');
    expect(block.suggestions().map((item) => [item.was, item.now])).toEqual([['recieve', 'receive'], ['seperate', 'separate'], ['teh', 'the']]);
    expect(block.reply()).toBe('3 suggestions to review below.');
    for (const task of ['summary', 'summary', 'checklist', 'checklist']) await run(task);
    expect(block.suggestions().length).toBe(5);
    block.settleAll('ins');
    await settle();
    expect(text()).toContain('Customers will receive an email two days before the switch, and support gets a separate guide.');
    expect(text().match(/Load test the tax service/g)!.length).toBe(1);
    await run('spelling');
    await run('summary');
    expect(block.reply()).toBe('Nothing to change for this task.');
  });

  it('undoes one decision and keeps what was written after it', async () => {
    const view = await withTask();
    const { block, run, text, settle } = view;
    await run('spelling');
    block.decide('ins');
    await settle();
    await type(view, typeAtTheEnd('Two paragraphs written after accepting.'));
    await type(view, typeInto(5, ' And before it.'));
    block.decide('del');
    await settle();
    expect(block.suggestions().map((item) => item.was)).toEqual(['teh']);
    block.undo();
    await settle();
    expect(block.suggestions().map((item) => item.was)).toEqual(['seperate', 'teh']);
    block.undo();
    await settle();
    expect(block.suggestions().map((item) => [item.was, item.now])).toEqual([['recieve', 'receive'], ['seperate', 'separate'], ['teh', 'the']]);
    expect(text()).toContain('Two paragraphs written after accepting.');
    expect(text()).toContain('And before it.');
    expect(block.history()).toEqual([]);
  });

  it('undoes accepting everything around a text written in the middle', async () => {
    const view = await withTask();
    const { block, run, text, settle } = view;
    for (const task of ['spelling', 'tighten', 'summary', 'checklist']) await run(task);
    const before = text();
    block.settleAll('del');
    await settle();
    expect(text()).not.toContain('Checklist');
    await type(view, typeInto(5, ' Written in the middle.'));
    block.undo();
    await settle();
    expect(block.suggestions().length).toBe(10);
    expect(text().replace(' Written in the middle.', '')).toBe(before);
    expect(text()).toContain(' Written in the middle.');
  });

  it('cannot undo a decision whose text was written over', async () => {
    const view = await withTask();
    const { block, root, run, text, settle } = view;
    await run('spelling');
    block.settleAll('ins');
    await settle();
    await type(view, (editor) => {
      const first = editor.querySelector('p')!;
      first.textContent = first.textContent!.replace('receive', 'get').replace('separate', 'different');
    });
    await type(view, (editor) => {
      const risks = editor.querySelectorAll(PARAGRAPHS)[6];
      risks.textContent = risks.textContent!.replace('the tax service', 'taxes');
    });
    const written = text();
    block.undo();
    await settle();
    expect(text()).toBe(written);
    expect(root.textContent).toContain('Every suggestion is reviewed.');
    const undo = [...root.querySelectorAll('button')].find((item) => item.textContent!.includes('Undo the last decision'))!;
    expect(undo.disabled).toBe(true);
  });
});

describe('comments block', () => {
  const marked = (editor: HTMLElement, id: string) => [...editor.querySelectorAll(`mark[data-comment="${id}"]`)].map((mark) => mark.textContent).join('');

  it('reopens a comment and keeps the text and the replies written since', async () => {
    const view = await render(RichTextCommentsBlock);
    const { block, editor, settle, paragraphs } = view;
    block.resolve('t1');
    await settle();
    expect(marked(editor(), 't1')).toBe('');
    await type(view, typeAtTheEnd('A sentence written since.'));
    await type(view, typeInto(0, ' And one before it.'));
    block.setReply('t2', 'Agreed, moving it.');
    block.reply(new Event('submit'), 't2');
    block.undoResolve('t1');
    await settle();
    expect(marked(editor(), 't1')).toBe('Phone calls stay out of scope');
    expect(paragraphs()).toContain('A sentence written since.');
    expect(paragraphs()[0]).toContain('And one before it.');
    expect(block.threads().map((thread) => [thread.id, thread.resolved, thread.replies.at(-1)!.text])).toEqual([
      ['t1', false, 'Good idea for the beta. Adding it to the open questions.'],
      ['t2', false, 'Agreed, moving it.'],
    ]);
  });

  it('undoes in any order when several comments were resolved', async () => {
    const { block, editor, settle } = await render(RichTextCommentsBlock);
    block.resolve('t1');
    block.resolve('t2');
    block.undoResolve('t1');
    await settle();
    expect(block.threads().map((thread) => thread.resolved)).toEqual([false, true]);
    expect(marked(editor(), 't2')).toBe('');
    block.undoResolve('t2');
    await settle();
    expect([marked(editor(), 't1'), marked(editor(), 't2')]).toEqual(['Phone calls stay out of scope', 'the first week of September']);
  });

  it('resolves a comment that holds or crosses another one without touching it', async () => {
    const { block, editor, paragraphs, settle } = await render(RichTextCommentsBlock);
    const before = paragraphs();
    const comment = async (from: number, to: number) => {
      select(editor(), [2, from], [2, to]);
      block.selectionChanged();
      block.startComment();
      block.model.set({ text: 'A note.' });
      block.addComment(new Event('submit'));
      await Promise.resolve();
      await settle();
    };
    const line = before[2];
    await comment(line.indexOf('covers email'), line.indexOf(' until the'));
    await comment(line.indexOf('out of scope'), line.indexOf(' contract'));
    const [outer, crossing] = [marked(editor(), 't3'), marked(editor(), 't4')];
    expect(outer).toContain('Phone calls stay');
    for (const id of ['t3', 't1', 't4']) {
      block.resolve(id);
      await settle();
      expect(paragraphs()).toEqual(before);
      expect(marked(editor(), id)).toBe('');
    }
    for (const id of ['t3', 't4', 't1']) block.undoResolve(id);
    await settle();
    expect(paragraphs()).toEqual(before);
    expect([marked(editor(), 't3'), marked(editor(), 't4'), marked(editor(), 't1')]).toEqual([outer, crossing, 'Phone calls stay out of scope']);
  });
});
