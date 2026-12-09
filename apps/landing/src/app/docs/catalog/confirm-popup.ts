import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'confirm-popup',
  name: 'Confirm Popup',
  category: 'overlay',
  descriptionKey: 'components.confirm-popup.description',
  importStatement: `import { CyrConfirmPopupComponent } from '@cyrvane/ui';`,
  selector: 'cyr-confirm-popup',
  usageHtml: `<cyr-confirm-popup message="Archive this project?" (confirmed)="archive()">
  <cyr-button variant="outline">Archive</cyr-button>
</cyr-confirm-popup>`,
  api: [
    { name: 'message', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.message' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.icon' },
    { name: 'acceptLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.acceptLabel' },
    { name: 'rejectLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.rejectLabel' },
    { name: 'acceptIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.acceptIcon' },
    { name: 'rejectIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.rejectIcon' },
    { name: 'acceptVisible', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.confirm-popup.api.acceptVisible' },
    { name: 'rejectVisible', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.confirm-popup.api.rejectVisible' },
    { name: 'defaultFocus', type: `'accept' | 'reject' | 'none'`, defaultValue: `'accept'`, descriptionKey: 'components.confirm-popup.api.defaultFocus' },
    { name: 'closeOnEscape', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.confirm-popup.api.closeOnEscape' },
    { name: 'key', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.key' },
    { name: 'visible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.confirm-popup.api.visible' },
    { name: 'appendTo', type: `'self' | 'body' | HTMLElement`, defaultValue: `'body'`, descriptionKey: 'components.confirm-popup.api.appendTo' },
    { name: 'autoZIndex', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.confirm-popup.api.autoZIndex' },
    { name: 'baseZIndex', type: `number`, defaultValue: `0`, descriptionKey: 'components.confirm-popup.api.baseZIndex' },
    { name: 'motionOptions', type: `MotionOptions | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.motionOptions' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirm-popup.api.ariaLabelledBy' },
  ],
  emitters: [
    { name: 'confirmed', parameters: '', descriptionKey: 'components.confirm-popup.emitters.confirmed' },
    { name: 'cancelled', parameters: '', descriptionKey: 'components.confirm-popup.emitters.cancelled' },
    { name: 'onShow', parameters: '', descriptionKey: 'components.confirm-popup.emitters.onShow' },
    { name: 'onHide', parameters: 'type: ConfirmEventType | undefined', descriptionKey: 'components.confirm-popup.emitters.onHide' },
  ],
  methods: [
    { name: 'confirm', parameters: '', descriptionKey: 'components.confirm-popup.methods.confirm' },
    { name: 'cancel', parameters: '', descriptionKey: 'components.confirm-popup.methods.cancel' },
    { name: 'dismiss', parameters: '', descriptionKey: 'components.confirm-popup.methods.dismiss' },
  ],
  templates: [
    { name: 'content', type: 'TemplateRef<ConfirmPopupContentTemplateContext>', descriptionKey: 'components.confirm-popup.templates.content' },
    { name: 'headless', type: 'TemplateRef<ConfirmPopupHeadlessTemplateContext>', descriptionKey: 'components.confirm-popup.templates.headless' },
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.confirm-popup.templates.icon' },
    { name: 'accepticon', type: 'TemplateRef<void>', descriptionKey: 'components.confirm-popup.templates.accepticon' },
    { name: 'rejecticon', type: 'TemplateRef<void>', descriptionKey: 'components.confirm-popup.templates.rejecticon' },
  ],
  interfaces: [
    {
      name: 'Confirmation',
      descriptionKey: 'components.confirm-popup.interfaces.confirmation.description',
      props: [
        { name: 'target?', type: `EventTarget`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.target' },
        { name: 'key?', type: `string`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.key' },
        { name: 'message?', type: `string`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.message' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.icon' },
        { name: 'acceptLabel?', type: `string`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.acceptLabel' },
        { name: 'rejectLabel?', type: `string`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.rejectLabel' },
        { name: 'acceptButtonProps?', type: `ConfirmButtonProps`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.acceptButtonProps' },
        { name: 'rejectButtonProps?', type: `ConfirmButtonProps`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.rejectButtonProps' },
        { name: 'accept?', type: `() => void`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.accept' },
        { name: 'reject?', type: `(type?: ConfirmEventType) => void`, descriptionKey: 'components.confirm-popup.interfaces.confirmation.reject' },
      ],
    },
    {
      name: 'ConfirmPopupHeadlessTemplateContext',
      descriptionKey: 'components.confirm-popup.interfaces.headless.description',
      props: [
        { name: '$implicit', type: `Confirmation`, descriptionKey: 'components.confirm-popup.interfaces.headless.implicit' },
        { name: 'onAccept', type: `() => void`, descriptionKey: 'components.confirm-popup.interfaces.headless.onAccept' },
        { name: 'onReject', type: `() => void`, descriptionKey: 'components.confirm-popup.interfaces.headless.onReject' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.confirm-popup.examples.basic.title',
      descriptionKey: 'components.confirm-popup.examples.basic.description',
      usageHtml: `<cyr-confirm-popup message="Archive this project?" acceptLabel="Archive" (confirmed)="notifyArchived()">
  <cyr-button variant="outline">Archive</cyr-button>
</cyr-confirm-popup>`,
      keyboard: [],
    },
    {
      id: 'service',
      titleKey: 'components.confirm-popup.examples.service.title',
      descriptionKey: 'components.confirm-popup.examples.service.description',
      usageHtml: `<cyr-confirm-popup key="removeMember" />
<cyr-button variant="outline" (pressed)="confirmRemove($event)">Remove member</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.confirm-popup.examples.template.title',
      descriptionKey: 'components.confirm-popup.examples.template.description',
      usageHtml: `<cyr-confirm-popup acceptLabel="Publish" rejectLabel="Not yet" defaultFocus="reject">
  <ng-template #content>
    <div class="flex w-64 flex-col gap-2 text-sm">
      <p class="font-semibold">Publish the release notes?</p>
      <p class="text-muted-foreground">Everyone in the workspace will get an email.</p>
    </div>
  </ng-template>
  <cyr-button>Publish</cyr-button>
</cyr-confirm-popup>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.confirm-popup.accessibility.screenReader',
    snippet: `<cyr-confirm-popup message="Archive this project?" ariaLabel="Confirm archive">
  <cyr-button>Archive</cyr-button>
</cyr-confirm-popup>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.confirm-popup.accessibility.tab' },
      { key: 'shift + tab', descriptionKey: 'components.confirm-popup.accessibility.shiftTab' },
      { key: 'enter', descriptionKey: 'components.confirm-popup.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.confirm-popup.accessibility.space' },
      { key: 'escape', descriptionKey: 'components.confirm-popup.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
