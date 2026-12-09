import type { ComponentDoc } from './types';
import { selectButtonApi, selectButtonEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'select-button',
  name: 'Select Button',
  category: 'form',
  descriptionKey: 'components.select-button.description',
  importStatement: `import { CyrSelectButtonComponent } from '@cyrvane/ui';`,
  selector: 'cyr-select-button',
  usageHtml: `<cyr-select-button [(value)]="view" [options]="options" />`,
  api: selectButtonApi,
  emitters: selectButtonEmitters,
  templates: [
    { name: 'item', type: 'TemplateRef<SelectButtonItemTemplateContext<TOption>>', descriptionKey: 'components.select-button.templates.item' },
  ],
  interfaces: [
    {
      name: 'SelectButtonItemTemplateContext',
      descriptionKey: 'components.select-button.interfaces.itemContext.description',
      props: [
        { name: '$implicit', type: 'TOption', descriptionKey: 'components.select-button.interfaces.itemContext.$implicit' },
        { name: 'index', type: 'number', descriptionKey: 'components.select-button.interfaces.itemContext.index' },
      ],
    },
    {
      name: 'SelectButtonChangeEvent',
      descriptionKey: 'components.select-button.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.select-button.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'TValue', descriptionKey: 'components.select-button.interfaces.changeEvent.value' },
      ],
    },
    {
      name: 'SelectButtonOptionClickEvent',
      descriptionKey: 'components.select-button.interfaces.optionClickEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.select-button.interfaces.optionClickEvent.originalEvent' },
        { name: 'option', type: 'TOption', descriptionKey: 'components.select-button.interfaces.optionClickEvent.option' },
        { name: 'index', type: 'number', descriptionKey: 'components.select-button.interfaces.optionClickEvent.index' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-select-button [(value)]="view" [options]="viewOptions" ariaLabel="View" />`,
      usageTs: `readonly view = signal('list');
readonly viewOptions = [
  { label: 'List', value: 'list' },
  { label: 'Grid', value: 'grid' },
];`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.select-button.examples.multiple.title',
      descriptionKey: 'components.select-button.examples.multiple.description',
      usageHtml: `<cyr-select-button [(value)]="textStyles" [options]="styleOptions" ariaLabel="Text style" multiple />`,
      usageTs: `readonly textStyles = signal<string[]>(['bold']);
readonly styleOptions = [
  { label: 'Bold', value: 'bold' },
  { label: 'Italic', value: 'italic' },
  { label: 'Underline', value: 'underline' },
];`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.select-button.examples.template.title',
      descriptionKey: 'components.select-button.examples.template.description',
      usageHtml: `<cyr-select-button [options]="mapOptions" ariaLabel="Map layer">
  <ng-template #item let-option>
    <cyr-builtin-icon [fallback]="option.icon" />
  </ng-template>
</cyr-select-button>`,
      usageTs: `readonly mapOptions = [
  { label: 'Map', value: 'map', icon: 'map' },
  { label: 'Places', value: 'places', icon: 'map-pin' },
  { label: 'Directions', value: 'directions', icon: 'compass' },
] as const;`,
      keyboard: [],
    },
    {
      id: 'unselectable',
      titleKey: 'components.select-button.examples.unselectable.title',
      descriptionKey: 'components.select-button.examples.unselectable.description',
      usageHtml: `<cyr-select-button [options]="viewOptions" ariaLabel="View" unselectable />`,
      keyboard: [],
    },
    {
      id: 'optionDisabled',
      titleKey: 'components.select-button.examples.optionDisabled.title',
      descriptionKey: 'components.select-button.examples.optionDisabled.description',
      usageHtml: `<cyr-select-button [options]="planOptions" optionDisabled="unavailable" ariaLabel="Plan" />`,
      usageTs: `readonly planOptions = [
  { label: 'Free', value: 'free' },
  { label: 'Pro', value: 'pro' },
  { label: 'Enterprise', value: 'enterprise', unavailable: true },
];`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-select-button size="small" [options]="viewOptions" ariaLabel="Small" />
<cyr-select-button [options]="viewOptions" ariaLabel="Normal" />
<cyr-select-button size="large" [options]="viewOptions" ariaLabel="Large" />`,
      keyboard: [],
    },
    {
      id: 'fluid',
      titleKey: 'components.select-button.examples.fluid.title',
      descriptionKey: 'components.select-button.examples.fluid.description',
      usageHtml: `<cyr-select-button fluid [options]="viewOptions" ariaLabel="View" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-select-button invalid invalidText="Choose a view." [options]="viewOptions" label="View" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-select-button disabled [options]="viewOptions" label="View" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-select-button [options]="viewOptions" label="View" helpText="Choose how results are shown." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.select-button.accessibility.screenReader',
    snippet: `<cyr-select-button label="View" [options]="viewOptions" />

<cyr-select-button ariaLabel="View" [options]="viewOptions" />`,
    keyboardTitleKey: 'components.select-button.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.select-button.accessibility.tab' },
      { key: 'shift + tab', descriptionKey: 'components.select-button.accessibility.shiftTab' },
      { key: 'space', descriptionKey: 'components.select-button.accessibility.space' },
      { key: 'enter', descriptionKey: 'components.select-button.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
