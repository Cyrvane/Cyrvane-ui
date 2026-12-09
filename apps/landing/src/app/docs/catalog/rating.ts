import type { ComponentDoc } from './types';
import { ratingApi, ratingEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'rating',
  name: 'Rating',
  category: 'form',
  descriptionKey: 'components.rating.description',
  importStatement: `import { CyrRatingComponent } from '@cyrvane/ui';`,
  selector: 'cyr-rating',
  usageHtml: `<cyr-rating [(value)]="score" [stars]="5" />`,
  api: ratingApi,
  emitters: ratingEmitters,
  templates: [
    { name: 'onicon', type: 'TemplateRef<RatingIconTemplateContext>', descriptionKey: 'components.rating.templates.onicon' },
    { name: 'officon', type: 'TemplateRef<RatingIconTemplateContext>', descriptionKey: 'components.rating.templates.officon' },
  ],
  interfaces: [
    {
      name: 'RatingIconTemplateContext',
      descriptionKey: 'components.rating.interfaces.iconContext.description',
      props: [
        { name: 'value', type: 'number', descriptionKey: 'components.rating.interfaces.iconContext.value' },
        { name: 'index', type: 'number', descriptionKey: 'components.rating.interfaces.iconContext.index' },
        { name: 'active', type: 'boolean', descriptionKey: 'components.rating.interfaces.iconContext.active' },
      ],
    },
    {
      name: 'RatingRateEvent',
      descriptionKey: 'components.rating.interfaces.rateEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.rating.interfaces.rateEvent.originalEvent' },
        { name: 'value', type: 'number', descriptionKey: 'components.rating.interfaces.rateEvent.value' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-rating [(value)]="score" label="Rating" />`,
      usageTs: `readonly score = signal<number | null>(3);`,
      keyboard: [],
    },
    {
      id: 'stars',
      titleKey: 'components.rating.examples.stars.title',
      descriptionKey: 'components.rating.examples.stars.description',
      usageHtml: `<cyr-rating [stars]="10" label="Score" />`,
      keyboard: [],
    },
    {
      id: 'half',
      titleKey: 'components.rating.examples.half.title',
      descriptionKey: 'components.rating.examples.half.description',
      usageHtml: `<cyr-rating [(value)]="halfScore" label="Rating" allowHalf />`,
      usageTs: `readonly halfScore = signal<number | null>(2.5);`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.rating.examples.template.title',
      descriptionKey: 'components.rating.examples.template.description',
      usageHtml: `<cyr-rating label="Rating">
  <ng-template #onicon>
    <cyr-builtin-icon fallback="check" sizeClass="size-5" />
  </ng-template>
  <ng-template #officon>
    <cyr-builtin-icon fallback="minus" sizeClass="size-5" />
  </ng-template>
</cyr-rating>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.rating.examples.vertical.title',
      descriptionKey: 'components.rating.examples.vertical.description',
      usageHtml: `<cyr-rating label="Rating" orientation="vertical" />`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.rating.examples.readonly.title',
      descriptionKey: 'components.rating.examples.readonly.description',
      usageHtml: `<cyr-rating [value]="4" label="Average rating" readonly />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-rating invalid invalidText="Rate the product." label="Rating" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-rating disabled [value]="3" label="Rating" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-rating label="Rating" helpText="How was your experience?" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.rating.accessibility.screenReader',
    snippet: `<cyr-rating label="Rating" />

<cyr-rating ariaLabel="Product rating" />`,
    keyboardTitleKey: 'components.rating.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.rating.accessibility.tab' },
      { key: 'right arrow / down arrow', descriptionKey: 'components.rating.accessibility.next' },
      { key: 'left arrow / up arrow', descriptionKey: 'components.rating.accessibility.previous' },
      { key: 'space', descriptionKey: 'components.rating.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
