import type { ComponentDoc } from './types';
import { fieldExamples } from './field-examples';
import { cascadeSelectApi, cascadeSelectEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'cascade-select',
  name: 'Cascade Select',
  category: 'form',
  descriptionKey: 'components.cascade-select.description',
  importStatement: `import { CyrCascadeSelectComponent } from '@cyrvane/ui';`,
  selector: 'cyr-cascade-select',
  usageHtml: `<cyr-cascade-select [(value)]="value" [options]="options" label="City" />`,
  api: cascadeSelectApi,
  emitters: cascadeSelectEmitters,
  examples: fieldExamples({
    basic: `<cyr-cascade-select [(value)]="value" [options]="options" label="City" />`,
    size: `<cyr-cascade-select size="small" [options]="options" placeholder="Small" />
<cyr-cascade-select [options]="options" placeholder="Normal" />
<cyr-cascade-select size="large" [options]="options" placeholder="Large" />`,
    filled: `<cyr-cascade-select variant="filled" [options]="options" placeholder="Select" />`,
    invalid: `<cyr-cascade-select invalid invalidText="Select a city." [options]="options" placeholder="Select" />`,
    disabled: `<cyr-cascade-select disabled [options]="options" placeholder="Select" />`,
    labels: `<cyr-cascade-select label="Static" labelType="static" [options]="options" />
<cyr-cascade-select label="Over" labelType="over" [options]="options" />
<cyr-cascade-select label="In" labelType="in" [options]="options" />
<cyr-cascade-select label="On" labelType="on" [options]="options" />
<cyr-cascade-select label="Inset" labelType="inset" [options]="options" />`,
    helpText: `<cyr-cascade-select label="City" [options]="options" helpText="Select a country and a city." />`,
    loading: `<cyr-cascade-select label="City" [options]="options" loading />
<cyr-cascade-select label="City" [options]="options" loading loadingText="Loading cities…" />`,
    template: `<cyr-cascade-select [(value)]="city" [options]="countries" optionLabel="name" optionGroupChildren="items" placeholder="Select a city" class="w-72">
  <ng-template #option let-option>
    <span class="flex items-center gap-2">
      @if (option.code) {
        <span [cyrCountryFlag]="option.code"></span>
      } @else if (option.items) {
        <cyr-builtin-icon fallback="compass" class="text-muted-foreground" />
      } @else {
        <cyr-builtin-icon fallback="map-pin" class="text-muted-foreground" />
      }
      {{ option.name }}
    </span>
  </ng-template>
  <ng-template #header>
    <p class="text-base font-medium">Available countries</p>
  </ng-template>
  <ng-template #footer>
    <cyr-button severity="secondary" size="small" [fluid]="true" icon="plus" label="Add new" />
  </ng-template>
  <ng-template #triggericon>
    <cyr-builtin-icon fallback="map" />
  </ng-template>
</cyr-cascade-select>`,
    countryFlags: `<cyr-cascade-select [options]="countries" optionLabel="name" countryFlags placeholder="Select a city" />`,
  }),
  accessibility: {
    screenReaderKey: 'components.cascade-select.accessibility.screenReader',
    snippet: `<span id="dd1">City</span>
<cyr-cascade-select ariaLabelledBy="dd1" [options]="options" />

<cyr-cascade-select ariaLabel="City" [options]="options" />`,
    keyboardTitleKey: 'docs.closedKeyboard',
    buttonKeyboardTitleKey: 'docs.popupKeyboard',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.cascade-select.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.cascade-select.accessibility.space' },
      { key: 'enter', descriptionKey: 'components.cascade-select.accessibility.enter' },
      { key: 'down arrow', descriptionKey: 'components.cascade-select.accessibility.downArrow' },
    ],
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.cascade-select.accessibility.popupTab' },
      { key: 'shift + tab', descriptionKey: 'components.cascade-select.accessibility.popupShiftTab' },
      { key: 'enter', descriptionKey: 'components.cascade-select.accessibility.popupEnter' },
      { key: 'space', descriptionKey: 'components.cascade-select.accessibility.popupSpace' },
      { key: 'escape', descriptionKey: 'components.cascade-select.accessibility.popupEscape' },
      { key: 'down arrow', descriptionKey: 'components.cascade-select.accessibility.popupDown' },
      { key: 'up arrow', descriptionKey: 'components.cascade-select.accessibility.popupUp' },
      { key: 'home / end', descriptionKey: 'components.cascade-select.accessibility.popupHomeEnd' },
      { key: 'right arrow', descriptionKey: 'components.cascade-select.accessibility.popupRight' },
      { key: 'left arrow', descriptionKey: 'components.cascade-select.accessibility.popupLeft' },
    ],
  },
};
