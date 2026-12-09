import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'hover-card',
  name: 'Hover Card',
  category: 'overlay',
  descriptionKey: 'components.hover-card.description',
  importStatement: `import { CyrHoverCardComponent, CyrHoverCardTriggerDirective, CyrHoverCardContentDirective } from '@cyrvane/ui';`,
  selector: 'cyr-hover-card',
  usageHtml: `<div class="text-sm">
  Reviewed by
  <cyr-hover-card ariaLabel="Profile of Lena Varga">
    <button cyrHoverCardTrigger type="button" class="cursor-pointer font-medium underline underline-offset-4">Lena Varga</button>
    <ng-template cyrHoverCardContent>
      <div class="flex gap-3">
        <cyr-avatar initials="LV" />
        <div class="flex flex-col gap-1">
          <span class="font-medium">Lena Varga</span>
          <span class="text-xs text-muted-foreground">Design systems lead since March 2024.</span>
        </div>
      </div>
    </ng-template>
  </cyr-hover-card>
</div>`,
  api: [
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.hover-card.api.open' },
    { name: 'openDelay', type: `number`, defaultValue: `200`, descriptionKey: 'components.hover-card.api.openDelay' },
    { name: 'closeDelay', type: `number`, defaultValue: `150`, descriptionKey: 'components.hover-card.api.closeDelay' },
    { name: 'side', type: `'bottom' | 'top'`, defaultValue: `'bottom'`, descriptionKey: 'components.hover-card.api.side' },
    { name: 'align', type: `'start' | 'center' | 'end'`, defaultValue: `'start'`, descriptionKey: 'components.hover-card.api.align' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.hover-card.api.disabled' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.hover-card.api.ariaLabel' },
    { name: 'panelStyleClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.hover-card.api.panelStyleClass' },
  ],
  emitters: [
    { name: 'openChange', parameters: 'boolean', descriptionKey: 'components.hover-card.emitters.openChange' },
  ],
  methods: [
    { name: 'show', parameters: '', descriptionKey: 'components.hover-card.methods.show' },
    { name: 'hide', parameters: '', descriptionKey: 'components.hover-card.methods.hide' },
  ],
  templates: [
    { name: 'cyrHoverCardContent', type: 'TemplateRef<void>', descriptionKey: 'components.hover-card.templates.cyrHoverCardContent' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.hover-card.examples.basic.title',
      descriptionKey: 'components.hover-card.examples.basic.description',
      usageHtml: `<div class="text-sm">
  Reviewed by
  <cyr-hover-card ariaLabel="Profile of Lena Varga">
    <button cyrHoverCardTrigger type="button" class="cursor-pointer font-medium underline underline-offset-4">Lena Varga</button>
    <ng-template cyrHoverCardContent>
      <div class="flex gap-3">
        <cyr-avatar initials="LV" />
        <div class="flex flex-col gap-1">
          <span class="font-medium">Lena Varga</span>
          <span class="text-xs text-muted-foreground">Design systems lead since March 2024.</span>
        </div>
      </div>
    </ng-template>
  </cyr-hover-card>
</div>`,
      keyboard: [],
    },
    {
      id: 'position',
      titleKey: 'components.hover-card.examples.position.title',
      descriptionKey: 'components.hover-card.examples.position.description',
      usageHtml: `<cyr-hover-card side="top" align="center" ariaLabel="Release notes">
  <cyr-button cyrHoverCardTrigger label="Version 4.2" size="small" outlined />
  <ng-template cyrHoverCardContent>
    <p class="m-0 text-sm">Faster tables, a new signature pad and right-to-left fixes.</p>
  </ng-template>
</cyr-hover-card>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.hover-card.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.hover-card.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.hover-card.accessibility.enter' },
      { key: 'escape', descriptionKey: 'components.hover-card.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
