import type { ComponentDoc } from './types';
import { multiSelectApi, multiSelectEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'multi-select',
  name: 'Multi Select',
  category: 'form',
  descriptionKey: 'components.multi-select.description',
  importStatement: `import { CyrMultiSelectComponent } from '@cyrvane/ui';`,
  selector: 'cyr-multi-select',
  usageHtml: `<cyr-multi-select [(value)]="cities" [options]="options" display="chip" />`,
  api: multiSelectApi,
  emitters: multiSelectEmitters,
  templates: [
    { name: 'item', type: 'TemplateRef<SelectItemTemplateContext<TOption>>', descriptionKey: 'components.multi-select.templates.item' },
    { name: 'group', type: 'TemplateRef<SelectGroupTemplateContext<TOption>>', descriptionKey: 'components.multi-select.templates.group' },
    { name: 'selecteditems', type: 'TemplateRef<MultiSelectSelectedItemsTemplateContext<TOption>>', descriptionKey: 'components.multi-select.templates.selecteditems' },
    { name: 'header', type: 'TemplateRef<SelectHeaderTemplateContext<TOption>>', descriptionKey: 'components.multi-select.templates.header' },
    { name: 'filter', type: 'TemplateRef<SelectFilterTemplateContext>', descriptionKey: 'components.multi-select.templates.filter' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.multi-select.templates.footer' },
    { name: 'empty', type: 'TemplateRef<void>', descriptionKey: 'components.multi-select.templates.empty' },
    { name: 'emptyfilter', type: 'TemplateRef<void>', descriptionKey: 'components.multi-select.templates.emptyfilter' },
    { name: 'loader', type: 'TemplateRef<SelectLoaderTemplateContext>', descriptionKey: 'components.multi-select.templates.loader' },
    { name: 'headercheckboxicon', type: 'TemplateRef<MultiSelectHeaderCheckboxIconTemplateContext>', descriptionKey: 'components.multi-select.templates.headercheckboxicon' },
    { name: 'itemcheckboxicon', type: 'TemplateRef<MultiSelectCheckboxIconTemplateContext>', descriptionKey: 'components.multi-select.templates.itemcheckboxicon' },
    { name: 'chipicon', type: 'TemplateRef<SelectIconTemplateContext>', descriptionKey: 'components.multi-select.templates.chipicon' },
    { name: 'dropdownicon', type: 'TemplateRef<SelectIconTemplateContext>', descriptionKey: 'components.multi-select.templates.dropdownicon' },
    { name: 'clearicon', type: 'TemplateRef<SelectIconTemplateContext>', descriptionKey: 'components.multi-select.templates.clearicon' },
    { name: 'loadingicon', type: 'TemplateRef<void>', descriptionKey: 'components.multi-select.templates.loadingicon' },
    { name: 'filtericon', type: 'TemplateRef<void>', descriptionKey: 'components.multi-select.templates.filtericon' },
  ],
  interfaces: [
    {
      name: 'MultiSelectChangeEvent',
      descriptionKey: 'components.multi-select.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.multi-select.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'readonly TValue[]', descriptionKey: 'components.multi-select.interfaces.changeEvent.value' },
      ],
    },
    {
      name: 'MultiSelectRemoveEvent',
      descriptionKey: 'components.multi-select.interfaces.removeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.multi-select.interfaces.removeEvent.originalEvent' },
        { name: 'value', type: 'readonly TValue[]', descriptionKey: 'components.multi-select.interfaces.removeEvent.value' },
        { name: 'removed', type: 'TValue', descriptionKey: 'components.multi-select.interfaces.removeEvent.removed' },
      ],
    },
    {
      name: 'MultiSelectSelectAllChangeEvent',
      descriptionKey: 'components.multi-select.interfaces.selectAllEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.multi-select.interfaces.selectAllEvent.originalEvent' },
        { name: 'checked', type: 'boolean', descriptionKey: 'components.multi-select.interfaces.selectAllEvent.checked' },
      ],
    },
    {
      name: 'MultiSelectSelectedItemsTemplateContext',
      descriptionKey: 'components.multi-select.interfaces.selectedItemsContext.description',
      props: [
        { name: '$implicit', type: 'readonly TOption[]', descriptionKey: 'components.multi-select.interfaces.selectedItemsContext.$implicit' },
        { name: 'removeChip', type: '(option: TOption, event?: Event) => void', descriptionKey: 'components.multi-select.interfaces.selectedItemsContext.removeChip' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-multi-select [(value)]="selectedCities" [options]="options" label="Cities" />`,
      usageTs: `readonly selectedCities = signal<string[]>([]);`,
      keyboard: [],
    },
    {
      id: 'chips',
      titleKey: 'components.multi-select.examples.chips.title',
      descriptionKey: 'components.multi-select.examples.chips.description',
      usageHtml: `<cyr-multi-select [(value)]="chipCities" [options]="options" label="Cities" display="chip" />`,
      usageTs: `readonly chipCities = signal<string[]>(['nyc', 'bue']);`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.multi-select.examples.group.title',
      descriptionKey: 'components.multi-select.examples.group.description',
      usageHtml: `<cyr-multi-select [options]="groupedCities" label="Cities" group display="chip" />`,
      keyboard: [],
    },
    {
      id: 'filter',
      titleKey: 'components.multi-select.examples.filter.title',
      descriptionKey: 'components.multi-select.examples.filter.description',
      usageHtml: `<cyr-multi-select [options]="countries" optionLabel="label" optionValue="code" label="Countries" filter countryFlags />`,
      keyboard: [],
    },
    {
      id: 'maxLabels',
      titleKey: 'components.multi-select.examples.maxLabels.title',
      descriptionKey: 'components.multi-select.examples.maxLabels.description',
      usageHtml: `<cyr-multi-select [(value)]="manyCountries" [options]="countries" optionLabel="label" optionValue="code" label="Countries" [maxSelectedLabels]="2" selectedItemsLabel="{0} countries selected" />`,
      usageTs: `readonly manyCountries = signal<string[]>(['ar', 'br', 'mx']);`,
      keyboard: [],
    },
    {
      id: 'selectionLimit',
      titleKey: 'components.multi-select.examples.selectionLimit.title',
      descriptionKey: 'components.multi-select.examples.selectionLimit.description',
      usageHtml: `<cyr-multi-select [options]="countries" optionLabel="label" optionValue="code" label="Up to 2 countries" [selectionLimit]="2" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.multi-select.examples.template.title',
      descriptionKey: 'components.multi-select.examples.template.description',
      usageHtml: `<cyr-multi-select [options]="countries" optionLabel="label" optionValue="code" label="Countries">
  <ng-template #item let-country>
    <span class="flex items-center gap-2">
      <span [cyrCountryFlag]="country.code"></span>
      {{ country.label }}
    </span>
  </ng-template>
  <ng-template #footer>
    <p class="text-sm text-muted-foreground">Pick the countries you ship to.</p>
  </ng-template>
</cyr-multi-select>`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.multi-select.examples.clearIcon.title',
      descriptionKey: 'components.multi-select.examples.clearIcon.description',
      usageHtml: `<cyr-multi-select [options]="options" label="Cities" showClear />`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.multi-select.examples.loading.title',
      descriptionKey: 'components.multi-select.examples.loading.description',
      usageHtml: `<cyr-multi-select [options]="options" label="Cities" loading />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-multi-select size="small" [options]="options" placeholder="Small" />
<cyr-multi-select [options]="options" placeholder="Normal" />
<cyr-multi-select size="large" [options]="options" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-multi-select variant="filled" [options]="options" label="Cities" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-multi-select invalid invalidText="Select at least one city." [options]="options" label="Cities" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-multi-select disabled [options]="options" label="Cities" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-multi-select label="Static" labelType="static" [options]="options" />
<cyr-multi-select label="Over" labelType="over" [options]="options" />
<cyr-multi-select label="In" labelType="in" [options]="options" />
<cyr-multi-select label="On" labelType="on" [options]="options" />
<cyr-multi-select label="Inset" labelType="inset" [options]="options" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-multi-select [options]="options" label="Cities" helpText="Pick one or more." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.multi-select.accessibility.screenReader',
    snippet: `<cyr-multi-select label="Cities" [options]="options" />

<cyr-multi-select ariaLabel="Cities" [options]="options" filter ariaFilterLabel="Search cities" />`,
    keyboardTitleKey: 'components.multi-select.accessibility.closedTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.multi-select.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.multi-select.accessibility.space' },
      { key: 'down arrow', descriptionKey: 'components.multi-select.accessibility.closedDown' },
      { key: 'up arrow', descriptionKey: 'components.multi-select.accessibility.closedUp' },
      { key: 'backspace', descriptionKey: 'components.multi-select.accessibility.backspace' },
    ],
    buttonKeyboardTitleKey: 'components.multi-select.accessibility.openTitle',
    buttonKeyboard: [
      { key: 'down arrow', descriptionKey: 'components.multi-select.accessibility.downArrow' },
      { key: 'up arrow', descriptionKey: 'components.multi-select.accessibility.upArrow' },
      { key: 'home', descriptionKey: 'components.multi-select.accessibility.home' },
      { key: 'end', descriptionKey: 'components.multi-select.accessibility.end' },
      { key: 'any printable character', descriptionKey: 'components.multi-select.accessibility.printable' },
      { key: 'enter', descriptionKey: 'components.multi-select.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.multi-select.accessibility.openSpace' },
      { key: 'ctrl + a', descriptionKey: 'components.multi-select.accessibility.ctrlA' },
      { key: 'escape', descriptionKey: 'components.multi-select.accessibility.escape' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.multi-select.accessibility.filterTitle',
        keys: [
          { key: 'down arrow', descriptionKey: 'components.multi-select.accessibility.filterDown' },
          { key: 'up arrow', descriptionKey: 'components.multi-select.accessibility.filterUp' },
          { key: 'enter', descriptionKey: 'components.multi-select.accessibility.filterEnter' },
          { key: 'escape', descriptionKey: 'components.multi-select.accessibility.filterEscape' },
        ],
      },
    ],
  },
};
