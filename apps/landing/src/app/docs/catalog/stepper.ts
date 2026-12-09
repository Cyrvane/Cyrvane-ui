import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'stepper',
  name: 'Stepper',
  category: 'navigation',
  descriptionKey: 'components.stepper.description',
  importStatement: `import { CyrStepperComponent } from '@cyrvane/ui';`,
  selector: 'cyr-stepper',
  usageHtml: `<cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardIndex">
  <ng-template #panel let-index let-next="next">...</ng-template>
</cyr-stepper>`,
  api: [
    { name: 'steps', type: `readonly CyrStep[]`, defaultValue: `—`, descriptionKey: 'components.stepper.api.steps' },
    { name: 'activeIndex', type: `number`, defaultValue: `0`, descriptionKey: 'components.stepper.api.activeIndex' },
    { name: 'orientation', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.stepper.api.orientation' },
    { name: 'linear', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.stepper.api.linear' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.stepper.api.ariaLabel' },
  ],
  methods: [
    { name: 'next', parameters: '', descriptionKey: 'components.stepper.methods.next' },
    { name: 'prev', parameters: '', descriptionKey: 'components.stepper.methods.prev' },
  ],
  templates: [
    { name: 'panel', type: 'TemplateRef<CyrStepPanelContext>', descriptionKey: 'components.stepper.templates.panel' },
  ],
  interfaces: [
    {
      name: 'CyrStep',
      descriptionKey: 'components.stepper.interfaces.step.description',
      props: [
        { name: 'label', type: `string`, descriptionKey: 'components.stepper.interfaces.step.label' },
        { name: 'description?', type: `string`, descriptionKey: 'components.stepper.interfaces.step.description' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.stepper.interfaces.step.icon' },
        { name: 'disabled?', type: `boolean`, descriptionKey: 'components.stepper.interfaces.step.disabled' },
      ],
    },
    {
      name: 'CyrStepPanelContext',
      descriptionKey: 'components.stepper.interfaces.context.description',
      props: [
        { name: '$implicit', type: `number`, descriptionKey: 'components.stepper.interfaces.context.implicit' },
        { name: 'step', type: `CyrStep`, descriptionKey: 'components.stepper.interfaces.context.step' },
        { name: 'first', type: `boolean`, descriptionKey: 'components.stepper.interfaces.context.first' },
        { name: 'last', type: `boolean`, descriptionKey: 'components.stepper.interfaces.context.last' },
        { name: 'next', type: `() => void`, descriptionKey: 'components.stepper.interfaces.context.next' },
        { name: 'prev', type: `() => void`, descriptionKey: 'components.stepper.interfaces.context.prev' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.stepper.examples.basic.title',
      descriptionKey: 'components.stepper.examples.basic.description',
      usageHtml: `<cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardIndex">
  <ng-template #panel let-index let-step="step" let-first="first" let-last="last" let-next="next" let-prev="prev">
    <p class="mb-4 text-sm text-muted-foreground">{{ wizardText[index] }}</p>
    <div class="flex gap-2">
      <cyr-button variant="outline" [disabled]="first" (pressed)="prev()">Back</cyr-button>
      <cyr-button [disabled]="last" (pressed)="next()">Continue</cyr-button>
    </div>
  </ng-template>
</cyr-stepper>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.stepper.examples.vertical.title',
      descriptionKey: 'components.stepper.examples.vertical.description',
      usageHtml: `<cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardVertical" orientation="vertical">
  <ng-template #panel let-index let-step="step" let-first="first" let-last="last" let-next="next" let-prev="prev">
    <p class="mb-4 text-sm text-muted-foreground">{{ wizardText[index] }}</p>
    <div class="flex gap-2">
      <cyr-button variant="outline" [disabled]="first" (pressed)="prev()">Back</cyr-button>
      <cyr-button [disabled]="last" (pressed)="next()">Continue</cyr-button>
    </div>
  </ng-template>
</cyr-stepper>`,
      keyboard: [],
    },
    {
      id: 'linear',
      titleKey: 'components.stepper.examples.linear.title',
      descriptionKey: 'components.stepper.examples.linear.description',
      usageHtml: `<cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardLinear" linear>
  <ng-template #panel let-index let-step="step" let-first="first" let-last="last" let-next="next" let-prev="prev">
    <p class="mb-4 text-sm text-muted-foreground">{{ wizardText[index] }}</p>
    <div class="flex gap-2">
      <cyr-button variant="outline" [disabled]="first" (pressed)="prev()">Back</cyr-button>
      <cyr-button [disabled]="last" (pressed)="next()">Continue</cyr-button>
    </div>
  </ng-template>
</cyr-stepper>`,
      keyboard: [],
    },
    {
      id: 'icons',
      titleKey: 'components.stepper.examples.icons.title',
      descriptionKey: 'components.stepper.examples.icons.description',
      usageHtml: `<cyr-stepper [steps]="orderSteps" [(activeIndex)]="orderIndex" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.stepper.accessibility.screenReader',
    snippet: `<cyr-stepper [steps]="steps" [(activeIndex)]="active" ariaLabel="Create workspace" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.stepper.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.stepper.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.stepper.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
