import type { ComponentDoc } from './types';
import { checkboxApi, checkboxEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'checkbox',
  name: 'Checkbox',
  category: 'form',
  descriptionKey: 'components.checkbox.description',
  importStatement: `import { CyrCheckboxComponent, CyrCheckboxGroupComponent } from '@cyrvane/ui';`,
  selector: 'cyr-checkbox',
  usageHtml: `<cyr-checkbox [(value)]="checked" label="I agree" />`,
  api: checkboxApi,
  emitters: checkboxEmitters,
  templates: [
    {
      name: 'icon',
      type: 'TemplateRef<CheckboxIconTemplateContext>',
      descriptionKey: 'components.checkbox.templates.icon',
    },
  ],
  interfaces: [
    {
      name: 'CheckboxIconTemplateContext',
      descriptionKey: 'components.checkbox.interfaces.iconContext.description',
      props: [
        { name: 'checked', type: 'boolean', descriptionKey: 'components.checkbox.interfaces.iconContext.checked' },
        { name: 'indeterminate', type: 'boolean', descriptionKey: 'components.checkbox.interfaces.iconContext.indeterminate' },
        { name: 'class', type: 'string', descriptionKey: 'components.checkbox.interfaces.iconContext.class' },
      ],
    },
    {
      name: 'CheckboxChangeEvent<TValue>',
      descriptionKey: 'components.checkbox.interfaces.changeEvent.description',
      props: [
        { name: 'checked', type: 'TValue', descriptionKey: 'components.checkbox.interfaces.changeEvent.checked' },
        { name: 'originalEvent', type: 'Event | undefined', descriptionKey: 'components.checkbox.interfaces.changeEvent.originalEvent' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-checkbox [(value)]="checked" label="Remember me" />`,
      usageTs: `readonly checked = signal(false);`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.checkbox.examples.group.title',
      descriptionKey: 'components.checkbox.examples.group.description',
      usageHtml: `<cyr-checkbox-group [(value)]="toppings" label="Toppings" orientation="horizontal">
  <cyr-checkbox inputValue="cheese" label="Cheese" />
  <cyr-checkbox inputValue="mushroom" label="Mushroom" />
  <cyr-checkbox inputValue="pepper" label="Pepper" />
  <cyr-checkbox inputValue="onion" label="Onion" />
</cyr-checkbox-group>`,
      usageTs: `readonly toppings = signal<readonly string[]>([]);`,
      keyboard: [],
    },
    {
      id: 'dynamic',
      titleKey: 'components.checkbox.examples.dynamic.title',
      descriptionKey: 'components.checkbox.examples.dynamic.description',
      usageHtml: `<cyr-checkbox-group [(value)]="selectedCategories" label="Categories">
  @for (category of categories; track category.key) {
    <cyr-checkbox [inputValue]="category.key" [label]="category.name" />
  }
</cyr-checkbox-group>`,
      usageTs: `readonly categories = [
  { name: 'Cooking', key: 'C' },
  { name: 'Music', key: 'M' },
  { name: 'Painting', key: 'P' },
  { name: 'Reading', key: 'R' },
];
readonly selectedCategories = signal<readonly string[]>(['M']);`,
      keyboard: [],
    },
    {
      id: 'group-required',
      titleKey: 'components.checkbox.examples.group-required.title',
      descriptionKey: 'components.checkbox.examples.group-required.description',
      usageHtml: `<cyr-checkbox-group [formControl]="contact" label="Contact me by" helpText="Choose at least one channel.">
  <cyr-checkbox inputValue="email" label="Email" />
  <cyr-checkbox inputValue="phone" label="Phone" />
  <cyr-checkbox inputValue="sms" label="SMS" />
</cyr-checkbox-group>`,
      usageTs: `readonly contact = new FormControl<string[]>([], { nonNullable: true, validators: Validators.required });`,
      keyboard: [],
    },
    {
      id: 'indeterminate',
      titleKey: 'components.checkbox.examples.indeterminate.title',
      descriptionKey: 'components.checkbox.examples.indeterminate.description',
      usageHtml: `<div class="flex flex-col gap-3">
  <cyr-checkbox
    label="All channels"
    controlled
    [value]="allChannels()"
    [indeterminate]="someChannels()"
    (onChange)="toggleAllChannels($event.checked)"
  />
  <div class="flex flex-col gap-3 pl-6">
    @for (channel of channels; track channel) {
      <cyr-checkbox [(value)]="selectedChannels" [binary]="false" [inputValue]="channel" [label]="channel" />
    }
  </div>
</div>`,
      usageTs: `readonly channels = ['Email', 'SMS', 'Push'];
readonly selectedChannels = signal<string[]>(['Email']);
readonly allChannels = computed(() => this.selectedChannels().length === this.channels.length);
readonly someChannels = computed(() => this.selectedChannels().length > 0 && !this.allChannels());

toggleAllChannels(checked: boolean): void {
  this.selectedChannels.set(checked ? [...this.channels] : []);
}`,
      keyboard: [],
    },
    {
      id: 'controlled',
      titleKey: 'components.checkbox.examples.controlled.title',
      descriptionKey: 'components.checkbox.examples.controlled.description',
      usageHtml: `<fieldset class="flex flex-col gap-3">
  <legend class="mb-3 text-sm font-medium">Pick up to two interests</legend>
  @for (interest of interests; track interest) {
    <cyr-checkbox
      controlled
      [binary]="false"
      [value]="pickedInterests()"
      [inputValue]="interest"
      [label]="interest"
      (onChange)="pickInterests($event.checked)"
    />
  }
</fieldset>`,
      usageTs: `readonly interests = ['Design', 'Code', 'Writing', 'Music'];
readonly pickedInterests = signal<string[]>(['Design']);

pickInterests(next: string[]): void {
  if (next.length <= 2) {
    this.pickedInterests.set(next);
  }
}`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<div class="flex flex-wrap items-center gap-4">
  <cyr-checkbox size="small" label="Small" />
  <cyr-checkbox label="Normal" />
  <cyr-checkbox size="large" label="Large" />
</div>`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-checkbox variant="filled" label="Filled" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-checkbox invalid invalidText="You must accept the terms." label="I accept the terms" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-checkbox disabled label="Disabled" />
  <cyr-checkbox disabled [value]="true" label="Disabled checked" />
</div>`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-checkbox label="Subscribe" helpText="We send one email per month." />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.checkbox.examples.template.title',
      descriptionKey: 'components.checkbox.examples.template.description',
      usageHtml: `<cyr-checkbox [(value)]="favorite" label="Favorite">
  <ng-template #icon let-checked="checked" let-class="class">
    @if (checked) {
      <cyr-builtin-icon fallback="star" filled [sizeClass]="class" />
    }
  </ng-template>
</cyr-checkbox>`,
      usageTs: `readonly favorite = signal(true);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.checkbox.accessibility.screenReader',
    snippet: `<cyr-checkbox label="Remember me" />

<span id="cb-terms">I accept the terms</span>
<cyr-checkbox ariaLabelledBy="cb-terms" />

<cyr-checkbox ariaLabel="Select row" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.checkbox.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.checkbox.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
