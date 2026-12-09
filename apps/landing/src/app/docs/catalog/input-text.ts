import type { ComponentDoc } from './types';
import { inputTextApi, inputTextEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-text',
  name: 'Input Text',
  category: 'form',
  descriptionKey: 'components.input-text.description',
  importStatement: `import { CyrInputTextComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-text',
  usageHtml: `<cyr-input-text [(value)]="name" label="Name" placeholder="Your name" />`,
  api: inputTextApi,
  emitters: inputTextEmitters,
  templates: [
    { name: 'icon', type: 'TemplateRef<void>', descriptionKey: 'components.input-text.templates.icon' },
    { name: 'clearicon', type: 'TemplateRef<void>', descriptionKey: 'components.input-text.templates.clearicon' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-text [(value)]="name" label="Name" placeholder="Your name" />`,
      usageTs: `readonly name = signal('');`,
      keyboard: [],
    },
    {
      id: 'type',
      titleKey: 'components.input-text.examples.type.title',
      descriptionKey: 'components.input-text.examples.type.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-text [(value)]="email" type="email" label="Email" autocomplete="email" />
  <cyr-input-text [(value)]="website" type="url" label="Website" placeholder="https://" />
</div>`,
      usageTs: `readonly email = signal('');
readonly website = signal('');`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.shared.examples.icon.title',
      descriptionKey: 'components.shared.examples.icon.description',
      usageHtml: `<cyr-input-text icon="search" label="Search" />
<cyr-input-text icon="map-pin" iconPos="right" label="City" />
<cyr-input-text type="email" label="Email">
  <ng-template #icon>
    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </svg>
  </ng-template>
</cyr-input-text>`,
      keyboard: [],
    },
    {
      id: 'clear',
      titleKey: 'components.input-text.examples.clear.title',
      descriptionKey: 'components.input-text.examples.clear.description',
      usageHtml: `<cyr-input-text type="search" icon="search" label="Search" showClear [(value)]="searchText" />`,
      keyboard: [],
    },
    {
      id: 'search',
      titleKey: 'components.input-text.examples.search.title',
      descriptionKey: 'components.input-text.examples.search.description',
      usageHtml: `<cyr-input-text type="search" label="Search recipes" [debounce]="400" (onSearch)="search($event)" />
<p>{{ results().length }} results · {{ searches() }} searches</p>
<ul>
  @for (recipe of results(); track recipe) {
    <li>{{ recipe }}</li>
  }
</ul>`,
      usageTs: `readonly recipes = ['Lemon tart', 'Lentil soup', 'Lime pickle', 'Pumpkin bread', 'Pea risotto', 'Plum jam'];
readonly query = signal('');
readonly searches = signal(0);
readonly results = computed(() => {
  const term = this.query().trim().toLowerCase();
  return this.recipes.filter((recipe) => recipe.toLowerCase().includes(term));
});

// Runs once per pause, not once per key: the place for a server request.
search(term: string): void {
  this.query.set(term);
  this.searches.update((count) => count + 1);
}`,
      keyboard: [
        { key: 'enter', descriptionKey: 'components.input-text.accessibility.enter' },
      ],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-input-text size="small" placeholder="Small" />
<cyr-input-text placeholder="Normal" />
<cyr-input-text size="large" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-input-text variant="filled" label="Username" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-input-text invalid invalidText="This username is already taken." label="Username" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-input-text disabled label="Username" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-input-text label="Static" labelType="static" />
<cyr-input-text label="Over" labelType="over" />
<cyr-input-text label="In" labelType="in" />
<cyr-input-text label="On" labelType="on" />
<cyr-input-text label="Inset" labelType="inset" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-input-text label="Username" helpText="Enter your username to reset your password." />`,
      keyboard: [],
    },
    {
      id: 'validation',
      titleKey: 'components.input-text.examples.validation.title',
      descriptionKey: 'components.input-text.examples.validation.description',
      usageHtml: `<cyr-input-text label="Username" [formControl]="username" />
<cyr-input-text label="Email" type="email" [formField]="account.email" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, email, form, required } from '@angular/forms/signals';
import { CyrInputTextComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-input-text-validation-demo',
  imports: [ReactiveFormsModule, FormField, CyrInputTextComponent],
  template: \`
    <cyr-input-text label="Username" [formControl]="username" />
    <cyr-input-text label="Email" type="email" [formField]="account.email" />
  \`,
})
export class InputTextValidationDemo {
  // Reactive Forms: the default messages of the validators.
  readonly username = new FormControl('', [Validators.required, Validators.minLength(4)]);

  // Signal Forms: the message of each validator.
  private readonly accountModel = signal({ email: '' });
  readonly account = form(this.accountModel, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-text.accessibility.screenReader',
    snippet: `<cyr-input-text label="Email" type="email" autocomplete="email" />

<span id="it-label">Username</span>
<cyr-input-text ariaLabelledBy="it-label" />

<cyr-input-text ariaLabel="Search" type="search" />`,
    keyboardTitleKey: 'components.input-text.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.input-text.accessibility.tab' },
      { key: 'escape', descriptionKey: 'components.input-text.accessibility.escape' },
      { key: 'enter', descriptionKey: 'components.input-text.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
