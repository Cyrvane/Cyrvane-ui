import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'signature-pad',
  name: 'Signature Pad',
  category: 'form',
  descriptionKey: 'components.signature-pad.description',
  importStatement: `import { CyrSignaturePadComponent } from '@cyrvane/ui';`,
  selector: 'cyr-signature-pad',
  usageHtml: `<cyr-signature-pad [(value)]="signature" label="Signature" />`,
  api: [
    { name: 'value', type: `string`, defaultValue: `''`, descriptionKey: 'components.signature-pad.api.value' },
    { name: 'format', type: `'png' | 'svg'`, defaultValue: `'png'`, descriptionKey: 'components.signature-pad.api.format' },
    { name: 'label', type: `string`, defaultValue: `''`, descriptionKey: 'components.shared.api.label' },
    { name: 'helpText', type: `string`, defaultValue: `''`, descriptionKey: 'components.shared.api.helpText' },
    { name: 'invalidText', type: `string`, defaultValue: `''`, descriptionKey: 'components.shared.api.invalidText' },
    { name: 'showInvalidText', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.shared.api.showInvalidText' },
    { name: 'placeholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.signature-pad.api.placeholder' },
    { name: 'height', type: `string`, defaultValue: `'10rem'`, descriptionKey: 'components.signature-pad.api.height' },
    { name: 'penWidth', type: `number`, defaultValue: `2.5`, descriptionKey: 'components.signature-pad.api.penWidth' },
    { name: 'penColor', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.signature-pad.api.penColor' },
    { name: 'exportColor', type: `string`, defaultValue: `'#000000'`, descriptionKey: 'components.signature-pad.api.exportColor' },
    { name: 'showToolbar', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.signature-pad.api.showToolbar' },
    { name: 'required', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.shared.api.required' },
    { name: 'invalid', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.shared.api.invalid' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.shared.api.disabled' },
    { name: 'readonly', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.signature-pad.api.readonly' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.shared.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.shared.api.ariaLabelledBy' },
    { name: 'ariaDescribedBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.shared.api.ariaDescribedBy' },
  ],
  emitters: [
    { name: 'valueChange', parameters: 'string', descriptionKey: 'components.signature-pad.emitters.valueChange' },
    { name: 'strokeEnd', parameters: 'string', descriptionKey: 'components.signature-pad.emitters.strokeEnd' },
    { name: 'cleared', parameters: 'void', descriptionKey: 'components.signature-pad.emitters.cleared' },
  ],
  methods: [
    { name: 'undo', parameters: '', descriptionKey: 'components.signature-pad.methods.undo' },
    { name: 'clear', parameters: '', descriptionKey: 'components.signature-pad.methods.clear' },
    { name: 'isEmpty', parameters: '', descriptionKey: 'components.signature-pad.methods.isEmpty' },
    { name: 'toDataUrl', parameters: '', descriptionKey: 'components.signature-pad.methods.toDataUrl' },
    { name: 'toSvg', parameters: '', descriptionKey: 'components.signature-pad.methods.toSvg' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-signature-pad [(value)]="signature" label="Signature" />
@if (signature()) {
  <img [src]="signature()" alt="Signature preview" class="h-16" />
}`,
      usageTs: `readonly signature = signal('');`,
      keyboard: [],
    },
    {
      id: 'forms',
      titleKey: 'components.signature-pad.examples.forms.title',
      descriptionKey: 'components.signature-pad.examples.forms.description',
      usageHtml: `<cyr-signature-pad [formControl]="signature" label="Signature" helpText="Sign to accept the agreement." />`,
      usageTs: `readonly signature = new FormControl('', { nonNullable: true, validators: Validators.required });`,
      keyboard: [],
    },
    {
      id: 'svg',
      titleKey: 'components.signature-pad.examples.svg.title',
      descriptionKey: 'components.signature-pad.examples.svg.description',
      usageHtml: `<cyr-signature-pad [(value)]="initials" label="Initials" format="svg" height="8rem" [penWidth]="4" penColor="#2563eb" exportColor="#2563eb" />`,
      usageTs: `readonly initials = signal('');`,
      keyboard: [],
    },
    {
      id: 'toolbar',
      titleKey: 'components.signature-pad.examples.toolbar.title',
      descriptionKey: 'components.signature-pad.examples.toolbar.description',
      usageHtml: `<cyr-signature-pad #pad label="Signature" [showToolbar]="false" />
<div class="flex gap-2">
  <cyr-button variant="outline" label="Undo" (pressed)="pad.undo()" />
  <cyr-button variant="outline" label="Clear" (pressed)="pad.clear()" />
</div>`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.signature-pad.examples.readonly.title',
      descriptionKey: 'components.signature-pad.examples.readonly.description',
      usageHtml: `<cyr-signature-pad [value]="savedSignature" label="Saved signature" readonly />`,
      usageTs: `// A signature saved before, as a data URL.
readonly savedSignature = 'data:image/svg+xml;charset=utf-8,...';`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-signature-pad invalid invalidText="Sign the form." label="Signature" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-signature-pad disabled label="Signature" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.signature-pad.accessibility.screenReader',
    snippet: `<cyr-signature-pad label="Signature" />

<cyr-signature-pad ariaLabel="Signature of the tenant" />`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.signature-pad.accessibility.tab' },
      { key: 'Enter / Space', descriptionKey: 'components.signature-pad.accessibility.buttons' },
    ],
    buttonKeyboard: [],
  },
};
