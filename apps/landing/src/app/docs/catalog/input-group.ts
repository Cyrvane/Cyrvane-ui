import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'input-group',
  name: 'Input Group',
  category: 'form',
  descriptionKey: 'components.input-group.description',
  importStatement: `import { CyrInputGroupComponent, CyrInputGroupAddonComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-group',
  usageHtml: `<cyr-input-group>
  <span cyrInputGroupAddon>https://</span>
  <cyr-input-text [(value)]="host" />
</cyr-input-group>`,
  api: [
    { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-group.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-group.api.ariaLabelledBy' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-group>
  <span cyrInputGroupAddon>&#64;</span>
  <cyr-input-text [(value)]="groupValue" ariaLabel="Username" placeholder="Username" />
</cyr-input-group>
<cyr-input-group>
  <span cyrInputGroupAddon>https://</span>
  <cyr-input-text ariaLabel="Website" placeholder="website" />
  <span cyrInputGroupAddon>.com</span>
</cyr-input-group>`,
      usageTs: `readonly groupValue = signal('');`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.input-group.examples.multiple.title',
      descriptionKey: 'components.input-group.examples.multiple.description',
      usageHtml: `<cyr-input-group>
  <span cyrInputGroupAddon><cyr-builtin-icon icon="clock" /></span>
  <span cyrInputGroupAddon><cyr-builtin-icon icon="star" /></span>
  <cyr-input-number ariaLabel="Price" placeholder="Price" />
  <span cyrInputGroupAddon>$</span>
  <span cyrInputGroupAddon>.00</span>
</cyr-input-group>`,
      keyboard: [],
    },
    {
      id: 'button',
      titleKey: 'components.input-group.examples.button.title',
      descriptionKey: 'components.input-group.examples.button.description',
      usageHtml: `<cyr-input-group>
  <cyr-button label="Search" />
  <cyr-input-text ariaLabel="Keyword" placeholder="Keyword" />
  <span cyrInputGroupAddon class="text-xs">8 results</span>
</cyr-input-group>
<cyr-input-group>
  <cyr-input-text ariaLabel="Keyword" placeholder="Keyword" />
  <cyr-button icon="search" severity="secondary" ariaLabel="Search" />
</cyr-input-group>
<cyr-input-group>
  <cyr-button icon="check" severity="secondary" ariaLabel="Vote yes" />
  <cyr-input-text ariaLabel="Vote" placeholder="Vote" />
  <cyr-button icon="times" severity="secondary" ariaLabel="Vote no" />
</cyr-input-group>`,
      keyboard: [],
    },
    {
      id: 'checkboxRadio',
      titleKey: 'components.input-group.examples.checkboxRadio.title',
      descriptionKey: 'components.input-group.examples.checkboxRadio.description',
      usageHtml: `<cyr-input-group>
  <span cyrInputGroupAddon>
    <cyr-checkbox [(value)]="groupNewsletter" ariaLabel="Send the newsletter to this email" />
  </span>
  <cyr-input-text type="email" ariaLabel="Email" placeholder="Email" />
</cyr-input-group>
<cyr-radio-group [(value)]="groupPhone" label="Primary phone">
  <cyr-input-group>
    <span cyrInputGroupAddon>
      <cyr-radio-button value="home" ariaLabel="Home phone is the primary phone" />
    </span>
    <cyr-input-text type="tel" ariaLabel="Home phone" placeholder="Home phone" />
  </cyr-input-group>
  <cyr-input-group>
    <span cyrInputGroupAddon>
      <cyr-radio-button value="work" ariaLabel="Work phone is the primary phone" />
    </span>
    <cyr-input-text type="tel" ariaLabel="Work phone" placeholder="Work phone" />
  </cyr-input-group>
</cyr-radio-group>`,
      usageTs: `readonly groupNewsletter = signal(false);
readonly groupPhone = signal('home');`,
      keyboard: [],
    },
    {
      id: 'select',
      titleKey: 'components.input-group.examples.select.title',
      descriptionKey: 'components.input-group.examples.select.description',
      usageHtml: `<cyr-input-group>
  <span cyrInputGroupAddon><cyr-builtin-icon icon="map-pin" /></span>
  <cyr-select [(value)]="groupCity" [options]="options" ariaLabel="City" placeholder="Select a city" />
</cyr-input-group>
<cyr-input-group ariaLabel="Website and city">
  <span cyrInputGroupAddon>www</span>
  <cyr-input-text ariaLabel="Website" placeholder="Website" />
  <cyr-select [options]="options" ariaLabel="City" placeholder="Select a city" />
</cyr-input-group>`,
      usageTs: `readonly groupCity = signal<string | null>(null);`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.input-group.examples.labels.title',
      descriptionKey: 'components.input-group.examples.labels.description',
      usageHtml: `<cyr-label inputId="group-static">Static label</cyr-label>
<cyr-input-group>
  <span cyrInputGroupAddon>@</span>
  <cyr-input-text inputId="group-static" />
</cyr-input-group>
<cyr-input-group>
  <span cyrInputGroupAddon><cyr-builtin-icon icon="map-pin" /></span>
  <cyr-input-text label="Over label" labelType="over" />
</cyr-input-group>
<cyr-input-group>
  <span cyrInputGroupAddon>$</span>
  <cyr-input-number label="In label" labelType="in" />
  <span cyrInputGroupAddon>.00</span>
</cyr-input-group>
<cyr-input-group>
  <span cyrInputGroupAddon>www</span>
  <cyr-input-text label="On label" labelType="on" />
</cyr-input-group>
<cyr-input-group>
  <span cyrInputGroupAddon><cyr-builtin-icon icon="search" /></span>
  <cyr-input-text label="Inset label" labelType="inset" />
</cyr-input-group>`,
      keyboard: [],
    },
    {
      id: 'labelled',
      titleKey: 'components.input-group.examples.labelled.title',
      descriptionKey: 'components.input-group.examples.labelled.description',
      usageHtml: `<cyr-label inputId="website">Website</cyr-label>
<cyr-input-group>
  <span cyrInputGroupAddon id="website-prefix">https://</span>
  <cyr-input-text inputId="website" ariaDescribedBy="website-prefix" />
</cyr-input-group>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-group.accessibility.screenReader',
    snippet: `<cyr-input-group>
  <span cyrInputGroupAddon id="kg">kg</span>
  <cyr-input-number ariaLabel="Weight" ariaDescribedBy="kg" />
</cyr-input-group>

<cyr-input-group ariaLabel="Phone">
  <cyr-select [options]="codes" ariaLabel="Country code" />
  <cyr-input-text type="tel" ariaLabel="Number" />
</cyr-input-group>`,
    keyboardTitleKey: 'components.input-group.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.input-group.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
