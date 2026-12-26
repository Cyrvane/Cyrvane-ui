import { Component, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrI18n,
  CyrSpreadsheetComponent,
  provideCyrvaneUi,
  type CyrMenuItem,
  type CyrSpreadsheetCell,
  type CyrSpreadsheetCellsChangeEvent,
  type CyrSpreadsheetData,
  type CyrSpreadsheetSheet,
} from '@cyrvane/ui';
import { CyrWorkbook, parseInput, type WbFormat } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { parseAddress, parseRange } from '@cyrvane/ui/spreadsheet/spreadsheet-address';

const EN: WbFormat = { locale: 'en-US', currency: 'USD' };

/** Cells from plain values; a text that starts with `=` is a formula. */
function cellsOf(values: Record<string, string | number | boolean | CyrSpreadsheetCell>): Record<string, CyrSpreadsheetCell> {
  return Object.fromEntries(
    Object.entries(values).map(([address, value]) => [
      address,
      typeof value === 'object' ? value : typeof value === 'string' && value.startsWith('=') ? { formula: value } : { value },
    ]),
  );
}

function sheetOf(values: Record<string, string | number | boolean | CyrSpreadsheetCell>, extra: Partial<CyrSpreadsheetSheet> = {}): CyrSpreadsheetData {
  return { sheets: [{ id: 's', name: 'Sheet1', cells: cellsOf(values), ...extra }] };
}

function book(values: Record<string, string | number | boolean | CyrSpreadsheetCell>, extra: Partial<CyrSpreadsheetSheet> = {}) {
  const wb = new CyrWorkbook(sheetOf(values, extra), () => new Date(2026, 0, 15));
  const sheet = wb.active;
  return {
    wb,
    sheet,
    range: (ref: string) => parseRange(ref)!,
    cell: (address: string) => wb.cell(sheet, parseAddress(address)!.row, parseAddress(address)!.col),
    show: (address: string) => wb.display(sheet, parseAddress(address)!.row, parseAddress(address)!.col, EN),
    type: (address: string, text: string, format = EN) => wb.setFromInput(sheet, parseAddress(address)!.row, parseAddress(address)!.col, text, format),
    editText: (address: string, format = EN) => wb.editText(sheet, parseAddress(address)!.row, parseAddress(address)!.col, format),
  };
}

@Component({
  imports: [CyrSpreadsheetComponent],
  template: `
    @if (visible()) {
      <cyr-spreadsheet
        ariaLabel="Sheet"
        [data]="data()"
        [readonly]="readonly()"
        [currency]="currency()"
        (dataChange)="reports.push($event)"
        (cellsChange)="changes.push($event)"
      />
    }
    <button type="button" id="outside">Outside</button>
  `,
})
class Host {
  readonly sheet = viewChild(CyrSpreadsheetComponent);
  readonly data = signal<CyrSpreadsheetData | null>(null);
  readonly readonly = signal(false);
  readonly currency = signal('USD');
  readonly visible = signal(true);
  readonly reports: CyrSpreadsheetData[] = [];
  readonly changes: CyrSpreadsheetCellsChangeEvent[] = [];
}

/** A spreadsheet on the page, handled with the keyboard and the clipboard as a user does. */
class Page {
  readonly host: Host;
  private clipboard = '';

  constructor(readonly fixture: ComponentFixture<Host>) {
    this.host = fixture.componentInstance;
  }

