import { Component, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CYR_TEXTS_EN, CyrSpreadsheetComponent, provideCyrvaneUi, type CyrMenuItem, type CyrSpreadsheetCell, type CyrSpreadsheetData, type CyrSpreadsheetSheet } from '@cyrvane/ui';

type Values = Record<string, string | number | CyrSpreadsheetCell>;

function sheetOf(name: string, values: Values, extra: Partial<CyrSpreadsheetSheet> = {}): CyrSpreadsheetSheet {
  const cells = Object.entries(values).map(([address, value]): [string, CyrSpreadsheetCell] => [address, typeof value === 'object' ? value : typeof value === 'string' && value.startsWith('=') ? { formula: value } : { value }]);
  return { id: name.toLowerCase(), name, cells: Object.fromEntries(cells), ...extra };
}

@Component({ imports: [CyrSpreadsheetComponent], template: `<div [attr.dir]="dir()"><cyr-spreadsheet ariaLabel="Sheet" [data]="data()" /></div>` })
class Host {
  readonly sheet = viewChild.required(CyrSpreadsheetComponent);
  readonly data = signal<CyrSpreadsheetData | null>(null);
  readonly dir = signal<string | null>(null);
}

/** What the tests reach of the component: the lists its menus show, by their labels. */
interface Menus {
  contextItems(): CyrMenuItem[];
  sheetItems(): CyrMenuItem[];
  fileItems(): CyrMenuItem[];
  freezeItems(): CyrMenuItem[];
}

/** A spreadsheet on the page. Its cells are where they are drawn without layout: 100 by 28, after a header of 50 by 28. */
class Page {
  private clipboard = '';

  constructor(readonly fixture: ComponentFixture<Host>) {}

  static async open(sheets: CyrSpreadsheetSheet[], dir: string | null = null): Promise<Page> {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.data.set({ sheets });
    fixture.componentInstance.dir.set(dir);
    document.body.appendChild(fixture.nativeElement);
    const page = new Page(fixture);
    await page.settle();
    return page;
  }

  async settle(): Promise<void> {
    this.fixture.detectChanges();
    await this.fixture.whenStable();
    this.fixture.detectChanges();
  }

  get root(): HTMLElement {
    return this.fixture.nativeElement;
  }

  get sheet(): CyrSpreadsheetComponent {
    return this.fixture.componentInstance.sheet();
  }

  get grid(): HTMLElement {
    return this.root.querySelector('[role="grid"]')!;
  }

  get editor(): HTMLTextAreaElement {
    return this.root.querySelector('textarea')!;
  }

  get editing(): boolean {
    return !this.editor.classList.contains('opacity-0');
  }

  get alert(): string | null {
    return this.root.querySelector('[role="alert"]')?.textContent?.trim() ?? null;
  }

  /** The address the name box shows. */
  get selected(): string {
    return this.root.querySelector<HTMLInputElement>('input[aria-label="Cell address"]')!.value;
  }

