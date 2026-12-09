import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'badge',
  name: 'Badge',
  category: 'feedback',
  descriptionKey: 'components.badge.description',
  importStatement: `import { CyrBadgeComponent, CyrOverlayBadgeComponent } from '@cyrvane/ui';`,
  selector: 'cyr-badge',
  usageHtml: `<cyr-badge value="2" />`,
  api: [
    { name: 'value', type: `string | number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.badge.api.value' },
    { name: 'severity', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, defaultValue: `'primary'`, descriptionKey: 'components.badge.api.severity' },
    { name: 'size', type: `'sm' | 'md' | 'lg' | 'xl'`, defaultValue: `'md'`, descriptionKey: 'components.badge.api.size' },
    { name: 'dot', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.badge.api.dot' },
  ],
  interfaces: [
    {
      name: 'CyrOverlayBadgeComponent',
      descriptionKey: 'components.badge.interfaces.overlay.description',
      props: [
        { name: 'value', type: `string | number | undefined`, descriptionKey: 'components.badge.interfaces.overlay.value' },
        { name: 'severity', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, descriptionKey: 'components.badge.interfaces.overlay.severity' },
        { name: 'size', type: `'sm' | 'md' | 'lg' | 'xl'`, descriptionKey: 'components.badge.interfaces.overlay.size' },
        { name: 'dot', type: `boolean`, descriptionKey: 'components.badge.interfaces.overlay.dot' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.badge.examples.basic.title',
      descriptionKey: 'components.badge.examples.basic.description',
      usageHtml: `<cyr-badge value="2" />`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.badge.examples.severity.title',
      descriptionKey: 'components.badge.examples.severity.description',
      usageHtml: `<cyr-badge value="2" />
<cyr-badge value="6" severity="secondary" />
<cyr-badge value="8" severity="success" />
<cyr-badge value="4" severity="info" />
<cyr-badge value="9" severity="warn" />
<cyr-badge value="3" severity="danger" />
<cyr-badge value="5" severity="contrast" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.badge.examples.size.title',
      descriptionKey: 'components.badge.examples.size.description',
      usageHtml: `<cyr-badge value="8" size="sm" />
<cyr-badge value="8" />
<cyr-badge value="8" size="lg" />
<cyr-badge value="8" size="xl" />`,
      keyboard: [],
    },
    {
      id: 'dot',
      titleKey: 'components.badge.examples.dot.title',
      descriptionKey: 'components.badge.examples.dot.description',
      usageHtml: `<cyr-badge dot />
<cyr-badge dot severity="success" />
<cyr-badge dot severity="danger" size="lg" />`,
      keyboard: [],
    },
    {
      id: 'overlay',
      titleKey: 'components.badge.examples.overlay.title',
      descriptionKey: 'components.badge.examples.overlay.description',
      usageHtml: `<cyr-overlay-badge value="4">
  <cyr-button icon="calendar" variant="outline" ariaLabel="Events, 4 new" />
</cyr-overlay-badge>
<cyr-overlay-badge value="99+" severity="primary">
  <cyr-avatar initials="LF" shape="circle" />
</cyr-overlay-badge>
<cyr-overlay-badge dot severity="success">
  <cyr-avatar initials="TR" shape="circle" />
</cyr-overlay-badge>`,
      keyboard: [],
    },
    {
      id: 'button',
      titleKey: 'components.badge.examples.button.title',
      descriptionKey: 'components.badge.examples.button.description',
      usageHtml: `<cyr-button label="Emails" badge="2" />
<cyr-button label="Messages" badge="8" badgeSeverity="contrast" severity="secondary" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.badge.accessibility.screenReader',
    snippet: `<cyr-overlay-badge value="4">
  <cyr-button icon="calendar" variant="outline" ariaLabel="Events, 4 new" />
</cyr-overlay-badge>`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
