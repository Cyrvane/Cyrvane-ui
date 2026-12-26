import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';
import { CartPageBlock } from '@cyrvane/blocks/cart-page/cart-page.block';
import { CheckoutBlock } from '@cyrvane/blocks/checkout/checkout.block';
import { DataTableInventoryBlock } from '@cyrvane/blocks/data-table-inventory/data-table-inventory.block';
import { InvoiceEditorBlock } from '@cyrvane/blocks/invoice-editor/invoice-editor.block';
import { InvoiceListBlock } from '@cyrvane/blocks/invoice-list/invoice-list.block';
import { OrderTrackingBlock } from '@cyrvane/blocks/order-tracking/order-tracking.block';
import { PosBlock } from '@cyrvane/blocks/pos/pos.block';
import { ProductEditorBlock } from '@cyrvane/blocks/product-editor/product-editor.block';
import { ProductListBlock } from '@cyrvane/blocks/product-list/product-list.block';
import { ProductListSidebarBlock } from '@cyrvane/blocks/product-list-sidebar/product-list-sidebar.block';

/** The members a template uses are protected; the tests call them as the template does. */
type Members = Record<string, any>;

describe('commerce blocks', () => {
  // jsdom draws no modal dialogs.
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  afterEach(() => vi.useRealTimers());

  async function render<T>(type: Type<T>) {
    await TestBed.configureTestingModule({
      imports: [type],
      providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const text = (selector?: string) => (selector ? root.querySelector(selector) : root)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const button = (name: string) =>
      [...root.querySelectorAll('button')].find((item) => item.getAttribute('aria-label') === name || item.textContent?.replace(/\s+/g, ' ').trim() === name)!;
    const press = (name: string) => {
      fixture.detectChanges();
      button(name).click();
      fixture.detectChanges();
    };
    /** Lets time pass for the waits of the block, which stand in for a server. */
    const pass = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    };
    return { fixture, block: fixture.componentInstance as unknown as Members, root, text, button, press, pass };
  }

  const submit = () => new Event('submit', { cancelable: true });
  const fakeTime = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

  describe('point of sale', () => {
    async function openSale() {
      const page = await render(PosBlock);
      fakeTime();
      const { block } = page;
      const register = () => ({ sales: block['sales'](), cash: block['cashTaken'](), other: block['otherTaken']() });
      return { ...page, register };
    }

    it('charges a card once when the payment is closed and opened again during the charge', async () => {
      const { fixture, block, press, pass, register, text } = await openSale();
      const before = register();
      press('Charge $16.72');
      press('Card');
      press('Charge card $16.72');
      await pass(300);
      expect(block['canClose']()).toBe(false);
      // Closed from outside all the same, and charged again.
      block['paying'].set(false);
      fixture.detectChanges();
      block['openPay']();
      void block['takeTender']();
      await pass(2000);
      expect(register()).toEqual({ sales: before.sales + 1, cash: before.cash, other: 1285.12 });
      expect(block['lines']()).toEqual([]);
      expect(text('dialog')).toContain('Paid $16.72');
      void block['takeTender']();
      await pass(2000);
      expect(register().sales).toBe(before.sales + 1);
    });

    it('shows the receipt of a charge that ends with the payment closed, and leaves the ticket empty', async () => {
      const { block, press, pass } = await openSale();
      press('Charge $16.72');
      press('Card');
      press('Charge card $16.72');
      block['paying'].set(false);
      await pass(1300);
      expect(block['paying']()).toBe(true);
      expect(block['receipt']()).toMatchObject({ total: 16.72, methods: 'Card' });
      expect(block['lines']()).toEqual([]);
    });

    it('takes a double press on cash as one payment', async () => {
      const { block, press, pass, register } = await openSale();
      const before = register();
      press('Charge $16.72');
      block['amount'].set(5);
      void block['takeTender']();
      void block['takeTender']();
      await pass(1000);
      expect(block['tenders']()).toEqual([{ method: 'Cash', amount: 5 }]);
      expect(block['remaining']()).toBe(11.72);
      expect(register()).toEqual(before);
    });

    it('records the method the charge started with', async () => {
      const { block, press, pass, register } = await openSale();
      const before = register();
      press('Charge $16.72');
      press('Card');
      press('Charge card $16.72');
      press('Cash');
      block['method'].set('Cash');
      await pass(1300);
      expect(block['receipt']().methods).toBe('Card');
      expect(register().cash).toBe(before.cash);
    });

    it('keeps the payments taken with the sale, and its ticket as it is, until it is paid', async () => {
      const { block, press, pass, button, text, register } = await openSale();
      const before = register();
      press('Charge $16.72');
      press('Card');
      block['amount'].set(5);
      press('Charge card $5.00');
      await pass(1300);
      block['paying'].set(false);
      await pass(0);
      expect(text('aside dl')).toContain('Left to pay$11.72');
      for (const name of ['Hold', 'Clear the sale', 'One less Flat white', 'One more Flat white', 'Remove Flat white', 'Close register']) {
        expect(button(name).disabled, name).toBe(true);
      }
      block['query'].set('7521');
      block['scan'](submit());
      expect(block['lines']()).toHaveLength(2);
      expect(block['lines']()[1].quantity).toBe(1);
      press('Charge $11.72');
      expect(block['amount']()).toBe(11.72);
      press('Take $11.72');
      await pass(500);
      expect(register()).toEqual({ sales: before.sales + 1, cash: 424.47, other: 1273.4 });
    });

    it('gives back a payment and lets the ticket change again', async () => {
      const { block, press, pass, button, register } = await openSale();
      const before = register();
      press('Charge $16.72');
      press('Card');
      block['amount'].set(5);
      press('Charge card $5.00');
      await pass(1300);
      press('Give back the card payment of $5.00');
      expect(block['remaining']()).toBe(16.72);
      expect(register()).toEqual(before);
      block['paying'].set(false);
      await pass(0);
      expect(button('One more Flat white').disabled).toBe(false);
    });

    it('gives the change of a split payment from the drawer', async () => {
      const { block, press, pass, register } = await openSale();
      press('Charge $16.72');
      press('Card');
      block['amount'].set(6.72);
      press('Charge card $6.72');
      await pass(1300);
      press('Cash');
      block['amount'].set(20);
      press('Take $20.00');
      await pass(500);
      expect(block['receipt']()).toMatchObject({ total: 16.72, change: 10 });
      expect(register()).toMatchObject({ cash: 422.75, other: 1275.12 });
    });
  });

  describe('checkout', () => {
    const ADDRESS = { first: 'Ana', last: 'Ortiz', street: '1450 Harbor Street', unit: '', city: 'Portland', state: 'Oregon', zip: '97209', phone: '(503) 555-0142' };

    async function toPayment() {
      const page = await render(CheckoutBlock);
      const { fixture, block } = page;
      block['contact'].set({ email: 'ana@example.com', news: false });
      block['next'](submit(), 'contact');
      await fixture.whenStable();
      block['address'].set(ADDRESS);
      block['next'](submit(), 'delivery');
      await fixture.whenStable();
      expect(block['open']()).toBe('payment');
      block['method'].set('later');
      fakeTime();
      return page;
    }

    it('goes back to the delivery when its address was emptied', async () => {
      const { block, pass, text } = await toPayment();
      block['open'].set('delivery');
      block['address'].set({ ...ADDRESS, street: '', city: '', zip: '' });
      block['open'].set('contact');
      block['next'](submit(), 'contact');
      await pass(0);
      expect(block['open']()).toBe('delivery');
      expect(block['done']().has('delivery')).toBe(false);
      // The same if the payment is on screen for any other reason.
      block['open'].set('payment');
      void block['place'](submit());
      await pass(2000);
      expect(block['order']()).toBeNull();
      expect(block['open']()).toBe('delivery');
      expect(text()).toContain('Enter the street and number.');
    });

    it('needs a valid contact, a delivery choice and a card to place the order', async () => {
      const { block, pass } = await toPayment();
      const refused = async (section: string) => {
        block['open'].set('payment');
        void block['place'](submit());
        await pass(2000);
        expect(block['order']()).toBeNull();
        expect(block['open']()).toBe(section);
      };
      block['contact'].set({ email: 'ana', news: false });
      await refused('contact');
      block['contact'].set({ email: 'ana@example.com', news: false });
      block['speed'].set('');
      await refused('delivery');
      block['speed'].set('standard');
      block['method'].set('card');
      await refused('payment');
      block['method'].set('later');
      void block['place'](submit());
      await pass(2000);
      expect(block['order']()).toMatchObject({ address: ADDRESS, mode: 'ship' });
    });

    it('charges the total that was on screen when the payment started', async () => {
      const { block, press, pass, button, text } = await toPayment();
      press('Place order · $342.07');
      await pass(300);
      expect(button('Remove Merino crewneck').disabled).toBe(true);
      expect(button('Edit delivery').disabled).toBe(true);
      block['setQuantity']('l1', 10);
      block['address'].set({ ...ADDRESS, first: 'Someone else' });
      await pass(1000);
      expect(text()).toContain('Thanks, Ana. Your order is placed.');
      expect(text()).toContain('Payment of $342.07 approved.');
      expect(block['order']()).toMatchObject({ number: 'NL-48214', total: 342.07 });
    });

    it('charges once when the button is pressed twice', async () => {
      const { block, pass } = await toPayment();
      const placed: unknown[] = [];
      const set = block['order'].set.bind(block['order']);
      block['order'].set = (order: unknown) => (placed.push(order), set(order));
      void block['place'](submit());
      void block['place'](submit());
      await pass(3000);
      expect(placed).toHaveLength(1);
    });

    it('declines the card the payment started with', async () => {
      const { block, pass } = await toPayment();
      block['method'].set('card');
      block['card'].set({ number: '4242 4242 4242 0002', expiry: '08/30', cvc: '123', holder: 'Ana Ortiz' });
      void block['place'](submit());
      await pass(300);
      block['card'].update((card: object) => ({ ...card, number: '4242 4242 4242 4242' }));
      await pass(1000);
      expect(block['declined']()).toBe(true);
      expect(block['order']()).toBeNull();
    });
  });

  describe('order tracking', () => {
    // 2 × $29 less $5.80, and 8.25% of tax.
    const paid = 56.51;

    async function openReturn() {
      const page = await render(OrderTrackingBlock);
      const { block, fixture } = page;
      const start = (picks: Record<string, number | null>) => {
        block['openReturn']();
        for (const [id, units] of Object.entries(picks)) {
          block['toggleItem'](id);
          block['setReason'](id, 'Too small');
          if (units !== null) block['setQuantity'](id, String(units));
        }
        fixture.detectChanges();
        return block['refundPreview']() as number;
      };
      const send = () => {
        block['sendReturn'](submit());
        fixture.detectChanges();
      };
      return { ...page, start, send };
    }

    it('refunds every unit of the line with its discount and tax', async () => {
      const { start, send, block, text } = await openReturn();
      expect(start({ i2: null })).toBe(paid);
      send();
      expect(block['returns']()[0]).toMatchObject({ amount: paid, lines: [{ quantity: 2 }] });
      expect(text()).toContain('Heavyweight tee × 2 (too small)');
      expect(block['returnable']().map((item: { id: string }) => item.id)).toEqual(['i1']);
    });

    it('returns some units now and the rest later, for exactly what was paid', async () => {
      const { start, send, block, text } = await openReturn();
      expect(text()).toContain('3 items can go back');
      const first = start({ i2: 1 });
      send();
      // A second press while the dialog closes returns nothing else.
      send();
      expect(block['returns']()).toHaveLength(1);
      expect(text()).toContain('2 items can go back');
      expect(text()).toContain('In return R-3120 · Qty 1');
      const second = start({ i2: 2 });
      send();
      expect(first).toBeCloseTo(28.26, 5);
      expect(first + second).toBeCloseTo(paid, 5);
      expect(block['returnable']().map((item: { id: string }) => item.id)).toEqual(['i1']);
    });

    it('never gives back more than the order was charged', async () => {
      const { block } = await openReturn();
      const items = (block['shipments'] as { items: { quantity: number }[] }[]).flatMap((shipment) => shipment.items);
      const all = items.reduce((sum, item) => sum + block['refundOf'](item, item.quantity), 0);
      expect(all).toBeCloseTo(block['orderTotal'], 5);
    });

    it('rounds the bonus of the store credit to cents', async () => {
      const { start, block } = await openReturn();
      start({ i2: 1 });
      block['resolution'].set('credit');
      expect(block['refundPreview']()).toBe(31.09);
    });
  });

  describe('cart', () => {
    it('stops a coupon below its minimum and brings it back above it', async () => {
      const { fixture, block, text } = await render(CartPageBlock);
      block['code'].set('winter20');
      block['apply'](submit());
      expect(block['savings']()).toBe(63.2);
      const jacket = block['lines']()[0];
      block['saveForLater'](jacket);
      fixture.detectChanges();
      expect(block['subtotal']()).toBe(157);
      expect(block['savings']()).toBe(0);
      expect(text('aside')).toContain('Add $93.00 more to use WINTER20.');
      expect(text('aside')).not.toContain('Savings');
      block['moveToBag'](jacket);
      fixture.detectChanges();
      expect(block['savings']()).toBe(63.2);
      expect(text('aside')).toContain('WINTER20 · 20% off orders over $250');
    });

    it('keeps one line per product when it is saved, added again and moved back', async () => {
      const { block } = await render(CartPageBlock);
      const beanie = block['suggestions'][0];
      const ids = (list: { id: string }[]) => list.map((line) => line.id);
      block['addSuggestion'](beanie);
      block['saveForLater'](block['lines']()[3]);
      block['addSuggestion'](beanie);
      block['moveToBag'](block['saved']()[1]);
      expect(ids(block['lines']())).toEqual(['l1', 'l2', 'l3', 'g1']);
      expect(block['lines']()[3].quantity).toBe(2);
      block['saveForLater'](block['lines']()[3]);
      block['addSuggestion'](beanie);
      block['saveForLater'](block['lines']()[3]);
      expect(ids(block['saved']())).toEqual(['s1', 'g1']);
      expect(block['saved']()[1].quantity).toBe(3);
    });

    it('does not put more units in the bag than there are in stock', async () => {
      const { block } = await render(CartPageBlock);
      for (let i = 0; i < 25; i++) block['addSuggestion'](block['suggestions'][0]);
      expect(block['lines']()[3].quantity).toBe(20);
    });
  });

  describe('invoice editor', () => {
    const line = (id: number, quantity: number, price: number, taxed = false) => ({ id, description: `Item ${id}`, quantity, price, taxed });

    it('prints lines that add up to the subtotal', async () => {
      const { block, fixture, root } = await render(InvoiceEditorBlock);
      block['discount'].set(null);
      block['lines'].set([line(1, 1.5, 95.55), line(2, 1.5, 95.55), line(3, 1.5, 95.55)]);
      fixture.detectChanges();
      expect([...root.querySelectorAll('article tbody td:last-child')].map((cell) => cell.textContent?.trim())).toEqual(['$143.33', '$143.33', '$143.33']);
      expect(block['totals']()).toEqual({ subtotal: 429.99, discount: 0, tax: 0, total: 429.99 });
    });

    it('adds up to the printed total for any price, with discount and tax', async () => {
      const { block } = await render(InvoiceEditorBlock);
      const cents = (value: number) => Math.round(value * 100);
      for (let price = 1; price <= 2000; price++) {
        block['lines'].set([line(1, 1, price / 100, true), line(2, 0.25, price / 100)]);
        const { subtotal, discount, tax, total } = block['totals']();
        for (const amount of [subtotal, discount, tax, total]) expect(amount).toBe(cents(amount) / 100);
        expect(cents(total), `${price}`).toBe(cents(subtotal) - cents(discount) + cents(tax));
      }
    });

    it('says Saved only while nothing changed since', async () => {
      const { block } = await render(InvoiceEditorBlock);
      fakeTime();
      const save = async () => {
        void block['saveDraft']();
        await vi.advanceTimersByTimeAsync(700);
      };
      const edits: (() => void)[] = [
        () => block['removeLine'](3),
        () => block['addLine'](),
        () => block['patch'](1, { price: 96 }),
        () => block['discount'].set(5),
        () => block['notes'].set('Thanks.'),
        () => block['termDays'].set(15),
      ];
      for (const edit of edits) {
        await save();
        expect(block['savedAt']()).not.toBe('');
        edit();
        expect(block['savedAt'](), edit.toString()).toBe('');
      }
    });

    it('does not mark as saved what is typed while it saves', async () => {
      const { block } = await render(InvoiceEditorBlock);
      fakeTime();
      void block['saveDraft']();
      block['notes'].set('Typed during the save.');
      await vi.advanceTimersByTimeAsync(700);
      expect(block['savedAt']()).toBe('');
    });
  });

  describe('invoice list', () => {
    const invoice = (block: Members, id: string) => block['invoices']().find((item: { id: string }) => item.id === id);
    const pay = async (block: Members, id: string, amount?: number) => {
      block['openPayment'](invoice(block, id));
      if (amount !== undefined) block['payment'].update((payment: object) => ({ ...payment, amount }));
      block['record'](submit());
      await Promise.resolve();
      await Promise.resolve();
    };

    it('does not remind an invoice paid after it was selected', async () => {
      const { fixture, block, text, button } = await render(InvoiceListBlock);
      block['selection'].set([invoice(block, 'INV-1042')]);
      fixture.detectChanges();
      expect(text('[aria-label="Selection"]')).toContain('Remind 1 overdue');
      await pay(block, 'INV-1042');
      fixture.detectChanges();
      expect(invoice(block, 'INV-1042').state).toBe('Paid');
      expect(button('Remind 0 overdue').disabled).toBe(true);
    });

    it('drops a deleted draft from the selection', async () => {
      const { block } = await render(InvoiceListBlock);
      block['selection'].set([invoice(block, 'INV-1048')]);
      block['invoices'].update((list: { id: string }[]) => list.filter((item) => item.id !== 'INV-1048'));
      expect(block['selected']()).toEqual([]);
    });

    it('keeps a late invoice overdue after a partial payment', async () => {
      const { block } = await render(InvoiceListBlock);
      const before = block['stats']().overdue;
      await pay(block, 'INV-1043', 100);
      expect(block['stats']()).toMatchObject({ overdue: before - 100, overdueCount: 3 });
      expect(block['dueText'](invoice(block, 'INV-1043'))).toContain('12 days late');
      block['filter'].set('Overdue');
      expect(block['visible']().map((item: { id: string }) => item.id)).toContain('INV-1043');
      block['selection'].set([invoice(block, 'INV-1043')]);
      expect(block['selectionOverdue']()).toHaveLength(1);
    });

    it('splits what is outstanding by age to the cent', async () => {
      const { block } = await render(InvoiceListBlock);
      const buckets = block['aging']().map((bucket: { value: number }) => bucket.value);
      expect(buckets.reduce((sum: number, value: number) => sum + value, 0)).toBe(block['stats']().outstanding);
      expect(block['stats']().outstanding).toBe(18060.5);
    });

    it('starts a copy as an invoice nobody has seen', async () => {
      const { block } = await render(InvoiceListBlock);
      block['duplicate'](invoice(block, 'INV-1047'));
      expect(block['invoices']()[0]).toMatchObject({ id: 'INV-1049', state: 'Draft', viewed: undefined, reminded: undefined });
    });
  });

  describe('product lists', () => {
    const COLORS = ['Black', 'White', 'Ecru', 'Sand', 'Olive', 'Navy', 'Rust', 'Grey', 'Blue'];

    it('goes back to the first page when a filter or the sort changes', async () => {
      const { fixture, block, root, text } = await render(ProductListSidebarBlock);
      const changes: [string, () => void][] = [
        ['sale', () => block['onSale'].set(true)],
        ['stock', () => block['inStock'].set(true)],
        ['sort', () => block['sort'].set('price-asc')],
        ['brand', () => block['toggle']('brand', 'Fieldwork')],
        ['clear', () => block['clearAll']()],
      ];
      for (const [name, change] of changes) {
        block['clearAll']();
        block['goTo'](3);
        expect(block['pageIndex']()).toBe(3);
        change();
        expect(block['pageIndex'](), name).toBe(1);
      }
      block['goTo'](3);
      block['onSale'].set(true);
      fixture.detectChanges();
      expect(root.querySelectorAll('li h3')).toHaveLength(6);
      expect(text()).toContain('1 to 6 of 6');
    });

    for (const type of [ProductListBlock, ProductListSidebarBlock] as Type<unknown>[]) {
      describe(type === ProductListBlock ? 'with facets on top' : 'with a sidebar', () => {
        it('shows no sold-out color with the stock filter on', async () => {
          const { block } = await render(type);
          block['inStock'].set(true);
          for (const color of COLORS) {
            block['selected'].update((all: object) => ({ ...all, color: [color] }));
            for (const product of block['results']()) {
              const shown = block['colorOf'](product);
              expect(shown.name).toBe(color);
              expect(block['units'](shown)).toBeGreaterThan(0);
            }
          }
        });

        it('matches a size and a color on the same colorway, and counts them so', async () => {
          const { block } = await render(type);
          for (const { value, count } of block['options']().size as { value: string; count: number }[]) {
            block['selected'].update((all: object) => ({ ...all, size: [value], color: [] }));
            expect(block['results']()).toHaveLength(count);
            for (const { value: color, count: left } of block['options']().color as { value: string; count: number }[]) {
              block['selected'].update((all: object) => ({ ...all, color: [color] }));
              expect(block['results'](), `${value} ${color}`).toHaveLength(left);
              for (const product of block['results']()) expect(block['colorOf'](product).stock[value]).toBeGreaterThan(0);
              block['selected'].update((all: object) => ({ ...all, color: [] }));
            }
          }
        });

        it('forgets the color picked on a card when the filters change', async () => {
          const { block } = await render(type);
          const tee = block['results']().find((product: { name: string }) => product.name === 'Heavyweight tee');
          block['pick'](tee, 'Grey');
          expect(block['colorOf'](tee).name).toBe('Grey');
          block['toggle']('color', 'Olive');
          expect(block['colorOf'](tee).name).toBe('Olive');
          block['pick'](tee, 'White');
          expect(block['colorOf'](tee).name).toBe('White');
        });
      });
    }
  });

  describe('inventory', () => {
    const edit = (block: Members, key: string, value: unknown) => {
      const row = block['products']()[0];
      block['edited']({ row, key, value, previous: row[key] });
      return block['products']()[0][key];
    };

    it('refuses an emptied price or stock', async () => {
      const { block } = await render(DataTableInventoryBlock);
      expect(edit(block, 'price', null)).toBe(49);
      expect(edit(block, 'madrid', null)).toBe(34);
      expect(edit(block, 'berlin', '')).toBe(21);
      expect(block['log']()).toEqual([]);
    });

    it('keeps stock in whole units and prices with cents', async () => {
      const { block } = await render(DataTableInventoryBlock);
      expect(edit(block, 'madrid', 3.5)).toBe(34);
      expect(edit(block, 'madrid', -1)).toBe(34);
      expect(edit(block, 'madrid', 0)).toBe(0);
      expect(edit(block, 'price', 49.5)).toBe(49.5);
    });
  });

  describe('product editor', () => {
    const codes = (block: Members) => (block['variants']() as { key: string; sku: string }[]).filter((variant) => variant.key.startsWith('S / ')).map((variant) => variant.sku);

    it('gives every variant a code of its own', async () => {
      const { block } = await render(ProductEditorBlock);
      block['colors'].set(['Dark blue', 'Dark green', 'Índigo', 'Синий', 'Красный']);
      expect(codes(block)).toEqual(['WOO-DAR-S', 'WOO-DAR2-S', 'WOO-IND-S', 'WOO-COL-S', 'WOO-COL2-S']);
      const all = (block['variants']() as { sku: string }[]).map((variant) => variant.sku);
      expect(new Set(all).size).toBe(all.length);
    });

    it('keeps the code of a color when others are removed', async () => {
      const { block } = await render(ProductEditorBlock);
      block['colors'].set(['Dark blue', 'Dark green']);
      expect(codes(block)).toEqual(['WOO-DAR-S', 'WOO-DAR2-S']);
      block['colors'].set(['Dark green']);
      expect(codes(block)).toEqual(['WOO-DAR2-S']);
      block['colors'].set(['Dark green', 'Dark red', 'Dark blue']);
      expect(codes(block)).toEqual(['WOO-DAR2-S', 'WOO-DAR3-S', 'WOO-DAR-S']);
    });
  });
});
