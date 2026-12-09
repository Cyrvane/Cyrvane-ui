import type { ComponentDoc } from './types';
import { inputOtpApi, inputOtpEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-otp',
  name: 'Input OTP',
  category: 'form',
  descriptionKey: 'components.input-otp.description',
  importStatement: `import { CyrInputOtpComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-otp',
  usageHtml: `<cyr-input-otp [(value)]="code" [length]="6" label="Code" />`,
  api: inputOtpApi,
  emitters: inputOtpEmitters,
  templates: [
    { name: 'input', type: 'TemplateRef<InputOtpInputTemplateContext>', descriptionKey: 'components.input-otp.templates.input' },
    { name: 'separator', type: 'TemplateRef<InputOtpSeparatorTemplateContext>', descriptionKey: 'components.input-otp.templates.separator' },
  ],
  interfaces: [
    {
      name: 'InputOtpInputTemplateContext',
      descriptionKey: 'components.input-otp.interfaces.inputContext.description',
      props: [
        { name: '$implicit', type: 'string', descriptionKey: 'components.input-otp.interfaces.inputContext.$implicit' },
        { name: 'events', type: 'InputOtpInputEvents', descriptionKey: 'components.input-otp.interfaces.inputContext.events' },
        { name: 'index', type: 'number', descriptionKey: 'components.input-otp.interfaces.inputContext.index' },
        { name: 'selected', type: 'boolean', descriptionKey: 'components.input-otp.interfaces.inputContext.selected' },
      ],
    },
    {
      name: 'InputOtpSeparatorTemplateContext',
      descriptionKey: 'components.input-otp.interfaces.separatorContext.description',
      props: [
        { name: '$implicit', type: 'number', descriptionKey: 'components.input-otp.interfaces.separatorContext.$implicit' },
      ],
    },
    {
      name: 'InputOtpChangeEvent',
      descriptionKey: 'components.input-otp.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.input-otp.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'string', descriptionKey: 'components.input-otp.interfaces.changeEvent.value' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-otp [(value)]="code" label="Code" />`,
      usageTs: `readonly code = signal('');`,
      keyboard: [],
    },
    {
      id: 'mask',
      titleKey: 'components.input-otp.examples.mask.title',
      descriptionKey: 'components.input-otp.examples.mask.description',
      usageHtml: `<cyr-input-otp label="PIN" [length]="4" mask />`,
      keyboard: [],
    },
    {
      id: 'separator',
      titleKey: 'components.input-otp.examples.separator.title',
      descriptionKey: 'components.input-otp.examples.separator.description',
      usageHtml: `<cyr-input-otp label="Code" [separatorInterval]="3" />
<cyr-input-otp label="License key" [length]="8" [separatorInterval]="4" separator="/" />`,
      keyboard: [],
    },
    {
      id: 'selection',
      titleKey: 'components.input-otp.examples.selection.title',
      descriptionKey: 'components.input-otp.examples.selection.description',
      usageHtml: `<cyr-input-otp [(value)]="selectionCode" label="Code" [separatorInterval]="3" />
<p class="text-sm">Value: {{ selectionCode() }}</p>`,
      usageTs: `readonly selectionCode = signal('123456');`,
      keyboard: [],
    },
    {
      id: 'integerOnly',
      titleKey: 'components.input-otp.examples.integerOnly.title',
      descriptionKey: 'components.input-otp.examples.integerOnly.description',
      usageHtml: `<cyr-input-otp label="Code" integerOnly />`,
      keyboard: [],
    },
    {
      id: 'length',
      titleKey: 'components.input-otp.examples.length.title',
      descriptionKey: 'components.input-otp.examples.length.description',
      usageHtml: `<cyr-input-otp label="Code" [length]="4" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.input-otp.examples.template.title',
      descriptionKey: 'components.input-otp.examples.template.description',
      usageHtml: `<cyr-input-otp label="Code" [length]="4">
  <ng-template #input let-value let-events="events" let-index="index" let-selected="selected">
    <input
      class="size-12 rounded-full border text-center text-lg"
      [class.border-primary]="selected"
      [value]="value"
      [attr.aria-label]="'Character ' + (index + 1)"
      maxlength="1"
      (input)="events.input($event)"
      (keydown)="events.keydown($event)"
      (focus)="events.focus($event)"
      (blur)="events.blur($event)"
      (paste)="events.paste($event)"
      (copy)="events.copy($event)"
      (cut)="events.cut($event)"
    />
  </ng-template>
</cyr-input-otp>
<cyr-input-otp label="Code" [separatorInterval]="2">
  <ng-template #separator>
    <span class="size-1.5 rounded-full bg-current"></span>
  </ng-template>
</cyr-input-otp>`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-input-otp size="small" />
<cyr-input-otp />
<cyr-input-otp size="large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-input-otp variant="filled" label="Code" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-input-otp invalid invalidText="The code is incorrect." label="Code" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-input-otp disabled label="Code" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-input-otp label="Code" helpText="Enter the code we sent to your email." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-otp.accessibility.screenReader',
    snippet: `<cyr-input-otp label="Verification code" integerOnly />

<cyr-input-otp ariaLabel="PIN" [length]="4" mask />`,
    keyboardTitleKey: 'components.input-otp.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.input-otp.accessibility.tab' },
      { key: 'right arrow', descriptionKey: 'components.input-otp.accessibility.rightArrow' },
      { key: 'left arrow', descriptionKey: 'components.input-otp.accessibility.leftArrow' },
      { key: 'home', descriptionKey: 'components.input-otp.accessibility.home' },
      { key: 'end', descriptionKey: 'components.input-otp.accessibility.end' },
      { key: 'backspace', descriptionKey: 'components.input-otp.accessibility.backspace' },
      { key: 'delete', descriptionKey: 'components.input-otp.accessibility.delete' },
      { key: 'ctrl + a', descriptionKey: 'components.input-otp.accessibility.selectAll' },
      { key: 'ctrl + c', descriptionKey: 'components.input-otp.accessibility.copy' },
      { key: 'ctrl + x', descriptionKey: 'components.input-otp.accessibility.cut' },
    ],
    buttonKeyboard: [],
  },
};
