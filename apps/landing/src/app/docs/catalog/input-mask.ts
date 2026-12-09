import type { ComponentDoc } from './types';
import { inputMaskApi, inputMaskEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-mask',
  name: 'Input Mask',
  category: 'form',
  descriptionKey: 'components.input-mask.description',
  importStatement: `import { CyrInputMaskDirective } from '@cyrvane/ui';`,
  selector: '[cyrInputMask]',
  usageHtml: `<cyr-input-text cyrInputMask="aa-9999" [(value)]="serial" label="Locker code" helpText="Example: ab-1234" />`,
  api: inputMaskApi,
  emitters: inputMaskEmitters,
  methods: [
    { name: 'unmaskedValue', parameters: '—', descriptionKey: 'components.input-mask.methods.unmaskedValue' },
    { name: 'complete', parameters: '—', descriptionKey: 'components.input-mask.methods.complete' },
  ],
  interfaces: [
    {
      name: 'InputMaskCompleteEvent',
      descriptionKey: 'components.input-mask.interfaces.completeEvent.description',
      props: [
        { name: 'value', type: 'string', descriptionKey: 'components.input-mask.interfaces.completeEvent.value' },
        { name: 'unmaskedValue', type: 'string', descriptionKey: 'components.input-mask.interfaces.completeEvent.unmaskedValue' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-text cyrInputMask="aa-9999" [(value)]="serial" label="Locker code" helpText="Example: ab-1234" />`,
      usageTs: `readonly serial = signal('');`,
      keyboard: [],
    },
    {
      id: 'formats',
      titleKey: 'components.input-mask.examples.formats.title',
      descriptionKey: 'components.input-mask.examples.formats.description',
      usageHtml: `<cyr-input-text cyrInputMask="(999) 999-9999" label="Phone" helpText="Example: (555) 123-4567" />
<cyr-input-text cyrInputMask="99-9999999" label="Tax ID" helpText="Example: 12-3456789" />
<cyr-input-text cyrInputMask="aaa-999" label="Plate" helpText="Example: abc-123" />`,
      keyboard: [],
    },
    {
      id: 'optional',
      titleKey: 'components.input-mask.examples.optional.title',
      descriptionKey: 'components.input-mask.examples.optional.description',
      usageHtml: `<cyr-input-text cyrInputMask="(999) 999-9999? x99999" label="Phone and extension" helpText="The extension is optional." />`,
      keyboard: [],
    },
    {
      id: 'slotChar',
      titleKey: 'components.input-mask.examples.slotChar.title',
      descriptionKey: 'components.input-mask.examples.slotChar.description',
      usageHtml: `<cyr-input-text cyrInputMask="(999) 999-9999" slotChar="#" label="Phone" />`,
      keyboard: [],
    },
    {
      id: 'showMask',
      titleKey: 'components.input-mask.examples.showMask.title',
      descriptionKey: 'components.input-mask.examples.showMask.description',
      usageHtml: `<cyr-input-text cyrInputMask="(999) 999-9999" showMask label="Phone" helpText="Example: (555) 123-4567" />
<cyr-input-text cyrInputMask="aa-9999" showMask label="Locker code" labelType="in" />`,
      keyboard: [],
    },
    {
      id: 'unmasked',
      titleKey: 'components.input-mask.examples.unmasked.title',
      descriptionKey: 'components.input-mask.examples.unmasked.description',
      usageHtml: `<cyr-input-text
  #phone="cyrInputMask"
  cyrInputMask="(999) 999-9999"
  [(value)]="maskedPhone"
  label="Phone"
/>
<p class="text-sm">Value: {{ maskedPhone() }}</p>
<p class="text-sm">Unmasked: {{ phone.unmaskedValue() }}</p>
<p class="text-sm">Complete: {{ phone.complete() }}</p>`,
      usageTs: `readonly maskedPhone = signal('');`,
      keyboard: [],
    },
    {
      id: 'complete',
      titleKey: 'components.input-mask.examples.complete.title',
      descriptionKey: 'components.input-mask.examples.complete.description',
      usageHtml: `<cyr-input-text
  cyrInputMask="999999"
  label="Verification code"
  helpText="6 digits"
  (onComplete)="maskedCode.set($event.unmaskedValue)"
/>
<p class="text-sm" aria-live="polite">{{ maskedCode() ? 'Code ' + maskedCode() + ' ready' : '' }}</p>`,
      usageTs: `readonly maskedCode = signal('');`,
      keyboard: [],
    },
    {
      id: 'autoClear',
      titleKey: 'components.input-mask.examples.autoClear.title',
      descriptionKey: 'components.input-mask.examples.autoClear.description',
      usageHtml: `<cyr-input-text cyrInputMask="99-999999" autoClear label="Serial" helpText="Example: 12-345678. An incomplete value is cleared." />`,
      keyboard: [],
    },
    {
      id: 'keepCharPositions',
      titleKey: 'components.input-mask.examples.keepCharPositions.title',
      descriptionKey: 'components.input-mask.examples.keepCharPositions.description',
      usageHtml: `<cyr-input-text cyrInputMask="999-999-999" keepCharPositions label="Account" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-mask.accessibility.screenReader',
    snippet: `<cyr-input-text
  cyrInputMask="(999) 999-9999"
  label="Phone"
  helpText="Example: (555) 123-4567"
/>`,
    keyboardTitleKey: 'components.input-mask.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.input-mask.accessibility.tab' },
      { key: 'backspace', descriptionKey: 'components.input-mask.accessibility.backspace' },
      { key: 'delete', descriptionKey: 'components.input-mask.accessibility.delete' },
    ],
    buttonKeyboard: [],
  },
};
