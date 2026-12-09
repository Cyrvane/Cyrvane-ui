import type { ComponentDoc } from './types';
import { listboxApi, listboxEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'listbox',
  name: 'Listbox',
  category: 'form',
  descriptionKey: 'components.listbox.description',
  importStatement: `import { CyrListboxComponent } from '@cyrvane/ui';`,
  selector: 'cyr-listbox',
  usageHtml: `<cyr-listbox [(value)]="city" [options]="options" [filter]="true" />`,
  api: listboxApi,
  emitters: listboxEmitters,
  templates: [
    { name: 'item', type: 'TemplateRef<ListboxItemTemplateContext<TOption>>', descriptionKey: 'components.listbox.templates.item' },
    { name: 'group', type: 'TemplateRef<ListboxGroupTemplateContext<TOption>>', descriptionKey: 'components.listbox.templates.group' },
    { name: 'header', type: 'TemplateRef<ListboxHeaderTemplateContext<TOption>>', descriptionKey: 'components.listbox.templates.header' },
    { name: 'filter', type: 'TemplateRef<ListboxFilterTemplateContext>', descriptionKey: 'components.listbox.templates.filter' },
    { name: 'footer', type: 'TemplateRef<ListboxFooterTemplateContext<TOption>>', descriptionKey: 'components.listbox.templates.footer' },
    { name: 'empty', type: 'TemplateRef<void>', descriptionKey: 'components.listbox.templates.empty' },
    { name: 'emptyfilter', type: 'TemplateRef<void>', descriptionKey: 'components.listbox.templates.emptyfilter' },
    { name: 'loader', type: 'TemplateRef<void>', descriptionKey: 'components.listbox.templates.loader' },
    { name: 'filtericon', type: 'TemplateRef<void>', descriptionKey: 'components.listbox.templates.filtericon' },
    { name: 'checkicon', type: 'TemplateRef<ListboxCheckIconTemplateContext>', descriptionKey: 'components.listbox.templates.checkicon' },
    { name: 'checkmark', type: 'TemplateRef<ListboxCheckmarkTemplateContext>', descriptionKey: 'components.listbox.templates.checkmark' },
  ],
  interfaces: [
    {
      name: 'ListboxItemTemplateContext',
      descriptionKey: 'components.listbox.interfaces.itemContext.description',
      props: [
        { name: '$implicit', type: 'TOption', descriptionKey: 'components.listbox.interfaces.itemContext.$implicit' },
        { name: 'index', type: 'number', descriptionKey: 'components.listbox.interfaces.itemContext.index' },
        { name: 'selected', type: 'boolean', descriptionKey: 'components.listbox.interfaces.itemContext.selected' },
        { name: 'disabled', type: 'boolean', descriptionKey: 'components.listbox.interfaces.itemContext.disabled' },
      ],
    },
    {
      name: 'ListboxChangeEvent',
      descriptionKey: 'components.listbox.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.listbox.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'TValue', descriptionKey: 'components.listbox.interfaces.changeEvent.value' },
      ],
    },
    {
      name: 'ListboxClickEvent',
      descriptionKey: 'components.listbox.interfaces.clickEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.listbox.interfaces.clickEvent.originalEvent' },
        { name: 'option', type: 'TOption', descriptionKey: 'components.listbox.interfaces.clickEvent.option' },
        { name: 'value', type: 'unknown', descriptionKey: 'components.listbox.interfaces.clickEvent.value' },
      ],
    },
    {
      name: 'ListboxFilterEvent',
      descriptionKey: 'components.listbox.interfaces.filterEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.listbox.interfaces.filterEvent.originalEvent' },
        { name: 'filter', type: 'string', descriptionKey: 'components.listbox.interfaces.filterEvent.filter' },
      ],
    },
    {
      name: 'ListboxSelectAllChangeEvent',
      descriptionKey: 'components.listbox.interfaces.selectAllEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.listbox.interfaces.selectAllEvent.originalEvent' },
        { name: 'checked', type: 'boolean', descriptionKey: 'components.listbox.interfaces.selectAllEvent.checked' },
      ],
    },
    {
      name: 'ListboxFilterTemplateContext',
      descriptionKey: 'components.listbox.interfaces.filterContext.description',
      props: [
        { name: 'filter', type: '(value: string) => void', descriptionKey: 'components.listbox.interfaces.filterContext.filter' },
        { name: 'reset', type: '() => void', descriptionKey: 'components.listbox.interfaces.filterContext.reset' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-listbox [(value)]="selectedCity" [options]="options" ariaLabel="City" />`,
      usageTs: `readonly selectedCity = signal<string | null>(null);`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.listbox.examples.multiple.title',
      descriptionKey: 'components.listbox.examples.multiple.description',
      usageHtml: `<cyr-listbox [(value)]="selectedCities" [options]="options" label="Cities" multiple />`,
      usageTs: `readonly selectedCities = signal<string[]>([]);`,
      keyboard: [],
    },
    {
      id: 'checkbox',
      titleKey: 'components.listbox.examples.checkbox.title',
      descriptionKey: 'components.listbox.examples.checkbox.description',
      usageHtml: `<cyr-listbox [options]="countries" optionLabel="label" optionValue="code" label="Countries" checkbox filter />`,
      keyboard: [],
    },
    {
      id: 'checkmark',
      titleKey: 'components.listbox.examples.checkmark.title',
      descriptionKey: 'components.listbox.examples.checkmark.description',
      usageHtml: `<cyr-listbox [options]="options" label="City" checkmark />`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.listbox.examples.group.title',
      descriptionKey: 'components.listbox.examples.group.description',
      usageHtml: `<cyr-listbox [options]="groupedCities" label="City" group scrollHeight="16rem" />`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.listbox.examples.filter.title',
      descriptionKey: 'components.listbox.examples.filter.description',
      usageHtml: `<cyr-listbox [options]="countries" optionLabel="label" optionValue="code" label="Country" filter filterPlaceHolder="Search" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.listbox.examples.template.title',
      descriptionKey: 'components.listbox.examples.template.description',
      usageHtml: `<cyr-listbox [options]="countries" optionLabel="label" optionValue="code" label="Country">
  <ng-template #item let-country>
    <span class="flex items-center gap-2">
      <span [cyrCountryFlag]="country.code"></span>
      {{ country.label }}
    </span>
  </ng-template>
</cyr-listbox>`,
      keyboard: [],
    },
    {
      id: 'striped',
      titleKey: 'components.listbox.examples.striped.title',
      descriptionKey: 'components.listbox.examples.striped.description',
      usageHtml: `<cyr-listbox [options]="countries" optionLabel="label" optionValue="code" label="Country" striped />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-listbox [options]="options" label="City" invalid invalidText="Select a city." />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-listbox [options]="options" label="City" disabled />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-listbox [options]="options" label="City" helpText="Pick the closest city." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.listbox.accessibility.screenReader',
    snippet: `<cyr-listbox label="City" [options]="options" />

<span id="lb-label">City</span>
<cyr-listbox ariaLabelledBy="lb-label" [options]="options" />

<cyr-listbox ariaLabel="Countries" [options]="countries" filter ariaFilterLabel="Search countries" />`,
    keyboardTitleKey: 'components.listbox.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.listbox.accessibility.tab' },
      { key: 'down arrow', descriptionKey: 'components.listbox.accessibility.downArrow' },
      { key: 'up arrow', descriptionKey: 'components.listbox.accessibility.upArrow' },
      { key: 'home', descriptionKey: 'components.listbox.accessibility.home' },
      { key: 'end', descriptionKey: 'components.listbox.accessibility.end' },
      { key: 'any printable character', descriptionKey: 'components.listbox.accessibility.printable' },
      { key: 'page down', descriptionKey: 'components.listbox.accessibility.pageDown' },
      { key: 'page up', descriptionKey: 'components.listbox.accessibility.pageUp' },
      { key: 'enter', descriptionKey: 'components.listbox.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.listbox.accessibility.space' },
    ],
    buttonKeyboardTitleKey: 'components.listbox.accessibility.multipleTitle',
    buttonKeyboard: [
      { key: 'shift + down arrow', descriptionKey: 'components.listbox.accessibility.shiftDown' },
      { key: 'shift + up arrow', descriptionKey: 'components.listbox.accessibility.shiftUp' },
      { key: 'shift + space', descriptionKey: 'components.listbox.accessibility.shiftSpace' },
      { key: 'ctrl + shift + home', descriptionKey: 'components.listbox.accessibility.ctrlShiftHome' },
      { key: 'ctrl + shift + end', descriptionKey: 'components.listbox.accessibility.ctrlShiftEnd' },
      { key: 'ctrl + a', descriptionKey: 'components.listbox.accessibility.ctrlA' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.listbox.accessibility.filterTitle',
        keys: [
          { key: 'down arrow', descriptionKey: 'components.listbox.accessibility.filterDown' },
        ],
      },
    ],
  },
};
