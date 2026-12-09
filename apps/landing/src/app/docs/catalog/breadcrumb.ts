import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'breadcrumb',
  name: 'Breadcrumb',
  category: 'navigation',
  descriptionKey: 'components.breadcrumb.description',
  importStatement: `import { CyrBreadcrumbComponent } from '@cyrvane/ui';`,
  selector: 'cyr-breadcrumb',
  usageHtml: `<cyr-breadcrumb [home]="home" [items]="breadcrumbs" />`,
  api: [
    { name: 'items', type: `readonly CyrBreadcrumbItem[]`, defaultValue: `[]`, descriptionKey: 'components.breadcrumb.api.items' },
    { name: 'home', type: `CyrBreadcrumbItem | undefined`, defaultValue: `undefined`, descriptionKey: 'components.breadcrumb.api.home' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.breadcrumb.api.ariaLabel' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'event: CyrBreadcrumbClickEvent', descriptionKey: 'components.breadcrumb.emitters.itemClick' },
  ],
  templates: [
    { name: 'item', type: 'TemplateRef<CyrBreadcrumbItemContext>', descriptionKey: 'components.breadcrumb.templates.item' },
    { name: 'separator', type: 'TemplateRef<void>', descriptionKey: 'components.breadcrumb.templates.separator' },
  ],
  interfaces: [
    {
      name: 'CyrBreadcrumbItem',
      descriptionKey: 'components.breadcrumb.interfaces.item.description',
      props: [
        { name: 'label?', type: `string`, descriptionKey: 'components.breadcrumb.interfaces.item.label' },
        { name: 'href?', type: `string`, descriptionKey: 'components.breadcrumb.interfaces.item.href' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.breadcrumb.interfaces.item.icon' },
        { name: 'target?', type: `string`, descriptionKey: 'components.breadcrumb.interfaces.item.target' },
        { name: 'ariaLabel?', type: `string`, descriptionKey: 'components.breadcrumb.interfaces.item.ariaLabel' },
        { name: 'disabled?', type: `boolean`, descriptionKey: 'components.breadcrumb.interfaces.item.disabled' },
      ],
    },
    {
      name: 'CyrBreadcrumbItemContext',
      descriptionKey: 'components.breadcrumb.interfaces.context.description',
      props: [
        { name: '$implicit', type: `CyrBreadcrumbItem`, descriptionKey: 'components.breadcrumb.interfaces.context.implicit' },
        { name: 'current', type: `boolean`, descriptionKey: 'components.breadcrumb.interfaces.context.current' },
      ],
    },
    {
      name: 'CyrBreadcrumbClickEvent',
      descriptionKey: 'components.breadcrumb.interfaces.click.description',
      props: [
        { name: 'event', type: `MouseEvent`, descriptionKey: 'components.breadcrumb.interfaces.click.event' },
        { name: 'item', type: `CyrBreadcrumbItem`, descriptionKey: 'components.breadcrumb.interfaces.click.item' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.breadcrumb.examples.basic.title',
      descriptionKey: 'components.breadcrumb.examples.basic.description',
      usageHtml: `<cyr-breadcrumb [home]="home" [items]="breadcrumbs" />`,
      keyboard: [],
    },
    {
      id: 'icons',
      titleKey: 'components.breadcrumb.examples.icons.title',
      descriptionKey: 'components.breadcrumb.examples.icons.description',
      usageHtml: `<cyr-breadcrumb [items]="breadcrumbIcons" />`,
      keyboard: [],
    },
    {
      id: 'separator',
      titleKey: 'components.breadcrumb.examples.separator.title',
      descriptionKey: 'components.breadcrumb.examples.separator.description',
      usageHtml: `<cyr-breadcrumb [home]="home" [items]="breadcrumbs">
  <ng-template #separator>/</ng-template>
</cyr-breadcrumb>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.breadcrumb.examples.template.title',
      descriptionKey: 'components.breadcrumb.examples.template.description',
      usageHtml: `<cyr-breadcrumb [home]="home" [items]="breadcrumbs">
  <ng-template #item let-item let-current="current">
    @if (current) {
      <cyr-tag [label]="item.label" aria-current="page" />
    } @else {
      <a class="underline-offset-4 hover:underline" [href]="item.href" [attr.aria-label]="item.ariaLabel">{{ item.label ?? 'Home' }}</a>
    }
  </ng-template>
</cyr-breadcrumb>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.breadcrumb.accessibility.screenReader',
    snippet: `<cyr-breadcrumb [home]="{ icon: 'home', href: '/', ariaLabel: 'Home' }" [items]="breadcrumbs" ariaLabel="You are here" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.breadcrumb.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.breadcrumb.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
