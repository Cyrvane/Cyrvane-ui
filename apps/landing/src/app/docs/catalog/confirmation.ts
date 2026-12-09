import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'confirmation',
  name: 'Confirmation',
  category: 'ai',
  descriptionKey: 'components.confirmation.description',
  importStatement: `import { CyrConfirmationComponent } from '@cyrvane/ui';`,
  selector: 'cyr-confirmation',
  usageHtml: `<div class="flex w-full max-w-lg flex-col gap-3">
  <cyr-confirmation
    icon="trash"
    title="Delete 3 draft files?"
    description="They move to the trash of the project."
    [state]="deleteState()"
    (approve)="deleteState.set('approved')"
    (deny)="deleteState.set('denied')"
  />
  <cyr-button class="self-start" label="Ask again" size="small" text (onClick)="deleteState.set('requested')" />
</div>`,
  api: [
    { name: 'title', type: `string`, defaultValue: `''`, descriptionKey: 'components.confirmation.api.title' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirmation.api.description' },
    { name: 'state', type: `'requested' | 'approved' | 'denied'`, defaultValue: `'requested'`, descriptionKey: 'components.confirmation.api.state' },
    { name: 'icon', type: `string`, defaultValue: `'terminal'`, descriptionKey: 'components.confirmation.api.icon' },
    { name: 'approveLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirmation.api.approveLabel' },
    { name: 'denyLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.confirmation.api.denyLabel' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.confirmation.api.disabled' },
  ],
  emitters: [
    { name: 'approve', parameters: 'void', descriptionKey: 'components.confirmation.emitters.approve' },
    { name: 'deny', parameters: 'void', descriptionKey: 'components.confirmation.emitters.deny' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.confirmation.examples.basic.title',
      descriptionKey: 'components.confirmation.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-lg flex-col gap-3">
  <cyr-confirmation
    icon="trash"
    title="Delete 3 draft files?"
    description="They move to the trash of the project."
    [state]="deleteState()"
    (approve)="deleteState.set('approved')"
    (deny)="deleteState.set('denied')"
  />
  <cyr-button class="self-start" label="Ask again" size="small" text (onClick)="deleteState.set('requested')" />
</div>`,
      usageTs: `readonly deleteState = signal<CyrConfirmationState>('requested');`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.confirmation.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.confirmation.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.confirmation.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
