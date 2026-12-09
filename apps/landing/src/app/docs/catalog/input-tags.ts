import type { ComponentDoc } from './types';
import { inputTagsApi, inputTagsEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-tags',
  name: 'Input Tags',
  category: 'form',
  descriptionKey: 'components.input-tags.description',
  importStatement: `import { CyrInputTagsComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-tags',
  usageHtml: `<cyr-input-tags [(value)]="tags" [suggestions]="suggestions" label="Tags" placeholder="Add" />`,
  api: inputTagsApi,
  emitters: inputTagsEmitters,
  templates: [
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.input-tags.templates.icon' },
  ],
  interfaces: [
    {
      name: 'InputTagsCompleteEvent',
      descriptionKey: 'components.input-tags.interfaces.completeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.input-tags.interfaces.completeEvent.originalEvent' },
        { name: 'query', type: 'string', descriptionKey: 'components.input-tags.interfaces.completeEvent.query' },
      ],
    },
    {
      name: 'InputTagsSelectEvent',
      descriptionKey: 'components.input-tags.interfaces.selectEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.input-tags.interfaces.selectEvent.originalEvent' },
        { name: 'value', type: 'TOption', descriptionKey: 'components.input-tags.interfaces.selectEvent.value' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-tags [(value)]="tags" label="Tags" />`,
      usageTs: `readonly tags = signal<string[]>(['angular', 'signals']);`,
      keyboard: [],
    },
    {
      id: 'delimiter',
      titleKey: 'components.input-tags.examples.delimiter.title',
      descriptionKey: 'components.input-tags.examples.delimiter.description',
      usageHtml: `<cyr-input-tags label="Tags" delimiter="," placeholder="Type and press comma" />`,
      keyboard: [],
    },
    {
      id: 'max',
      titleKey: 'components.input-tags.examples.max.title',
      descriptionKey: 'components.input-tags.examples.max.description',
      usageHtml: `<cyr-input-tags label="Tags" [max]="3" helpText="Up to 3 tags." />`,
      keyboard: [],
    },
    {
      id: 'addOn',
      titleKey: 'components.input-tags.examples.addOn.title',
      descriptionKey: 'components.input-tags.examples.addOn.description',
      usageHtml: `<cyr-input-tags label="Tags" addOnBlur addOnTab />`,
      keyboard: [],
    },
    {
      id: 'typeahead',
      titleKey: 'components.input-tags.examples.typeahead.title',
      descriptionKey: 'components.input-tags.examples.typeahead.description',
      usageHtml: `<cyr-input-tags
  [(value)]="skills"
  label="Skills"
  typeahead
  [suggestions]="skillSuggestions()"
  (completeMethod)="searchSkills($event)"
/>`,
      usageTs: `readonly skills = signal<string[]>([]);
readonly skillSuggestions = signal<string[]>([]);
private readonly allSkills = ['Angular', 'CSS', 'HTML', 'JavaScript', 'Node.js', 'RxJS', 'TypeScript'];

searchSkills(event: InputTagsCompleteEvent): void {
  const query = event.query.toLowerCase();
  this.skillSuggestions.set(this.allSkills.filter((skill) => skill.toLowerCase().includes(query)));
}`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.shared.examples.icon.title',
      descriptionKey: 'components.shared.examples.icon.description',
      usageHtml: `<cyr-input-tags icon="map-pin" label="Cities" />
<cyr-input-tags icon="search" iconPos="right" label="Keywords" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-input-tags size="small" placeholder="Small" />
<cyr-input-tags placeholder="Normal" />
<cyr-input-tags size="large" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-input-tags variant="filled" label="Tags" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-input-tags invalid invalidText="Add at least one tag." label="Tags" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-input-tags disabled label="Tags" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-input-tags label="Static" labelType="static" />
<cyr-input-tags label="Over" labelType="over" />
<cyr-input-tags label="In" labelType="in" />
<cyr-input-tags label="On" labelType="on" />
<cyr-input-tags label="Inset" labelType="inset" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-input-tags label="Tags" helpText="Press Enter to add a tag." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-tags.accessibility.screenReader',
    snippet: `<cyr-input-tags label="Tags" helpText="Press Enter to add a tag." />

<cyr-input-tags ariaLabel="Keywords" />`,
    keyboardTitleKey: 'components.input-tags.accessibility.keyboardTitle',
    keyboard: [
      { key: 'enter', descriptionKey: 'components.input-tags.accessibility.enter' },
      { key: 'backspace', descriptionKey: 'components.input-tags.accessibility.backspace' },
      { key: 'left arrow', descriptionKey: 'components.input-tags.accessibility.leftArrow' },
    ],
    buttonKeyboardTitleKey: 'components.input-tags.accessibility.tagTitle',
    buttonKeyboard: [
      { key: 'left arrow', descriptionKey: 'components.input-tags.accessibility.tagLeft' },
      { key: 'right arrow', descriptionKey: 'components.input-tags.accessibility.tagRight' },
      { key: 'backspace', descriptionKey: 'components.input-tags.accessibility.tagBackspace' },
      { key: 'delete', descriptionKey: 'components.input-tags.accessibility.tagDelete' },
    ],
  },
};
