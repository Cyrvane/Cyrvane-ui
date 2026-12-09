import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'menubar',
  name: 'Menubar',
  category: 'navigation',
  descriptionKey: 'components.menubar.description',
  importStatement: `import { CyrMenubarComponent } from '@cyrvane/ui';`,
  selector: 'cyr-menubar',
  usageHtml: `<cyr-menubar [items]="items" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.menubar.api.items' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.menubar.api.ariaLabel' },
    { name: 'mobileBreakpoint', type: `number`, defaultValue: `768`, descriptionKey: 'components.menubar.api.mobileBreakpoint' },
    { name: 'menuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.menubar.api.menuClass' },
    { name: 'submenuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.menubar.api.submenuClass' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrMenubarItemClickEvent', descriptionKey: 'components.menubar.emitters.itemClick' },
  ],
  templates: [
    { name: 'cyrMenubarItem', type: 'CyrMenuPanelItemContext', descriptionKey: 'components.menubar.templates.cyrMenubarItem' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.menubar.examples.basic.title',
      descriptionKey: 'components.menubar.examples.basic.description',
      usageHtml: `<cyr-menubar ariaLabel="Board" [items]="menubarItems" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
    {
      id: 'slots',
      titleKey: 'components.menubar.examples.slots.title',
      descriptionKey: 'components.menubar.examples.slots.description',
      usageHtml: `<cyr-menubar ariaLabel="Board" [items]="menubarItems" class="w-full max-w-2xl">
  <span cyrMenubarStart class="px-2 text-sm font-semibold">Pinboard</span>
  <cyr-button cyrMenubarEnd label="Share" size="small" />
</cyr-menubar>`,
      keyboard: [],
    },
    {
      id: 'mobile',
      titleKey: 'components.menubar.examples.mobile.title',
      descriptionKey: 'components.menubar.examples.mobile.description',
      usageHtml: `<cyr-menubar ariaLabel="Board" [items]="menubarItems" [mobileBreakpoint]="100000" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.menubar.accessibility.screenReader',
    snippet: `<cyr-menubar ariaLabel="Board" [items]="items" />`,
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.menubar.accessibility.side' },
      { key: 'ArrowDown', descriptionKey: 'components.menubar.accessibility.down' },
      { key: 'ArrowUp', descriptionKey: 'components.menubar.accessibility.up' },
      { key: 'Enter', descriptionKey: 'components.menubar.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.menubar.accessibility.escape' },
      { key: 'Home / End', descriptionKey: 'components.menubar.accessibility.homeEnd' },
      { key: 'Tab', descriptionKey: 'components.menubar.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
