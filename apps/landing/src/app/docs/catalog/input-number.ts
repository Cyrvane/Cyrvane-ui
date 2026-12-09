import type { ComponentDoc } from './types';
import { inputNumberApi, inputNumberEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-number',
  name: 'Input Number',
  category: 'form',
  descriptionKey: 'components.input-number.description',
  importStatement: `import { CyrInputNumberComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-number',
  usageHtml: `<cyr-input-number [(value)]="amount" label="Quantity" />`,
  api: inputNumberApi,
  emitters: inputNumberEmitters,
  templates: [
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.input-number.templates.icon' },
    { name: 'clearicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-number.templates.clearicon' },
    { name: 'incrementbuttonicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-number.templates.incrementbuttonicon' },
    { name: 'decrementbuttonicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-number.templates.decrementbuttonicon' },
  ],
  interfaces: [
    {
      name: 'InputNumberInputEvent',
      descriptionKey: 'components.input-number.interfaces.inputEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.input-number.interfaces.inputEvent.originalEvent' },
        { name: 'value', type: 'number | null', descriptionKey: 'components.input-number.interfaces.inputEvent.value' },
        { name: 'formattedValue', type: 'string', descriptionKey: 'components.input-number.interfaces.inputEvent.formattedValue' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-number [(value)]="quantity" label="Quantity" />`,
      usageTs: `readonly quantity = signal<number | null>(42723);`,
      keyboard: [],
    },
    {
      id: 'numerals',
      titleKey: 'components.input-number.examples.numerals.title',
      descriptionKey: 'components.input-number.examples.numerals.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-number label="Whole number" [useGrouping]="false" />
  <cyr-input-number label="No thousands separator" [useGrouping]="false" [minFractionDigits]="2" />
  <cyr-input-number label="Two to five decimals" [minFractionDigits]="2" [maxFractionDigits]="5" />
  <cyr-input-number label="From 0 to 100" [min]="0" [max]="100" />
</div>`,
      keyboard: [],
    },
    {
      id: 'locale',
      titleKey: 'components.input-number.examples.locale.title',
      descriptionKey: 'components.input-number.examples.locale.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-number label="User locale" [minFractionDigits]="2" />
  <cyr-input-number label="Argentina" locale="es-AR" [minFractionDigits]="2" />
  <cyr-input-number label="United Kingdom" locale="en-GB" [minFractionDigits]="2" />
  <cyr-input-number label="Switzerland" locale="de-CH" [minFractionDigits]="2" />
</div>`,
      keyboard: [],
    },
    {
      id: 'currency',
      titleKey: 'components.input-number.examples.currency.title',
      descriptionKey: 'components.input-number.examples.currency.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-number label="Argentina" mode="currency" currency="ARS" locale="es-AR" />
  <cyr-input-number label="Brazil" mode="currency" currency="BRL" locale="pt-BR" />
  <cyr-input-number label="United Kingdom" mode="currency" currency="GBP" currencyDisplay="code" locale="en-GB" />
  <cyr-input-number label="Mexico" mode="currency" currency="MXN" locale="es-MX" />
</div>`,
      keyboard: [],
    },
    {
      id: 'prefixSuffix',
      titleKey: 'components.input-number.examples.prefixSuffix.title',
      descriptionKey: 'components.input-number.examples.prefixSuffix.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-number label="Distance" suffix=" km" />
  <cyr-input-number label="Discount" suffix=" %" />
  <cyr-input-number label="Weight" suffix=" kg" />
  <cyr-input-number label="Oven" suffix=" °C" [min]="50" [max]="250" />
</div>`,
      keyboard: [],
    },
    {
      id: 'buttons',
      titleKey: 'components.input-number.examples.buttons.title',
      descriptionKey: 'components.input-number.examples.buttons.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-number label="Stacked" showButtons mode="currency" currency="USD" />
  <cyr-input-number label="Horizontal" showButtons buttonLayout="horizontal" [step]="0.25" mode="currency" currency="EUR" />
</div>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.input-number.examples.vertical.title',
      descriptionKey: 'components.input-number.examples.vertical.description',
      usageHtml: `<cyr-input-number label="Vertical" showButtons buttonLayout="vertical" />`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.input-number.examples.clearIcon.title',
      descriptionKey: 'components.input-number.examples.clearIcon.description',
      usageHtml: `<cyr-input-number [(value)]="clearNumber" label="Amount" showClear />`,
      usageTs: `readonly clearNumber = signal<number | null>(15);`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.shared.examples.icon.title',
      descriptionKey: 'components.shared.examples.icon.description',
      usageHtml: `<cyr-input-number icon="clock" label="Minutes" />
<cyr-input-number icon="star" iconPos="right" label="Points" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-input-number size="small" placeholder="Small" />
<cyr-input-number placeholder="Normal" />
<cyr-input-number size="large" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-input-number variant="filled" label="Quantity" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-input-number invalid invalidText="Enter a quantity." label="Quantity" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-input-number disabled label="Quantity" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-input-number label="Static" labelType="static" />
<cyr-input-number label="Over" labelType="over" />
<cyr-input-number label="In" labelType="in" />
<cyr-input-number label="On" labelType="on" />
<cyr-input-number label="Inset" labelType="inset" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-input-number label="Quantity" helpText="Between 1 and 10." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-number.accessibility.screenReader',
    snippet: `<cyr-input-number label="Quantity" [min]="0" [max]="10" />

<cyr-input-number ariaLabel="Price" mode="currency" currency="USD" />`,
    keyboardTitleKey: 'components.input-number.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.input-number.accessibility.tab' },
      { key: 'up arrow', descriptionKey: 'components.input-number.accessibility.upArrow' },
      { key: 'down arrow', descriptionKey: 'components.input-number.accessibility.downArrow' },
      { key: 'home', descriptionKey: 'components.input-number.accessibility.home' },
      { key: 'end', descriptionKey: 'components.input-number.accessibility.end' },
    ],
    buttonKeyboard: [],
  },
};
