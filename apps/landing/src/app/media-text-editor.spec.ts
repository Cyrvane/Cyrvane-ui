import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CyrTextEditorComponent, type TextEditorToolbar } from '@cyrvane/ui';

@Component({
  imports: [CyrTextEditorComponent],
  template: `<cyr-text-editor [(value)]="content" ariaLabel="Content" [toolbar]="toolbar" [disabled]="disabled()" />`,
})
class HostComponent {
  readonly content = signal('');
  readonly disabled = signal(false);
  readonly toolbar: TextEditorToolbar = [['undo', 'redo'], ['bulletList', 'orderedList', 'taskList']];
}

const FORM = '<form action="https://evil.example"><input name="isEqualNode"><button>Sign in</button></form>';

/** Some browsers write the text of the line again when it becomes a list, and leave the caret at its start. */
let losesCaret = false;

/** Stands in for the browser: it leaves the new list inside its paragraph and announces the change, as browsers do. */
function browserCommand(command: string): boolean {
  const selection = document.getSelection()!;
  const node = selection.getRangeAt(0).startContainer;
  const offset = selection.getRangeAt(0).startOffset;
  const paragraph = (node instanceof Element ? node : node.parentElement!).closest('p')!;
  if (command !== 'insertUnorderedList' && command !== 'insertOrderedList') {
    return false;
  }
  const list = document.createElement(command === 'insertOrderedList' ? 'ol' : 'ul');
  const item = document.createElement('li');
  item.append(...Array.from(paragraph.childNodes));
  list.append(item);
  paragraph.append(list);
  if (losesCaret) {
    const text = document.createTextNode(node.textContent!);
    node.parentNode!.replaceChild(text, node);
    selection.collapse(text, 0);
  } else {
    selection.collapse(node, offset);
  }
  paragraph.dispatchEvent(new InputEvent('input', { inputType: command, bubbles: true }));
  return true;
}

