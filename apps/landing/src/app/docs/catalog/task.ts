import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'task',
  name: 'Task',
  category: 'ai',
  descriptionKey: 'components.task.description',
  importStatement: `import { CyrTaskComponent } from '@cyrvane/ui';`,
  selector: 'cyr-task',
  usageHtml: `<div class="flex w-full max-w-lg flex-col gap-1">
  <cyr-task title="Updated the page metadata" detail="8 s" [steps]="metadataSteps" (fileClick)="openedFile.set($event.file ?? '')" />
  <cyr-task title="Adding dark mode tokens" status="running" [steps]="tokenSteps" (fileClick)="openedFile.set($event.file ?? '')" />
  <p class="m-0 mt-2 text-sm text-muted-foreground">Opened: {{ openedFile() || 'none' }}</p>
</div>`,
  api: [
    { name: 'title', type: `string`, defaultValue: `''`, descriptionKey: 'components.task.api.title' },
    { name: 'status', type: `'running' | 'done' | 'error'`, defaultValue: `'done'`, descriptionKey: 'components.task.api.status' },
    { name: 'steps', type: `readonly CyrTaskStep[]`, defaultValue: `[]`, descriptionKey: 'components.task.api.steps' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.task.api.icon' },
    { name: 'detail', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.task.api.detail' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.task.api.open' },
    { name: 'autoToggle', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.task.api.autoToggle' },
  ],
  emitters: [
    { name: 'fileClick', parameters: 'CyrTaskStep', descriptionKey: 'components.task.emitters.fileClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.task.examples.basic.title',
      descriptionKey: 'components.task.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-lg flex-col gap-1">
  <cyr-task title="Updated the page metadata" detail="8 s" [steps]="metadataSteps" (fileClick)="openedFile.set($event.file ?? '')" />
  <cyr-task title="Adding dark mode tokens" status="running" [steps]="tokenSteps" (fileClick)="openedFile.set($event.file ?? '')" />
  <p class="m-0 mt-2 text-sm text-muted-foreground">Opened: {{ openedFile() || 'none' }}</p>
</div>`,
      usageTs: `readonly metadataSteps: CyrTaskStep[] = [
  { label: 'Searched for the page titles', icon: 'search' },
  { label: 'Read', icon: 'book-open', file: 'app.routes.ts' },
  { label: 'Edited', icon: 'pencil', file: 'seo.service.ts' },
];
readonly tokenSteps: CyrTaskStep[] = [
  { label: 'Read', icon: 'book-open', file: 'tokens.css' },
  { label: 'Writing the dark palette', status: 'running' },
  { label: 'Check the contrast', status: 'pending' },
];
readonly openedFile = signal('');`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.task.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.task.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.task.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.task.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
