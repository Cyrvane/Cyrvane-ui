import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'popover',
  name: 'Popover',
  category: 'overlay',
  descriptionKey: 'components.popover.description',
  importStatement: `import { CyrPopoverComponent } from '@cyrvane/ui';`,
  selector: 'cyr-popover',
  usageHtml: `<cyr-popover>
  <cyr-button cyrPopoverTrigger>Share</cyr-button>
  <div cyrPopoverContent>...</div>
</cyr-popover>`,
  api: [
    { name: 'visible', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.popover.api.visible' },
    { name: 'dismissable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.popover.api.dismissable' },
    { name: 'showCloseIcon', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.popover.api.showCloseIcon' },
    { name: 'closeIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.popover.api.closeIcon' },
    { name: 'closeAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.popover.api.closeAriaLabel' },
    { name: 'focusOnShow', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.popover.api.focusOnShow' },
    { name: 'appendTo', type: `'self' | 'body' | HTMLElement`, defaultValue: `'body'`, descriptionKey: 'components.popover.api.appendTo' },
    { name: 'autoZIndex', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.popover.api.autoZIndex' },
    { name: 'baseZIndex', type: `number`, defaultValue: `0`, descriptionKey: 'components.popover.api.baseZIndex' },
    { name: 'motionOptions', type: `MotionOptions | undefined`, defaultValue: `undefined`, descriptionKey: 'components.popover.api.motionOptions' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.popover.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.popover.api.ariaLabelledBy' },
  ],
  emitters: [
    { name: 'onShow', parameters: '', descriptionKey: 'components.popover.emitters.onShow' },
    { name: 'onHide', parameters: '', descriptionKey: 'components.popover.emitters.onHide' },
  ],
  methods: [
    { name: 'toggle', parameters: 'event?: Event, target?: PopoverTarget', descriptionKey: 'components.popover.methods.toggle' },
    { name: 'show', parameters: 'event?: Event, target?: PopoverTarget', descriptionKey: 'components.popover.methods.show' },
    { name: 'hide', parameters: '', descriptionKey: 'components.popover.methods.hide' },
  ],
  templates: [
    { name: 'content', type: 'TemplateRef<PopoverContentTemplateContext>', descriptionKey: 'components.popover.templates.content' },
    { name: 'closeicon', type: 'TemplateRef<void>', descriptionKey: 'components.popover.templates.closeicon' },
  ],
  interfaces: [
    {
      name: 'PopoverContentTemplateContext',
      descriptionKey: 'components.popover.interfaces.context.description',
      props: [
        { name: 'closeCallback', type: `() => void`, descriptionKey: 'components.popover.interfaces.context.closeCallback' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.popover.examples.basic.title',
      descriptionKey: 'components.popover.examples.basic.description',
      usageHtml: `<cyr-popover ariaLabel="Share">
  <cyr-button cyrPopoverTrigger variant="outline">Share</cyr-button>
  <div cyrPopoverContent class="w-64">
    <p class="mb-2 text-sm font-semibold">Share this board</p>
    <cyr-input-text value="cyrvane.dev/b/roadmap" ariaLabel="Link" readonly fluid />
  </div>
</cyr-popover>`,
      keyboard: [],
    },
    {
      id: 'close',
      titleKey: 'components.popover.examples.close.title',
      descriptionKey: 'components.popover.examples.close.description',
      usageHtml: `<cyr-popover ariaLabel="Shortcuts" showCloseIcon>
  <cyr-button cyrPopoverTrigger variant="outline">Shortcuts</cyr-button>
  <div cyrPopoverContent class="w-56 pe-6 text-sm">
    <p class="mb-1 font-semibold">Shortcuts</p>
    <p class="text-muted-foreground">Press N to create a card and / to search.</p>
  </div>
</cyr-popover>`,
      keyboard: [],
    },
    {
      id: 'programmatic',
      titleKey: 'components.popover.examples.programmatic.title',
      descriptionKey: 'components.popover.examples.programmatic.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="teamPopover.toggle($event)">Team</cyr-button>
<cyr-popover #teamPopover="cyrPopover" ariaLabel="Team">
  <ng-template #content let-close="closeCallback">
    <ul class="w-56 text-sm">
      @for (member of teamMembers; track member) {
        <li>
          <button type="button" class="w-full rounded-md px-2 py-1.5 text-start hover:bg-muted" (click)="close()">{{ member }}</button>
        </li>
      }
    </ul>
  </ng-template>
</cyr-popover>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.popover.accessibility.screenReader',
    snippet: `<cyr-popover ariaLabel="Share">
  <cyr-button cyrPopoverTrigger>Share</cyr-button>
  <div cyrPopoverContent>...</div>
</cyr-popover>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.popover.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.popover.accessibility.enter' },
      { key: 'escape', descriptionKey: 'components.popover.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
