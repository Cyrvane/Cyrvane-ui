import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'queue',
  name: 'Queue',
  category: 'ai',
  descriptionKey: 'components.queue.description',
  importStatement: `import { CyrQueueComponent } from '@cyrvane/ui';`,
  selector: 'cyr-queue',
  usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-queue ariaLabel="Agent queue" streaming [items]="queueItems()" />
  <cyr-button class="self-start" label="Complete current" size="small" outlined (onClick)="advanceQueue()" />
</div>`,
  api: [
    { name: 'items', type: `readonly CyrQueueItem[]`, defaultValue: `[]`, descriptionKey: 'components.queue.api.items' },
    { name: 'streaming', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.queue.api.streaming' },
    { name: 'todoOpen', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.queue.api.todoOpen' },
    { name: 'completedOpen', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.queue.api.completedOpen' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.queue.api.ariaLabel' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.queue.examples.basic.title',
      descriptionKey: 'components.queue.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-queue ariaLabel="Agent queue" streaming [items]="queueItems()" />
  <cyr-button class="self-start" label="Complete current" size="small" outlined (onClick)="advanceQueue()" />
</div>`,
      usageTs: `readonly queueItems = signal<CyrQueueItem[]>([
  { id: '1', title: 'Rename the settings route', status: 'completed' },
  { id: '2', title: 'Move the profile form', status: 'in_progress', description: 'Split it into account and privacy sections.' },
  { id: '3', title: 'Update the navigation links', status: 'pending' },
  { id: '4', title: 'Remove the old page', status: 'pending' },
]);

advanceQueue(): void {
  this.queueItems.update((items) => {
    const current = items.findIndex((item) => item.status === 'in_progress');
    return items.map((item, index) =>
      index === current ? { ...item, status: 'completed' } : index === current + 1 ? { ...item, status: 'in_progress' } : item,
    );
  });
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.queue.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.queue.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.queue.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.queue.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
