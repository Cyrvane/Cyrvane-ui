import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'button',
  name: 'Button',
  category: 'button',
  descriptionKey: 'components.button.description',
  importStatement: `import { CyrButtonComponent } from '@cyrvane/ui';`,
  selector: 'cyr-button',
  usageHtml: `<cyr-button>Submit</cyr-button>`,
  api: [
    {
      name: 'type',
      type: `'button' | 'submit' | 'reset' | string`,
      defaultValue: `'button'`,
      descriptionKey: 'components.button.api.type',
    },
    {
      name: 'label',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.label',
    },
    {
      name: 'icon',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.icon',
    },
    {
      name: 'iconPos',
      type: `'left' | 'right' | 'top' | 'bottom'`,
      defaultValue: `'left'`,
      descriptionKey: 'components.button.api.iconPos',
    },
    {
      name: 'iconOnly',
      type: 'boolean | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.iconOnly',
    },
    {
      name: 'badge',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.badge',
    },
    {
      name: 'badgeSeverity',
      type: `'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast' | null`,
      defaultValue: `'secondary'`,
      descriptionKey: 'components.button.api.badgeSeverity',
    },
    {
      name: 'disabled',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.disabled',
    },
    {
      name: 'loading',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.loading',
    },
    {
      name: 'loadingIcon',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.loadingIcon',
    },
    {
      name: 'raised',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.raised',
    },
    {
      name: 'rounded',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.rounded',
    },
    {
      name: 'text',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.text',
    },
    {
      name: 'plain',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.plain',
    },
    {
      name: 'severity',
      type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'destructive' | 'help' | 'contrast' | null`,
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.severity',
    },
    {
      name: 'outlined',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.outlined',
    },
    {
      name: 'link',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.link',
    },
    {
      name: 'variant',
      type: `'primary' | 'secondary' | 'outline' | 'outlined' | 'ghost' | 'text' | 'destructive' | 'link' | undefined`,
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.variant',
    },
    {
      name: 'size',
      type: `'small' | 'large' | 'sm' | 'md' | 'lg' | 'icon' | undefined`,
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.size',
    },
    {
      name: 'tabindex',
      type: 'number | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.tabindex',
    },
    {
      name: 'ariaLabel',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.ariaLabel',
    },
    {
      name: 'ariaHaspopup',
      type: "'menu' | 'dialog' | 'listbox' | 'tree' | 'grid' | boolean | undefined",
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.ariaHaspopup',
    },
    {
      name: 'ariaExpanded',
      type: 'boolean | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.ariaExpanded',
    },
    {
      name: 'ariaPressed',
      type: "boolean | 'mixed' | undefined",
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.ariaPressed',
    },
    {
      name: 'ariaControls',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.ariaControls',
    },
    {
      name: 'autofocus',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.autofocus',
    },
    {
      name: 'fluid',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.button.api.fluid',
    },
    {
      name: 'buttonProps',
      type: 'ButtonProps | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.button.api.buttonProps',
    },
    {
      name: 'buttonClass',
      type: 'string',
      defaultValue: `''`,
      descriptionKey: 'components.button.api.buttonClass',
    },
  ],
  emitters: [
    {
      name: 'onClick',
      parameters: 'event: MouseEvent',
      descriptionKey: 'components.button.emitters.onClick',
    },
    {
      name: 'onFocus',
      parameters: 'event: FocusEvent',
      descriptionKey: 'components.button.emitters.onFocus',
    },
    {
      name: 'onBlur',
      parameters: 'event: FocusEvent',
      descriptionKey: 'components.button.emitters.onBlur',
    },
    {
      name: 'pressed',
      parameters: 'event: MouseEvent',
      descriptionKey: 'components.button.emitters.pressed',
    },
  ],
  templates: [
    {
      name: 'content',
      type: 'TemplateRef<void>',
      descriptionKey: 'components.button.templates.content',
    },
    {
      name: 'icon',
      type: 'TemplateRef<ButtonIconTemplateContext>',
      descriptionKey: 'components.button.templates.icon',
    },
    {
      name: 'loadingicon',
      type: 'TemplateRef<ButtonLoadingIconTemplateContext>',
      descriptionKey: 'components.button.templates.loadingicon',
    },
  ],
  interfaces: [
    {
      name: 'ButtonProps',
      descriptionKey: 'components.button.interfaces.buttonProps.description',
      props: [
        {
          name: 'type',
          type: `'button' | 'submit' | 'reset'`,
          descriptionKey: 'components.button.api.type',
        },
        { name: 'label', type: 'string', descriptionKey: 'components.button.api.label' },
        { name: 'icon', type: 'string', descriptionKey: 'components.button.api.icon' },
        {
          name: 'iconPos',
          type: `'left' | 'right' | 'top' | 'bottom'`,
          descriptionKey: 'components.button.api.iconPos',
        },
        { name: 'iconOnly', type: 'boolean', descriptionKey: 'components.button.api.iconOnly' },
        { name: 'badge', type: 'string', descriptionKey: 'components.button.api.badge' },
        {
          name: 'badgeSeverity',
          type: 'ButtonBadgeSeverity | null',
          descriptionKey: 'components.button.api.badgeSeverity',
        },
        {
          name: 'severity',
          type: 'ButtonSeverity | null',
          descriptionKey: 'components.button.api.severity',
        },
        {
          name: 'variant',
          type: 'ButtonVariant',
          descriptionKey: 'components.button.api.variant',
        },
        { name: 'size', type: 'ButtonSize', descriptionKey: 'components.button.api.size' },
        { name: 'disabled', type: 'boolean', descriptionKey: 'components.button.api.disabled' },
        { name: 'raised', type: 'boolean', descriptionKey: 'components.button.api.raised' },
        { name: 'rounded', type: 'boolean', descriptionKey: 'components.button.api.rounded' },
        { name: 'text', type: 'boolean', descriptionKey: 'components.button.api.text' },
        { name: 'plain', type: 'boolean', descriptionKey: 'components.button.api.plain' },
        { name: 'outlined', type: 'boolean', descriptionKey: 'components.button.api.outlined' },
        { name: 'link', type: 'boolean', descriptionKey: 'components.button.api.link' },
        { name: 'loading', type: 'boolean', descriptionKey: 'components.button.api.loading' },
        {
          name: 'loadingIcon',
          type: 'string',
          descriptionKey: 'components.button.api.loadingIcon',
        },
        { name: 'tabindex', type: 'number', descriptionKey: 'components.button.api.tabindex' },
        { name: 'ariaLabel', type: 'string', descriptionKey: 'components.button.api.ariaLabel' },
        { name: 'autofocus', type: 'boolean', descriptionKey: 'components.button.api.autofocus' },
        { name: 'fluid', type: 'boolean', descriptionKey: 'components.button.api.fluid' },
        {
          name: 'buttonClass',
          type: 'string',
          descriptionKey: 'components.button.api.buttonClassProps',
        },
      ],
    },
    {
      name: 'ButtonIconTemplateContext',
      descriptionKey: 'components.button.interfaces.iconContext.description',
      props: [
        {
          name: 'class',
          type: 'string',
          descriptionKey: 'components.button.interfaces.iconContext.class',
        },
      ],
    },
    {
      name: 'ButtonLoadingIconTemplateContext',
      descriptionKey: 'components.button.interfaces.loadingIconContext.description',
      props: [
        {
          name: 'class',
          type: 'string',
          descriptionKey: 'components.button.interfaces.loadingIconContext.class',
        },
      ],
    },
  ],
  methods: [
    { name: 'focus', parameters: '—', descriptionKey: 'components.button.methods.focus' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.button.examples.basic.title',
      descriptionKey: 'components.button.examples.basic.description',
      usageHtml: `<cyr-button>Submit</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'icons',
      titleKey: 'components.button.examples.icons.title',
      descriptionKey: 'components.button.examples.icons.description',
      usageHtml: `<cyr-button icon="search" [iconOnly]="true" ariaLabel="Search" />
                    <cyr-button icon="user" label="Profile" />
                    <cyr-button icon="check" iconPos="right" label="Save" />
                    <cyr-button icon="search" iconPos="top" label="Search" />
                    <cyr-button icon="refresh" iconPos="bottom" label="Update" />`,
      keyboard: [],
    },
    {
      id: 'loading',
      titleKey: 'components.button.examples.loading.title',
      descriptionKey: 'components.button.examples.loading.description',
      usageHtml: `<cyr-button icon="check" label="Submit" [loading]="buttonLoading()" (pressed)="loadButton()" />
<cyr-button loading icon="refresh" [iconOnly]="true" ariaLabel="Loading" />`,
      usageTs: `readonly buttonLoading = signal(false);

loadButton(): void {
  this.buttonLoading.set(true);
  setTimeout(() => {
    this.buttonLoading.set(false);
  }, 2000);
}`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.button.examples.severity.title',
      descriptionKey: 'components.button.examples.severity.description',
      usageHtml: `<cyr-button severity="primary">Primary</cyr-button>
<cyr-button severity="secondary">Secondary</cyr-button>
<cyr-button severity="success">Success</cyr-button>
<cyr-button severity="info">Info</cyr-button>
<cyr-button severity="warn">Warn</cyr-button>
<cyr-button severity="help">Help</cyr-button>
<cyr-button severity="danger">Danger</cyr-button>
<cyr-button severity="contrast">Contrast</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'rounded',
      titleKey: 'components.button.examples.rounded.title',
      descriptionKey: 'components.button.examples.rounded.description',
      usageHtml: `<cyr-button rounded severity="primary">Primary</cyr-button>
<cyr-button rounded severity="secondary">Secondary</cyr-button>
<cyr-button rounded severity="success">Success</cyr-button>
<cyr-button rounded severity="info">Info</cyr-button>
<cyr-button rounded severity="warn">Warn</cyr-button>
<cyr-button rounded severity="help">Help</cyr-button>
<cyr-button rounded severity="danger">Danger</cyr-button>
<cyr-button rounded severity="contrast">Contrast</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'text',
      titleKey: 'components.button.examples.text.title',
      descriptionKey: 'components.button.examples.text.description',
      usageHtml: `<cyr-button text severity="primary">Primary</cyr-button>
<cyr-button text severity="secondary">Secondary</cyr-button>
<cyr-button text severity="success">Success</cyr-button>
<cyr-button text severity="info">Info</cyr-button>
<cyr-button text severity="warn">Warn</cyr-button>
<cyr-button text severity="help">Help</cyr-button>
<cyr-button text severity="danger">Danger</cyr-button>
<cyr-button text severity="contrast">Contrast</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'outlined',
      titleKey: 'components.button.examples.outlined.title',
      descriptionKey: 'components.button.examples.outlined.description',
      usageHtml: `<cyr-button outlined severity="primary">Primary</cyr-button>
<cyr-button outlined severity="secondary">Secondary</cyr-button>
<cyr-button outlined severity="success">Success</cyr-button>
<cyr-button outlined severity="info">Info</cyr-button>
<cyr-button outlined severity="warn">Warn</cyr-button>
<cyr-button outlined severity="help">Help</cyr-button>
<cyr-button outlined severity="danger">Danger</cyr-button>
<cyr-button outlined severity="contrast">Contrast</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'icon-only',
      titleKey: 'components.button.examples.iconOnly.title',
      descriptionKey: 'components.button.examples.iconOnly.description',
      usageHtml: `<cyr-button icon="check" [iconOnly]="true" severity="primary" ariaLabel="Check" />
<cyr-button icon="star" [iconOnly]="true" severity="secondary" ariaLabel="Star" />
<cyr-button icon="search" [iconOnly]="true" severity="success" ariaLabel="Search" />
<cyr-button icon="info" [iconOnly]="true" severity="info" ariaLabel="Info" />
<cyr-button icon="warning" [iconOnly]="true" severity="warn" ariaLabel="Warn" />
<cyr-button icon="question" [iconOnly]="true" severity="help" ariaLabel="Help" />
<cyr-button icon="times" [iconOnly]="true" severity="danger" ariaLabel="Close" />
<cyr-button icon="eye" [iconOnly]="true" severity="contrast" ariaLabel="View" />

<cyr-button icon="check" [iconOnly]="true" outlined severity="primary" ariaLabel="Check" />
<cyr-button icon="star" [iconOnly]="true" outlined severity="secondary" ariaLabel="Star" />
<cyr-button icon="search" [iconOnly]="true" outlined severity="success" ariaLabel="Search" />
<cyr-button icon="info" [iconOnly]="true" outlined severity="info" ariaLabel="Info" />
<cyr-button icon="warning" [iconOnly]="true" outlined severity="warn" ariaLabel="Warn" />
<cyr-button icon="question" [iconOnly]="true" outlined severity="help" ariaLabel="Help" />
<cyr-button icon="times" [iconOnly]="true" outlined severity="danger" ariaLabel="Close" />
<cyr-button icon="eye" [iconOnly]="true" outlined severity="contrast" ariaLabel="View" />`,
      keyboard: [],
    },
    {
      id: 'badge',
      titleKey: 'components.button.examples.badge.title',
      descriptionKey: 'components.button.examples.badge.description',
      usageHtml: `<cyr-button label="Emails" badge="2" />
<cyr-button label="Messages" icon="star" badge="8" badgeSeverity="contrast" severity="secondary" />
<cyr-button label="Messages" icon="search" badge="2" badgeSeverity="danger" outlined />
<cyr-button label="Notifications" icon="info" badge="4" badgeSeverity="info" severity="info" />`,
      keyboard: [],
    },
    {
      id: 'sizes',
      titleKey: 'components.button.examples.sizes.title',
      descriptionKey: 'components.button.examples.sizes.description',
      usageHtml: `<cyr-button size="small" label="Small" />
<cyr-button label="Normal" />
<cyr-button size="large" label="Large" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.button.examples.disabled.title',
      descriptionKey: 'components.button.examples.disabled.description',
      usageHtml: `<cyr-button disabled label="Submit" />
<cyr-button disabled outlined label="Submit" />
<cyr-button disabled text label="Submit" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.button.accessibility.screenReader',
    keyboard: [],
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.button.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.button.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.button.accessibility.space' },
    ],
  },
};
