import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'split-button',
  name: 'Split Button',
  category: 'button',
  descriptionKey: 'components.split-button.description',
  importStatement: `import { CyrSplitButtonComponent } from '@cyrvane/ui';`,
  selector: 'cyr-split-button',
  usageHtml: `<cyr-split-button label="Save" [items]="items" />`,
  api: [
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.label' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.icon' },
    { name: 'iconPos', type: `'left' | 'right'`, defaultValue: `'left'`, descriptionKey: 'components.split-button.api.iconPos' },
    { name: 'items', type: `CyrMenuItem[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.shared.api.menuItems' },
    { name: 'model', type: `CyrMenuItem[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.model' },
    { name: 'severity', type: `ButtonSeverity | null | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.severity' },
    { name: 'variant', type: `ButtonVariant | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.variant' },
    { name: 'size', type: `'small' | 'large' | 'sm' | 'md' | 'lg' | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.size' },
    { name: 'rounded', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.rounded' },
    { name: 'text', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.text' },
    { name: 'outlined', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.outlined' },
    { name: 'plain', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.plain' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.disabled' },
    { name: 'buttonDisabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.buttonDisabled' },
    { name: 'menuButtonDisabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.menuButtonDisabled' },
    { name: 'tooltip', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.tooltip' },
    { name: 'tooltipOptions', type: `CyrTooltipOptions | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.tooltipOptions' },
    { name: 'dropdownIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.dropdownIcon' },
    { name: 'expandAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.expandAriaLabel' },
    { name: 'appendTo', type: `CyrAppendToTarget`, defaultValue: `'body'`, descriptionKey: 'components.split-button.api.appendTo' },
    { name: 'motionOptions', type: `MotionOptions | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.motionOptions' },
    { name: 'dir', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.dir' },
    { name: 'tabindex', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.split-button.api.tabindex' },
    { name: 'autofocus', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.split-button.api.autofocus' },
  ],
  emitters: [
    { name: 'onClick', parameters: 'event: MouseEvent', descriptionKey: 'components.split-button.emitters.onClick' },
    { name: 'onDropdownClick', parameters: 'event: MouseEvent', descriptionKey: 'components.split-button.emitters.onDropdownClick' },
    { name: 'selected', parameters: 'item: CyrMenuItem', descriptionKey: 'components.split-button.emitters.selected' },
    { name: 'onMenuShow', parameters: '', descriptionKey: 'components.split-button.emitters.onMenuShow' },
    { name: 'onMenuHide', parameters: '', descriptionKey: 'components.split-button.emitters.onMenuHide' },
  ],
  templates: [
    { name: 'content', type: 'TemplateRef<void>', descriptionKey: 'components.split-button.templates.content' },
    { name: 'dropdownicon', type: 'TemplateRef<void>', descriptionKey: 'components.split-button.templates.dropdownicon' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.split-button.examples.basic.title',
      descriptionKey: 'components.split-button.examples.basic.description',
      usageHtml: `<cyr-split-button label="Save" [items]="items" (onClick)="save()" />`,
      usageTs: `readonly items: CyrMenuItem[] = [
  { label: 'Update', icon: 'refresh', command: () => this.update() },
  { label: 'Delete', icon: 'trash', command: () => this.delete() },
  { separator: true },
  { label: 'Installation', icon: 'info', url: '/installation' },
];`,
      keyboard: [],
    },
    {
      id: 'icons',
      titleKey: 'components.split-button.examples.icons.title',
      descriptionKey: 'components.split-button.examples.icons.description',
      usageHtml: `<cyr-split-button label="Save" icon="check" [items]="items" />
<cyr-split-button label="Save" icon="check" iconPos="right" [items]="items" />`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.split-button.examples.severity.title',
      descriptionKey: 'components.split-button.examples.severity.description',
      usageHtml: `<cyr-split-button label="Save" severity="primary" [items]="items" />
<cyr-split-button label="Save" severity="secondary" [items]="items" />
<cyr-split-button label="Save" severity="success" [items]="items" />
<cyr-split-button label="Save" severity="info" [items]="items" />
<cyr-split-button label="Save" severity="warn" [items]="items" />
<cyr-split-button label="Save" severity="help" [items]="items" />
<cyr-split-button label="Save" severity="danger" [items]="items" />
<cyr-split-button label="Save" severity="contrast" [items]="items" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.split-button.examples.disabled.title',
      descriptionKey: 'components.split-button.examples.disabled.description',
      usageHtml: `<cyr-split-button label="Save" [items]="items" disabled />
<cyr-split-button label="Save" [items]="items" buttonDisabled />
<cyr-split-button label="Save" [items]="items" menuButtonDisabled />`,
      keyboard: [],
    },
    {
      id: 'rounded',
      titleKey: 'components.split-button.examples.rounded.title',
      descriptionKey: 'components.split-button.examples.rounded.description',
      usageHtml: `<cyr-split-button rounded label="Save" severity="primary" [items]="items" />
<cyr-split-button rounded label="Save" severity="secondary" [items]="items" />
<cyr-split-button rounded label="Save" severity="success" [items]="items" />
<cyr-split-button rounded label="Save" severity="info" [items]="items" />
<cyr-split-button rounded label="Save" severity="warn" [items]="items" />
<cyr-split-button rounded label="Save" severity="help" [items]="items" />
<cyr-split-button rounded label="Save" severity="danger" [items]="items" />
<cyr-split-button rounded label="Save" severity="contrast" [items]="items" />`,
      keyboard: [],
    },
    {
      id: 'text',
      titleKey: 'components.split-button.examples.text.title',
      descriptionKey: 'components.split-button.examples.text.description',
      usageHtml: `<cyr-split-button text label="Save" severity="primary" [items]="items" />
<cyr-split-button text label="Save" severity="secondary" [items]="items" />
<cyr-split-button text label="Save" severity="success" [items]="items" />
<cyr-split-button text label="Save" severity="info" [items]="items" />
<cyr-split-button text label="Save" severity="warn" [items]="items" />
<cyr-split-button text label="Save" severity="help" [items]="items" />
<cyr-split-button text label="Save" severity="danger" [items]="items" />
<cyr-split-button text label="Save" severity="contrast" [items]="items" />`,
      keyboard: [],
    },
    {
      id: 'outlined',
      titleKey: 'components.split-button.examples.outlined.title',
      descriptionKey: 'components.split-button.examples.outlined.description',
      usageHtml: `<cyr-split-button outlined label="Save" severity="primary" [items]="items" />
<cyr-split-button outlined label="Save" severity="secondary" [items]="items" />
<cyr-split-button outlined label="Save" severity="success" [items]="items" />
<cyr-split-button outlined label="Save" severity="info" [items]="items" />
<cyr-split-button outlined label="Save" severity="warn" [items]="items" />
<cyr-split-button outlined label="Save" severity="help" [items]="items" />
<cyr-split-button outlined label="Save" severity="danger" [items]="items" />
<cyr-split-button outlined label="Save" severity="contrast" [items]="items" />`,
      keyboard: [],
    },
    {
      id: 'sizes',
      titleKey: 'components.split-button.examples.sizes.title',
      descriptionKey: 'components.split-button.examples.sizes.description',
      usageHtml: `<cyr-split-button label="Save" size="small" [items]="items" />
<cyr-split-button label="Save" [items]="items" />
<cyr-split-button label="Save" size="large" [items]="items" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.split-button.examples.template.title',
      descriptionKey: 'components.split-button.examples.template.description',
      usageHtml: `<cyr-split-button severity="secondary" outlined [items]="items">
  <ng-template #content>
    <cyr-builtin-icon icon="compass" />
    <span class="font-semibold">Explore</span>
  </ng-template>
  <ng-template #dropdownicon>
    <cyr-builtin-icon icon="plus" />
  </ng-template>
</cyr-split-button>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.split-button.accessibility.screenReader',
    snippet: `<cyr-split-button label="Save" [items]="items" expandAriaLabel="More save options" />`,
    keyboardTitleKey: 'docs.buttonKeyboard',
    keyboard: [
      { key: 'enter', descriptionKey: 'components.split-button.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.split-button.accessibility.space' },
      { key: 'down arrow', descriptionKey: 'components.split-button.accessibility.openFirst' },
      { key: 'up arrow', descriptionKey: 'components.split-button.accessibility.openLast' },
    ],
    buttonKeyboardTitleKey: 'docs.popupKeyboard',
    buttonKeyboard: [
      { key: 'down arrow', descriptionKey: 'components.split-button.accessibility.down' },
      { key: 'up arrow', descriptionKey: 'components.split-button.accessibility.up' },
      { key: 'home', descriptionKey: 'components.split-button.accessibility.home' },
      { key: 'end', descriptionKey: 'components.split-button.accessibility.end' },
      { key: 'enter', descriptionKey: 'components.split-button.accessibility.select' },
      { key: 'escape', descriptionKey: 'components.split-button.accessibility.escape' },
    ],
  },
};
