import type { ComponentDoc } from './types';
import { fieldExamples } from './field-examples';
import { autocompleteApi, autocompleteEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'autocomplete',
  name: 'Autocomplete',
  category: 'form',
  descriptionKey: 'components.autocomplete.description',
  importStatement: `import { CyrAutocompleteComponent } from '@cyrvane/ui';`,
  selector: 'cyr-autocomplete',
  usageHtml: `<cyr-autocomplete [(value)]="value" [options]="options" label="Search" />`,
  api: autocompleteApi,
  emitters: autocompleteEmitters,
  templates: [
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.icon' },
    { name: 'item', type: 'TemplateRef<AutoCompleteItemTemplateContext>', descriptionKey: 'components.autocomplete.templates.item' },
    { name: 'group', type: 'TemplateRef<AutoCompleteGroupTemplateContext>', descriptionKey: 'components.autocomplete.templates.group' },
    { name: 'selecteditem', type: 'TemplateRef<AutoCompleteSelectedItemTemplateContext>', descriptionKey: 'components.autocomplete.templates.selecteditem' },
    { name: 'header', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.header' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.footer' },
    { name: 'empty', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.empty' },
    { name: 'loader', type: 'TemplateRef<AutoCompleteLoaderTemplateContext>', descriptionKey: 'components.autocomplete.templates.loader' },
    { name: 'removeicon', type: 'TemplateRef<AutoCompleteRemoveIconTemplateContext>', descriptionKey: 'components.autocomplete.templates.removeicon' },
    { name: 'loadingicon', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.loadingicon' },
    { name: 'clearicon', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.clearicon' },
    { name: 'dropdownicon', type: 'TemplateRef<void>', descriptionKey: 'components.autocomplete.templates.dropdownicon' },
  ],
  examples: fieldExamples({
    basic: `<cyr-autocomplete [(value)]="value" [options]="options" label="Search" />`,
    size: `<cyr-autocomplete size="small" [options]="options" placeholder="Small" />
<cyr-autocomplete [options]="options" placeholder="Normal" />
<cyr-autocomplete size="large" [options]="options" placeholder="Large" />`,
    filled: `<cyr-autocomplete variant="filled" [options]="options" placeholder="Search" />`,
    invalid: `<cyr-autocomplete invalid invalidText="Select a suggestion." [options]="options" placeholder="Search" />`,
    disabled: `<cyr-autocomplete disabled [options]="options" placeholder="Search" />`,
    labels: `<cyr-autocomplete label="Static" labelType="static" [options]="options" placeholder="Search" />
<cyr-autocomplete label="Over" labelType="over" [options]="options" placeholder="Search" />
<cyr-autocomplete label="In" labelType="in" [options]="options" placeholder="Search" />
<cyr-autocomplete label="On" labelType="on" [options]="options" placeholder="Search" />
<cyr-autocomplete label="Inset" labelType="inset" [options]="options" placeholder="Search" />`,
    helpText: `<cyr-autocomplete label="Search" [options]="options" helpText="Type to see suggestions." />`,
  }).concat([
    {
      id: 'icon',
      titleKey: 'components.shared.examples.icon.title',
      descriptionKey: 'components.shared.examples.icon.description',
      usageHtml: `<cyr-autocomplete [options]="countries" icon="search" label="Country" />
<cyr-autocomplete [options]="countries" icon="map-pin" iconPos="right" label="Destination" />
<cyr-autocomplete [options]="options" type="email" label="Email">
  <ng-template #icon>
    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </svg>
  </ng-template>
</cyr-autocomplete>`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.shared.examples.loading.title',
      descriptionKey: 'components.autocomplete.examples.loading.description',
      usageHtml: `<cyr-autocomplete
  label="Search"
  placeholder="Type a city"
  [suggestions]="results()"
  [loading]="searching()"
  (completeMethod)="search($event)"
/>
<cyr-autocomplete label="Search" loading loadingText="Searching suggestions…" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { type AutoCompleteCompleteEvent, type CyrOption, CyrAutocompleteComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-autocomplete-loading-demo',
  imports: [CyrAutocompleteComponent],
  templateUrl: './autocomplete-loading-demo.html',
})
export class AutocompleteLoadingDemo {
  private readonly cities: readonly CyrOption[] = [
    { value: 'bue', label: 'Buenos Aires' },
    { value: 'bcn', label: 'Barcelona' },
    { value: 'cor', label: 'Córdoba' },
    { value: 'mad', label: 'Madrid' },
    { value: 'mex', label: 'Mexico City' },
    { value: 'nyc', label: 'New York' },
  ];
  readonly results = signal<readonly CyrOption[]>([]);
  readonly searching = signal(false);
  private pending: ReturnType<typeof setTimeout> | undefined;

  /** Simulates a server search: the spinner runs, then the results arrive. */
  search(event: AutoCompleteCompleteEvent): void {
    clearTimeout(this.pending);
    this.searching.set(true);
    this.pending = setTimeout(() => {
      const query = event.query.toLowerCase();
      this.results.set(this.cities.filter((city) => city.label.toLowerCase().includes(query)));
      this.searching.set(false);
    }, 800);
  }
}`,
      keyboard: [],
    },
    {
      id: 'dropdown',
      titleKey: 'components.autocomplete.examples.dropdown.title',
      descriptionKey: 'components.autocomplete.examples.dropdown.description',
      usageHtml: `<cyr-autocomplete [options]="countries" dropdown placeholder="Select a country" />
<cyr-autocomplete [options]="countries" dropdown dropdownMode="current" placeholder="dropdownMode current" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.autocomplete.examples.template.title',
      descriptionKey: 'components.autocomplete.examples.template.description',
      usageHtml: `<cyr-autocomplete [options]="countries" placeholder="Select a country">
  <ng-template #item let-option>
    <span class="flex items-center gap-2">
      <span [cyrCountryFlag]="option.code"></span>
      {{ option.label }}
    </span>
  </ng-template>
  <ng-template #header>
    <p class="px-1 font-medium">Available countries</p>
  </ng-template>
  <ng-template #footer>
    <cyr-button severity="secondary" size="small" [fluid]="true" icon="plus" label="Add new" />
  </ng-template>
</cyr-autocomplete>`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.autocomplete.examples.group.title',
      descriptionKey: 'components.autocomplete.examples.group.description',
      usageHtml: `<cyr-autocomplete [options]="groupedCities" group placeholder="Search a city">
  <ng-template #group let-group>
    <span class="flex items-center gap-2">
      <span [cyrCountryFlag]="group.code"></span>
      {{ group.label }}
    </span>
  </ng-template>
</cyr-autocomplete>`,
      keyboard: [],
    },
    {
      id: 'forceSelection',
      titleKey: 'components.autocomplete.examples.forceSelection.title',
      descriptionKey: 'components.autocomplete.examples.forceSelection.description',
      usageHtml: `<cyr-autocomplete [options]="countries" forceSelection placeholder="Only countries from the list" />`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.autocomplete.examples.clearIcon.title',
      descriptionKey: 'components.autocomplete.examples.clearIcon.description',
      usageHtml: `<cyr-autocomplete [options]="countries" showClear placeholder="Clear button" />
<cyr-autocomplete [options]="countries" showClear placeholder="Custom icon">
  <ng-template #clearicon>
    <cyr-builtin-icon fallback="trash" sizeClass="size-3.5" />
  </ng-template>
</cyr-autocomplete>`,
      keyboard: [],
    },
    {
      id: 'virtualScroll',
      titleKey: 'components.autocomplete.examples.virtualScroll.title',
      descriptionKey: 'components.autocomplete.examples.virtualScroll.description',
      usageHtml: `<cyr-autocomplete [options]="items" virtualScroll [virtualScrollItemSize]="36" dropdown placeholder="10,000 items" />`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.autocomplete.examples.multiple.title',
      descriptionKey: 'components.autocomplete.examples.multiple.description',
      usageHtml: `<cyr-autocomplete [options]="countries" multiple placeholder="Multiple countries" />`,
      keyboard: [],
    },
  ]),
  accessibility: {
    screenReaderKey: 'components.autocomplete.accessibility.screenReader',
    snippet: `<cyr-autocomplete label="Username" [options]="options" />

<span id="ac2">Email</span>
<cyr-autocomplete ariaLabelledBy="ac2" [options]="options" />

<cyr-autocomplete ariaLabel="City" [options]="options" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.autocomplete.accessibility.tab' },
      { key: 'up arrow', descriptionKey: 'components.autocomplete.accessibility.up' },
      { key: 'down arrow', descriptionKey: 'components.autocomplete.accessibility.down' },
      { key: 'enter', descriptionKey: 'components.autocomplete.accessibility.enter' },
      { key: 'home', descriptionKey: 'components.autocomplete.accessibility.home' },
      { key: 'end', descriptionKey: 'components.autocomplete.accessibility.end' },
      { key: 'escape', descriptionKey: 'components.autocomplete.accessibility.escape' },
    ],
    buttonKeyboard: [],
    extraKeyboards: [
      {
        titleKey: 'components.autocomplete.accessibility.chipsInputTitle',
        keys: [
      { key: 'backspace', descriptionKey: 'components.autocomplete.accessibility.chipsInputBackspace' },
      { key: 'left arrow', descriptionKey: 'components.autocomplete.accessibility.chipsInputLeft' },
        ],
      },
      {
        titleKey: 'components.autocomplete.accessibility.chipTitle',
        keys: [
      { key: 'left arrow', descriptionKey: 'components.autocomplete.accessibility.chipLeft' },
      { key: 'right arrow', descriptionKey: 'components.autocomplete.accessibility.chipRight' },
      { key: 'backspace', descriptionKey: 'components.autocomplete.accessibility.chipBackspace' },
        ],
      },
    ],
  },
};
