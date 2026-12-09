import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'context-menu',
  name: 'Context Menu',
  category: 'navigation',
  descriptionKey: 'components.context-menu.description',
  importStatement: `import { CyrContextMenuComponent } from '@cyrvane/ui';`,
  selector: 'cyr-context-menu',
  usageHtml: `<cyr-context-menu [items]="menuActions" ariaLabel="File actions">
  <div tabindex="0">...</div>
</cyr-context-menu>`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `—`, descriptionKey: 'components.context-menu.api.items' },
    { name: 'global', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.context-menu.api.global' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.context-menu.api.ariaLabel' },
    { name: 'menuClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.context-menu.api.menuClass' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'event: CyrMenuItemClickEvent', descriptionKey: 'components.context-menu.emitters.itemClick' },
    { name: 'shown', parameters: '', descriptionKey: 'components.context-menu.emitters.shown' },
    { name: 'hidden', parameters: '', descriptionKey: 'components.context-menu.emitters.hidden' },
  ],
  methods: [
    { name: 'show', parameters: 'event: MouseEvent', descriptionKey: 'components.context-menu.methods.show' },
    { name: 'hide', parameters: '', descriptionKey: 'components.context-menu.methods.hide' },
  ],
  templates: [
    { name: 'item', type: 'TemplateRef<CyrMenuItemContext>', descriptionKey: 'components.context-menu.templates.item' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.context-menu.examples.basic.title',
      descriptionKey: 'components.context-menu.examples.basic.description',
      usageHtml: `<cyr-context-menu [items]="menuActions" ariaLabel="File actions" (itemClick)="onMenuClick($event)">
  <div tabindex="0" class="flex h-40 w-full max-w-md flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <span>Right-click here, or focus it and press Shift + F10.</span>
    <span>Last action: {{ menuChoice() }}</span>
  </div>
</cyr-context-menu>`,
      keyboard: [],
    },
    {
      id: 'list',
      titleKey: 'components.context-menu.examples.list.title',
      descriptionKey: 'components.context-menu.examples.list.description',
      usageHtml: `<ul class="w-full max-w-md divide-y divide-border rounded-lg border border-border">
  @for (file of contextFiles; track file) {
    <li>
      <cyr-context-menu [items]="menuActions" [ariaLabel]="file + ' actions'" (itemClick)="onFileAction(file, $event)">
        <div tabindex="0" class="flex items-center gap-2 px-3 py-2 text-sm outline-none focus-visible:bg-accent">
          <cyr-builtin-icon icon="file" sizeClass="size-4" />
          {{ file }}
        </div>
      </cyr-context-menu>
    </li>
  }
</ul>
<p class="text-sm text-muted-foreground">Last action: {{ menuChoice() }}</p>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.context-menu.accessibility.screenReader',
    snippet: `<cyr-context-menu [items]="items" ariaLabel="File actions">
  <div tabindex="0">Budget.xlsx</div>
</cyr-context-menu>`,
    keyboard: [
      { key: 'shift + f10', descriptionKey: 'components.context-menu.accessibility.open' },
      { key: 'context menu', descriptionKey: 'components.context-menu.accessibility.open' },
      { key: 'down arrow', descriptionKey: 'components.context-menu.accessibility.down' },
      { key: 'up arrow', descriptionKey: 'components.context-menu.accessibility.up' },
      { key: 'enter', descriptionKey: 'components.context-menu.accessibility.enter' },
      { key: 'escape', descriptionKey: 'components.context-menu.accessibility.escape' },
      { key: 'tab', descriptionKey: 'components.context-menu.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
