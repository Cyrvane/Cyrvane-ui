import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'avatar',
  name: 'Avatar',
  category: 'display',
  descriptionKey: 'components.avatar.description',
  importStatement: `import { CyrAvatarComponent, CyrAvatarGroupComponent } from '@cyrvane/ui';`,
  selector: 'cyr-avatar',
  usageHtml: `<cyr-avatar initials="LF" ariaLabel="Lucía Ferreyra" />`,
  api: [
    { name: 'src', type: `string`, defaultValue: `''`, descriptionKey: 'components.avatar.api.src' },
    { name: 'alt', type: `string`, defaultValue: `''`, descriptionKey: 'components.avatar.api.alt' },
    { name: 'initials', type: `string`, defaultValue: `''`, descriptionKey: 'components.avatar.api.initials' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.avatar.api.icon' },
    { name: 'size', type: `'sm' | 'md' | 'lg' | 'xl' | '2xl'`, defaultValue: `'md'`, descriptionKey: 'components.avatar.api.size' },
    { name: 'shape', type: `'circle' | 'square'`, defaultValue: `'circle'`, descriptionKey: 'components.avatar.api.shape' },
    { name: 'background', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.avatar.api.background' },
    { name: 'color', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.avatar.api.color' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.avatar.api.ariaLabel' },
  ],
  examples: [
    {
      id: 'initials',
      titleKey: 'components.avatar.examples.initials.title',
      descriptionKey: 'components.avatar.examples.initials.description',
      usageHtml: `<cyr-avatar initials="LF" ariaLabel="Lucía Ferreyra" />
<cyr-avatar initials="TR" ariaLabel="Tomás Rivero" background="#dbeafe" color="#1e3a8a" />
<cyr-avatar initials="CM" ariaLabel="Carla Méndez" shape="square" />`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.avatar.examples.icon.title',
      descriptionKey: 'components.avatar.examples.icon.description',
      usageHtml: `<cyr-avatar icon="user" ariaLabel="Guest" />
<cyr-avatar icon="user" ariaLabel="Guest" shape="square" />
<cyr-avatar icon="star" ariaLabel="Favorite" background="#fef3c7" color="#78350f" />`,
      keyboard: [],
    },
    {
      id: 'image',
      titleKey: 'components.avatar.examples.image.title',
      descriptionKey: 'components.avatar.examples.image.description',
      usageHtml: `<cyr-avatar src="images/avatar-lf.svg" alt="Lucía Ferreyra" />
<cyr-avatar src="images/avatar-tr.svg" alt="Tomás Rivero" shape="square" />
<cyr-avatar src="broken.png" alt="Carla Méndez" initials="CM" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.avatar.examples.size.title',
      descriptionKey: 'components.avatar.examples.size.description',
      usageHtml: `<cyr-avatar initials="SM" size="sm" ariaLabel="Small" />
<cyr-avatar initials="MD" ariaLabel="Medium" />
<cyr-avatar initials="LG" size="lg" ariaLabel="Large" />
<cyr-avatar initials="XL" size="xl" ariaLabel="Extra large" />
<cyr-avatar initials="2XL" size="2xl" ariaLabel="Extra extra large" />`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.avatar.examples.group.title',
      descriptionKey: 'components.avatar.examples.group.description',
      usageHtml: `<cyr-avatar-group aria-label="Team members">
  <cyr-avatar initials="LF" ariaLabel="Lucía Ferreyra" />
  <cyr-avatar initials="TR" ariaLabel="Tomás Rivero" background="#dbeafe" color="#1e3a8a" />
  <cyr-avatar initials="CM" ariaLabel="Carla Méndez" background="#dcfce7" color="#14532d" />
  <cyr-avatar initials="+4" ariaLabel="4 more" />
</cyr-avatar-group>`,
      keyboard: [],
    },
    {
      id: 'badge',
      titleKey: 'components.avatar.examples.badge.title',
      descriptionKey: 'components.avatar.examples.badge.description',
      usageHtml: `<cyr-overlay-badge value="4">
  <cyr-avatar initials="LF" size="lg" ariaLabel="Lucía Ferreyra, 4 messages" />
</cyr-overlay-badge>
<cyr-overlay-badge dot severity="success">
  <cyr-avatar src="images/avatar-tr.svg" alt="Tomás Rivero, online" size="lg" />
</cyr-overlay-badge>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.avatar.accessibility.screenReader',
    snippet: `<cyr-avatar src="images/avatar-lf.svg" alt="Lucía Ferreyra" />
<cyr-avatar initials="TR" ariaLabel="Tomás Rivero" />

<!-- Decorative: next to a visible name -->
<cyr-avatar initials="CM" /> Carla Méndez`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
