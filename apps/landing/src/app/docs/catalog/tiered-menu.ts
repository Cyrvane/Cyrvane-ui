import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tiered-menu',
  name: 'Tiered Menu',
  category: 'navigation',
  descriptionKey: 'components.tiered-menu.description',
  importStatement: `import { CyrTieredMenuComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tiered-menu',
  usageHtml: `<cyr-tiered-menu [items]="items" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.tiered-menu.api.items' },
    { name: 'popup', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tiered-menu.api.popup' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tiered-menu.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tiered-menu.api.ariaLabelledBy' },
    { name: 'menuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tiered-menu.api.menuClass' },
    { name: 'submenuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tiered-menu.api.submenuClass' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrTieredMenuItemClickEvent', descriptionKey: 'components.tiered-menu.emitters.itemClick' },
    { name: 'shown', parameters: 'void', descriptionKey: 'components.tiered-menu.emitters.shown' },
    { name: 'hidden', parameters: 'void', descriptionKey: 'components.tiered-menu.emitters.hidden' },
  ],
  methods: [
    { name: 'toggle', parameters: 'event: Event', descriptionKey: 'components.tiered-menu.methods.toggle' },
    { name: 'show', parameters: 'event: Event', descriptionKey: 'components.tiered-menu.methods.show' },
    { name: 'showAt', parameters: 'x: number, y: number', descriptionKey: 'components.tiered-menu.methods.showAt' },
    { name: 'hide', parameters: 'restoreFocus?: boolean', descriptionKey: 'components.tiered-menu.methods.hide' },
  ],
  templates: [
    { name: 'cyrTieredMenuItem', type: 'CyrMenuPanelItemContext', descriptionKey: 'components.tiered-menu.templates.cyrTieredMenuItem' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tiered-menu.examples.basic.title',
      descriptionKey: 'components.tiered-menu.examples.basic.description',
      usageHtml: `<cyr-tiered-menu ariaLabel="Note actions" [items]="tieredItems" />`,
      keyboard: [],
    },
    {
      id: 'popup',
      titleKey: 'components.tiered-menu.examples.popup.title',
      descriptionKey: 'components.tiered-menu.examples.popup.description',
      usageHtml: `<cyr-button label="Actions" (click)="menu.toggle($event)" />
<cyr-tiered-menu #menu popup ariaLabel="Note actions" [items]="tieredItems" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.tiered-menu.examples.template.title',
      descriptionKey: 'components.tiered-menu.examples.template.description',
      usageHtml: `<cyr-tiered-menu ariaLabel="Note actions" [items]="tieredItems">
  <ng-template cyrTieredMenuItem let-item let-hasSubmenu="hasSubmenu">
    <span class="flex-1">{{ item.label }}</span>
    @if (!hasSubmenu && item.label) {
      <span class="text-xs text-muted-foreground">Ready</span>
    }
  </ng-template>
</cyr-tiered-menu>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tiered-menu.accessibility.screenReader',
    snippet: `<cyr-tiered-menu ariaLabel="Note actions" [items]="items" />`,
    keyboard: [
      { key: 'ArrowDown', descriptionKey: 'components.tiered-menu.accessibility.down' },
      { key: 'ArrowUp', descriptionKey: 'components.tiered-menu.accessibility.up' },
      { key: 'ArrowRight', descriptionKey: 'components.tiered-menu.accessibility.right' },
      { key: 'ArrowLeft', descriptionKey: 'components.tiered-menu.accessibility.left' },
      { key: 'Enter', descriptionKey: 'components.tiered-menu.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.tiered-menu.accessibility.escape' },
      { key: 'Home / End', descriptionKey: 'components.tiered-menu.accessibility.homeEnd' },
    ],
    buttonKeyboard: [],
  },
};
