import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'menu',
  name: 'Menu',
  category: 'navigation',
  descriptionKey: 'components.menu.description',
  importStatement: `import { CyrMenuComponent } from '@cyrvane/ui';`,
  selector: 'cyr-menu',
  usageHtml: `<cyr-menu [items]="menuActions" ariaLabel="Actions" (itemClick)="onMenuClick($event)" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.menu.api.items' },
    { name: 'popup', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.menu.api.popup' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.menu.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.menu.api.ariaLabelledBy' },
    { name: 'menuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.menu.api.menuClass' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'event: CyrMenuItemClickEvent', descriptionKey: 'components.menu.emitters.itemClick' },
    { name: 'shown', parameters: '', descriptionKey: 'components.menu.emitters.shown' },
    { name: 'hidden', parameters: '', descriptionKey: 'components.menu.emitters.hidden' },
  ],
  methods: [
    { name: 'toggle', parameters: 'event: Event', descriptionKey: 'components.menu.methods.toggle' },
    { name: 'show', parameters: 'event: Event', descriptionKey: 'components.menu.methods.show' },
    { name: 'showAt', parameters: 'x: number, y: number', descriptionKey: 'components.menu.methods.showAt' },
    { name: 'hide', parameters: '', descriptionKey: 'components.menu.methods.hide' },
  ],
  templates: [
    { name: 'item', type: 'TemplateRef<CyrMenuItemContext>', descriptionKey: 'components.menu.templates.item' },
  ],
  interfaces: [
    {
      name: 'CyrMenuItem',
      descriptionKey: 'components.menu.interfaces.item.description',
      props: [
        { name: 'label?', type: `string`, descriptionKey: 'components.menu.interfaces.item.label' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.menu.interfaces.item.icon' },
        { name: 'command?', type: `(event: CyrMenuItemCommandEvent) => void`, descriptionKey: 'components.menu.interfaces.item.command' },
        { name: 'url?', type: `string`, descriptionKey: 'components.menu.interfaces.item.url' },
        { name: 'target?', type: `string`, descriptionKey: 'components.menu.interfaces.item.target' },
        { name: 'disabled?', type: `boolean`, descriptionKey: 'components.menu.interfaces.item.disabled' },
        { name: 'visible?', type: `boolean`, descriptionKey: 'components.menu.interfaces.item.visible' },
        { name: 'separator?', type: `boolean`, descriptionKey: 'components.menu.interfaces.item.separator' },
        { name: 'items?', type: `readonly CyrMenuItem[]`, descriptionKey: 'components.menu.interfaces.item.items' },
        { name: 'badge?', type: `string`, descriptionKey: 'components.menu.interfaces.item.badge' },
        { name: 'ariaLabel?', type: `string`, descriptionKey: 'components.menu.interfaces.item.ariaLabel' },
        { name: 'title?', type: `string`, descriptionKey: 'components.menu.interfaces.item.title' },
        { name: 'itemClass?', type: `string`, descriptionKey: 'components.menu.interfaces.item.itemClass' },
      ],
    },
    {
      name: 'CyrMenuItemClickEvent',
      descriptionKey: 'components.menu.interfaces.click.description',
      props: [
        { name: 'originalEvent', type: `Event`, descriptionKey: 'components.menu.interfaces.click.originalEvent' },
        { name: 'item', type: `CyrMenuItem`, descriptionKey: 'components.menu.interfaces.click.item' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.menu.examples.basic.title',
      descriptionKey: 'components.menu.examples.basic.description',
      usageHtml: `<cyr-menu [items]="menuActions" ariaLabel="Actions" (itemClick)="onMenuClick($event)" />
<p class="text-sm text-muted-foreground">Last action: {{ menuChoice() }}</p>`,
      keyboard: [],
    },
    {
      id: 'groups',
      titleKey: 'components.menu.examples.groups.title',
      descriptionKey: 'components.menu.examples.groups.description',
      usageHtml: `<cyr-menu [items]="menuGroups" ariaLabel="Account" />`,
      keyboard: [],
    },
    {
      id: 'popup',
      titleKey: 'components.menu.examples.popup.title',
      descriptionKey: 'components.menu.examples.popup.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="actionsMenu.toggle($event)">Actions</cyr-button>
<cyr-menu #actionsMenu="cyrMenu" popup [items]="menuActions" ariaLabel="Actions" (itemClick)="onMenuClick($event)" />
<p class="text-sm text-muted-foreground">Last action: {{ menuChoice() }}</p>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.menu.examples.template.title',
      descriptionKey: 'components.menu.examples.template.description',
      usageHtml: `<cyr-menu [items]="menuActions" ariaLabel="Actions">
  <ng-template #item let-item>
    <cyr-builtin-icon [icon]="item.icon ?? 'plus'" sizeClass="size-4" />
    <span class="flex-1">{{ item.label }}</span>
    <kbd class="text-xs text-muted-foreground">{{ shortcuts[item.label] }}</kbd>
  </ng-template>
</cyr-menu>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.menu.accessibility.screenReader',
    snippet: `<cyr-button (pressed)="menu.toggle($event)">Actions</cyr-button>
<cyr-menu #menu="cyrMenu" popup [items]="items" ariaLabel="Actions" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.menu.accessibility.tab' },
      { key: 'down arrow', descriptionKey: 'components.menu.accessibility.down' },
      { key: 'up arrow', descriptionKey: 'components.menu.accessibility.up' },
      { key: 'home', descriptionKey: 'components.menu.accessibility.home' },
      { key: 'end', descriptionKey: 'components.menu.accessibility.end' },
      { key: 'enter', descriptionKey: 'components.menu.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.menu.accessibility.space' },
      { key: 'escape', descriptionKey: 'components.menu.accessibility.escape' },
      { key: 'letter', descriptionKey: 'components.menu.accessibility.letter' },
    ],
    buttonKeyboard: [],
  },
};
