import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'dock',
  name: 'Dock',
  category: 'navigation',
  descriptionKey: 'components.dock.description',
  importStatement: `import { CyrDockComponent } from '@cyrvane/ui';`,
  selector: 'cyr-dock',
  usageHtml: `<cyr-dock [items]="items" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.dock.api.items' },
    { name: 'position', type: `'bottom' | 'top' | 'start' | 'end'`, defaultValue: `'bottom'`, descriptionKey: 'components.dock.api.position' },
    { name: 'size', type: `number`, defaultValue: `40`, descriptionKey: 'components.dock.api.size' },
    { name: 'magnifiedSize', type: `number`, defaultValue: `64`, descriptionKey: 'components.dock.api.magnifiedSize' },
    { name: 'static', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.dock.api.static' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dock.api.ariaLabel' },
    { name: 'menuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dock.api.menuClass' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrDockItemClickEvent', descriptionKey: 'components.dock.emitters.itemClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.dock.examples.basic.title',
      descriptionKey: 'components.dock.examples.basic.description',
      usageHtml: `<cyr-dock ariaLabel="Apps" [items]="dockItems" />`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.dock.examples.vertical.title',
      descriptionKey: 'components.dock.examples.vertical.description',
      usageHtml: `<cyr-dock ariaLabel="Apps" position="start" [items]="dockItems" />`,
      keyboard: [],
    },
    {
      id: 'sizes',
      titleKey: 'components.dock.examples.sizes.title',
      descriptionKey: 'components.dock.examples.sizes.description',
      usageHtml: `<cyr-dock ariaLabel="Apps" [size]="32" [magnifiedSize]="56" [items]="dockItems" />`,
      keyboard: [],
    },
    {
      id: 'static',
      titleKey: 'components.dock.examples.static.title',
      descriptionKey: 'components.dock.examples.static.description',
      usageHtml: `<cyr-dock ariaLabel="Apps" static [items]="dockItems" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.dock.accessibility.screenReader',
    snippet: `<cyr-dock ariaLabel="Apps" [items]="items" />`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.dock.accessibility.tab' },
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.dock.accessibility.side' },
      { key: 'Home / End', descriptionKey: 'components.dock.accessibility.homeEnd' },
      { key: 'Enter / Space', descriptionKey: 'components.dock.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
