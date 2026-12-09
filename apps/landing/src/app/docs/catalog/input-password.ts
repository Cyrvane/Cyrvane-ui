import type { ComponentDoc } from './types';
import { inputPasswordApi, inputPasswordEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-password',
  name: 'Input Password',
  category: 'form',
  descriptionKey: 'components.input-password.description',
  importStatement: `import { CyrInputPasswordComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-password',
  usageHtml: `<cyr-input-password [(value)]="password" label="Password" />`,
  api: inputPasswordApi,
  emitters: inputPasswordEmitters,
  templates: [
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.icon' },
    { name: 'header', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.header' },
    { name: 'content', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.content' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.footer' },
    { name: 'showicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.showicon' },
    { name: 'hideicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.hideicon' },
    { name: 'clearicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-password.templates.clearicon' },
  ],
  interfaces: [
    {
      name: 'PasswordRequirement',
      descriptionKey: 'components.input-password.interfaces.requirement.description',
      props: [
        { name: 'id', type: 'string', descriptionKey: 'components.input-password.interfaces.requirement.id' },
        { name: 'label', type: 'string', descriptionKey: 'components.input-password.interfaces.requirement.label' },
        { name: 'test', type: 'RegExp | ((value: string) => boolean)', descriptionKey: 'components.input-password.interfaces.requirement.test' },
      ],
    },
    {
      name: 'PasswordRequirementsError',
      descriptionKey: 'components.input-password.interfaces.requirementsError.description',
      props: [
        { name: 'unmet', type: 'string[]', descriptionKey: 'components.input-password.interfaces.requirementsError.unmet' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-password [(value)]="password" label="Password" />`,
      usageTs: `readonly password = signal('');`,
      keyboard: [],
    },
    {
      id: 'meter',
      titleKey: 'components.input-password.examples.meter.title',
      descriptionKey: 'components.input-password.examples.meter.description',
      usageHtml: `<cyr-input-password [(value)]="newPassword" label="New password" feedback />`,
      usageTs: `readonly newPassword = signal('');`,
      keyboard: [],
    },
    {
      id: 'requirements',
      titleKey: 'components.input-password.examples.requirements.title',
      descriptionKey: 'components.input-password.examples.requirements.description',
      usageHtml: `<cyr-input-password [(value)]="signupPassword" label="Password" requirements />`,
      usageTs: `readonly signupPassword = signal('');`,
      keyboard: [],
    },
    {
      id: 'customRequirements',
      titleKey: 'components.input-password.examples.customRequirements.title',
      descriptionKey: 'components.input-password.examples.customRequirements.description',
      usageHtml: `<cyr-input-password
  [(value)]="customPassword"
  label="Password"
  [requirements]="passwordRules"
/>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { type PasswordRequirement, CyrInputPasswordComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-input-password-custom-requirements-demo',
  imports: [CyrInputPasswordComponent],
  template: \`
    <cyr-input-password
      [(value)]="customPassword"
      label="Password"
      autocomplete="new-password"
      [requirements]="passwordRules"
    />
  \`,
})
export class InputPasswordCustomRequirementsDemo {
  readonly customPassword = signal('');
  readonly passwordRules: PasswordRequirement[] = [
    { id: 'length', label: 'At least 12 characters', test: (value) => value.length >= 12 },
    { id: 'number', label: 'One number', test: /\\d/ },
    { id: 'symbol', label: 'One symbol', test: /[^\\p{L}\\p{N}\\s]/u },
  ];
}`,
      keyboard: [],
    },
    {
      id: 'locale',
      titleKey: 'components.input-password.examples.locale.title',
      descriptionKey: 'components.input-password.examples.locale.description',
      usageHtml: `<cyr-input-password
  label="Contraseña"
  feedback
  promptLabel="Elige una contraseña"
  weakLabel="Débil"
  mediumLabel="Media"
  strongLabel="Fuerte"
/>`,
      keyboard: [],
    },
    {
      id: 'toggleMask',
      titleKey: 'components.input-password.examples.toggleMask.title',
      descriptionKey: 'components.input-password.examples.toggleMask.description',
      usageHtml: `<cyr-input-password label="Password" [toggleMask]="false" />`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.input-password.examples.clearIcon.title',
      descriptionKey: 'components.input-password.examples.clearIcon.description',
      usageHtml: `<cyr-input-password [(value)]="clearPassword" label="Password" showClear />`,
      usageTs: `readonly clearPassword = signal('');`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.input-password.examples.template.title',
      descriptionKey: 'components.input-password.examples.template.description',
      usageHtml: `<cyr-input-password label="Password" feedback>
  <ng-template #header>
    <p class="mb-2 font-semibold">Pick a password</p>
  </ng-template>
  <ng-template #footer>
    <ul class="mt-2 list-disc pl-5 text-sm">
      <li>At least one lowercase</li>
      <li>At least one uppercase</li>
      <li>At least one numeric</li>
      <li>Minimum 8 characters</li>
    </ul>
  </ng-template>
</cyr-input-password>`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.shared.examples.icon.title',
      descriptionKey: 'components.shared.examples.icon.description',
      usageHtml: `<cyr-input-password label="Password">
  <ng-template #icon>
    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  </ng-template>
</cyr-input-password>
<cyr-input-password icon="warning" iconPos="right" label="Old password" [toggleMask]="false" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-input-password size="small" placeholder="Small" />
<cyr-input-password placeholder="Normal" />
<cyr-input-password size="large" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-input-password variant="filled" label="Password" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-input-password invalid invalidText="The password is too short." label="Password" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-input-password disabled label="Password" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-input-password label="Static" labelType="static" />
<cyr-input-password label="Over" labelType="over" />
<cyr-input-password label="In" labelType="in" />
<cyr-input-password label="On" labelType="on" />
<cyr-input-password label="Inset" labelType="inset" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-input-password label="Password" helpText="At least 8 characters." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-password.accessibility.screenReader',
    snippet: `<cyr-input-password label="Password" autocomplete="current-password" />

<cyr-input-password ariaLabel="New password" autocomplete="new-password" feedback />`,
    keyboardTitleKey: 'components.input-password.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.input-password.accessibility.tab' },
      { key: 'escape', descriptionKey: 'components.input-password.accessibility.escape' },
    ],
    buttonKeyboardTitleKey: 'components.input-password.accessibility.toggleTitle',
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.input-password.accessibility.toggleTab' },
      { key: 'enter', descriptionKey: 'components.input-password.accessibility.toggleEnter' },
      { key: 'space', descriptionKey: 'components.input-password.accessibility.toggleSpace' },
    ],
  },
};