  static async open(data: CyrSpreadsheetData, setup: (host: Host) => void = () => undefined): Promise<Page> {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.data.set(data);
    setup(fixture.componentInstance);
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

  get sheet(): CyrSpreadsheetComponent {
    return this.host.sheet()!;
  }

  get grid(): HTMLElement {
    return this.fixture.nativeElement.querySelector('[role="grid"]');
  }

  get editor(): HTMLTextAreaElement {
    return this.fixture.nativeElement.querySelector('textarea');
  }

  get alert(): string | null {
    return this.fixture.nativeElement.querySelector('[role="alert"]')?.textContent.trim() ?? null;
  }

  async press(target: HTMLElement, key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await this.settle();
    return event;
  }

  async select(ref: string): Promise<void> {
    this.sheet.select(ref);
    this.sheet.focus();
    await this.settle();
  }

  /** Opens the editor of the active cell and, with a text, writes it there. */
  async edit(text?: string): Promise<void> {
    await this.press(this.grid, 'F2');
    if (text === undefined) return;
    this.editor.value = text;
    this.editor.dispatchEvent(new Event('input', { bubbles: true }));
    await this.settle();
  }

  async copy(cut = false): Promise<void> {
    const event = new Event(cut ? 'cut' : 'copy', { bubbles: true, cancelable: true });
    Object.assign(event, { clipboardData: { setData: (_: string, text: string) => (this.clipboard = text) } });
    this.grid.dispatchEvent(event);
    await this.settle();
  }

  async paste(text = this.clipboard): Promise<void> {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.assign(event, { clipboardData: { getData: () => text } });
    this.grid.dispatchEvent(event);
    await this.settle();
  }

  /** Runs a command of the cell menu by its label. */
  async menu(label: string): Promise<void> {
    const items = (this.sheet as unknown as { contextItems: () => CyrMenuItem[] }).contextItems();
    const item = items.find((entry) => entry.label === label && entry.visible !== false);
    if (!item) throw new Error(`No "${label}" in ${items.map((entry) => entry.label).join(', ')}`);
    item.command?.({ item, originalEvent: new Event('click') } as never);
    await this.settle();
  }

  async openFilter(): Promise<HTMLElement> {
    (this.grid.querySelector('[data-filter-button]') as HTMLElement).click();
    await this.settle();
    return [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].pop()!;
  }

  /** Values and formulas of the sheet on show. */
  cells(index = 0): Record<string, unknown> {
    const { cells } = this.sheet.getData().sheets[index];
    return Object.fromEntries(Object.entries(cells).map(([address, cell]) => [address, cell.formula ?? cell.value ?? null]));
  }

  value(address: string): unknown {
    return this.sheet.getData().sheets[0].cells[address]?.value;
  }
}

describe('editing a spreadsheet', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en-US' })] });
    // jsdom does no layout: without a size no cell is drawn.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('[role="dialog"]').forEach((element) => element.remove());
  });

  describe('copying a formula to several cells', () => {
    const rows = { A1: 1, B1: 10, C1: '=A1*B1', A2: 2, B2: 20, A3: 3, B3: 30, A4: 4, B4: 40 };
    const filled = { C1: '=A1*B1', C2: '=A2*B2', C3: '=A3*B3', C4: '=A4*B4' };

    it('moves the references of each row with Ctrl+D', async () => {
      const page = await Page.open(sheetOf(rows));
      await page.select('C1:C4');
      await page.press(page.grid, 'd', { ctrlKey: true });
      expect(page.cells()).toMatchObject(filled);
      expect(page.value('C4')).toBe(160);
    });

    it('moves the references of each cell when one is pasted over a selection', async () => {
      const page = await Page.open(sheetOf(rows));
      await page.select('C1');
      await page.copy();
      await page.select('C2:C4');
      await page.paste();
      expect(page.cells()).toMatchObject(filled);
    });

    it('moves the references of each column with Ctrl+R', async () => {
      const page = await Page.open(sheetOf({ A1: 1, B1: 2, C1: 3, A2: '=A1*2' }));
      await page.select('A2:C2');
      await page.press(page.grid, 'r', { ctrlKey: true });
      expect(page.cells()).toMatchObject({ A2: '=A1*2', B2: '=B1*2', C2: '=C1*2' });
    });

    it('moves the references from the active cell with Ctrl+Enter', async () => {
      const page = await Page.open(sheetOf({ A1: 1, A2: 2, A3: 3 }));
      await page.select('B1:B3');
      await page.edit('=A1*2');
      await page.press(page.editor, 'Enter', { ctrlKey: true });
      expect(page.cells()).toMatchObject({ B1: '=A1*2', B2: '=A2*2', B3: '=A3*2' });
    });

    it('takes the row or column before a single one with Ctrl+D and Ctrl+R', async () => {
      const page = await Page.open(sheetOf({ A1: 1, A2: 2, B1: '=A1*2' }));
      await page.select('B2');
      await page.press(page.grid, 'd', { ctrlKey: true });
      await page.select('C2');
      await page.press(page.grid, 'r', { ctrlKey: true });
      expect(page.cells()).toMatchObject({ B2: '=A2*2', C2: '=B2*2' });
    });

    it('keeps absolute references, and moves a block as one', () => {
      const { wb, sheet, range, cell } = book({ C1: '=A1*$B$1', D1: '=C1+1' });
      wb.paste(sheet, { row: 1, col: 2 }, wb.copyRange(sheet, range('C1:D1')), { row: 0, col: 2 }, { size: { rows: 3, cols: 2 } });
      expect(cell('C4')?.formula).toBe('=A4*$B$1');
      expect(cell('D4')?.formula).toBe('=C4+1');
    });
  });

  describe('confirming a cell without a change', () => {
    const languages = ['en-US', 'en-GB', 'es', 'es-AR', 'pt-BR', 'fr', 'fr-CH', 'de', 'de-CH', 'it', 'nl', 'sv', 'da', 'fi', 'pl', 'cs', 'hu', 'bg', 'hr', 'ru', 'uk', 'el', 'tr', 'he', 'ar', 'ar-EG', 'ar-SA', 'fa', 'hi', 'bn', 'th', 'id', 'ja', 'ko', 'zh-CN', 'zh-TW'];
    const samples: CyrSpreadsheetCell[] = [
      ...[46381, 36526, 45351].map((value) => ({ value, style: { format: 'date' } }) as const),
      ...[46381.5, 46381.430555555555, 46381 + 37_229 / 86_400, 46381.123456789].map((value) => ({ value, style: { format: 'datetime' } }) as const),
      { value: 46381.75, style: { format: 'date' } },
      ...[0.12345, 0.105, 1.23456, 1e-9, -0.5].map((value) => ({ value, style: { format: 'percent' } }) as const),
      ...[1.234, 21.375, 361733.09, 1e21, 0.1 + 0.2, 1234, 123456789012345680].flatMap((value) => [{ value }, { value, style: { format: 'currency' } }, { value, style: { format: 'number', decimals: 0 } }] as const),
      ...['00123', 'TRUE', '=A1', "'quoted", '12/25/2026', '10%', '1.234', ' x ', 'a\nb'].map((value) => ({ value })),
      { value: true },
    ];

    it('leaves every kind of value as it was, in every language', () => {
      for (const locale of languages) {
        for (const sample of samples) {
          const { sheet, wb, type, editText } = book({ A1: sample });
          const before = wb.cell(sheet, 0, 0);
          const text = editText('A1', { locale, currency: 'EUR' });
          type('A1', text, { locale, currency: 'EUR' });
          expect(wb.cell(sheet, 0, 0), `${locale} ${JSON.stringify(sample)} ${text}`).toBe(before);
        }
      }
    });

    it('gives a text that means the same value when it is typed in another cell', () => {
      for (const locale of languages) {
        const format = { locale, currency: 'EUR' };
        for (const { value, style } of samples) {
          if (typeof value !== 'number' || value === 46381.123456789) continue;
          const { editText } = book({ A1: { value, style } });
          const again = parseInput(editText('A1', format), format).value as number;
          expect(typeof again, `${locale} ${value} ${editText('A1', format)}`).toBe('number');
          expect(Math.abs(again - value), `${locale} ${value} ${editText('A1', format)}`).toBeLessThanOrEqual(Math.max(Math.abs(value) * 1e-14, style?.format?.startsWith('date') ? 1e-5 : 0));
        }
      }
    });

    it('does not report a change, nor write the cell, with F2 and Enter', async () => {
      const page = await Page.open(sheetOf({ A1: { value: 46381.5, style: { format: 'datetime' } }, A2: 5 }));
      await page.select('A1');
      await page.edit();
      await page.press(page.editor, 'Enter');
      expect(page.value('A1')).toBe(46381.5);
      expect(page.host.changes).toEqual([]);
    });

    it('keeps the line breaks of a text confirmed from the formula bar', async () => {
      const page = await Page.open(sheetOf({ A1: 'one\ntwo' }));
      const bar: HTMLInputElement = page.fixture.nativeElement.querySelector('input[aria-label="Formula"]');
      bar.focus();
      await page.settle();
      await page.press(bar, 'Enter');
      expect(page.value('A1')).toBe('one\ntwo');
    });

    it('still changes the date and time when they are edited', () => {
      const { type, cell } = book({ A1: { value: 46381.5, style: { format: 'datetime' } } });
      type('A1', '12/26/26, 1:30 PM');
      expect(cell('A1')?.value).toBeCloseTo(46382.5625, 9);
      type('A1', '2026-12-27 08:15:30');
      expect(cell('A1')?.value).toBeCloseTo(46383 + (8 * 3600 + 15 * 60 + 30) / 86_400, 9);
    });

    it('reads a percent with the decimal sign of the language', () => {
      const es = { locale: 'es', currency: 'EUR' };
      const { editText, type, cell } = book({ A1: { value: 0.12345, style: { format: 'percent' } } });
      expect(editText('A1', es)).toBe('12,345%');
      type('A1', '12,5%', es);
      expect(cell('A1')?.value).toBe(0.125);
    });

    it('sets numbers from code as they are, whatever the language', async () => {
      const page = await Page.open(sheetOf({}));
      TestBed.inject(CyrI18n).use(CYR_TEXTS_EN, 'es');
      await page.settle();
      page.sheet.setCell('A1', 1.234);
      page.sheet.setCell('A2', 21.375);
      page.sheet.setCell('A3', true);
      page.sheet.setCell('A4', '1.234');
      expect([page.value('A1'), page.value('A2'), page.value('A3'), page.value('A4')]).toEqual([1.234, 21.375, true, 1234]);
    });
  });

  describe('cutting, and rows a filter hides', () => {
    it('follows the cells that were cut when a row is inserted above them', async () => {
      const page = await Page.open(sheetOf({ A1: 'one', A2: 'two', A3: 'three' }));
      await page.select('A2');
      await page.copy(true);
      await page.select('A1');
      await page.menu('Insert row above');
      await page.select('C1');
      await page.paste();
      expect(page.cells()).toEqual({ A2: 'one', A4: 'three', C1: 'two' });
    });

    it('does not empty other cells when what was cut is not in its place', async () => {
      const page = await Page.open(sheetOf({ A1: 'c', A2: 'b', A3: 'a' }));
      await page.select('A1');
      await page.copy(true);
      await page.select('A1:A3');
      await page.menu('Sort A to Z');
      await page.select('C1');
      await page.paste();
      expect(page.cells()).toEqual({ A1: 'a', A2: 'b', A3: 'c', C1: 'c' });
    });

    it('does not empty other cells after an undo', async () => {
      const page = await Page.open(sheetOf({ A2: 'two' }));
      await page.select('A1');
      await page.menu('Insert row above');
      await page.select('A3');
      await page.copy(true);
      page.sheet.undo();
      await page.select('C1');
      await page.paste();
      expect(page.cells()).toEqual({ A2: 'two', C1: 'two' });
    });

    it('pastes a copied formula into a row inserted over it', async () => {
      const page = await Page.open(sheetOf({ A1: 1, A2: 2, B2: '=A2*$A$1' }));
      await page.select('B2');
      await page.copy();
      await page.select('A2');
      await page.menu('Insert row above');
      await page.select('B2');
      await page.paste();
      expect(page.cells()).toMatchObject({ B2: '=A2*$A$1', B3: '=A3*$A$1' });
    });

    const filtered = () => book({ A1: 'Name', A2: 'x', A3: 'hidden', A4: 'y', B2: 1, B3: 2, B4: 3 }, { filterRange: 'A1:B4', filters: { A: ['x', 'y'] } });

    it('clears, copies and formats only the rows on show', () => {
      const { wb, sheet, range, cell } = filtered();
      expect([...sheet.hiddenRows]).toEqual([2]);
      expect(wb.copyRange(sheet, range('A2:A4')).map(([item]) => item?.value)).toEqual(['x', 'y']);
      expect(wb.toDelimited(sheet, range('A2:B4'), '\t', EN)).toBe('x\t1\ny\t3');
      wb.styleRange(sheet, range('B2:B4'), { bold: true });
      expect([cell('B2')?.style?.bold, cell('B3')?.style, cell('B4')?.style?.bold]).toEqual([true, undefined, true]);
      wb.clearRange(sheet, range('B2:B4'));
      expect([cell('B2')?.value, cell('B3')?.value, cell('B4')?.value]).toEqual([null, 2, null]);
    });

    it('pastes and fills over the rows on show, with the right references', () => {
      const { wb, sheet, range, cell } = filtered();
      wb.paste(sheet, { row: 1, col: 2 }, [[{ value: null, formula: '=B1' }]], { row: 0, col: 2 }, { size: { rows: 2, cols: 1 } });
      expect([cell('C2')?.formula, cell('C3'), cell('C4')?.formula]).toEqual(['=B2', undefined, '=B4']);
      wb.fill(sheet, range('B2:B2'), range('B2:B4'), EN);
      expect([cell('B3')?.value, cell('B4')?.value]).toEqual([2, 1]);
      wb.fill(sheet, range('C2:C2'), range('C2:C6'), EN);
      expect([cell('C3'), cell('C4')?.formula, cell('C6')?.formula]).toEqual([undefined, '=B4', '=B6']);
    });

    it('deletes with the menu only the rows on show', async () => {
      const page = await Page.open(sheetOf({ A1: 'Name', A2: 'x', A3: 'hidden', A4: 'y', A5: 'x' }, { filterRange: 'A1:A5', filters: { A: ['x', 'y'] } }));
      await page.select('A2:A4');
      await page.menu('Delete 2 row(s)');
      expect(page.cells()).toEqual({ A1: 'Name', A2: 'hidden', A3: 'x' });
      page.sheet.undo();
      expect(page.cells()).toEqual({ A1: 'Name', A2: 'x', A3: 'hidden', A4: 'y', A5: 'x' });
    });
  });

  describe('rules and read-only cells', () => {
    const hours = { type: 'number', min: 0, max: 40 } as const;

    it('keeps the rule and the look of a cell when something is pasted, and refuses what the rule does not accept', async () => {
      const page = await Page.open(sheetOf({ A1: { value: 8, validation: hours, style: { bold: true, background: '#fde68a' } }, A2: { value: 9, validation: hours } }));
      await page.select('A1');
      await page.paste('-999');
      expect(page.value('A1')).toBe(8);
      expect(page.alert).toBe('Enter a value from 0 to 40.');
      await page.paste('12');
      await page.settle();
      expect(page.sheet.getData().sheets[0].cells['A1']).toEqual({ value: 12, validation: hours, style: { bold: true, background: '#fde68a' } });
    });

    it('checks each cell of a copied block, and keeps the rule of the ones pasted empty', () => {
      const { wb, sheet, cell } = book({ A1: { value: 1, validation: hours }, A2: { value: 2, validation: hours }, A3: { value: 3, validation: hours } });
      wb.paste(sheet, { row: 0, col: 0 }, [[{ value: 50 }], [{ value: 5 }], [undefined]], { row: 9, col: 0 }, { format: EN });
      expect([cell('A1')?.value, cell('A2')?.value, cell('A3')?.value]).toEqual([1, 5, null]);
      expect([1, 2, 3].map((n) => cell(`A${n}`)?.validation)).toEqual([hours, hours, hours]);
      expect(wb.lastProblem?.kind).toBe('range');
    });

    it('leaves a cell that was cut in its place when the rule of the other one refuses it', () => {
      const { wb, sheet, range, cell } = book({ A1: 99, B1: { value: 1, validation: hours } });
      wb.paste(sheet, { row: 0, col: 1 }, wb.copyRange(sheet, range('A1')), { row: 0, col: 0 }, { cut: { sheet, range: range('A1') } });
      expect([cell('A1')?.value, cell('B1')?.value]).toEqual([99, 1]);
    });

    it('does not lock the cells a read-only one is copied or filled into', () => {
      const { wb, sheet, range, cell } = book({ A1: { value: 'Fixed', readonly: true } });
      wb.paste(sheet, { row: 0, col: 1 }, wb.copyRange(sheet, range('A1')), { row: 0, col: 0 });
      wb.fill(sheet, range('A1'), range('A1:A2'), EN);
      expect([cell('B1')?.readonly, cell('A2')?.readonly, cell('A2')?.value]).toEqual([undefined, undefined, 'Fixed']);
    });

    it('does not empty read-only cells by merging, nor delete them with their row', async () => {
      const page = await Page.open(sheetOf({ A1: 'a', B1: { value: 'Fixed', readonly: true }, A2: 'b' }));
      const { wb, sheet, range, cell } = book({ A1: 'a', B1: { value: 'Fixed', readonly: true } });
      expect(wb.merge(sheet, range('A1:B1'))?.kind).toBe('readonly');
      expect([cell('B1')?.value, sheet.merges.length]).toEqual(['Fixed', 0]);
      await page.select('A1');
      await page.menu('Delete 1 row(s)');
      expect(page.cells()).toEqual({ A1: 'a', B1: 'Fixed', A2: 'b' });
      expect(page.alert).toBe('This cell is read-only.');
      await page.select('A2');
      await page.menu('Delete 1 row(s)');
      expect(page.cells()).toEqual({ A1: 'a', B1: 'Fixed' });
    });

    it('deletes a row of a table with the cells of its read-only columns, but not its titles, its totals or a read-only column', () => {
      const locked = (value: string | number) => ({ value, readonly: true });
      const { wb, sheet, cell } = book({
        A1: locked('Code'), B1: locked('Hours'), C1: locked('Cost'),
        A2: locked('T-1'), B2: 1, C2: { formula: '=B2*10', readonly: true },
        A3: locked('T-2'), B3: 2, C3: { formula: '=B3*10', readonly: true },
        A4: locked('Total'), B4: { formula: '=SUM(B2:B3)', readonly: true },
      });
      expect([wb.shift(sheet, 'row', 0, -1), wb.shift(sheet, 'row', 3, -1), wb.shift(sheet, 'row', 1, -3), wb.shift(sheet, 'col', 0, -1), wb.shift(sheet, 'col', 1, -1)].map((problem) => problem?.kind)).toEqual(Array(5).fill('readonly'));
      expect(wb.shift(sheet, 'row', 1, -1)).toBeNull();
      expect([cell('A2')?.value, cell('C2')?.formula, cell('B3')?.formula, wb.value(sheet, 2, 1)]).toEqual(['T-2', '=B2*10', '=SUM(B2:B2)', 2]);
    });

    it('sorts a read-only column with its rows, and not when a read-only cell would leave its place', () => {
      const locked = (value: string) => ({ value, readonly: true });
      const table = book({ A1: locked('T-3'), B1: 3, A2: locked('T-1'), B2: 1, A3: locked('T-2'), B3: 2 });
      expect(table.wb.sort(table.sheet, table.range('A1:B3'), 1, true, false)).toBeNull();
      expect(['A1', 'A2', 'A3'].map((address) => table.cell(address)?.value)).toEqual(['T-1', 'T-2', 'T-3']);
      const total = book({ A1: 'b', A2: locked('Total'), A3: 'a' });
      expect(total.wb.sort(total.sheet, total.range('A1:A3'), 0, true, false)?.kind).toBe('readonly');
      expect(['A1', 'A2', 'A3'].map((address) => total.cell(address)?.value)).toEqual(['b', 'Total', 'a']);
    });
  });

  describe('lists of allowed values', () => {
    const rule = (options: string[]) => ({ validation: { type: 'list', options } }) as const;

    it('accepts the options chosen from the list, as they are written', async () => {
      const page = await Page.open(sheetOf({ A1: rule(['0%', '10.5%', '21%']) }));
      const items = () => (page.sheet as unknown as { listItems: () => CyrMenuItem[] }).listItems();
      for (const [index, option] of ['0%', '10.5%', '21%'].entries()) {
        items()[index].command?.({} as never);
        await page.settle();
        expect(page.value('A1')).toBe(option);
        expect(page.alert).toBeNull();
      }
    });

    it('accepts options that look like another kind of value, and only them', () => {
      const { type, cell, editText } = book({ A1: rule(['001', '$20', '2.0', '2026-02-01', 'TRUE', '7', 'Done']) });
      for (const option of ['001', '$20', '2.0', '2026-02-01', 'Done']) {
        expect(type('A1', option)).toBeNull();
        expect(cell('A1')?.value).toBe(option);
        expect(editText('A1')).toBe(option);
      }
      expect(type('A1', '7')).toBeNull();
      expect(cell('A1')?.value).toBe(7);
      expect(type('A1', 'true')).toBeNull();
      expect(cell('A1')?.value).toBe(true);
      expect(type('A1', 'done')).toBeNull();
      expect(cell('A1')?.value).toBe('Done');
      expect(type('A1', '20')?.kind).toBe('list');
    });

    it('lets formulas calculate with an option that is a percent', () => {
      const { type, wb, sheet } = book({ A1: rule(['10.5%', '21%']), B1: 200, C1: '=B1*A1' });
      type('A1', '21%');
      expect(wb.value(sheet, 0, 2)).toBe(42);
    });
  });

  describe('filters', () => {
    const prices = () => sheetOf(
      { A1: 'Price', A2: { value: 10, style: { format: 'currency' } }, A3: { value: 20, style: { format: 'currency' } }, A4: { value: 1234.5, style: { format: 'currency' } } },
      { filterRange: 'A1:A4' },
    );
    const hidden = (page: Page) => [...(page.sheet as unknown as { workbook: CyrWorkbook }).workbook.active.hiddenRows].map((row) => row + 1);

    it('hides only the values that are not ticked, in another currency and language', async () => {
      TestBed.inject(CyrI18n).use(CYR_TEXTS_EN, 'de');
      const page = await Page.open(prices(), (host) => host.currency.set('EUR'));
      const panel = await page.openFilter();
      const box = [...panel.querySelectorAll<HTMLElement>('cyr-checkbox')].find((item) => item.textContent?.includes('20,00'))!;
      box.querySelector<HTMLElement>('input, [role="checkbox"]')!.click();
      await page.settle();
      [...panel.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Apply')!.click();
      await page.settle();
      expect(hidden(page)).toEqual([3]);
      // Saved as values, so it means the same to someone with another language.
      const saved = page.sheet.getData();
      expect([...saved.sheets[0].filters!['A']].sort()).toEqual(['10', '1234.5']);
      expect([...new CyrWorkbook(saved).active.hiddenRows]).toEqual([2]);
    });

    it('reads the filters saved with the text of the cells', () => {
      const saved = (shown: string[]) => ({ sheets: [{ ...prices().sheets[0], filters: { A: shown } }] });
      const open = (shown: string[], format?: WbFormat) => {
        const wb = new CyrWorkbook(saved(shown), undefined, format);
        return { rows: [...wb.active.hiddenRows].map((row) => row + 1), filters: wb.toData().sheets[0].filters };
      };
      const es = { locale: 'es', currency: 'EUR' };
      const text = new Intl.NumberFormat('es', { style: 'currency', currency: 'EUR' });
      expect(open([text.format(10), text.format(1234.5)], es)).toEqual({ rows: [3], filters: { A: ['10', '1234.5'] } });
      expect(open(['$10.00'], EN)).toEqual({ rows: [3, 4], filters: { A: ['10'] } });
      // Written in a language that cannot be told: every row is shown, instead of none.
      expect(open([text.format(10)], EN)).toEqual({ rows: [], filters: undefined });
      // A value that is not there any more is still a filter.
      expect(open(['99'], EN)).toEqual({ rows: [2, 3, 4], filters: { A: ['99'] } });
    });
  });

  describe('read-only spreadsheets', () => {
    it('offers no sorting in the filter panel, and does not undo or redo', async () => {
      const page = await Page.open(sheetOf({ A1: 'Name', A2: 'c', A3: 'a' }, { filterRange: 'A1:A3' }));
      page.sheet.setCell('A2', 'edited');
      await page.settle();
      page.host.readonly.set(true);
      await page.settle();
      await page.select('A2');
      const event = await page.press(page.grid, 'z', { ctrlKey: true });
      expect(event.defaultPrevented).toBe(false);
      expect(page.value('A2')).toBe('edited');
      page.sheet.undo();
      await page.press(page.grid, 'y', { ctrlKey: true });
      await page.press(page.grid, 'z', { ctrlKey: true, shiftKey: true });
      expect(page.value('A2')).toBe('c');
      const panel = await page.openFilter();
      expect(panel.textContent).toContain('Apply');
      expect(panel.textContent).not.toMatch(/Sort/);
      (page.sheet as unknown as { filterColumn: { set(col: number): void }; sortFilterColumn(up: boolean): void }).filterColumn.set(0);
      (page.sheet as unknown as { sortFilterColumn(up: boolean): void }).sortFilterColumn(true);
      expect(page.cells()).toEqual({ A1: 'Name', A2: 'c', A3: 'a' });
    });

    it('leaves without saving the edit that was open when it was locked', async () => {
      const page = await Page.open(sheetOf({ A1: 'x' }));
      await page.select('A1');
      await page.edit('late');
      page.host.readonly.set(true);
      await page.settle();
      await page.press(page.editor, 'Enter');
      expect(page.value('A1')).toBe('x');
      expect(document.activeElement).toBe(page.grid);
    });
  });

  describe('reporting the workbook', () => {
    it('reports the last edit when the spreadsheet leaves the page right after it', async () => {
      const page = await Page.open(sheetOf({ A1: 'x' }));
      page.sheet.setCell('A1', 'edited');
      page.host.visible.set(false);
      await page.settle();
      expect(page.host.reports.map((data) => data.sheets[0].cells['A1'].value)).toEqual(['edited']);
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(page.host.reports.length).toBe(1);
    });

    it('reports an edit as soon as the focus leaves, and never as part of the next workbook', async () => {
      const page = await Page.open(sheetOf({ A1: 'A' }));
      await page.select('A1');
      await page.edit('A edited');
      page.fixture.nativeElement.querySelector('#outside').focus();
      await page.settle();
      expect(page.host.reports.map((data) => data.sheets[0].cells['A1'].value)).toEqual(['A edited']);
      page.sheet.setCell('A2', 'more');
      page.host.data.set(sheetOf({ A1: 'B' }));
      await page.settle();
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(page.host.reports.length).toBe(1);
      expect(page.cells()).toEqual({ A1: 'B' });
    });
  });

  it('leaves Enter and Escape to the input method while a word is being composed', async () => {
    const page = await Page.open(sheetOf({}));
    await page.select('A1');
    await page.edit('にほん');
    for (const key of ['Enter', 'Escape', 'Tab', 'ArrowDown']) {
      const event = await page.press(page.editor, key, { isComposing: true });
      expect(event.defaultPrevented).toBe(false);
    }
    // Some browsers end the composition before this key, and mark it with the code of the input method.
    await page.press(page.editor, 'Enter', { keyCode: 229 } as KeyboardEventInit);
    expect(page.cells()).toEqual({});
    expect(page.editor.value).toBe('にほん');
    await page.press(page.editor, 'Enter');
    expect(page.cells()).toEqual({ A1: 'にほん' });
  });

  it('sorts the block around a cell without its titles', async () => {
    const page = await Page.open(sheetOf({ A1: 'Price', B1: 'Name', A2: 3, B2: 'c', A3: 1, B3: 'a', A4: 2, B4: 'b' }));
    await page.select('A3');
    await page.menu('Sort A to Z');
    expect(page.cells()).toEqual({ A1: 'Price', B1: 'Name', A2: 1, B2: 'a', A3: 2, B3: 'b', A4: 3, B4: 'c' });
  });
});