  private fire(type: string, row: number, col: number, init: MouseEventInit = {}): void {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: col < 0 ? 20 : 50 + col * 100 + 40, clientY: row < 0 ? 10 : 28 + row * 28 + 10, ...init });
    Object.assign(event, { pointerId: 1, pointerType: 'mouse' });
    this.grid.dispatchEvent(event);
  }

  /** Clicks a cell by its row and column from 0; -1 is their header. */
  async click(row: number, col: number, init: MouseEventInit = {}): Promise<void> {
    this.fire('pointerdown', row, col, init);
    this.fire('pointerup', row, col, init);
    await this.settle();
  }

  async drag(from: [number, number], to: [number, number]): Promise<void> {
    this.fire('pointerdown', ...from);
    this.fire('pointermove', ...to);
    this.fire('pointerup', ...to);
    await this.settle();
  }

  /** Right click: selects what is under the pointer when it has to, and opens the menu. */
  async rightClick(row: number, col: number): Promise<void> {
    this.fire('pointerdown', row, col, { button: 2 });
    this.fire('contextmenu', row, col, { button: 2 });
    await this.settle();
  }

  async press(key: string, init: KeyboardEventInit = {}): Promise<void> {
    (this.editing ? this.editor : this.grid).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
    await this.settle();
  }

  /** Types a text in the active cell, without confirming it. */
  async type(text: string): Promise<void> {
    if (!this.editing) await this.press(text[0]);
    this.editor.value = text;
    this.editor.setSelectionRange(text.length, text.length);
    this.editor.dispatchEvent(new Event('input', { bubbles: true }));
    await this.settle();
  }

  async copy(cut = false): Promise<string> {
    const event = new Event(cut ? 'cut' : 'copy', { bubbles: true, cancelable: true });
    Object.assign(event, { clipboardData: { setData: (_: string, text: string) => (this.clipboard = text) } });
    this.grid.dispatchEvent(event);
    await this.settle();
    return this.clipboard;
  }

  async paste(text = this.clipboard): Promise<void> {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.assign(event, { clipboardData: { getData: () => text } });
    this.grid.dispatchEvent(event);
    await this.settle();
  }

  items(menu: keyof Menus): string[] {
    return (this.sheet as unknown as Menus)[menu]().filter((item) => item.visible !== false && item.label).map((item) => item.label!);
  }

  async run(menu: keyof Menus, label: RegExp): Promise<void> {
    const item = (this.sheet as unknown as Menus)[menu]().find((entry) => entry.visible !== false && label.test(entry.label ?? ''));
    if (!item) throw new Error(`No ${label} in ${this.items(menu).join(', ')}`);
    item.command?.({ item, originalEvent: new Event('click') } as never);
    await this.settle();
  }

  async button(label: string): Promise<void> {
    this.root.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!.click();
    await this.settle();
  }

  /** Values and formulas of a sheet, by its name; empty cells are left out. */
  cells(name = 'One'): Record<string, unknown> {
    const sheet = this.sheet.getData().sheets.find((item) => item.name === name);
    return Object.fromEntries(Object.entries(sheet?.cells ?? {}).flatMap(([address, cell]) => (cell.formula || (cell.value ?? '') !== '' ? [[address, cell.formula ?? cell.value]] : [])));
  }

  value(address: string): unknown {
    return this.sheet.getData().sheets[0].cells[address]?.value;
  }
}