describe('cyr-text-editor history', () => {
  let fixture: ComponentFixture<HostComponent>;
  let area: HTMLElement;

  beforeEach(async () => {
    Object.assign(document, { execCommand: vi.fn(browserCommand) });
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
  });

  afterEach(() => {
    losesCaret = false;
    delete (document as Partial<Document>).execCommand;
    fixture.nativeElement.remove();
  });

  async function load(html: string): Promise<void> {
    fixture.componentInstance.content.set(html);
    await settle();
    area = fixture.nativeElement.querySelector('[role="textbox"]') as HTMLElement;
    area.focus();
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function caret(node: Node, offset: number): void {
    document.getSelection()!.collapse(node, offset);
    document.dispatchEvent(new Event('selectionchange'));
  }

  function press(key: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true });
    area.dispatchEvent(event);
    return event;
  }

  /** Types one character where the caret is, with the events of a browser. */
  function type(char: string): void {
    const range = document.getSelection()!.getRangeAt(0);
    const text = range.startContainer as Text;
    const offset = range.startOffset;
    area.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', bubbles: true, cancelable: true }));
    text.insertData(offset, char);
    document.getSelection()!.collapse(text, offset + 1);
    area.dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }));
  }

  function change(html: string, inputType: string): void {
    area.dispatchEvent(new InputEvent('beforeinput', { inputType, bubbles: true, cancelable: true }));
    area.innerHTML = html;
    area.dispatchEvent(new InputEvent('input', { inputType, bubbles: true }));
  }

  const value = () => fixture.componentInstance.content();
  const tool = (label: string) => (fixture.nativeElement.querySelector(`[aria-label="${label}"]`) as HTMLButtonElement).click();

  it('keeps what was cleaned from a drop out of the content after undoing and redoing', async () => {
    await load('<p>abc</p>');
    change(`<p>abc</p>${FORM}<p style="position: fixed; color: red">over</p>`, 'insertFromDrop');
    const dropped = value();
    expect(dropped).toBe('<p>abc</p>Sign in<p style="color: red;">over</p>');
    press('z');
    expect(value()).toBe('<p>abc</p>');
    press('y');
    expect(value()).toBe(dropped);

    // The menu of the browser and its gestures write what the browser remembers.
    change('<p>abc</p>', 'historyUndo');
    expect(area.innerHTML).toBe('<p>abc</p>');
    change(`<p>abc</p>${FORM}<p style="position: fixed">over</p>`, 'historyRedo');
    expect(area.innerHTML).toBe(dropped);
    expect(value()).toBe(dropped);
    change(`<p>abc</p>${FORM}`, 'historyRedo');
    expect(area.innerHTML).toBe(dropped);
  });

  it('cleans what the browser inserts by itself, and the styles it copies when it joins lines', async () => {
    await load('<p>abc</p>');
    change('<p>abc <b class="x" onclick="alert(1)">fix</b></p>', 'insertReplacementText');
    expect(value()).toBe('<p>abc <b>fix</b></p>');
    change('<h1>Title<span style="font-size: 14px; color: red">text</span><i style="font-family: serif">x</i></h1>', 'deleteContentBackward');
    expect(value()).toBe('<h1>Title<span style="color: red;">text</span><i>x</i></h1>');
    // Part of a heading without its bold.
    change('<h1>Title <span style="font-weight: normal;">text</span></h1>', 'formatBold');
    expect(value()).toBe('<h1>Title <span style="font-weight: normal;">text</span></h1>');
  });

  it('gives the paragraph back when a list is undone, and the list when it is redone', async () => {
    await load('<p>One</p><p>Two</p><p>Three</p>');
    caret(area.children[1].firstChild!, 3);
    tool('Lista con viñetas');
    expect(value()).toBe('<p>One</p><ul><li>Two</li></ul><p>Three</p>');
    const selection = document.getSelection()!;
    expect([selection.anchorNode!.textContent, selection.anchorOffset]).toEqual(['Two', 3]);

    type('!');
    expect(value()).toBe('<p>One</p><ul><li>Two!</li></ul><p>Three</p>');
    press('z');
    expect(value()).toBe('<p>One</p><ul><li>Two</li></ul><p>Three</p>');
    press('z');
    expect(value()).toBe('<p>One</p><p>Two</p><p>Three</p>');
    expect([selection.anchorNode!.textContent, selection.anchorOffset]).toEqual(['Two', 3]);
    tool('Rehacer');
    expect(value()).toBe('<p>One</p><ul><li>Two</li></ul><p>Three</p>');
  });

  it('keeps the caret where it was when the browser takes it to the start of the new list', async () => {
    losesCaret = true;
    for (const [offset, typed] of [[0, '!Two'], [1, 'T!wo'], [3, 'Two!']] as const) {
      await load('<p>One</p><p>Two</p><p>Three</p>');
      caret(area.children[1].firstChild!, offset);
      tool('Lista con viñetas');
      type('!');
      expect(value()).toBe(`<p>One</p><ul><li>${typed}</li></ul><p>Three</p>`);
      await load('');
    }
  });

  it('undoes the change of a list into a task list, and the check of a task', async () => {
    await load('<ul><li>One</li><li>Two</li></ul>');
    caret(area.querySelector('li')!.firstChild!, 1);
    tool('Lista de tareas');
    const tasks = '<ul data-type="task"><li data-checked="false">One</li><li data-checked="false">Two</li></ul>';
    expect(value()).toBe(tasks);
    press('Enter');
    expect(value()).toContain('<li data-checked="true">One');
    press('z');
    expect(value()).toBe(tasks);
    press('z');
    expect(value()).toBe('<ul><li>One</li><li>Two</li></ul>');
  });

  it('undoes a run of typing at once, and starts another where the caret moves', async () => {
    await load('<p>ab</p>');
    caret(area.firstChild!.firstChild!, 2);
    type('c');
    type('d');
    caret(area.firstChild!.firstChild!, 0);
    type('x');
    type('y');
    expect(value()).toBe('<p>xyabcd</p>');
    expect(press('z').defaultPrevented).toBe(true);
    expect(value()).toBe('<p>abcd</p>');
    press('z');
    expect(value()).toBe('<p>ab</p>');
    press('z');
    expect(value()).toBe('<p>ab</p>');
    press('y');
    press('y');
    expect(value()).toBe('<p>xyabcd</p>');
    expect(document.getSelection()!.anchorOffset).toBe(2);
  });

  it('does not undo the text of a previous value over a new one, nor in a disabled editor', async () => {
    await load('<p>first</p>');
    caret(area.firstChild!.firstChild!, 5);
    type('!');
    await load('<p>second</p>');
    press('z');
    press('y');
    expect(value()).toBe('<p>second</p>');

    caret(area.firstChild!.firstChild!, 6);
    type('!');
    fixture.componentInstance.disabled.set(true);
    await settle();
    expect(press('z').defaultPrevented).toBe(false);
    change('<p>second</p>', 'historyUndo');
    expect(area.innerHTML).toBe('<p>second!</p>');
  });
});
