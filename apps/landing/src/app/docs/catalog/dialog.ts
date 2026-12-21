import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'dialog',
  name: 'Dialog',
  category: 'overlay',
  descriptionKey: 'components.dialog.description',
  importStatement: `import { CyrDialogComponent } from '@cyrvane/ui';`,
  selector: 'cyr-dialog',
  usageHtml: `<cyr-dialog [(visible)]="visible" header="Edit profile">...</cyr-dialog>`,
  api: [
    { name: 'visible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.dialog.api.visible' },
    { name: 'header', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.header' },
    { name: 'width', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.width' },
    { name: 'modal', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.modal' },
    { name: 'position', type: `'center' | 'top' | 'bottom' | 'left' | 'right' | 'topleft' | 'topright' | 'bottomleft' | 'bottomright'`, defaultValue: `'center'`, descriptionKey: 'components.dialog.api.position' },
    { name: 'closable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.closable' },
    { name: 'closeOnEscape', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.closeOnEscape' },
    { name: 'dismissableMask', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.dismissableMask' },
    { name: 'closeGuard', type: `() => boolean | Promise<boolean>`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.closeGuard' },
    { name: 'draggable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.dialog.api.draggable' },
    { name: 'resizable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.dialog.api.resizable' },
    { name: 'maximizable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.dialog.api.maximizable' },
    { name: 'keepInViewport', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.keepInViewport' },
    { name: 'minX', type: `number`, defaultValue: `0`, descriptionKey: 'components.dialog.api.minX' },
    { name: 'minY', type: `number`, defaultValue: `0`, descriptionKey: 'components.dialog.api.minY' },
    { name: 'showHeader', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.showHeader' },
    { name: 'blockScroll', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.blockScroll' },
    { name: 'breakpoints', type: `Record<string, string> | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.breakpoints' },
    { name: 'focusOnShow', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.focusOnShow' },
    { name: 'focusTrap', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.focusTrap' },
    { name: 'appendTo', type: `'self' | 'body' | HTMLElement`, defaultValue: `'self'`, descriptionKey: 'components.dialog.api.appendTo' },
    { name: 'autoZIndex', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.dialog.api.autoZIndex' },
    { name: 'baseZIndex', type: `number`, defaultValue: `0`, descriptionKey: 'components.dialog.api.baseZIndex' },
    { name: 'rtl', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.dialog.api.rtl' },
    { name: 'closeIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.closeIcon' },
    { name: 'maximizeIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.maximizeIcon' },
    { name: 'minimizeIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.minimizeIcon' },
    { name: 'closeAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.closeAriaLabel' },
    { name: 'closeTabindex', type: `string`, defaultValue: `'0'`, descriptionKey: 'components.dialog.api.closeTabindex' },
    { name: 'closeButtonProps', type: `ButtonProps | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.closeButtonProps' },
    { name: 'maximizeButtonProps', type: `ButtonProps | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.maximizeButtonProps' },
    { name: 'motionOptions', type: `MotionOptions | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.motionOptions' },
    { name: 'maskMotionOptions', type: `MotionOptions | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.maskMotionOptions' },
    { name: 'dialogRole', type: `'dialog' | 'alertdialog'`, defaultValue: `'dialog'`, descriptionKey: 'components.dialog.api.dialogRole' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.ariaLabelledBy' },
    { name: 'ariaDescribedBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.dialog.api.ariaDescribedBy' },
  ],
  emitters: [
    { name: 'onShow', parameters: '', descriptionKey: 'components.dialog.emitters.onShow' },
    { name: 'onHide', parameters: '', descriptionKey: 'components.dialog.emitters.onHide' },
    { name: 'onMaximize', parameters: 'event: DialogMaximizeEvent', descriptionKey: 'components.dialog.emitters.onMaximize' },
    { name: 'onDragStart', parameters: 'event: MouseEvent', descriptionKey: 'components.dialog.emitters.onDragStart' },
    { name: 'onDragEnd', parameters: 'event: MouseEvent', descriptionKey: 'components.dialog.emitters.onDragEnd' },
    { name: 'onResizeInit', parameters: 'event: MouseEvent', descriptionKey: 'components.dialog.emitters.onResizeInit' },
    { name: 'onResizeEnd', parameters: 'event: MouseEvent', descriptionKey: 'components.dialog.emitters.onResizeEnd' },
  ],
  methods: [
    { name: 'close', parameters: '', descriptionKey: 'components.dialog.methods.close' },
  ],
  templates: [
    { name: 'header', type: 'TemplateRef<DialogHeaderTemplateContext>', descriptionKey: 'components.dialog.templates.header' },
    { name: 'content', type: 'TemplateRef<DialogContentTemplateContext>', descriptionKey: 'components.dialog.templates.content' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.dialog.templates.footer' },
    { name: 'headless', type: 'TemplateRef<DialogHeadlessTemplateContext>', descriptionKey: 'components.dialog.templates.headless' },
    { name: 'closeicon', type: 'TemplateRef<void>', descriptionKey: 'components.dialog.templates.closeicon' },
    { name: 'maximizeicon', type: 'TemplateRef<void>', descriptionKey: 'components.dialog.templates.maximizeicon' },
    { name: 'minimizeicon', type: 'TemplateRef<void>', descriptionKey: 'components.dialog.templates.minimizeicon' },
  ],
  interfaces: [
    {
      name: 'DialogHeaderTemplateContext',
      descriptionKey: 'components.dialog.interfaces.context.description',
      props: [
        { name: 'closeCallback', type: `() => void`, descriptionKey: 'components.dialog.interfaces.context.closeCallback' },
        { name: 'maximizeCallback', type: `() => void`, descriptionKey: 'components.dialog.interfaces.context.maximizeCallback' },
        { name: 'maximized', type: `boolean`, descriptionKey: 'components.dialog.interfaces.context.maximized' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.dialog.examples.basic.title',
      descriptionKey: 'components.dialog.examples.basic.description',
      usageHtml: `<cyr-button (pressed)="dialogOpen.set(true)">Edit profile</cyr-button>
<cyr-dialog [(visible)]="dialogOpen" header="Edit profile">
  <p class="mb-4 text-sm text-muted-foreground">Update the name shown to your team.</p>
  <cyr-input-text label="Name" value="Lara Fuentes" fluid />
  <ng-template #footer>
    <cyr-button variant="outline" (pressed)="dialogOpen.set(false)">Cancel</cyr-button>
    <cyr-button (pressed)="dialogOpen.set(false)">Save</cyr-button>
  </ng-template>
</cyr-dialog>`,
      keyboard: [],
    },
    {
      id: 'position',
      titleKey: 'components.dialog.examples.position.title',
      descriptionKey: 'components.dialog.examples.position.description',
      usageHtml: `@for (place of dialogPlaces; track place) {
  <cyr-button variant="outline" (pressed)="openDialogAt(place)">{{ place }}</cyr-button>
}
<cyr-dialog [(visible)]="dialogPlaceOpen" [position]="dialogPlace()" header="Filters" [draggable]="false">
  <p class="text-sm text-muted-foreground">Narrow the list by status, owner and date.</p>
</cyr-dialog>`,
      keyboard: [],
    },
    {
      id: 'maximizable',
      titleKey: 'components.dialog.examples.maximizable.title',
      descriptionKey: 'components.dialog.examples.maximizable.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="dialogMaxOpen.set(true)">Open report</cyr-button>
<cyr-dialog [(visible)]="dialogMaxOpen" header="Monthly report" maximizable draggable resizable>
  <p class="text-sm text-muted-foreground">Drag the header to move it, the corner to resize it, or maximize it to use the whole screen.</p>
</cyr-dialog>`,
      keyboard: [],
    },
    {
      id: 'nonmodal',
      titleKey: 'components.dialog.examples.nonmodal.title',
      descriptionKey: 'components.dialog.examples.nonmodal.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="dialogFreeOpen.set(true)">Open notes</cyr-button>
<cyr-dialog [(visible)]="dialogFreeOpen" header="Notes" [modal]="false" [blockScroll]="false" position="bottomright" draggable>
  <p class="text-sm text-muted-foreground">The page stays usable while this window is open.</p>
</cyr-dialog>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.dialog.examples.template.title',
      descriptionKey: 'components.dialog.examples.template.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="dialogTplOpen.set(true)">Open invitation</cyr-button>
<cyr-dialog [(visible)]="dialogTplOpen">
  <ng-template #header>
    <span class="flex items-center gap-2 font-semibold">
      <cyr-avatar src="images/avatar-lf.svg" alt="" size="sm" />
      Lara invited you
    </span>
  </ng-template>
  <p class="text-sm text-muted-foreground">Join the Design team workspace.</p>
  <ng-template #footer>
    <cyr-button (pressed)="dialogTplOpen.set(false)">Join</cyr-button>
  </ng-template>
</cyr-dialog>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.dialog.accessibility.screenReader',
    snippet: `<cyr-dialog [(visible)]="visible" header="Edit profile" ariaDescribedBy="profile-help">
  <p id="profile-help">Update the name shown to your team.</p>
</cyr-dialog>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.dialog.accessibility.tab' },
      { key: 'shift + tab', descriptionKey: 'components.dialog.accessibility.shiftTab' },
      { key: 'escape', descriptionKey: 'components.dialog.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
