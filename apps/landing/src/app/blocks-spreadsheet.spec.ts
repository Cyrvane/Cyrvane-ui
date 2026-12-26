import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CYR_TEXTS_EN, CyrSpreadsheetComponent, provideCyrvaneUi } from '@cyrvane/ui';
import { type CyrWorkbook } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { parseAddress, parseRange } from '@cyrvane/ui/spreadsheet/spreadsheet-address';
import { SpreadsheetBudgetBlock } from '@cyrvane/blocks/spreadsheet-budget/spreadsheet-budget.block';
import { SpreadsheetPriceEditorBlock } from '@cyrvane/blocks/spreadsheet-price-editor/spreadsheet-price-editor.block';
import { SpreadsheetTimesheetBlock } from '@cyrvane/blocks/spreadsheet-timesheet/spreadsheet-timesheet.block';

describe('spreadsheet blocks', () => {
  // jsdom draws no modal dialogs.
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  async function render<T>(type: Type<T>) {
    await TestBed.configureTestingModule({
      imports: [type],
      providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const sheet = fixture.debugElement.query(By.directive(CyrSpreadsheetComponent)).componentInstance as CyrSpreadsheetComponent;
    const { workbook: wb, changed } = sheet as unknown as { workbook: CyrWorkbook; changed: () => void };
    /** Runs what a menu of the sheet does, and waits for the sheet to report it. */
    const act = async (change: () => void) => {
      change();
      changed.call(sheet);
      await new Promise((resolve) => setTimeout(resolve, 260));
      fixture.detectChanges();
    };
    /** Sorts from the button of a column title, over the range the filter covers. */
    const sortBy = (title: string, ascending = true) => act(() => wb.sort(wb.active, wb.active.filterRange!, parseAddress(find(title))!.col, ascending, true));
    const cells = () => sheet.getData().sheets[0].cells;
    const find = (text: string) => Object.entries(cells()).find(([, cell]) => cell.value === text)![0];
    const rowOf = (text: string) => find(text).replace(/\D+/, '');
    const button = (text: string) => [...root.querySelectorAll('button')].find((item) => item.textContent?.replace(/\s+/g, ' ').trim().startsWith(text) && !item.closest('cyr-spreadsheet'))!;
    const press = async (text: string) => {
      fixture.detectChanges();
      button(text).click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const cards = () => Object.fromEntries([...root.querySelectorAll('cyr-stat-card')].map((card) => card.textContent!.replace(/\s+/g, ' ').trim()).map((text) => [text.replace(/[\s$-]*[\d,.]+.*$/, ''), text.replace(/^[^\d$-]*/, '')]));
    return { fixture, block: fixture.componentInstance as unknown as Record<string, any>, root, sheet, wb, act, sortBy, cells, rowOf, button, press, cards };
  }

  describe('price editor', () => {
    const changes = (block: Record<string, any>) => (block['changes']() as { name: string; current: number; next: number }[]).map(({ name, current, next }) => `${name}: ${current} -> ${next}`);

    it('keeps each product with its cost and price when the sheet is sorted by a filter', async () => {
      const { block, sortBy, cells, rowOf } = await render(SpreadsheetPriceEditorBlock);
      await sortBy('Product');
      const row = rowOf('Burr grinder');
      expect([cells()[`A${row}`].value, cells()[`D${row}`].value, cells()[`E${row}`].value]).toEqual(['SKU-1012', 68, 129]);
      expect(changes(block)).toEqual([]);
    });

    it('saves a price typed after sorting to the product of that row', async () => {
      const { block, sheet, act, sortBy, rowOf } = await render(SpreadsheetPriceEditorBlock);
      await sortBy('Product', false);
      await act(() => sheet.setCell(`F${rowOf('Burr grinder')}`, 135));
      expect(changes(block)).toEqual(['Burr grinder: 129 -> 135']);
      block['save']();
      expect(block['products']().filter((product: { price: number }) => product.price === 135).map((product: { name: string }) => product.name)).toEqual(['Burr grinder']);
    });

    it('lists no change after rows and columns are inserted or deleted, nor after undoing it', async () => {
      const { block, sheet, wb, act } = await render(SpreadsheetPriceEditorBlock);
      await act(() => wb.shift(wb.active, 'row', 1, -1));
      expect(changes(block)).toEqual([]);
      await act(() => sheet.undo());
      expect(changes(block)).toEqual([]);
      await act(() => wb.shift(wb.active, 'row', 4, 2));
      await act(() => wb.shift(wb.active, 'col', 1, 1));
      expect(changes(block)).toEqual([]);
    });

    it('writes the bulk change and the discard in the row and column where each product is now', async () => {
      const { block, wb, act, sortBy, cells, rowOf, press } = await render(SpreadsheetPriceEditorBlock);
      await sortBy('Product');
      await act(() => wb.shift(wb.active, 'col', 1, 1));
      block['category'].set('Tea');
      block['apply'](new Event('submit'));
      expect(changes(block)).toHaveLength(5);
      expect(changes(block)).toContain('Matcha, 30 g: 19 -> 19.95');
      expect(cells()[`G${rowOf('Matcha, 30 g')}`].value).toBe(19.95);
      await press('Discard');
      expect(changes(block)).toEqual([]);
      expect(cells()[`G${rowOf('Matcha, 30 g')}`].value).toBe(19);
    });

    it('counts a product once when its row is pasted again', async () => {
      const { block, sheet, wb, act } = await render(SpreadsheetPriceEditorBlock);
      await act(() => wb.shift(wb.active, 'row', 2, 1));
      await act(() => wb.paste(wb.active, { row: 2, col: 0 }, wb.copyRange(wb.active, parseRange('A2:H2')!), { row: 1, col: 0 }));
      await act(() => sheet.setCell('F3', 30));
      expect(changes(block)).toEqual(['House blend, 1 kg: 24 -> 30']);
    });

    it('never takes the price of a row that mixes two products', async () => {
      const { block, sheet, wb, act } = await render(SpreadsheetPriceEditorBlock);
      // The first two columns sorted on their own leave names beside the prices of others.
      await act(() => wb.sort(wb.active, parseRange('A1:B25')!, 1, true, true));
      expect(changes(block)).toEqual([]);
      await act(() => sheet.setCell('F2', 99));
      expect(changes(block)).toEqual([]);
    });

    it('keeps a price above zero whatever the amount taken off', async () => {
      const { block } = await render(SpreadsheetPriceEditorBlock);
      block['kind'].set('amount');
      block['amount'].set(-5);
      block['apply'](new Event('submit'));
      const list = block['changes']() as { name: string; next: number }[];
      expect(list.filter((change) => change.next <= 0)).toEqual([]);
      expect(list.find((change) => change.name === 'Dark chocolate bar')!.next).toBe(0.01);
      expect((block['lowMargin']() as { name: string }[]).map((change) => change.name)).toContain('Dark chocolate bar');
    });

    it('does not save while a price typed by hand is zero or less', async () => {
      const { fixture, block, root, sheet, act } = await render(SpreadsheetPriceEditorBlock);
      await act(() => sheet.setCell('F2', '=E2-100'));
      expect(changes(block)).toEqual(['House blend, 1 kg: 24 -> -76']);
      expect((block['lowMargin']() as unknown[]).length).toBe(1);
      block['reviewing'].set(true);
      fixture.detectChanges();
      expect(root.querySelector('[role="alert"]')!.textContent).toContain('A price is an amount above zero.');
      expect([...root.querySelectorAll('button')].find((item) => item.textContent?.includes('Save 1 price'))!.disabled).toBe(true);
      block['save']();
      expect(block['products']()[0].price).toBe(24);
    });

    it('takes an emptied new price as no change', async () => {
      const { block, sheet, act } = await render(SpreadsheetPriceEditorBlock);
      await act(() => sheet.setCell('F2', null));
      expect(changes(block)).toEqual([]);
    });

    for (const rounding of ['ninety-nine', 'whole']) {
      it(`never turns a cut into a rise, or a rise into a cut, with the ${rounding} rounding`, async () => {
        const { block, cells } = await render(SpreadsheetPriceEditorBlock);
        block['rounding'].set(rounding);
        for (const amount of [-5, 5, -40, 40]) {
          block['amount'].set(amount);
          block['apply'](new Event('submit'));
          for (let row = 2; row <= 25; row++) {
            const { [`E${row}`]: current, [`F${row}`]: next } = cells();
            const [from, to] = [current.value as number, next.value as number];
            expect(amount > 0 ? to >= from : to <= from, `${amount}%: ${from} -> ${to}`).toBe(true);
            expect(Math.round(to * 100) % 100).toBe(rounding === 'whole' ? 0 : 99);
          }
        }
      });
    }

    it('rounds to the nearest price that ends in .99', async () => {
      const { block, cells } = await render(SpreadsheetPriceEditorBlock);
      block['rounding'].set('ninety-nine');
      block['amount'].set(-5);
      block['apply'](new Event('submit'));
      // 24 less 5% is 22.80, and 9.50 less 5% is 9.03.
      expect([cells()['F2'].value, cells()['F6'].value]).toEqual([22.99, 8.99]);
    });
  });

  describe('timesheet', () => {
    const people = (block: Record<string, any>, cells: Record<string, { value?: unknown }>) => {
      const hours: Record<string, number> = {};
      for (let row = 2; row <= 10; row++) hours[String(cells[`A${row}`].value)] = (hours[String(cells[`A${row}`].value)] ?? 0) + (cells[`K${row}`].value as number);
      return hours;
    };

    it('keeps the hours of each person when the sheet is sorted by a filter', async () => {
      const { block, sortBy, cells } = await render(SpreadsheetTimesheetBlock);
      const before = people(block, cells());
      const stats = block['stats']();
      await sortBy('Person', false);
      expect(cells()['A2'].value).toBe('Emma Novak');
      expect(people(block, cells())).toEqual(before);
      expect(block['stats']()).toEqual({ ...stats, over: expect.arrayContaining(stats.over) });
    });

    it('adds up the same hours after inserting rows and columns, and fewer after deleting an entry', async () => {
      const { block, wb, act, cells } = await render(SpreadsheetTimesheetBlock);
      const stats = block['stats']();
      await act(() => wb.shift(wb.active, 'row', 3, 2));
      await act(() => wb.shift(wb.active, 'col', 2, 1));
      expect(block['stats']()).toEqual(stats);
      const first = cells()['L2'].value as number;
      await act(() => wb.shift(wb.active, 'row', 1, -1));
      expect(block['stats']().total).toBe(stats.total - first);
    });

    it('submits the hours typed just before', async () => {
      const { block, sheet } = await render(SpreadsheetTimesheetBlock);
      const { total } = block['stats']();
      const before = (sheet.getData().sheets[0].cells['D2']?.value as number | undefined) ?? 0;
      sheet.setCell('D2', 9);
      block['submit']();
      expect(block['stats']().total).toBe(total - before + 9);
    });
  });

  describe('budget', () => {
    it('reads the totals wherever the rows and columns move', async () => {
      const { cards, wb, sheet, act } = await render(SpreadsheetBudgetBlock);
      const start = cards();
      expect(start).toMatchObject({ 'Budget to date': '$414,600', Spent: '$418,190' });
      await act(() => wb.shift(wb.active, 'row', 5, 1));
      expect(cards()).toEqual(start);
      await act(() => wb.shift(wb.active, 'col', 0, 1));
      expect(cards()).toEqual(start);
      await act(() => sheet.undo());
      expect(cards()).toEqual(start);
    });

    it('drops a deleted category from the figures', async () => {
      const { block, wb, act, rowOf } = await render(SpreadsheetBudgetBlock);
      expect(block['summary']().over).toContain('Marketing');
      const { spent } = block['summary']();
      await act(() => wb.shift(wb.active, 'row', Number(rowOf('Marketing')) - 1, -1));
      expect(block['summary']().over).not.toContain('Marketing');
      expect(block['summary']().spent).toBe(spent - 59500);
    });

    it('adds up the categories when the total row is deleted', async () => {
      const { block, wb, act, rowOf } = await render(SpreadsheetBudgetBlock);
      const { budget, spent, left } = block['summary']();
      await act(() => wb.shift(wb.active, 'row', Number(rowOf('Total')) - 1, -1));
      expect(block['summary']()).toMatchObject({ budget, spent, left });
    });
  });
});
