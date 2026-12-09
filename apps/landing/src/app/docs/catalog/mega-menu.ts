import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'mega-menu',
  name: 'Mega Menu',
  category: 'navigation',
  descriptionKey: 'components.mega-menu.description',
  importStatement: `import { CyrMegaMenuComponent, CyrMegaMenuPanelDirective } from '@cyrvane/ui';`,
  selector: 'cyr-mega-menu, ng-template[cyrMegaMenuPanel]',
  usageHtml: `<cyr-mega-menu [items]="items" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.mega-menu.api.items' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.mega-menu.api.ariaLabel' },
    { name: 'openOnHover', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.mega-menu.api.openOnHover' },
    { name: 'menuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.mega-menu.api.menuClass' },
    { name: 'panelClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.mega-menu.api.panelClass' },
    { name: 'cyrMegaMenuPanel', type: `string`, defaultValue: `—`, descriptionKey: 'components.mega-menu.api.cyrMegaMenuPanel' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrMegaMenuItemClickEvent', descriptionKey: 'components.mega-menu.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.mega-menu.examples.basic.title',
      descriptionKey: 'components.mega-menu.examples.basic.description',
      usageHtml: `<cyr-mega-menu ariaLabel="Travel guide" [items]="megaItems" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
    {
      id: 'hover',
      titleKey: 'components.mega-menu.examples.hover.title',
      descriptionKey: 'components.mega-menu.examples.hover.description',
      usageHtml: `<cyr-mega-menu ariaLabel="Travel guide" openOnHover [items]="megaItems" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
    {
      id: 'custom',
      titleKey: 'components.mega-menu.examples.custom.title',
      descriptionKey: 'components.mega-menu.examples.custom.description',
      usageHtml: `<cyr-mega-menu ariaLabel="Store" [items]="items" class="w-full max-w-2xl">
  <ng-template cyrMegaMenuPanel="shop" let-close="close">
    <div class="grid gap-4 sm:grid-cols-[14rem_1fr]">
      <a href="#new" class="flex flex-col justify-end rounded-md bg-primary p-4 text-primary-foreground no-underline">
        <span class="text-xs uppercase opacity-80">New</span>
        <span class="text-lg font-semibold">Trail runner 3</span>
        <span class="text-sm opacity-90">Lighter, with a wider sole.</span>
      </a>
      <div class="flex flex-col gap-3">
        <label class="text-sm font-medium" for="mega-search">Search the store</label>
        <input id="mega-search" class="h-9 rounded-md border border-border bg-background px-3 text-sm" placeholder="Shoes, bags..." />
        <ul class="m-0 grid list-none grid-cols-2 gap-1 p-0 text-sm">
          @for (link of links; track link) {
            <li><a [href]="'#' + link" class="block rounded-md px-2 py-1.5 hover:bg-accent">{{ link }}</a></li>
          }
        </ul>
        <cyr-button label="See all offers" size="sm" outlined (click)="close()" />
      </div>
    </div>
  </ng-template>
</cyr-mega-menu>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrButtonComponent, CyrMegaMenuComponent, CyrMegaMenuPanelDirective, type CyrMenuItem } from '@cyrvane/ui';

@Component({
  selector: 'app-mega-menu-custom-example',
  imports: [CyrMegaMenuComponent, CyrMegaMenuPanelDirective, CyrButtonComponent],
  templateUrl: './mega-menu-custom-example.html',
})
export class MegaMenuCustomExample {
  readonly items: CyrMenuItem[] = [
    { id: 'shop', label: 'Shop' },
    { label: 'Help', items: [{ label: 'Support', items: [{ label: 'Shipping', url: '#shipping' }, { label: 'Returns', url: '#returns' }] }] },
    { label: 'Stores', url: '#stores' },
  ];
  readonly links = ['Running', 'Hiking', 'Bags', 'Socks'];
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.mega-menu.accessibility.screenReader',
    snippet: `<cyr-mega-menu ariaLabel="Travel guide" [items]="items" />`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.mega-menu.accessibility.tab' },
      { key: 'Enter / Space', descriptionKey: 'components.mega-menu.accessibility.enter' },
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.mega-menu.accessibility.side' },
      { key: 'ArrowDown / ArrowUp', descriptionKey: 'components.mega-menu.accessibility.down' },
      { key: 'Escape', descriptionKey: 'components.mega-menu.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
