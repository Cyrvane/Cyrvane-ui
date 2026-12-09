import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'checkpoint',
  name: 'Checkpoint',
  category: 'ai',
  descriptionKey: 'components.checkpoint.description',
  importStatement: `import { CyrCheckpointComponent } from '@cyrvane/ui';`,
  selector: 'cyr-checkpoint',
  usageHtml: `<div class="flex w-full max-w-lg flex-col gap-3 text-sm">
  <p class="m-0">Agent: I added the pricing table.</p>
  <cyr-checkpoint detail="10:42" (restore)="laterTurns.set([])" />
  @for (turn of laterTurns(); track turn) {
    <p class="m-0">{{ turn }}</p>
  }
  @if (laterTurns().length === 0) {
    <cyr-button class="self-start" label="Add turns again" size="small" text (onClick)="laterTurns.set(defaultTurns)" />
  }
</div>`,
  api: [
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.checkpoint.api.label' },
    { name: 'detail', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.checkpoint.api.detail' },
    { name: 'icon', type: `string`, defaultValue: `'bookmark'`, descriptionKey: 'components.checkpoint.api.icon' },
    { name: 'restoreLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.checkpoint.api.restoreLabel' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.checkpoint.api.disabled' },
  ],
  emitters: [
    { name: 'restore', parameters: 'void', descriptionKey: 'components.checkpoint.emitters.restore' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.checkpoint.examples.basic.title',
      descriptionKey: 'components.checkpoint.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-lg flex-col gap-3 text-sm">
  <p class="m-0">Agent: I added the pricing table.</p>
  <cyr-checkpoint detail="10:42" (restore)="laterTurns.set([])" />
  @for (turn of laterTurns(); track turn) {
    <p class="m-0">{{ turn }}</p>
  }
  @if (laterTurns().length === 0) {
    <cyr-button class="self-start" label="Add turns again" size="small" text (onClick)="laterTurns.set(defaultTurns)" />
  }
</div>`,
      usageTs: `readonly defaultTurns = ['You: Make the cards smaller.', 'Agent: Done, the cards now use the compact size.'];
readonly laterTurns = signal(this.defaultTurns);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.checkpoint.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.checkpoint.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.checkpoint.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
