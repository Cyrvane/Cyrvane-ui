import type { ComponentDoc } from './types';
import { toggleButtonApi, toggleButtonEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'toggle-button',
  name: 'Toggle Button',
  category: 'form',
  descriptionKey: 'components.toggle-button.description',
  importStatement: `import { CyrToggleButtonComponent } from '@cyrvane/ui';`,
  selector: 'cyr-toggle-button',
  usageHtml: `<cyr-toggle-button [(value)]="on">Bold</cyr-toggle-button>`,
  api: toggleButtonApi,
  emitters: toggleButtonEmitters,
  templates: [
    { name: 'content', type: 'TemplateRef<ToggleButtonContentTemplateContext>', descriptionKey: 'components.toggle-button.templates.content' },
    { name: 'icon', type: 'TemplateRef<ToggleButtonIconTemplateContext>', descriptionKey: 'components.toggle-button.templates.icon' },
  ],
  interfaces: [
    {
      name: 'ToggleButtonContentTemplateContext',
      descriptionKey: 'components.toggle-button.interfaces.contentContext.description',
      props: [
        { name: '$implicit', type: 'boolean', descriptionKey: 'components.toggle-button.interfaces.contentContext.$implicit' },
      ],
    },
    {
      name: 'ToggleButtonIconTemplateContext',
      descriptionKey: 'components.toggle-button.interfaces.iconContext.description',
      props: [
        { name: '$implicit', type: 'boolean', descriptionKey: 'components.toggle-button.interfaces.iconContext.$implicit' },
        { name: 'class', type: 'string', descriptionKey: 'components.toggle-button.interfaces.iconContext.class' },
      ],
    },
    {
      name: 'ToggleButtonChangeEvent',
      descriptionKey: 'components.toggle-button.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.toggle-button.interfaces.changeEvent.originalEvent' },
        { name: 'checked', type: 'boolean', descriptionKey: 'components.toggle-button.interfaces.changeEvent.checked' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-toggle-button [(value)]="bold">Bold</cyr-toggle-button>`,
      usageTs: `readonly bold = signal(false);`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.toggle-button.examples.labels.title',
      descriptionKey: 'components.toggle-button.examples.labels.description',
      usageHtml: `<cyr-toggle-button [(value)]="subscribed" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="plus" ariaLabel="Subscribe" />`,
      usageTs: `readonly subscribed = signal(false);`,
      keyboard: [],
    },
    {
      id: 'iconOnly',
      titleKey: 'components.toggle-button.examples.iconOnly.title',
      descriptionKey: 'components.toggle-button.examples.iconOnly.description',
      usageHtml: `<cyr-toggle-button [(value)]="pinned" onIcon="map-pin" offIcon="map" ariaLabel="Pin location" />`,
      usageTs: `readonly pinned = signal(false);`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.toggle-button.examples.template.title',
      descriptionKey: 'components.toggle-button.examples.template.description',
      usageHtml: `<cyr-toggle-button [(value)]="favorite" ariaLabel="Favorite">
  <ng-template #content let-pressed>
    <cyr-builtin-icon [fallback]="pressed ? 'star' : 'star-off'" [filled]="pressed" />
    <span>{{ pressed ? 'Saved' : 'Save' }}</span>
  </ng-template>
</cyr-toggle-button>`,
      usageTs: `readonly favorite = signal(false);`,
      keyboard: [],
    },
    {
      id: 'allowEmpty',
      titleKey: 'components.toggle-button.examples.allowEmpty.title',
      descriptionKey: 'components.toggle-button.examples.allowEmpty.description',
      usageHtml: `<cyr-toggle-button [(value)]="accepted" [allowEmpty]="false">Accept</cyr-toggle-button>`,
      usageTs: `readonly accepted = signal(false);`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-toggle-button size="small">Small</cyr-toggle-button>
<cyr-toggle-button>Normal</cyr-toggle-button>
<cyr-toggle-button size="large">Large</cyr-toggle-button>`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-toggle-button invalid invalidText="This option is required.">Bold</cyr-toggle-button>`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-toggle-button disabled>Bold</cyr-toggle-button>`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-toggle-button helpText="Applies to the selected text.">Bold</cyr-toggle-button>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.toggle-button.accessibility.screenReader',
    snippet: `<cyr-toggle-button>Bold</cyr-toggle-button>

<cyr-toggle-button onLabel="On" offLabel="Off" ariaLabel="Notifications" />`,
    keyboardTitleKey: 'components.toggle-button.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.toggle-button.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.toggle-button.accessibility.space' },
      { key: 'enter', descriptionKey: 'components.toggle-button.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
