import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'chip',
  name: 'Chip',
  category: 'display',
  descriptionKey: 'components.chip.description',
  importStatement: `import { CyrChipComponent } from '@cyrvane/ui';`,
  selector: 'cyr-chip',
  usageHtml: `<cyr-chip label="Angular" />`,
  api: [
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chip.api.label' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chip.api.icon' },
    { name: 'image', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chip.api.image' },
    { name: 'imageAlt', type: `string`, defaultValue: `''`, descriptionKey: 'components.chip.api.imageAlt' },
    { name: 'removable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.chip.api.removable' },
    { name: 'removeIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chip.api.removeIcon' },
    { name: 'removeAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chip.api.removeAriaLabel' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.chip.api.disabled' },
  ],
  emitters: [
    { name: 'removed', parameters: '', descriptionKey: 'components.chip.emitters.removed' },
  ],
  templates: [
    { name: 'removeicon', type: 'TemplateRef<void>', descriptionKey: 'components.chip.templates.removeicon' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.chip.examples.basic.title',
      descriptionKey: 'components.chip.examples.basic.description',
      usageHtml: `<cyr-chip label="Action" />
<cyr-chip label="Comedy" />
<cyr-chip label="Mystery" />
<cyr-chip label="Thriller" removable />`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.chip.examples.icon.title',
      descriptionKey: 'components.chip.examples.icon.description',
      usageHtml: `<cyr-chip label="Favorites" icon="star" />
<cyr-chip label="Calendar" icon="calendar" />
<cyr-chip label="Location" icon="map-pin" removable />`,
      keyboard: [],
    },
    {
      id: 'image',
      titleKey: 'components.chip.examples.image.title',
      descriptionKey: 'components.chip.examples.image.description',
      usageHtml: `<cyr-chip label="Lucía Ferreyra" image="/images/avatar-lf.svg" />
<cyr-chip label="Tomás Rivero" image="/images/avatar-tr.svg" removable />`,
      keyboard: [],
    },
    {
      id: 'removable',
      titleKey: 'components.chip.examples.removable.title',
      descriptionKey: 'components.chip.examples.removable.description',
      usageHtml: `<cyr-button icon="refresh" variant="ghost" size="sm" ariaLabel="Restore chips" (pressed)="resetTags()" />
@for (tag of chipTags(); track tag) {
  <cyr-chip [label]="tag" removable (removed)="removeTag(tag)" />
}`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.chip.examples.template.title',
      descriptionKey: 'components.chip.examples.template.description',
      usageHtml: `<cyr-chip removable>
  <span class="font-semibold">3</span>
  filters applied
  <ng-template #removeicon>
    <cyr-builtin-icon icon="trash" sizeClass="size-3.5" />
  </ng-template>
</cyr-chip>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.chip.accessibility.screenReader',
    snippet: `<cyr-chip label="Design" removable />
<cyr-chip label="Design" removable removeAriaLabel="Remove the Design filter" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.chip.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.chip.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.chip.accessibility.space' },
      { key: 'backspace', descriptionKey: 'components.chip.accessibility.backspace' },
      { key: 'delete', descriptionKey: 'components.chip.accessibility.delete' },
    ],
    buttonKeyboard: [],
  },
};
