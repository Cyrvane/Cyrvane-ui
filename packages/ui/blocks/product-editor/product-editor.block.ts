import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { LucideArrowLeft, LucideArrowRight, LucideCircleAlert, LucideImagePlus, LucideStar, LucideTrash2 } from '@lucide/angular';
import {
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrFileUploadComponent,
  CyrInputNumberComponent,
  CyrInputTagsComponent,
  CyrInputTextComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  type FileSelectEvent,
} from '@ui';

type Status = 'Draft' | 'Active';

interface Media {
  id: number;
  src: string;
  alt: string;
}

interface Variant {
  key: string;
  sku: string;
  price: number | null;
  /** Stock per warehouse, in the order of WAREHOUSES. */
  stock: number[];
}

const KEY = 'product-editor';
const WAREHOUSES = ['Portland', 'Reno'];
const LISTS = [
  { id: 'wholesale', name: 'Wholesale', hint: 'Shops that resell. Minimum 6 units.', off: 0.4 },
  { id: 'members', name: 'Members', hint: 'Signed-in customers with a membership.', off: 0.1 },
];

const swatch = (hex: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#f3f1ee"/><rect x="90" y="120" width="220" height="260" rx="24" fill="${hex}"/><text x="200" y="450" font-family="sans-serif" font-size="26" fill="#8a857e" text-anchor="middle">${label}</text></svg>`)}`;

const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const code = (value: string) => value.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();

/**
 * A product editor for a catalog: title with the web address it creates, description, photos to add,
 * reorder and choose the cover of, options that build the variants with their code, price and stock per
 * warehouse, prices per price list that follow the base price unless changed, a search preview,
 * organization, and a draft that only publishes when the required fields are complete.
 */
@Component({
  selector: 'app-product-editor-block',
  imports: [
    LucideArrowLeft,
    LucideArrowRight,
    LucideCircleAlert,
    LucideImagePlus,
    LucideStar,
    LucideTrash2,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrFileUploadComponent,
    CyrInputNumberComponent,
    CyrInputTagsComponent,
    CyrInputTextComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <p class="text-sm text-muted-foreground">Products / {{ status() === 'Draft' ? 'New product' : 'Edit' }}</p>
        <h2 class="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
          <span class="truncate">{{ title() || 'Untitled product' }}</span>
          <cyr-badge size="sm" [severity]="status() === 'Active' ? 'success' : 'secondary'" [value]="status()" />
        </h2>
      </div>
      <div class="flex flex-wrap gap-2">
        <cyr-button variant="outline" (pressed)="saveDraft()">{{ savedAt() ? 'Saved ' + savedAt() : 'Save draft' }}</cyr-button>
        <cyr-button (pressed)="publish()">{{ status() === 'Active' ? 'Update' : 'Publish' }}</cyr-button>
      </div>
    </header>

    @if (tried() && missing().length) {
      <div class="mt-4 flex items-start gap-3 rounded-lg border border-destructive/40 bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300" role="alert">
        <svg lucideCircleAlert size="18" class="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p class="font-medium">Complete these to publish</p>
          <ul class="mt-1 list-disc pl-5">
            @for (item of missing(); track item) { <li>{{ item }}</li> }
          </ul>
        </div>
      </div>
    }

    <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="grid min-w-0 content-start gap-6">
        <section class="grid gap-4 rounded-lg border border-border p-5" aria-labelledby="product-basics">
          <h3 id="product-basics" class="font-semibold">Basics</h3>
          <cyr-input-text label="Title" [invalid]="tried() && !title().trim()" invalidText="Give the product a title." [(value)]="title" />
          <cyr-input-text label="Web address" [helpText]="'shop.example.com/products/' + (handle() || 'title')" [value]="handle()" (valueChange)="editHandle($event)" />
          <cyr-textarea label="Description" [rows]="5" helpText="What it is, what it is made of and how it fits. Shown on the product page." [(value)]="description" />
        </section>

        <section class="grid gap-4 rounded-lg border border-border p-5" aria-labelledby="product-media">
          <div class="flex items-center justify-between gap-2">
            <h3 id="product-media" class="font-semibold">Photos</h3>
            <span class="text-sm text-muted-foreground">{{ media().length }} of 8</span>
          </div>
          <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            @for (photo of media(); track photo.id; let i = $index; let first = $first; let last = $last) {
              <li class="group relative overflow-hidden rounded-lg border border-border" [class.sm:col-span-2]="first" [class.sm:row-span-2]="first">
                <img class="aspect-[4/5] h-full w-full object-cover" [src]="photo.src" [alt]="photo.alt" />
                @if (first) {
                  <span class="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">Cover</span>
                }
                <div class="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-background/90 p-1.5">
                  <cyr-button size="icon" variant="ghost" [disabled]="first" [ariaLabel]="'Move photo ' + (i + 1) + ' earlier'" (pressed)="move(i, -1)"><svg lucideArrowLeft size="14" /></cyr-button>
                  @if (!first) {
                    <cyr-button size="icon" variant="ghost" [ariaLabel]="'Make photo ' + (i + 1) + ' the cover'" (pressed)="cover(i)"><svg lucideStar size="14" /></cyr-button>
                  }
                  <cyr-button size="icon" variant="ghost" [disabled]="last" [ariaLabel]="'Move photo ' + (i + 1) + ' later'" (pressed)="move(i, 1)"><svg lucideArrowRight size="14" /></cyr-button>
                  <cyr-button size="icon" variant="ghost" [ariaLabel]="'Remove photo ' + (i + 1)" (pressed)="removeMedia(photo.id)"><svg lucideTrash2 size="14" /></cyr-button>
                </div>
              </li>
            }
            @if (media().length < 8) {
              <li class="grid aspect-[4/5] place-items-center rounded-lg border border-dashed border-border p-3 text-center" [class.border-destructive]="tried() && !media().length">
                <div class="grid justify-items-center gap-2">
                  <svg lucideImagePlus size="22" class="text-muted-foreground" aria-hidden="true" />
                  <cyr-file-upload mode="basic" accept="image/*" chooseLabel="Add photos" [multiple]="true" [showFileLabel]="false" [auto]="true" [customUpload]="true" [maxFileSize]="10000000" (onSelect)="addMedia($event)" />
                  <span class="text-xs text-muted-foreground">JPG or PNG, 2000 px or more</span>
                </div>
              </li>
            }
          </ul>
        </section>

        <section class="grid gap-4 rounded-lg border border-border p-5" aria-labelledby="product-variants">
          <div>
            <h3 id="product-variants" class="font-semibold">Options and variants</h3>
            <p class="mt-1 text-sm text-muted-foreground">Each combination is a variant with its own code, price and stock.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <cyr-input-tags label="Sizes" placeholder="Add a size" [(value)]="sizes" />
            <cyr-input-tags label="Colors" placeholder="Add a color" [(value)]="colors" />
          </div>
          <div class="flex flex-wrap items-end gap-2 rounded-md bg-muted p-3">
            <cyr-input-number class="w-40" label="Price for all" mode="currency" currency="USD" locale="en-US" [min]="0" [(value)]="bulkPrice" />
            <cyr-button variant="outline" [disabled]="bulkPrice() === null" (pressed)="applyBulk()">Apply to {{ variants().length }} variants</cyr-button>
          </div>
          <div class="min-w-0 overflow-x-auto rounded-lg border border-border">
            <table class="w-full min-w-[40rem] text-sm">
              <caption class="sr-only">Variants</caption>
              <thead>
                <tr class="border-b border-border bg-muted/50 text-left">
                  <th scope="col" class="px-3 py-2 font-medium">Variant</th>
                  <th scope="col" class="px-3 py-2 font-medium">Code</th>
                  <th scope="col" class="w-36 px-3 py-2 font-medium">Price</th>
                  @for (warehouse of warehouses; track warehouse) {
                    <th scope="col" class="w-28 px-3 py-2 font-medium">{{ warehouse }}</th>
                  }
                  <th scope="col" class="w-16 px-3 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                @for (variant of variants(); track variant.key) {
                  @let total = sum(variant.stock);
                  <tr class="border-b border-border last:border-b-0">
                    <th scope="row" class="px-3 py-2 text-left font-medium">{{ variant.key }}</th>
                    <td class="px-3 py-2 font-mono text-xs text-muted-foreground">{{ variant.sku }}</td>
                    <td class="px-3 py-1.5">
                      <cyr-input-number size="sm" [ariaLabel]="'Price of ' + variant.key" mode="currency" currency="USD" locale="en-US" [min]="0" [placeholder]="'$' + (basePrice() ?? 0)" [value]="variant.price" (valueChange)="patchVariant(variant.key, { price: $event })" />
                    </td>
                    @for (warehouse of warehouses; track warehouse; let w = $index) {
                      <td class="px-3 py-1.5">
                        <cyr-input-number size="sm" [ariaLabel]="'Stock of ' + variant.key + ' in ' + warehouse" [min]="0" [value]="variant.stock[w]" (valueChange)="setStock(variant.key, w, $event)" />
                      </td>
                    }
                    <td class="px-3 py-2 text-right tabular-nums" [class.text-destructive]="total === 0">{{ total }}</td>
                  </tr>
                } @empty {
                  <tr><td [attr.colspan]="4 + warehouses.length" class="px-3 py-6 text-center text-muted-foreground">Add a size or a color to create variants.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="grid gap-4 rounded-lg border border-border p-5" aria-labelledby="product-pricing">
          <h3 id="product-pricing" class="font-semibold">Pricing</h3>
          <div class="grid gap-4 sm:grid-cols-3">
            <cyr-input-number label="Price" mode="currency" currency="USD" locale="en-US" [min]="0" [invalid]="tried() && !basePrice()" invalidText="Set a price." [(value)]="basePrice" />
            <cyr-input-number label="Compare-at price" mode="currency" currency="USD" locale="en-US" [min]="0" helpText="Shown crossed out." [(value)]="compareAt" />
            <cyr-input-number label="Cost per item" mode="currency" currency="USD" locale="en-US" [min]="0" [helpText]="margin()" [(value)]="cost" />
          </div>
          <div>
            <h4 class="mb-2 text-sm font-medium">Price lists</h4>
            <ul class="divide-y divide-border rounded-lg border border-border">
              @for (list of lists; track list.id) {
                @let custom = listPrices()[list.id];
                <li class="flex flex-wrap items-center gap-4 p-3">
                  <div class="min-w-0 flex-1 basis-56">
                    <p class="font-medium">{{ list.name }}</p>
                    <p class="text-sm text-muted-foreground">{{ list.hint }} {{ custom === null ? 'Follows the price, ' + (list.off * 100) + '% off.' : 'Fixed price.' }}</p>
                  </div>
                  <cyr-input-number class="w-36" size="sm" [ariaLabel]="list.name + ' price'" mode="currency" currency="USD" locale="en-US" [min]="0" [placeholder]="'$' + listDefault(list.off).toFixed(2)" [value]="custom" (valueChange)="setList(list.id, $event)" />
                </li>
              }
            </ul>
          </div>
        </section>
      </div>

      <aside class="grid min-w-0 content-start gap-6">
        <section class="grid gap-4 rounded-lg border border-border p-5" aria-labelledby="product-org">
          <h3 id="product-org" class="font-semibold">Organization</h3>
          <cyr-select label="Category" placeholder="Choose a category" [options]="categories" [invalid]="tried() && !category()" invalidText="Choose a category." [(value)]="category" />
          <cyr-input-tags label="Tags" helpText="For search and collections." [(value)]="tags" />
          <fieldset class="grid gap-2">
            <legend class="mb-1 text-sm font-medium">Sell on</legend>
            <cyr-checkbox label="Online store" [(value)]="online" />
            <cyr-checkbox label="Point of sale" [(value)]="pos" />
          </fieldset>
        </section>

        <section class="grid gap-2 rounded-lg border border-border p-5" aria-labelledby="product-stock">
          <h3 id="product-stock" class="font-semibold">Stock</h3>
          @for (warehouse of warehouses; track warehouse; let w = $index) {
            <p class="flex justify-between text-sm"><span class="text-muted-foreground">{{ warehouse }}</span><span class="tabular-nums">{{ stockAt(w) }}</span></p>
          }
          <p class="flex justify-between border-t border-border pt-2 text-sm font-medium"><span>Available</span><span class="tabular-nums">{{ stockAt(0) + stockAt(1) }}</span></p>
          @if (soldOut() > 0) {
            <p class="text-sm text-amber-700 dark:text-amber-400">{{ soldOut() }} {{ soldOut() === 1 ? 'variant has' : 'variants have' }} no stock.</p>
          }
        </section>

        <section class="grid gap-2 rounded-lg border border-border p-5" aria-labelledby="product-seo">
          <h3 id="product-seo" class="font-semibold">Search preview</h3>
          <p class="truncate text-sm text-muted-foreground">shop.example.com › products › {{ handle() || 'title' }}</p>
          <p class="text-base font-medium text-blue-700 dark:text-blue-400">{{ (title() || 'Untitled product') + ' · Example Shop' }}</p>
          <p class="line-clamp-2 text-sm text-muted-foreground">{{ description() || 'Add a description to show a summary here.' }}</p>
        </section>
      </aside>
    </div>

    <cyr-toast [key]="key" />
  `,
})
export class ProductEditorBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly key = KEY;
  protected readonly warehouses = WAREHOUSES;
  protected readonly lists = LISTS;
  protected readonly categories = ['Outerwear', 'Knitwear', 'Shirts', 'Trousers', 'Accessories'];

  protected readonly status = signal<Status>('Draft');
  protected readonly title = signal('Wool overshirt');
  private readonly customHandle = signal('');
  protected readonly description = signal('A heavy brushed-wool overshirt with two chest pockets and horn buttons. Cut roomy to layer over a sweater.');
  protected readonly media = signal<readonly Media[]>([
    { id: 1, src: swatch('#4a4f3a', 'Front'), alt: 'Wool overshirt, front' },
    { id: 2, src: swatch('#5c614a', 'Back'), alt: 'Wool overshirt, back' },
    { id: 3, src: swatch('#3b3f2f', 'Detail'), alt: 'Wool overshirt, pocket detail' },
  ]);
  protected readonly sizes = signal<string[]>(['S', 'M', 'L', 'XL']);
  protected readonly colors = signal<string[]>(['Olive', 'Charcoal']);
  private readonly edits = signal<Record<string, Partial<Variant>>>({
    'M / Olive': { stock: [8, 3] },
    'L / Olive': { stock: [5, 0] },
    'S / Charcoal': { stock: [2, 4] },
    'M / Charcoal': { stock: [6, 6], price: 148 },
  });
  protected readonly bulkPrice = signal<number | null>(null);
  protected readonly basePrice = signal<number | null>(138);
  protected readonly compareAt = signal<number | null>(null);
  protected readonly cost = signal<number | null>(52);
  protected readonly listPrices = signal<Record<string, number | null>>({ wholesale: null, members: null });
  protected readonly category = signal('Outerwear');
  protected readonly tags = signal<string[]>(['wool', 'fall']);
  protected readonly online = signal(true);
  protected readonly pos = signal(false);
  protected readonly tried = signal(false);
  protected readonly savedAt = signal('');
  private mediaSequence = 10;

  protected readonly handle = computed(() => this.customHandle() || slug(this.title()));

  /**
   * The code of each color, never repeated: "Dark blue" is DAR and "Dark green" is DAR2. A color keeps its code
   * when others come and go, and the code of a removed color is not given to another.
   */
  private readonly colorCodes = linkedSignal<string[], ReadonlyMap<string, string>>({
    source: this.colors,
    computation: (colors, previous) => {
      const codes = new Map(previous?.value);
      for (const color of colors) {
        if (codes.has(color)) continue;
        const base = code(color) || 'COL';
        const used = new Set(codes.values());
        let next = base;
        for (let n = 2; used.has(next); n++) next = `${base}${n}`;
        codes.set(color, next);
      }
      return codes;
    },
  });

  protected readonly variants = computed<Variant[]>(() => {
    const sizes = this.sizes().length ? this.sizes() : [''];
    const colors = this.colors().length ? this.colors() : [''];
    if (!this.sizes().length && !this.colors().length) {
      return [];
    }
    const prefix = code(this.title()) || 'PRD';
    return sizes.flatMap((size) =>
      colors.map((color) => {
        const key = [size, color].filter(Boolean).join(' / ');
        const edit = this.edits()[key] ?? {};
        return {
          key,
          sku: [prefix, this.colorCodes().get(color), size].filter(Boolean).join('-'),
          price: edit.price ?? null,
          stock: edit.stock ?? WAREHOUSES.map(() => 0),
        };
      }),
    );
  });

  protected readonly soldOut = computed(() => this.variants().filter((variant) => this.sum(variant.stock) === 0).length);

  protected readonly margin = computed(() => {
    const price = this.basePrice();
    const cost = this.cost();
    if (!price || cost === null) {
      return 'Only you see it.';
    }
    const profit = price - cost;
    return `Margin ${Math.round((profit / price) * 100)}% · profit $${profit.toFixed(2)}`;
  });

  protected readonly missing = computed(() => {
    const list: string[] = [];
    if (!this.title().trim()) list.push('A title');
    if (!this.media().length) list.push('At least one photo');
    if (!this.basePrice()) list.push('A price');
    if (!this.category()) list.push('A category');
    return list;
  });

  protected sum(values: readonly number[]): number {
    return values.reduce((total, value) => total + value, 0);
  }

  protected stockAt(index: number): number {
    return this.variants().reduce((total, variant) => total + variant.stock[index], 0);
  }

  protected listDefault(off: number): number {
    return (this.basePrice() ?? 0) * (1 - off);
  }

  protected editHandle(value: string): void {
    this.customHandle.set(slug(value));
  }

  protected patchVariant(key: string, change: Partial<Variant>): void {
    this.edits.update((edits) => ({ ...edits, [key]: { ...edits[key], ...change } }));
  }

  protected setStock(key: string, warehouse: number, value: number | null): void {
    const current = this.variants().find((variant) => variant.key === key)?.stock ?? WAREHOUSES.map(() => 0);
    this.patchVariant(key, { stock: current.map((stock, index) => (index === warehouse ? (value ?? 0) : stock)) });
  }

  protected applyBulk(): void {
    for (const variant of this.variants()) {
      this.patchVariant(variant.key, { price: this.bulkPrice() });
    }
    this.notify('Prices updated', `${this.variants().length} variants now cost $${this.bulkPrice()?.toFixed(2)}.`);
    this.bulkPrice.set(null);
  }

  protected setList(id: string, value: number | null): void {
    this.listPrices.update((prices) => ({ ...prices, [id]: value }));
  }

  protected addMedia(event: FileSelectEvent): void {
    const room = 8 - this.media().length;
    const added = event.files.slice(0, room).map((file) => ({ id: ++this.mediaSequence, src: URL.createObjectURL(file), alt: file.name.replace(/\.[^.]+$/, '') }));
    this.media.update((list) => [...list, ...added]);
  }

  protected move(index: number, by: number): void {
    this.media.update((list) => {
      const next = [...list];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  }

  protected cover(index: number): void {
    this.media.update((list) => [list[index], ...list.filter((_, i) => i !== index)]);
  }

  protected removeMedia(id: number): void {
    this.media.update((list) => list.filter((photo) => photo.id !== id));
  }

  protected saveDraft(): void {
    this.savedAt.set(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
  }

  protected publish(): void {
    this.tried.set(true);
    if (this.missing().length) {
      return;
    }
    const first = this.status() === 'Draft';
    this.status.set('Active');
    this.saveDraft();
    const channels = [this.online() && 'the online store', this.pos() && 'the point of sale'].filter(Boolean).join(' and ');
    this.notify(first ? 'Product published' : 'Product updated', channels ? `It is on sale in ${channels}.` : 'It is active but not on any sales channel.');
  }

  private notify(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
