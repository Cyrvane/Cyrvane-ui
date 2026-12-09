import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'drawer',
  name: 'Drawer',
  category: 'overlay',
  descriptionKey: 'components.drawer.description',
  importStatement: `import { CyrDrawerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-drawer',
  usageHtml: `<cyr-drawer header="Filters" [(visible)]="open">…</cyr-drawer>`,
  api: [
    { name: 'visible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.drawer.api.visible' },
    { name: 'position', type: `'start' | 'end' | 'top' | 'bottom'`, defaultValue: `'start'`, descriptionKey: 'components.drawer.api.position' },
    { name: 'size', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.drawer.api.size' },
    { name: 'fullScreen', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.drawer.api.fullScreen' },
    { name: 'header', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.drawer.api.header' },
    { name: 'showHeader', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.drawer.api.showHeader' },
    { name: 'closable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.drawer.api.closable' },
    { name: 'modal', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.drawer.api.modal' },
    { name: 'closeOnEscape', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.drawer.api.closeOnEscape' },
    { name: 'dismissableMask', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.drawer.api.dismissableMask' },
    { name: 'blockScroll', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.drawer.api.blockScroll' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.drawer.api.ariaLabel' },
    { name: 'closeAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.drawer.api.closeAriaLabel' },
    { name: 'panelClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.drawer.api.panelClass' },
    { name: 'contentClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.drawer.api.contentClass' },
  ],
  emitters: [
    { name: 'visibleChange', parameters: 'boolean', descriptionKey: 'components.drawer.emitters.visibleChange' },
    { name: 'opened', parameters: 'void', descriptionKey: 'components.drawer.emitters.opened' },
    { name: 'closed', parameters: 'void', descriptionKey: 'components.drawer.emitters.closed' },
  ],
  methods: [
    { name: 'show', parameters: '', descriptionKey: 'components.drawer.methods.show' },
    { name: 'hide', parameters: '', descriptionKey: 'components.drawer.methods.hide' },
    { name: 'toggle', parameters: '', descriptionKey: 'components.drawer.methods.toggle' },
  ],
  templates: [
    { name: 'cyrDrawerHeader', type: 'CyrDrawerTemplateContext', descriptionKey: 'components.drawer.templates.cyrDrawerHeader' },
    { name: 'cyrDrawerFooter', type: 'CyrDrawerTemplateContext', descriptionKey: 'components.drawer.templates.cyrDrawerFooter' },
  ],
  interfaces: [
    {
      name: 'CyrDrawerTemplateContext',
      descriptionKey: 'components.drawer.interfaces.context.description',
      props: [
        { name: '$implicit', type: `() => void`, descriptionKey: 'components.drawer.interfaces.context.implicit' },
        { name: 'close', type: `() => void`, descriptionKey: 'components.drawer.interfaces.context.close' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.drawer.examples.basic.title',
      descriptionKey: 'components.drawer.examples.basic.description',
      usageHtml: `<cyr-button label="Open filters" (click)="drawer.show()" />
<cyr-drawer #drawer header="Filters">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>`,
      keyboard: [],
    },
    {
      id: 'position',
      titleKey: 'components.drawer.examples.position.title',
      descriptionKey: 'components.drawer.examples.position.description',
      usageHtml: `<div class="flex flex-wrap gap-2">
  <cyr-button label="Start" variant="outline" (click)="start.show()" />
  <cyr-button label="End" variant="outline" (click)="end.show()" />
  <cyr-button label="Top" variant="outline" (click)="top.show()" />
  <cyr-button label="Bottom" variant="outline" (click)="bottom.show()" />
</div>
<cyr-drawer #start header="Start">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>
<cyr-drawer #end position="end" header="End">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>
<cyr-drawer #top position="top" header="Top">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>
<cyr-drawer #bottom position="bottom" header="Bottom">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.drawer.examples.size.title',
      descriptionKey: 'components.drawer.examples.size.description',
      usageHtml: `<cyr-button label="Open details" (click)="drawer.show()" />
<cyr-drawer #drawer position="end" size="32rem" header="Order #1042">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>`,
      keyboard: [],
    },
    {
      id: 'footer',
      titleKey: 'components.drawer.examples.footer.title',
      descriptionKey: 'components.drawer.examples.footer.description',
      usageHtml: `<cyr-button label="Edit profile" (click)="drawer.show()" />
<cyr-drawer #drawer position="end" header="Edit profile">
  <cyr-input-text label="Name" />
  <ng-template cyrDrawerFooter let-close>
    <cyr-button label="Cancel" variant="outline" (click)="close()" />
    <cyr-button label="Save" (click)="close()" />
  </ng-template>
</cyr-drawer>`,
      keyboard: [],
    },
    {
      id: 'header',
      titleKey: 'components.drawer.examples.header.title',
      descriptionKey: 'components.drawer.examples.header.description',
      usageHtml: `<cyr-button label="Show notifications" (click)="drawer.show()" />
<cyr-drawer #drawer position="end">
  <ng-template cyrDrawerHeader>
    <h2 class="m-0 text-base font-semibold">Notifications</h2>
    <p class="m-0 text-xs text-muted-foreground">3 unread</p>
  </ng-template>
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>`,
      keyboard: [],
    },
    {
      id: 'full',
      titleKey: 'components.drawer.examples.full.title',
      descriptionKey: 'components.drawer.examples.full.description',
      usageHtml: `<cyr-button label="Open full screen" (click)="drawer.show()" />
<cyr-drawer #drawer fullScreen header="Preview">
  <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
</cyr-drawer>`,
      keyboard: [],
    },
    {
      id: 'non-modal',
      titleKey: 'components.drawer.examples.non-modal.title',
      descriptionKey: 'components.drawer.examples.non-modal.description',
      usageHtml: `<cyr-button label="Open help" (click)="drawer.show()" />
<cyr-drawer #drawer position="end" header="Help" [modal]="false">
  <p class="m-0 text-sm text-muted-foreground">The page stays usable while this panel is open. Press Escape or the close button to hide it.</p>
</cyr-drawer>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.drawer.accessibility.screenReader',
    snippet: `<cyr-button label="Open filters" (click)="drawer.show()" />
<cyr-drawer #drawer header="Filters">…</cyr-drawer>`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.drawer.accessibility.tab' },
      { key: 'Escape', descriptionKey: 'components.drawer.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
