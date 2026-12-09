import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'plan',
  name: 'Plan',
  category: 'ai',
  descriptionKey: 'components.plan.description',
  importStatement: `import { CyrPlanComponent } from '@cyrvane/ui';`,
  selector: 'cyr-plan',
  usageHtml: `<cyr-plan class="w-full max-w-lg" title="Add a newsletter form" description="A form in the footer that saves the email and confirms it." [steps]="planSteps">
  <cyr-button cyrTraceActions label="Build" size="small" (onClick)="planBuilt.set(true)" />
  <p cyrPlanFooter class="m-0 mt-2 text-xs">{{ planBuilt() ? 'Building the form…' : 'Review the plan before building.' }}</p>
</cyr-plan>`,
  api: [
    { name: 'title', type: `string`, defaultValue: `''`, descriptionKey: 'components.plan.api.title' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.plan.api.description' },
    { name: 'steps', type: `readonly CyrPlanStep[]`, defaultValue: `[]`, descriptionKey: 'components.plan.api.steps' },
    { name: 'streaming', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.plan.api.streaming' },
    { name: 'open', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.plan.api.open' },
  ],
  emitters: [
    { name: 'openChange', parameters: 'boolean', descriptionKey: 'components.plan.emitters.openChange' },
  ],
  templates: [
    { name: 'cyrPlanFooter', type: 'attribute', descriptionKey: 'components.plan.templates.cyrPlanFooter' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.plan.examples.basic.title',
      descriptionKey: 'components.plan.examples.basic.description',
      usageHtml: `<cyr-plan class="w-full max-w-lg" title="Add a newsletter form" description="A form in the footer that saves the email and confirms it." [steps]="planSteps">
  <cyr-button cyrTraceActions label="Build" size="small" (onClick)="planBuilt.set(true)" />
  <p cyrPlanFooter class="m-0 mt-2 text-xs">{{ planBuilt() ? 'Building the form…' : 'Review the plan before building.' }}</p>
</cyr-plan>`,
      usageTs: `readonly planSteps: CyrPlanStep[] = [
  { label: 'Create the form component', status: 'done' },
  { label: 'Validate the email', status: 'done', description: 'Use the required and email validators, with messages below the field.' },
  { label: 'Save the address', status: 'running' },
  { label: 'Show a confirmation', status: 'pending' },
];
readonly planBuilt = signal(false);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.plan.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.plan.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.plan.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.plan.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
