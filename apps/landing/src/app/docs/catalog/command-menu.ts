import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'command-menu',
  name: 'Command Menu',
  category: 'overlay',
  descriptionKey: 'components.command-menu.description',
  importStatement: `import { CyrCommandMenuComponent } from '@cyrvane/ui';`,
  selector: 'cyr-command-menu',
  usageHtml: `<cyr-command-menu [items]="items" [(visible)]="open" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.command-menu.api.items' },
    { name: 'visible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.command-menu.api.visible' },
    { name: 'inline', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.command-menu.api.inline' },
    { name: 'shortcut', type: `string`, defaultValue: `'k'`, descriptionKey: 'components.command-menu.api.shortcut' },
    { name: 'placeholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.command-menu.api.placeholder' },
    { name: 'emptyMessage', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.command-menu.api.emptyMessage' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.command-menu.api.ariaLabel' },
    { name: 'keepOpen', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.command-menu.api.keepOpen' },
    { name: 'filter', type: `((item: CyrMenuItem, query: string) => boolean) | undefined`, defaultValue: `undefined`, descriptionKey: 'components.command-menu.api.filter' },
    { name: 'panelClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.command-menu.api.panelClass' },
  ],
  emitters: [
    { name: 'visibleChange', parameters: 'boolean', descriptionKey: 'components.command-menu.emitters.visibleChange' },
    { name: 'select', parameters: 'CyrCommandMenuSelectEvent', descriptionKey: 'components.command-menu.emitters.select' },
  ],
  methods: [
    { name: 'show', parameters: '', descriptionKey: 'components.command-menu.methods.show' },
    { name: 'hide', parameters: '', descriptionKey: 'components.command-menu.methods.hide' },
    { name: 'toggle', parameters: '', descriptionKey: 'components.command-menu.methods.toggle' },
  ],
  templates: [
    { name: 'cyrCommandMenuItem', type: 'CyrCommandMenuItemContext', descriptionKey: 'components.command-menu.templates.cyrCommandMenuItem' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.command-menu.examples.basic.title',
      descriptionKey: 'components.command-menu.examples.basic.description',
      usageHtml: `<cyr-command-menu inline ariaLabel="Commands" [items]="commandItems" class="w-full max-w-md" />`,
      keyboard: [],
    },
    {
      id: 'dialog',
      titleKey: 'components.command-menu.examples.dialog.title',
      descriptionKey: 'components.command-menu.examples.dialog.description',
      usageHtml: `<cyr-button label="Open commands" (click)="commandOpen.set(true)" />
<cyr-command-menu ariaLabel="Commands" shortcut="j" placeholder="Type a command…" [items]="commandItems" [(visible)]="commandOpen" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.command-menu.examples.template.title',
      descriptionKey: 'components.command-menu.examples.template.description',
      usageHtml: `<cyr-command-menu inline ariaLabel="Commands" [items]="commandItems" class="w-full max-w-md">
  <ng-template cyrCommandMenuItem let-item let-active="active">
    <span class="flex-1">{{ item.label }}</span>
    @if (active) {
      <span class="text-xs">Enter</span>
    }
  </ng-template>
</cyr-command-menu>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.command-menu.accessibility.screenReader',
    snippet: `<cyr-command-menu ariaLabel="Commands" [items]="items" [(visible)]="open" />`,
    keyboard: [
      { key: 'Ctrl + K / ⌘ + K', descriptionKey: 'components.command-menu.accessibility.shortcut' },
      { key: 'ArrowDown', descriptionKey: 'components.command-menu.accessibility.down' },
      { key: 'ArrowUp', descriptionKey: 'components.command-menu.accessibility.up' },
      { key: 'Home / End', descriptionKey: 'components.command-menu.accessibility.homeEnd' },
      { key: 'Enter', descriptionKey: 'components.command-menu.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.command-menu.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
