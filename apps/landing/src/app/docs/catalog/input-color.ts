import type { ComponentDoc } from './types';
import { inputColorApi, inputColorEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'input-color',
  name: 'Input Color',
  category: 'form',
  descriptionKey: 'components.input-color.description',
  importStatement: `import { CyrInputColorComponent } from '@cyrvane/ui';`,
  selector: 'cyr-input-color',
  usageHtml: `<cyr-input-color [(value)]="color" showSaturation showBrightness showAlpha showPreview showEyeDropper showInput />`,
  api: inputColorApi,
  emitters: inputColorEmitters,
  interfaces: [
    {
      name: 'ColorValueChangeEvent',
      descriptionKey: 'components.input-color.interfaces.changeEvent.description',
      props: [
        { name: 'color', type: 'ColorInstance', descriptionKey: 'components.input-color.interfaces.changeEvent.color' },
        { name: 'originalEvent', type: 'Event | undefined', descriptionKey: 'components.input-color.interfaces.changeEvent.originalEvent' },
      ],
    },
    {
      name: 'ColorInstance',
      descriptionKey: 'components.input-color.interfaces.instance.description',
      props: [
        { name: 'channels', type: 'ColorChannels', descriptionKey: 'components.input-color.interfaces.instance.channels' },
        { name: 'formatted', type: 'string', descriptionKey: 'components.input-color.interfaces.instance.formatted' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-input-color [(value)]="basicColor" />`,
      usageTs: `readonly basicColor = signal('#3b82f6');`,
      keyboard: [],
    },
    {
      id: 'label',
      titleKey: 'components.input-color.examples.label.title',
      descriptionKey: 'components.input-color.examples.label.description',
      usageHtml: `<div class="flex flex-wrap items-start gap-6">
  <cyr-input-color [(value)]="labelColor" label="Brand color" />
  <cyr-input-color [(value)]="labelAccentColor" mode="popover" label="Accent color" />
</div>`,
      usageTs: `readonly labelColor = signal('#8b5cf6');
readonly labelAccentColor = signal('#f97316');`,
      keyboard: [],
    },
    {
      id: 'popover',
      titleKey: 'components.input-color.examples.popover.title',
      descriptionKey: 'components.input-color.examples.popover.description',
      usageHtml: `<div class="flex flex-wrap items-start gap-6">
  <cyr-input-color [(value)]="accentColor" mode="popover" />
  <cyr-input-color [(value)]="popoverColor" mode="popover" showAlpha showEyeDropper showInput />
</div>`,
      usageTs: `readonly accentColor = signal('#f97316');
readonly popoverColor = signal('#14b8a6');`,
      keyboard: [],
    },
    {
      id: 'controls',
      titleKey: 'components.input-color.examples.controls.title',
      descriptionKey: 'components.input-color.examples.controls.description',
      usageHtml: `<cyr-input-color [(value)]="simpleColor" showSaturation showBrightness showAlpha showPreview showEyeDropper showInput />`,
      usageTs: `readonly simpleColor = signal('#22c55e');`,
      keyboard: [],
    },
    {
      id: 'format',
      titleKey: 'components.input-color.examples.format.title',
      descriptionKey: 'components.input-color.examples.format.description',
      usageHtml: `<cyr-input-color [(value)]="rgbaColor" format="rgba" showInput />`,
      usageTs: `readonly rgbaColor = signal('rgba(236, 72, 153, 1)');`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-input-color invalid invalidText="Choose a color." mode="popover" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<div class="flex flex-wrap gap-6">
  <cyr-input-color disabled mode="popover" />
  <cyr-input-color disabled />
</div>`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-input-color mode="popover" helpText="Used for buttons and links." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.input-color.accessibility.screenReader',
    snippet: `<cyr-input-color label="Brand color" />

<span id="accent-label">Accent color</span>
<cyr-input-color mode="popover" ariaLabelledBy="accent-label" />

<cyr-input-color mode="popover" ariaLabel="Background color" />`,
    keyboardTitleKey: 'components.input-color.accessibility.triggerTitle',
    keyboard: [
      { key: 'enter / space', descriptionKey: 'components.input-color.accessibility.triggerEnter' },
      { key: 'down arrow', descriptionKey: 'components.input-color.accessibility.triggerDown' },
    ],
    buttonKeyboardTitleKey: 'components.input-color.accessibility.panelTitle',
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.input-color.accessibility.panelTab' },
      { key: 'escape / enter', descriptionKey: 'components.input-color.accessibility.panelEscape' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.input-color.accessibility.areaTitle',
        keys: [
          { key: 'left / right arrow', descriptionKey: 'components.input-color.accessibility.areaHorizontal' },
          { key: 'up / down arrow', descriptionKey: 'components.input-color.accessibility.areaVertical' },
          { key: 'shift + arrow', descriptionKey: 'components.input-color.accessibility.shift' },
        ],
      },
      {
        titleKey: 'components.input-color.accessibility.hueTitle',
        keys: [
          { key: 'arrow keys', descriptionKey: 'components.input-color.accessibility.hueArrows' },
          { key: 'home / end', descriptionKey: 'components.input-color.accessibility.hueHomeEnd' },
        ],
      },
      {
        titleKey: 'components.input-color.accessibility.saturationTitle',
        keys: [
          { key: 'arrow keys', descriptionKey: 'components.input-color.accessibility.saturationArrows' },
          { key: 'home / end', descriptionKey: 'components.input-color.accessibility.saturationHomeEnd' },
        ],
      },
      {
        titleKey: 'components.input-color.accessibility.brightnessTitle',
        keys: [
          { key: 'arrow keys', descriptionKey: 'components.input-color.accessibility.brightnessArrows' },
          { key: 'home / end', descriptionKey: 'components.input-color.accessibility.brightnessHomeEnd' },
        ],
      },
      {
        titleKey: 'components.input-color.accessibility.alphaTitle',
        keys: [
          { key: 'arrow keys', descriptionKey: 'components.input-color.accessibility.alphaArrows' },
          { key: 'home / end', descriptionKey: 'components.input-color.accessibility.alphaHomeEnd' },
        ],
      },
    ],
  },
};
