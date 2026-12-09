import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'accordion',
  name: 'Accordion',
  category: 'layout',
  descriptionKey: 'components.accordion.description',
  importStatement: `import { CyrAccordionComponent, CyrAccordionItemComponent } from '@cyrvane/ui';`,
  selector: 'cyr-accordion',
  usageHtml: `<cyr-accordion [(value)]="faq">
  <cyr-accordion-item value="shipping" header="Shipping">...</cyr-accordion-item>
</cyr-accordion>`,
  api: [
    { name: 'value', type: `string | readonly string[] | null`, defaultValue: `null`, descriptionKey: 'components.accordion.api.value' },
    { name: 'multiple', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.accordion.api.multiple' },
    { name: 'variant', type: `'separated' | 'bordered'`, defaultValue: `'separated'`, descriptionKey: 'components.accordion.api.variant' },
    { name: 'headingLevel', type: `number`, defaultValue: `3`, descriptionKey: 'components.accordion.api.headingLevel' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.accordion.api.disabled' },
  ],
  emitters: [
    { name: 'toggled', parameters: 'event: CyrAccordionToggleEvent', descriptionKey: 'components.accordion.emitters.toggled' },
  ],
  templates: [
    { name: 'header', type: 'TemplateRef<CyrAccordionHeaderContext>', descriptionKey: 'components.accordion.templates.header' },
  ],
  interfaces: [
    {
      name: 'CyrAccordionItemComponent',
      descriptionKey: 'components.accordion.interfaces.item.description',
      props: [
        { name: 'value', type: `string`, descriptionKey: 'components.accordion.interfaces.item.value' },
        { name: 'header', type: `string | undefined`, descriptionKey: 'components.accordion.interfaces.item.header' },
        { name: 'disabled', type: `boolean`, descriptionKey: 'components.accordion.interfaces.item.disabled' },
      ],
    },
    {
      name: 'CyrAccordionToggleEvent',
      descriptionKey: 'components.accordion.interfaces.toggle.description',
      props: [
        { name: 'value', type: `string`, descriptionKey: 'components.accordion.interfaces.toggle.value' },
        { name: 'expanded', type: `boolean`, descriptionKey: 'components.accordion.interfaces.toggle.expanded' },
      ],
    },
    {
      name: 'CyrAccordionHeaderContext',
      descriptionKey: 'components.accordion.interfaces.context.description',
      props: [
        { name: '$implicit', type: `boolean`, descriptionKey: 'components.accordion.interfaces.context.implicit' },
        { name: 'disabled', type: `boolean`, descriptionKey: 'components.accordion.interfaces.context.disabled' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.accordion.examples.basic.title',
      descriptionKey: 'components.accordion.examples.basic.description',
      usageHtml: `<cyr-accordion [(value)]="faq">
  <cyr-accordion-item value="shipping" header="How long does shipping take?">
    <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="returns" header="Can I return a product?">
    <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="payment" header="Which payment methods do you accept?">
    <p>Credit and debit cards, bank transfer and digital wallets.</p>
  </cyr-accordion-item>
</cyr-accordion>`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.accordion.examples.multiple.title',
      descriptionKey: 'components.accordion.examples.multiple.description',
      usageHtml: `<cyr-accordion [(value)]="faqMultiple" multiple>
  <cyr-accordion-item value="shipping" header="How long does shipping take?">
    <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="returns" header="Can I return a product?">
    <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="payment" header="Which payment methods do you accept?">
    <p>Credit and debit cards, bank transfer and digital wallets.</p>
  </cyr-accordion-item>
</cyr-accordion>`,
      keyboard: [],
    },
    {
      id: 'bordered',
      titleKey: 'components.accordion.examples.bordered.title',
      descriptionKey: 'components.accordion.examples.bordered.description',
      usageHtml: `<cyr-accordion [(value)]="faq" variant="bordered">
  <cyr-accordion-item value="shipping" header="How long does shipping take?">
    <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="returns" header="Can I return a product?">
    <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="payment" header="Which payment methods do you accept?">
    <p>Credit and debit cards, bank transfer and digital wallets.</p>
  </cyr-accordion-item>
</cyr-accordion>`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.accordion.examples.disabled.title',
      descriptionKey: 'components.accordion.examples.disabled.description',
      usageHtml: `<cyr-accordion [(value)]="faq">
  <cyr-accordion-item value="shipping" header="How long does shipping take?">
    <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="returns" header="Can I return a product?">
    <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="payment" header="Which payment methods do you accept?" disabled>
    <p>Credit and debit cards, bank transfer and digital wallets.</p>
  </cyr-accordion-item>
</cyr-accordion>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.accordion.examples.template.title',
      descriptionKey: 'components.accordion.examples.template.description',
      usageHtml: `<cyr-accordion [(value)]="faq">
  <cyr-accordion-item value="shipping">
    <ng-template #header let-expanded>
      <cyr-builtin-icon icon="map-pin" sizeClass="size-4" />
      Shipping
      <cyr-tag [label]="expanded ? 'Open' : '3 days'" severity="secondary" rounded />
    </ng-template>
    <p>Orders arrive in 3 to 5 business days.</p>
  </cyr-accordion-item>
  <cyr-accordion-item value="returns">
    <ng-template #header>
      <cyr-builtin-icon icon="refresh" sizeClass="size-4" />
      Returns
    </ng-template>
    <p>Returns are free within 30 days.</p>
  </cyr-accordion-item>
</cyr-accordion>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.accordion.accessibility.screenReader',
    snippet: `<cyr-accordion [(value)]="faq" [headingLevel]="2">
  <cyr-accordion-item value="shipping" header="Shipping">...</cyr-accordion-item>
</cyr-accordion>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.accordion.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.accordion.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.accordion.accessibility.space' },
      { key: 'down arrow', descriptionKey: 'components.accordion.accessibility.down' },
      { key: 'up arrow', descriptionKey: 'components.accordion.accessibility.up' },
      { key: 'home', descriptionKey: 'components.accordion.accessibility.home' },
      { key: 'end', descriptionKey: 'components.accordion.accessibility.end' },
    ],
    buttonKeyboard: [],
  },
};
