import type { ComponentDoc } from './types';
import { knobApi, knobEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'knob',
  name: 'Knob',
  category: 'form',
  descriptionKey: 'components.knob.description',
  importStatement: `import { CyrKnobComponent } from '@cyrvane/ui';`,
  selector: 'cyr-knob',
  usageHtml: `<cyr-knob [(value)]="volume" />`,
  api: knobApi,
  emitters: knobEmitters,
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-knob [(value)]="knobValue" label="Volume" />`,
      usageTs: `readonly knobValue = signal(40);`,
      keyboard: [],
    },
    {
      id: 'minMax',
      titleKey: 'components.knob.examples.minMax.title',
      descriptionKey: 'components.knob.examples.minMax.description',
      usageHtml: `<cyr-knob [(value)]="temperature" label="Temperature" [min]="-20" [max]="40" valueTemplate="{value}°C" />`,
      usageTs: `readonly temperature = signal(18);`,
      keyboard: [],
    },
    {
      id: 'step',
      titleKey: 'components.knob.examples.step.title',
      descriptionKey: 'components.knob.examples.step.description',
      usageHtml: `<cyr-knob [(value)]="knobValue" label="Volume" [step]="10" />`,
      keyboard: [],
    },
    {
      id: 'appearance',
      titleKey: 'components.knob.examples.appearance.title',
      descriptionKey: 'components.knob.examples.appearance.description',
      usageHtml: `<cyr-knob [(value)]="knobValue" label="Volume" [size]="120" [strokeWidth]="4" valueColor="var(--destructive)" />`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.knob.examples.readonly.title',
      descriptionKey: 'components.knob.examples.readonly.description',
      usageHtml: `<cyr-knob [value]="60" label="Battery" valueTemplate="{value}%" readonly />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-knob invalid invalidText="Set a volume." label="Volume" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-knob disabled [value]="30" label="Volume" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-knob label="Volume" helpText="Drag around the dial or use the arrow keys." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.knob.accessibility.screenReader',
    snippet: `<cyr-knob label="Volume" />

<cyr-knob ariaLabel="Volume" valueTemplate="{value}%" />`,
    keyboardTitleKey: 'components.knob.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.knob.accessibility.tab' },
      { key: 'right arrow / up arrow', descriptionKey: 'components.knob.accessibility.increment' },
      { key: 'left arrow / down arrow', descriptionKey: 'components.knob.accessibility.decrement' },
      { key: 'page up', descriptionKey: 'components.knob.accessibility.pageUp' },
      { key: 'page down', descriptionKey: 'components.knob.accessibility.pageDown' },
      { key: 'home', descriptionKey: 'components.knob.accessibility.home' },
      { key: 'end', descriptionKey: 'components.knob.accessibility.end' },
    ],
    buttonKeyboard: [],
  },
};
