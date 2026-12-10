import type { ComponentDoc } from './types';
import { radioButtonApi, radioButtonEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'radio-button',
  name: 'Radio Button',
  category: 'form',
  descriptionKey: 'components.radio-button.description',
  importStatement: `import { CyrRadioButtonComponent, CyrRadioGroupComponent } from '@cyrvane/ui';`,
  selector: 'cyr-radio-group',
  usageHtml: `<cyr-radio-group [(value)]="plan" label="Plan">
  <cyr-radio-button option="pro">Pro</cyr-radio-button>
</cyr-radio-group>`,
  api: radioButtonApi,
  emitters: radioButtonEmitters,
  interfaces: [
    {
      name: 'RadioGroupChangeEvent',
      descriptionKey: 'components.radio-button.interfaces.changeEvent.description',
      props: [
        { name: 'value', type: 'TValue', descriptionKey: 'components.radio-button.interfaces.changeEvent.value' },
        { name: 'originalEvent', type: 'Event | undefined', descriptionKey: 'components.radio-button.interfaces.changeEvent.originalEvent' },
      ],
    },
    {
      name: 'RadioButtonClickEvent',
      descriptionKey: 'components.radio-button.interfaces.clickEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.radio-button.interfaces.clickEvent.originalEvent' },
        { name: 'value', type: 'TValue | boolean | undefined', descriptionKey: 'components.radio-button.interfaces.clickEvent.value' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-radio-group [(value)]="plan" label="Plan">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
  <cyr-radio-button option="team" label="Team" />
</cyr-radio-group>`,
      usageTs: `readonly plan = signal('pro');`,
      keyboard: [],
    },
    {
      id: 'dynamic',
      titleKey: 'components.radio-button.examples.dynamic.title',
      descriptionKey: 'components.radio-button.examples.dynamic.description',
      usageHtml: `<cyr-radio-group [(value)]="selectedCategory" label="Category">
  @for (category of categories; track category.key) {
    <cyr-radio-button [option]="category.key" [label]="category.name" />
  }
</cyr-radio-group>`,
      usageTs: `readonly selectedCategory = signal('M');
readonly categories = [
  { name: 'Cooking', key: 'C' },
  { name: 'Music', key: 'M' },
  { name: 'Painting', key: 'P' },
  { name: 'Reading', key: 'R' },
];`,
      keyboard: [],
    },
    {
      id: 'content',
      titleKey: 'components.radio-button.examples.content.title',
      descriptionKey: 'components.radio-button.examples.content.description',
      usageHtml: `<cyr-radio-group [(value)]="plan" label="Plan">
  <cyr-radio-button option="free">
    Free <span class="text-muted-foreground">· up to 3 projects</span>
  </cyr-radio-button>
  <cyr-radio-button option="pro">
    Pro <span class="text-muted-foreground">· unlimited projects</span>
  </cyr-radio-button>
</cyr-radio-group>`,
      keyboard: [],
    },
    {
      id: 'horizontal',
      titleKey: 'components.radio-button.examples.horizontal.title',
      descriptionKey: 'components.radio-button.examples.horizontal.description',
      usageHtml: `<cyr-radio-group [(value)]="plan" label="Plan" orientation="horizontal">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
  <cyr-radio-button option="team" label="Team" />
</cyr-radio-group>`,
      usageTs: `readonly plan = signal('pro');`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-radio-group size="small" label="Small">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>
<cyr-radio-group label="Normal">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>
<cyr-radio-group size="large" label="Large">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-radio-group variant="filled" label="Plan">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-radio-group invalid invalidText="Choose a plan." label="Plan">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-radio-group disabled label="Plan">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-radio-group label="Plan" helpText="You can change it later.">
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
</cyr-radio-group>`,
      keyboard: [],
    },
    {
      id: 'controlled',
      titleKey: 'components.radio-button.examples.controlled.title',
      descriptionKey: 'components.radio-button.examples.controlled.description',
      usageHtml: `<cyr-radio-group
  controlled
  [value]="billingPlan()"
  label="Plan"
  helpText="The free plan holds up to 3 projects, and this account has 5."
  (onChange)="pickPlan($event.value)"
>
  <cyr-radio-button option="free" label="Free" />
  <cyr-radio-button option="pro" label="Pro" />
  <cyr-radio-button option="team" label="Team" />
</cyr-radio-group>`,
      usageTs: `readonly billingPlan = signal('pro');
readonly projectCount = 5;

pickPlan(plan: string): void {
  if (plan !== 'free' || this.projectCount <= 3) {
    this.billingPlan.set(plan);
  }
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.radio-button.accessibility.screenReader',
    snippet: `<cyr-radio-group label="Plan">
  <cyr-radio-button option="free" label="Free" />
</cyr-radio-group>

<span id="plan-title">Plan</span>
<cyr-radio-group ariaLabelledBy="plan-title">
  <cyr-radio-button option="free" label="Free" />
</cyr-radio-group>`,
    keyboardTitleKey: 'components.radio-button.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.radio-button.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.radio-button.accessibility.space' },
      { key: 'right arrow / down arrow', descriptionKey: 'components.radio-button.accessibility.next' },
      { key: 'left arrow / up arrow', descriptionKey: 'components.radio-button.accessibility.previous' },
    ],
    buttonKeyboard: [],
  },
};