describe('using a spreadsheet', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en-US' })] });
    // jsdom does no layout: without a size no cell is drawn.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture ??= () => undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('[role="dialog"], [role="menu"]').forEach((element) => element.remove());
  });

  describe('a command while a cell is being edited', () => {
    const upTo10 = { type: 'number', max: 10 } as const;
    const prices = () => [
      sheetOf('One', { A1: 'Name', B1: 'Qty', A2: 'c', B2: { value: 3, validation: upTo10 }, A3: 'b', B3: { value: 2, validation: upTo10 }, A4: 'a', B4: { value: 1, validation: upTo10 } }, { filterRange: 'A1:B4' }),
      sheetOf('Two', { A1: 'two' }),
    ];
    const names = { A1: 'Name', B1: 'Qty' };
    /** Each command, what is left in the sheet when 7 was being typed in B4, and the sheet that gets shown. */
    const commands: [string, (page: Page) => Promise<void> | void, Record<string, unknown>][] = [
      ['adds a sheet', (page) => page.button('Add sheet'), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
      ['copies the sheet', (page) => page.run('sheetItems', /Duplicate/), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
      ['moves the sheet', (page) => page.run('sheetItems', /Move right/), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
      ['inserts a row above', (page) => page.run('contextItems', /Insert row above/), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A5: 'a', B5: 7 }],
      ['inserts a column', (page) => page.run('contextItems', /Insert column left/), { A1: 'Name', C1: 'Qty', A2: 'c', C2: 3, A3: 'b', C3: 2, A4: 'a', C4: 7 }],
      ['deletes its row', (page) => page.run('contextItems', /Delete.*row/), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2 }],
      ['clears its cell', (page) => page.run('contextItems', /Clear/), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a' }],
      ['sorts', (page) => page.run('contextItems', /Sort A/), { ...names, A2: 'b', B2: 2, A3: 'c', B3: 3, A4: 'a', B4: 7 }],
      ['takes the filter off', (page) => page.button('Remove filter'), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
      ['freezes rows', (page) => page.run('freezeItems', /first row/i), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
      ['selects from code', (page) => page.sheet.select('A1'), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
      ['redoes nothing', (page) => page.sheet.redo(), { ...names, A2: 'c', B2: 3, A3: 'b', B3: 2, A4: 'a', B4: 7 }],
    ];

    for (const [name, run, expected] of commands) {
      it(`${name} after writing what was typed in its cell`, async () => {
        const page = await Page.open(prices());
        await page.click(3, 1);
        await page.type('7');
        await run(page);
        await page.settle();
        expect([page.editing, page.cells()]).toEqual([false, expected]);
        await page.click(7, 7);
        expect([page.cells(), page.cells('Two')]).toEqual([expected, { A1: 'two' }]);
      });

      it(`${name} only when the cell accepts what was typed`, async () => {
        const page = await Page.open(prices());
        const before = page.sheet.getData();
        await page.click(3, 1);
        await page.type('99');
        await run(page);
        await page.settle();
        expect([page.editing, page.editor.value]).toEqual([true, '99']);
        expect(page.alert).toMatch(/^Enter a value/);
        expect(page.sheet.getData()).toEqual(before);
      });
    }

    it('sorts from the filter panel with what was typed in its row', async () => {
      const page = await Page.open(prices());
      await page.click(3, 1);
      await page.type('9');
      page.grid.querySelector<HTMLElement>('[data-filter-button]')!.click();
      await page.settle();
      const panel = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].pop()!;
      [...panel.querySelectorAll('button')].find((button) => button.textContent?.includes('Sort A'))!.click();
      await page.settle();
      expect(page.cells()).toEqual({ ...names, A2: 'a', B2: 9, A3: 'b', B3: 2, A4: 'c', B4: 3 });
    });

    it('goes with the sheet it is in when that one is deleted, and comes back with it', async () => {
      for (const [text, saved] of [['7', 7], ['99', 1]] as const) {
        const page = await Page.open([...prices()].reverse());
        await page.run('sheetItems', /Move right/);
        page.root.querySelector<HTMLElement>('[data-sheet="one"]')!.click();
        await page.settle();
        await page.click(3, 1);
        await page.type(text);
        await page.run('sheetItems', /Delete/);
        expect([page.editing, page.cells('Two')]).toEqual([false, { A1: 'two' }]);
        await page.click(5, 5);
        expect(page.cells('Two')).toEqual({ A1: 'two' });
        page.sheet.undo();
        expect(page.cells('One')['B4']).toBe(saved);
      }
    });

    it('is not written in the workbook or the CSV that takes the place of its own', async () => {
      const page = await Page.open(prices());
      await page.click(3, 1);
      await page.type('99');
      page.sheet.importCsv('x,y\n1,2\n3,4\n5,6');
      await page.settle();
      await page.click(7, 7);
      expect(page.cells()).toEqual({ A1: 'x', B1: 'y', A2: 1, B2: 2, A3: 3, B3: 4, A4: 5, B4: 6 });
      await page.click(3, 1);
      await page.type('draft');
      await page.run('fileItems', /New/);
      await page.click(7, 7);
      expect(page.sheet.getData().sheets.map((sheet) => Object.keys(sheet.cells))).toEqual([[]]);
    });

    it('is the step that undo takes back, and redo brings it again', async () => {
      const page = await Page.open([sheetOf('One', {})]);
      await page.click(0, 0);
      await page.type('first');
      await page.press('Enter');
      await page.type('second');
      page.sheet.undo();
      await page.settle();
      expect([page.editing, page.cells()]).toEqual([false, { A1: 'first' }]);
      page.sheet.redo();
      expect(page.cells()).toEqual({ A1: 'first', A2: 'second' });
      // What a cell does not accept is not a step.
      const checked = await Page.open(prices());
      checked.sheet.setCell('A5', 'kept');
      await checked.click(3, 1);
      await checked.type('99');
      checked.sheet.undo();
      await checked.settle();
      expect([checked.editing, checked.alert, checked.value('A5'), checked.value('B4')]).toEqual([false, null, 'kept', 1]);
    });

    it('does not open the menu of another sheet, nor rename it, before it is settled', async () => {
      const page = await Page.open(prices());
      await page.click(3, 1);
      await page.type('99');
      const tab = page.root.querySelector<HTMLElement>('[data-sheet="two"]')!;
      tab.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      await page.settle();
      expect(document.querySelector('[role="menu"]')).toBeNull();
      tab.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await page.settle();
      expect([page.root.querySelector('input[aria-label="Rename sheet"]'), page.sheet.getData().activeSheet, page.editing]).toEqual([null, 'one', true]);
    });

    it('goes on after a change of format from the toolbar', async () => {
      const page = await Page.open(prices());
      await page.click(3, 1);
      await page.type('7');
      await page.button('Bold');
      expect([page.editing, page.editor.value]).toEqual([true, '7']);
      await page.press('Enter');
      expect(page.sheet.getData().sheets[0].cells['B4']).toEqual({ value: 7, validation: upTo10, style: { bold: true } });
    });
  });

  describe('merged cells', () => {
    /** A1:C1 and A3:B4 joined; D9 adds up everything around them. */
    const merged = (values: Values = {}) => [sheetOf('One', { ...values, D9: '=SUM(A1:C8)' }, { merges: ['A1:C1', 'A3:B4'] })];
    const without = (page: Page) => Object.fromEntries(Object.entries(page.cells()).filter(([address]) => address !== 'D9'));

    it('are one step for the arrows, Enter and Tab', async () => {
      const page = await Page.open(merged());
      const walk: string[] = [];
      await page.click(1, 0);
      for (const key of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowDown']) {
        await page.press(key);
        walk.push(page.selected);
      }
      expect(walk).toEqual(['A1', 'D1', 'A1', 'A2', 'A3', 'C3', 'A3', 'A5']);
      await page.click(0, 1);
      await page.type('100');
      await page.press('Enter');
      await page.type('50');
      await page.press('Tab');
      await page.click(3, 1);
      await page.type('7');
      await page.press('Tab');
      expect([page.selected, without(page), page.value('D9')]).toEqual(['C3', { A1: 100, A2: 50, A3: 7 }, 157]);
    });

    it('grow the selection by one step of Shift and an arrow', async () => {
      const page = await Page.open(merged());
      await page.click(1, 0);
      const walk: string[] = [];
      for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp']) {
        await page.press(key, { shiftKey: true });
        walk.push(page.selected);
      }
      expect(walk).toEqual(['A2:B4', 'A2:B5', 'A2:B4', 'A2', 'A1:C2']);
    });

    it('are skipped where they are covered when Tab and Enter go around a selection, both ways', async () => {
      for (const [key, shiftKey, expected] of [
        ['Tab', false, { A1: 1, A2: 2, B2: 3, C2: 4, A3: 5, C3: 6, C4: 7 }],
        ['Tab', true, { A1: 1, C4: 2, C3: 3, A3: 4, C2: 5, B2: 6, A2: 7 }],
        ['Enter', false, { A1: 1, A2: 2, A3: 3, B2: 4, C2: 5, C3: 6, C4: 7 }],
        ['Enter', true, { A1: 1, C4: 2, C3: 3, C2: 4, B2: 5, A3: 6, A2: 7 }],
      ] as const) {
        const page = await Page.open(merged());
        page.sheet.select('A1:C4');
        await page.settle();
        for (let i = 1; i <= 7; i++) {
          await page.type(String(i));
          await page.press(key, { shiftKey });
        }
        expect(without(page), `${key} ${shiftKey}`).toEqual(expected);
      }
    });

    it('take one value when something is pasted, filled or confirmed over them', async () => {
      const cases: [string, (page: Page) => Promise<void>, Record<string, unknown>][] = [
        ['one value', async (page) => (await page.click(0, 1), page.paste('5')), { A1: 5, A2: 10 }],
        ['a copied cell', async (page) => (await page.click(1, 0), await page.copy(), await page.click(3, 1), page.paste()), { A2: 10, A3: 10 }],
        ['a cut cell', async (page) => (await page.click(1, 0), await page.copy(true), await page.click(3, 1), page.paste()), { A3: 10 }],
        ['a copied cell over everything', async (page) => (await page.click(1, 0), await page.copy(), page.sheet.select('A1:C4'), await page.settle(), page.paste()), { A1: 10, A2: 10, B2: 10, C2: 10, A3: 10, C3: 10, C4: 10 }],
        ['Ctrl+Enter', async (page) => (await page.click(0, 1), await page.type('8'), page.press('Enter', { ctrlKey: true })), { A1: 8, A2: 10 }],
        ['Ctrl+Enter over everything', async (page) => (page.sheet.select('A1:C4'), await page.settle(), await page.type('8'), page.press('Enter', { ctrlKey: true })), { A1: 8, A2: 8, B2: 8, C2: 8, A3: 8, C3: 8, C4: 8 }],
        ['Ctrl+D', async (page) => (await page.click(3, 1), page.press('d', { ctrlKey: true })), { A2: 10, A3: 10 }],
        ['a cell set from code', async (page) => (page.sheet.setCell('B1', 9), page.settle()), { A1: 9, A2: 10 }],
      ];
      for (const [name, run, expected] of cases) {
        const page = await Page.open(merged({ A2: 10 }));
        await run(page);
        expect(without(page), name).toEqual(expected);
        expect(page.sheet.getData().sheets[0].merges, name).toEqual(['A1:C1', 'A3:B4']);
        expect(page.value('D9'), name).toBe(Object.values(expected).reduce((sum: number, value) => sum + (value as number), 0));
      }
    });

    it('are filled as one cell with the handle', async () => {
      const page = await Page.open(merged({ A2: 10 }));
      await page.click(1, 0);
      const handle = page.root.querySelector<HTMLElement>('[data-fill-handle]')!;
      const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 150, clientY: 84 });
      handle.dispatchEvent(Object.assign(down, { pointerId: 1, pointerType: 'mouse' }));
      for (const type of ['pointermove', 'pointerup']) page.grid.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX: 90, clientY: 28 + 5 * 28 + 10 }), { pointerId: 1, pointerType: 'mouse' }));
      await page.settle();
      expect(without(page)).toEqual({ A2: 10, A3: 10, A5: 10, A6: 10 });
    });

    it('are separated when a block with more values takes their place, and not by its empty cells', async () => {
      const page = await Page.open(merged());
      await page.click(0, 0);
      await page.paste('1\t\t');
      expect([without(page), page.sheet.getData().sheets[0].merges]).toEqual([{ A1: 1 }, ['A1:C1', 'A3:B4']]);
      await page.paste('1\t2\t3');
      expect([without(page), page.sheet.getData().sheets[0].merges]).toEqual([{ A1: 1, B1: 2, C1: 3 }, ['A3:B4']]);
      page.sheet.undo();
      expect([without(page), page.sheet.getData().sheets[0].merges]).toEqual([{ A1: 1 }, ['A1:C1', 'A3:B4']]);
    });

    it('are copied and cleared as one cell', async () => {
      const page = await Page.open(merged({ A1: 'title', F6: 'beside' }));
      await page.click(0, 2);
      expect(await page.copy()).toBe('title');
      await page.click(5, 4);
      await page.paste();
      expect(without(page)).toEqual({ A1: 'title', E6: 'title', F6: 'beside' });
      await page.click(0, 2);
      await page.press('Backspace');
      expect([page.editing, page.editor.value]).toEqual([true, '']);
    });

    it('are named by their first cell when they are pointed at in a formula', async () => {
      const page = await Page.open(merged({ A1: 100, A3: 1 }));
      await page.click(6, 6);
      await page.type('=');
      await page.click(0, 1);
      expect(page.editor.value).toBe('=A1');
      await page.type('=A1+SUM(');
      await page.drag([0, 2], [3, 0]);
      expect(page.editor.value).toBe('=A1+SUM(A1:C4');
      await page.press('Enter');
      expect(page.value('G7')).toBe(201);
    });
  });

  describe('the menu of a header', () => {
    const letters = () => [sheetOf('One', Object.fromEntries(['A', 'B', 'C', 'D', 'E'].flatMap((col) => [1, 2, 3, 4].map((row) => [`${col}${row}`, `${col}${row}`]))))];
    const row = (page: Page, n: number) => ['A', 'B', 'C', 'D', 'E'].map((col) => page.cells()[`${col}${n}`]);

    it('acts on the column or the row under the pointer, not on the active cell', async () => {
      const page = await Page.open(letters());
      await page.click(0, 0);
      await page.rightClick(-1, 3);
      expect(page.selected).toBe('D1:D1000');
      expect(page.items('contextItems').filter((label) => /row|column/.test(label))).toEqual(['Insert column left', 'Insert column right', 'Delete 1 column(s)']);
      await page.run('contextItems', /Delete.*column/);
      expect(row(page, 1)).toEqual(['A1', 'B1', 'C1', 'E1', undefined]);
      await page.click(0, 0);
      await page.rightClick(2, -1);
      expect(page.selected).toBe('A3:Y3');
      await page.run('contextItems', /Delete.*row/);
      expect([row(page, 3)[0], row(page, 4)[0]]).toEqual(['A4', undefined]);
    });

    it('keeps the columns selected when it is opened on one of them, and a cell of the column is not one', async () => {
      const page = await Page.open(letters());
      await page.click(-1, 1);
      await page.click(-1, 2, { shiftKey: true });
      await page.rightClick(-1, 1);
      expect(page.selected).toBe('B1:C1000');
      await page.rightClick(-1, 4);
      expect(page.selected).toBe('E1:E1000');
      await page.click(1, 3);
      await page.rightClick(-1, 3);
      expect(page.selected).toBe('D1:D1000');
      await page.rightClick(-1, -1);
      expect(page.selected).toBe('A1:Z1000');
      await page.rightClick(1, 1);
      expect(page.selected).toBe('A1:Z1000');
    });

    it('takes one column under a title merged over several', async () => {
      const [sheet] = letters();
      const page = await Page.open([{ ...sheet, merges: ['A1:E1'], cells: { ...sheet.cells, B1: {}, C1: {}, D1: {}, E1: {} } }]);
      await page.rightClick(-1, 2);
      expect(page.selected).toBe('C1:C1000');
      await page.run('contextItems', /Delete.*column/);
      expect([row(page, 2), page.cells()['A1'], page.sheet.getData().sheets[0].merges]).toEqual([['A2', 'B2', 'D2', 'E2', undefined], 'A1', ['A1:D1']]);
    });

    it('confirms what was being typed first, and does not open when it cannot', async () => {
      const [sheet] = letters();
      const page = await Page.open([{ ...sheet, cells: { ...sheet.cells, B3: { value: 1, validation: { type: 'number', max: 10 } } } }]);
      await page.click(2, 1);
      await page.type('99');
      await page.rightClick(0, 0);
      expect([document.querySelector('[role="menu"]'), page.editing, page.selected]).toEqual([null, true, 'B3']);
      await page.type('5');
      await page.rightClick(0, 0);
      expect([!!document.querySelector('[role="menu"]'), page.editing, page.selected, page.value('B3')]).toEqual([true, false, 'A1', 5]);
    });
  });

  describe('on a page from right to left', () => {
    it('keeps the grid, its editor and its headers in one direction', async () => {
      const page = await Page.open([sheetOf('One', { A1: 'اسم', B1: 5 })], 'rtl');
      const direction = (element: Element) => element.closest('[dir]')?.getAttribute('dir');
      expect([direction(page.grid), direction(page.root.querySelector('[role="toolbar"]')!), direction(page.root.querySelector('[role="tablist"]')!)]).toEqual(['ltr', 'rtl', 'rtl']);
      expect(direction(page.editor.parentElement!)).toBe('ltr');
      // What is written keeps the direction of its own text.
      expect([page.editor.dir, page.root.querySelector<HTMLInputElement>('input[aria-label="Formula"]')!.dir]).toEqual(['auto', 'auto']);
    });

    it('moves along the tabs and the toolbar the way they are drawn', async () => {
      const page = await Page.open([sheetOf('One', {}), sheetOf('Two', {}), sheetOf('Three', {})], 'rtl');
      // jsdom does not work out the direction an element takes from the page.
      page.root.querySelector<HTMLElement>('cyr-spreadsheet')!.style.direction = 'rtl';
      const tab = () => page.root.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')!;
      const press = async (key: string) => (tab().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })), page.settle());
      await press('ArrowLeft');
      expect(page.sheet.getData().activeSheet).toBe('two');
      await press('ArrowRight');
      expect(page.sheet.getData().activeSheet).toBe('one');
      await page.run('sheetItems', /Move left/);
      expect(page.sheet.getData().sheets.map((sheet) => sheet.name)).toEqual(['Two', 'One', 'Three']);
    });
  });
});
