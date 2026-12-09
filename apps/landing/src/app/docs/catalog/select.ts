import type { ComponentDoc } from './types';
import { selectApi, selectEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'select',
  name: 'Select',
  category: 'form',
  descriptionKey: 'components.select.description',
  importStatement: `import { CyrSelectComponent } from '@cyrvane/ui';`,
  selector: 'cyr-select',
  usageHtml: `<cyr-select [(value)]="city" [options]="options" label="City" />`,
  api: selectApi,
  emitters: selectEmitters,
  templates: [
    { name: 'item', type: 'TemplateRef<SelectItemTemplateContext<TOption>>', descriptionKey: 'components.select.templates.item' },
    { name: 'group', type: 'TemplateRef<SelectGroupTemplateContext<TOption>>', descriptionKey: 'components.select.templates.group' },
    { name: 'selecteditem', type: 'TemplateRef<SelectSelectedItemTemplateContext<TOption>>', descriptionKey: 'components.select.templates.selecteditem' },
    { name: 'header', type: 'TemplateRef<SelectHeaderTemplateContext<TOption>>', descriptionKey: 'components.select.templates.header' },
    { name: 'filter', type: 'TemplateRef<SelectFilterTemplateContext>', descriptionKey: 'components.select.templates.filter' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.select.templates.footer' },
    { name: 'empty', type: 'TemplateRef<void>', descriptionKey: 'components.select.templates.empty' },
    { name: 'emptyfilter', type: 'TemplateRef<void>', descriptionKey: 'components.select.templates.emptyfilter' },
    { name: 'loader', type: 'TemplateRef<SelectLoaderTemplateContext>', descriptionKey: 'components.select.templates.loader' },
    { name: 'dropdownicon', type: 'TemplateRef<SelectIconTemplateContext>', descriptionKey: 'components.select.templates.dropdownicon' },
    { name: 'clearicon', type: 'TemplateRef<SelectIconTemplateContext>', descriptionKey: 'components.select.templates.clearicon' },
    { name: 'loadingicon', type: 'TemplateRef<void>', descriptionKey: 'components.select.templates.loadingicon' },
    { name: 'filtericon', type: 'TemplateRef<void>', descriptionKey: 'components.select.templates.filtericon' },
  ],
  interfaces: [
    {
      name: 'SelectItemTemplateContext',
      descriptionKey: 'components.select.interfaces.itemContext.description',
      props: [
        { name: '$implicit', type: 'TOption', descriptionKey: 'components.select.interfaces.itemContext.$implicit' },
        { name: 'selected', type: 'boolean', descriptionKey: 'components.select.interfaces.itemContext.selected' },
        { name: 'disabled', type: 'boolean', descriptionKey: 'components.select.interfaces.itemContext.disabled' },
        { name: 'index', type: 'number', descriptionKey: 'components.select.interfaces.itemContext.index' },
      ],
    },
    {
      name: 'SelectChangeEvent',
      descriptionKey: 'components.select.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.select.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'TValue', descriptionKey: 'components.select.interfaces.changeEvent.value' },
      ],
    },
    {
      name: 'SelectFilterEvent',
      descriptionKey: 'components.select.interfaces.filterEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.select.interfaces.filterEvent.originalEvent' },
        { name: 'filter', type: 'string', descriptionKey: 'components.select.interfaces.filterEvent.filter' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-select [(value)]="city" [options]="options" label="City" />`,
      usageTs: `readonly city = signal('');`,
      keyboard: [],
    },
    {
      id: 'checkmark',
      titleKey: 'components.select.examples.checkmark.title',
      descriptionKey: 'components.select.examples.checkmark.description',
      usageHtml: `<cyr-select [options]="options" label="City" checkmark />`,
      keyboard: [],
    },
    {
      id: 'editable',
      titleKey: 'components.select.examples.editable.title',
      descriptionKey: 'components.select.examples.editable.description',
      usageHtml: `<cyr-select [options]="options" label="City" editable />`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.select.examples.group.title',
      descriptionKey: 'components.select.examples.group.description',
      usageHtml: `<cyr-select [options]="groupedCities" label="City" group />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.select.examples.template.title',
      descriptionKey: 'components.select.examples.template.description',
      usageHtml: `<cyr-select [(value)]="country" [options]="countries" optionValue="code" label="Country">
  <ng-template #selecteditem let-option>
    <span class="flex items-center gap-2">
      <span [cyrCountryFlag]="option.code"></span>
      {{ option.label }}
    </span>
  </ng-template>
  <ng-template #item let-option>
    <span class="flex items-center gap-2">
      <span [cyrCountryFlag]="option.code"></span>
      {{ option.label }}
    </span>
  </ng-template>
  <ng-template #header>
    <p class="px-3 pt-3 pb-1 text-base font-medium">Available countries</p>
  </ng-template>
  <ng-template #footer>
    <div class="p-1">
      <cyr-button severity="secondary" size="small" [fluid]="true" icon="plus" label="Add new" />
    </div>
  </ng-template>
  <ng-template #dropdownicon>
    <cyr-builtin-icon fallback="map" />
  </ng-template>
</cyr-select>`,
      usageTs: `readonly country = signal('');`,
      keyboard: [],
    },
    {
      id: 'countryFlags',
      titleKey: 'components.select.examples.countryFlags.title',
      descriptionKey: 'components.select.examples.countryFlags.description',
      usageHtml: `<cyr-select [options]="countries" countryFlags label="ISO-2" />

<cyr-select [options]="countriesIso3" countryFlags countryCodeField="iso3" countryCodeFormat="iso3" label="ISO-3" />

<span cyrCountryFlag="ar"></span>
<img cyrCountryFlag="arg" flagAlt="Argentina" class="h-4 w-6" />`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.select.examples.filter.title',
      descriptionKey: 'components.select.examples.filter.description',
      usageHtml: `<cyr-select [options]="countries" optionLabel="label" optionValue="code" label="Country" filter filterBy="label" showClear />`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.select.examples.clearIcon.title',
      descriptionKey: 'components.select.examples.clearIcon.description',
      usageHtml: `<cyr-select [(value)]="clearableCity" [options]="options" label="City" showClear />`,
      usageTs: `readonly clearableCity = signal('nyc');`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.select.examples.loading.title',
      descriptionKey: 'components.select.examples.loading.description',
      usageHtml: `<cyr-select [options]="options" label="City" loading />
<cyr-select [options]="options" label="City" loading loadingText="Loading cities…" />`,
      keyboard: [],
    },
    {
      id: 'virtualScroll',
      titleKey: 'components.select.examples.virtualScroll.title',
      descriptionKey: 'components.select.examples.virtualScroll.description',
      usageHtml: `<cyr-select [options]="items" label="Item" virtualScroll [virtualScrollItemSize]="36" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-select size="small" [options]="options" placeholder="Small" />
<cyr-select [options]="options" placeholder="Normal" />
<cyr-select size="large" [options]="options" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-select variant="filled" [options]="options" label="City" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-select invalid invalidText="Select a city." [options]="options" label="City" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-select disabled [options]="options" label="City" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-select label="Static" labelType="static" [options]="options" />
<cyr-select label="Over" labelType="over" [options]="options" />
<cyr-select label="In" labelType="in" [options]="options" />
<cyr-select label="On" labelType="on" [options]="options" />
<cyr-select label="Inset" labelType="inset" [options]="options" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-select [options]="options" label="City" helpText="Where you live." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.select.accessibility.screenReader',
    snippet: `<cyr-select label="City" [options]="options" />

<span id="city-label">City</span>
<cyr-select ariaLabelledBy="city-label" [options]="options" />

<cyr-select ariaLabel="City" [options]="options" filter ariaFilterLabel="Search cities" />`,
    keyboardTitleKey: 'components.select.accessibility.closedTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.select.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.select.accessibility.space' },
      { key: 'down arrow', descriptionKey: 'components.select.accessibility.closedDown' },
      { key: 'up arrow', descriptionKey: 'components.select.accessibility.closedUp' },
      { key: 'any printable character', descriptionKey: 'components.select.accessibility.closedPrintable' },
    ],
    buttonKeyboardTitleKey: 'components.select.accessibility.openTitle',
    buttonKeyboard: [
      { key: 'down arrow', descriptionKey: 'components.select.accessibility.downArrow' },
      { key: 'up arrow', descriptionKey: 'components.select.accessibility.upArrow' },
      { key: 'home', descriptionKey: 'components.select.accessibility.home' },
      { key: 'end', descriptionKey: 'components.select.accessibility.end' },
      { key: 'any printable character', descriptionKey: 'components.select.accessibility.printable' },
      { key: 'enter', descriptionKey: 'components.select.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.select.accessibility.openSpace' },
      { key: 'escape', descriptionKey: 'components.select.accessibility.escape' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.select.accessibility.filterTitle',
        keys: [
          { key: 'down arrow', descriptionKey: 'components.select.accessibility.filterDown' },
          { key: 'up arrow', descriptionKey: 'components.select.accessibility.filterUp' },
          { key: 'enter', descriptionKey: 'components.select.accessibility.filterEnter' },
          { key: 'escape', descriptionKey: 'components.select.accessibility.filterEscape' },
        ],
      },
    ],
  },
};
