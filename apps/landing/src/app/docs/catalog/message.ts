import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'message',
  name: 'Message',
  category: 'feedback',
  descriptionKey: 'components.message.description',
  importStatement: `import { CyrMessageComponent } from '@cyrvane/ui';`,
  selector: 'cyr-message',
  usageHtml: `<cyr-message text="Changes saved." severity="success" />`,
  api: [
    { name: 'text', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.message.api.text' },
    { name: 'severity', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, defaultValue: `'info'`, descriptionKey: 'components.message.api.severity' },
    { name: 'variant', type: `'soft' | 'outlined' | 'simple'`, defaultValue: `'soft'`, descriptionKey: 'components.message.api.variant' },
    { name: 'size', type: `'sm' | 'md' | 'lg'`, defaultValue: `'md'`, descriptionKey: 'components.message.api.size' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.message.api.icon' },
    { name: 'closable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.message.api.closable' },
    { name: 'closeAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.message.api.closeAriaLabel' },
    { name: 'animate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.message.api.animate' },
    { name: 'life', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.message.api.life' },
  ],
  emitters: [
    { name: 'closed', parameters: '', descriptionKey: 'components.message.emitters.closed' },
  ],
  methods: [
    { name: 'close', parameters: '', descriptionKey: 'components.message.methods.close' },
    { name: 'show', parameters: '', descriptionKey: 'components.message.methods.show' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.message.examples.basic.title',
      descriptionKey: 'components.message.examples.basic.description',
      usageHtml: `<cyr-message text="Your changes will be saved automatically." />`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.message.examples.severity.title',
      descriptionKey: 'components.message.examples.severity.description',
      usageHtml: `<cyr-message text="Primary message" severity="primary" />
<cyr-message text="Secondary message" severity="secondary" />
<cyr-message text="Success message" severity="success" />
<cyr-message text="Info message" severity="info" />
<cyr-message text="Warn message" severity="warn" />
<cyr-message text="Danger message" severity="danger" />
<cyr-message text="Contrast message" severity="contrast" />`,
      keyboard: [],
    },
    {
      id: 'variant',
      titleKey: 'components.message.examples.variant.title',
      descriptionKey: 'components.message.examples.variant.description',
      usageHtml: `<cyr-message text="Soft message" severity="success" />
<cyr-message text="Outlined message" severity="success" variant="outlined" />
<cyr-message text="Simple message" severity="success" variant="simple" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.message.examples.size.title',
      descriptionKey: 'components.message.examples.size.description',
      usageHtml: `<cyr-message text="Small message" size="sm" />
<cyr-message text="Medium message" />
<cyr-message text="Large message" size="lg" />`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.message.examples.icon.title',
      descriptionKey: 'components.message.examples.icon.description',
      usageHtml: `<cyr-message text="Added to favorites" severity="primary" icon="star" />
<cyr-message text="No icon" severity="info" icon="" />`,
      keyboard: [],
    },
    {
      id: 'closable',
      titleKey: 'components.message.examples.closable.title',
      descriptionKey: 'components.message.examples.closable.description',
      usageHtml: `<cyr-message #note text="You can close this message." closable />
<cyr-button label="Show again" variant="outline" (pressed)="note.show()" />`,
      keyboard: [],
    },
    {
      id: 'life',
      titleKey: 'components.message.examples.life.title',
      descriptionKey: 'components.message.examples.life.description',
      usageHtml: `<cyr-message #saved text="Saved. This message closes after 3 seconds." severity="success" life="3000" />
<cyr-button label="Show again" variant="outline" (pressed)="saved.show()" />`,
      keyboard: [],
    },
    {
      id: 'form',
      titleKey: 'components.message.examples.form.title',
      descriptionKey: 'components.message.examples.form.description',
      usageHtml: `<cyr-input-text label="Email" placeholder="you@example.com" ariaDescribedBy="message-email-error" invalid />
<cyr-message id="message-email-error" text="Enter a valid email." severity="danger" variant="simple" size="sm" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.message.accessibility.screenReader',
    snippet: `<cyr-message text="Saved." severity="success" />
<cyr-message text="Payment failed." severity="danger" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.message.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.message.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.message.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
