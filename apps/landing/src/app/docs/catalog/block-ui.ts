import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'block-ui',
  name: 'Block UI',
  category: 'feedback',
  descriptionKey: 'components.block-ui.description',
  importStatement: `import { CyrBlockUiComponent, CyrBlockUiMaskDirective } from '@cyrvane/ui';`,
  selector: 'cyr-block-ui',
  usageHtml: `<cyr-block-ui [blocked]="saving()">
  <form>…</form>
</cyr-block-ui>`,
  api: [
    { name: 'blocked', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.block-ui.api.blocked' },
    { name: 'maskClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.block-ui.api.maskClass' },
    { name: 'icon', type: `string | null`, defaultValue: `'lock'`, descriptionKey: 'components.block-ui.api.icon' },
  ],
  templates: [
    { name: 'cyrBlockUiMask', type: 'void', descriptionKey: 'components.block-ui.templates.cyrBlockUiMask' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.block-ui.examples.basic.title',
      descriptionKey: 'components.block-ui.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-button variant="outline" class="self-start" (pressed)="blocked.set(!blocked())">{{ blocked() ? 'Unblock' : 'Block' }}</cyr-button>
  <cyr-block-ui [blocked]="blocked()" class="rounded-lg border border-border">
    <div class="flex flex-col gap-3 p-4">
      <p class="m-0 text-sm">While blocked, the fields and buttons of this panel cannot be used or focused.</p>
      <cyr-input-text label="Title" fluid />
      <cyr-button class="self-end">Save</cyr-button>
    </div>
  </cyr-block-ui>
</div>`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.block-ui.examples.icon.title',
      descriptionKey: 'components.block-ui.examples.icon.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-button variant="outline" class="self-start" (pressed)="archived.set(!archived())">{{ archived() ? 'Restore' : 'Archive' }}</cyr-button>
  <cyr-block-ui [blocked]="archived()" icon="folder" class="rounded-lg border border-border">
    <div class="flex flex-col gap-3 p-4">
      <p class="m-0 text-sm">Archived projects are read only.</p>
      <cyr-input-text label="Title" fluid />
      <cyr-button class="self-end">Save</cyr-button>
    </div>
  </cyr-block-ui>
</div>`,
      keyboard: [],
    },
    {
      id: 'mask',
      titleKey: 'components.block-ui.examples.mask.title',
      descriptionKey: 'components.block-ui.examples.mask.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-button variant="outline" class="self-start" (pressed)="saving.set(!saving())">{{ saving() ? 'Stop' : 'Save' }}</cyr-button>
  <cyr-block-ui [blocked]="saving()" class="rounded-lg border border-border">
    <div class="flex flex-col gap-3 p-4">
      <cyr-input-text label="Email" fluid />
      <cyr-input-text label="Company" fluid />
    </div>
    <ng-template cyrBlockUiMask>
      <div class="flex items-center gap-2 text-sm font-medium">
        <cyr-progress-spinner size="sm" />
        Saving…
      </div>
    </ng-template>
  </cyr-block-ui>
</div>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.block-ui.accessibility.screenReader',
    snippet: `<cyr-block-ui [blocked]="saving()">
  <form>…</form>
  <ng-template cyrBlockUiMask>
    <cyr-progress-spinner size="sm" />
  </ng-template>
</cyr-block-ui>`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
