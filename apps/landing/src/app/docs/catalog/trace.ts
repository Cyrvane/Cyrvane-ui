import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'trace',
  name: 'Trace',
  category: 'ai',
  descriptionKey: 'components.trace.description',
  importStatement: `import { CyrTraceComponent, CyrTraceItemComponent, CyrTraceContentDirective } from '@cyrvane/ui';`,
  selector: 'cyr-trace',
  usageHtml: `<cyr-trace class="w-full max-w-md" ariaLabel="Agent steps">
  <cyr-trace-item label="Read the project files" status="done" detail="2 s" />
  <cyr-trace-item label="Found 12 color tokens" status="done" icon="search">
    <ng-template cyrTraceContent>styles.css has 9 tokens and theme.ts has 3.</ng-template>
  </cyr-trace-item>
  <cyr-trace-item label="Updating the button styles" status="running" />
  <cyr-trace-item label="Run the visual tests" status="pending" />
</cyr-trace>`,
  api: [
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.trace.api.ariaLabel' },
    { name: 'label', type: `string`, defaultValue: `''`, descriptionKey: 'components.trace.api.label' },
    { name: 'status', type: `'none' | 'pending' | 'running' | 'done' | 'error'`, defaultValue: `'none'`, descriptionKey: 'components.trace.api.status' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.trace.api.icon' },
    { name: 'detail', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.trace.api.detail' },
    { name: 'statusLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.trace.api.statusLabel' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.trace.api.open' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.trace.api.disabled' },
  ],
  emitters: [
    { name: 'toggled', parameters: 'boolean', descriptionKey: 'components.trace.emitters.toggled' },
    { name: 'openChange', parameters: 'boolean', descriptionKey: 'components.trace.emitters.openChange' },
  ],
  templates: [
    { name: 'cyrTraceContent', type: 'TemplateRef<void>', descriptionKey: 'components.trace.templates.cyrTraceContent' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.trace.examples.basic.title',
      descriptionKey: 'components.trace.examples.basic.description',
      usageHtml: `<cyr-trace class="w-full max-w-md" ariaLabel="Agent steps">
  <cyr-trace-item label="Read the project files" status="done" detail="2 s" />
  <cyr-trace-item label="Found 12 color tokens" status="done" icon="search">
    <ng-template cyrTraceContent>styles.css has 9 tokens and theme.ts has 3.</ng-template>
  </cyr-trace-item>
  <cyr-trace-item label="Updating the button styles" status="running" />
  <cyr-trace-item label="Run the visual tests" status="pending" />
</cyr-trace>`,
      keyboard: [],
    },
    {
      id: 'actions',
      titleKey: 'components.trace.examples.actions.title',
      descriptionKey: 'components.trace.examples.actions.description',
      usageHtml: `<cyr-trace-item class="w-full max-w-md" label="Build failed" status="error" [(open)]="buildOpen">
  <cyr-button cyrTraceActions label="Retry" size="small" text (onClick)="buildRetries.set(buildRetries() + 1)" />
  <ng-template cyrTraceContent>Module "./theme" was not found. Retries: {{ buildRetries() }}</ng-template>
</cyr-trace-item>`,
      usageTs: `readonly buildOpen = signal(true);
readonly buildRetries = signal(0);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.trace.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.trace.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.trace.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.trace.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
