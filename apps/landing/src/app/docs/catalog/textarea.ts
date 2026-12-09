import type { ComponentDoc } from './types';
import { textareaApi, textareaEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'textarea',
  name: 'Textarea',
  category: 'form',
  descriptionKey: 'components.textarea.description',
  importStatement: `import { CyrTextareaComponent } from '@cyrvane/ui';`,
  selector: 'cyr-textarea',
  usageHtml: `<cyr-textarea [(value)]="notes" label="Notes" [rows]="4" />`,
  api: textareaApi,
  emitters: textareaEmitters,
  templates: [
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.textarea.templates.icon' },
  ],
  interfaces: [
    {
      name: 'TextareaResizeEvent',
      descriptionKey: 'components.textarea.interfaces.resizeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event | undefined', descriptionKey: 'components.textarea.interfaces.resizeEvent.originalEvent' },
        { name: 'height', type: 'number', descriptionKey: 'components.textarea.interfaces.resizeEvent.height' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-textarea [(value)]="notes" label="Notes" [rows]="4" />`,
      usageTs: `readonly notes = signal('');`,
      keyboard: [],
    },
    {
      id: 'autoResize',
      titleKey: 'components.textarea.examples.autoResize.title',
      descriptionKey: 'components.textarea.examples.autoResize.description',
      usageHtml: `<cyr-textarea [(value)]="story" label="Story" [rows]="3" autoResize />`,
      usageTs: `readonly story = signal('');`,
      keyboard: [],
    },
    {
      id: 'maxlength',
      titleKey: 'components.textarea.examples.maxlength.title',
      descriptionKey: 'components.textarea.examples.maxlength.description',
      usageHtml: `<cyr-textarea [(value)]="bio" label="Bio" [rows]="3" [maxlength]="160" helpText="Up to 160 characters." />`,
      usageTs: `readonly bio = signal('');`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.shared.examples.icon.title',
      descriptionKey: 'components.shared.examples.icon.description',
      usageHtml: `<cyr-textarea icon="info" label="Notes" [rows]="3" />
<cyr-textarea icon="question" iconPos="right" label="Question" [rows]="3" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-textarea size="small" placeholder="Small" />
<cyr-textarea placeholder="Normal" />
<cyr-textarea size="large" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-textarea variant="filled" label="Notes" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-textarea invalid invalidText="Notes are required." label="Notes" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-textarea disabled label="Notes" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-textarea label="Static" labelType="static" />
<cyr-textarea label="Over" labelType="over" />
<cyr-textarea label="In" labelType="in" />
<cyr-textarea label="On" labelType="on" />
<cyr-textarea label="Inset" labelType="inset" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-textarea label="Notes" helpText="Up to 500 characters." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.textarea.accessibility.screenReader',
    snippet: `<cyr-textarea label="Notes" />

<span id="ta-label">Comments</span>
<cyr-textarea ariaLabelledBy="ta-label" />

<cyr-textarea ariaLabel="Message" />`,
    keyboardTitleKey: 'components.textarea.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.textarea.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
