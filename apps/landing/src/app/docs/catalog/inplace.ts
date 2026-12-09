import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'inplace',
  name: 'Inplace',
  category: 'layout',
  descriptionKey: 'components.inplace.description',
  importStatement: `import { CyrInplaceComponent, CyrInplaceContentDirective, CyrInplaceDisplayDirective } from '@cyrvane/ui';`,
  selector: 'cyr-inplace',
  usageHtml: `<cyr-inplace>
  <ng-template cyrInplaceDisplay>View details</ng-template>
  <ng-template cyrInplaceContent>Details</ng-template>
</cyr-inplace>`,
  api: [
    { name: 'active', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.inplace.api.active' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.inplace.api.disabled' },
    { name: 'closable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.inplace.api.closable' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.inplace.api.ariaLabel' },
  ],
  emitters: [
    { name: 'activeChange', parameters: 'boolean', descriptionKey: 'components.inplace.emitters.activeChange' },
  ],
  methods: [
    { name: 'open', parameters: '', descriptionKey: 'components.inplace.methods.open' },
    { name: 'close', parameters: '', descriptionKey: 'components.inplace.methods.close' },
  ],
  templates: [
    { name: 'cyrInplaceDisplay', type: 'void', descriptionKey: 'components.inplace.templates.cyrInplaceDisplay' },
    { name: 'cyrInplaceContent', type: 'CyrInplaceContentContext', descriptionKey: 'components.inplace.templates.cyrInplaceContent' },
  ],
  interfaces: [
    {
      name: 'CyrInplaceContentContext',
      descriptionKey: 'components.inplace.interfaces.context.description',
      props: [
        { name: '$implicit', type: `() => void`, descriptionKey: 'components.inplace.interfaces.context.implicit' },
        { name: 'close', type: `() => void`, descriptionKey: 'components.inplace.interfaces.context.close' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.inplace.examples.basic.title',
      descriptionKey: 'components.inplace.examples.basic.description',
      usageHtml: `<cyr-inplace closable ariaLabel="Edit project name" (activeChange)="projectDraft.set(projectName())">
  <ng-template cyrInplaceDisplay>
    <span class="font-medium">{{ projectName() }}</span>
    <cyr-builtin-icon icon="pencil" sizeClass="size-3.5" aria-hidden="true" />
  </ng-template>
  <ng-template cyrInplaceContent let-close>
    <form class="flex items-center gap-2" (submit)="$event.preventDefault(); projectName.set(projectDraft()); close()">
      <cyr-input-text size="sm" ariaLabel="Project name" [(value)]="projectDraft" />
      <cyr-button type="submit" size="sm" icon="check" ariaLabel="Save" />
    </form>
  </ng-template>
</cyr-inplace>`,
      keyboard: [],
    },
    {
      id: 'content',
      titleKey: 'components.inplace.examples.content.title',
      descriptionKey: 'components.inplace.examples.content.description',
      usageHtml: `<cyr-inplace>
  <ng-template cyrInplaceDisplay>View shipping details</ng-template>
  <ng-template cyrInplaceContent>
    <p class="m-0 max-w-sm text-sm">Ships in 2 business days from the central warehouse. Free returns within 30 days.</p>
  </ng-template>
</cyr-inplace>`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.inplace.examples.disabled.title',
      descriptionKey: 'components.inplace.examples.disabled.description',
      usageHtml: `<cyr-inplace disabled>
  <ng-template cyrInplaceDisplay>Locked field</ng-template>
  <ng-template cyrInplaceContent>Content</ng-template>
</cyr-inplace>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.inplace.accessibility.screenReader',
    snippet: `<cyr-inplace closable ariaLabel="Edit name" (activeChange)="draft.set(name())">
  <ng-template cyrInplaceDisplay>{{ name() }}</ng-template>
  <ng-template cyrInplaceContent let-close>
    <form (submit)="$event.preventDefault(); name.set(draft()); close()">
      <cyr-input-text ariaLabel="Name" [(value)]="draft" />
      <cyr-button type="submit" icon="check" ariaLabel="Save" />
    </form>
  </ng-template>
</cyr-inplace>`,
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.inplace.accessibility.enter' },
      { key: 'Space', descriptionKey: 'components.inplace.accessibility.space' },
      { key: 'Escape', descriptionKey: 'components.inplace.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
