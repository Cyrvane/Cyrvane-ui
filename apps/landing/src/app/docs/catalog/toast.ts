import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'toast',
  name: 'Toast',
  category: 'feedback',
  descriptionKey: 'components.toast.description',
  importStatement: `import { CyrToastComponent, CyrToastService } from '@cyrvane/ui';`,
  selector: 'cyr-toast',
  usageHtml: `<!-- app.html: once, at the root -->
<cyr-toast />

<!-- anywhere -->
<cyr-button (pressed)="showToast()">Show toast</cyr-button>`,
  api: [
    { name: 'position', type: `'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'`, defaultValue: `'bottom-right'`, descriptionKey: 'components.toast.api.position' },
    { name: 'key', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.toast.api.key' },
    { name: 'life', type: `number`, defaultValue: `5000`, descriptionKey: 'components.toast.api.life' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.toast.api.ariaLabel' },
  ],
  methods: [
    { name: 'show', parameters: 'request: CyrToastRequest', descriptionKey: 'components.toast.methods.show' },
    { name: 'dismiss', parameters: 'id: string', descriptionKey: 'components.toast.methods.dismiss' },
    { name: 'clear', parameters: 'key?: string', descriptionKey: 'components.toast.methods.clear' },
  ],
  templates: [
    { name: 'message', type: 'TemplateRef<CyrToastMessageContext>', descriptionKey: 'components.toast.templates.message' },
  ],
  interfaces: [
    {
      name: 'CyrToastRequest',
      descriptionKey: 'components.toast.interfaces.request.description',
      props: [
        { name: 'title?', type: `string`, descriptionKey: 'components.toast.interfaces.request.title' },
        { name: 'description?', type: `string`, descriptionKey: 'components.toast.interfaces.request.description' },
        { name: 'severity?', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, descriptionKey: 'components.toast.interfaces.request.severity' },
        { name: 'life?', type: `number`, descriptionKey: 'components.toast.interfaces.request.life' },
        { name: 'sticky?', type: `boolean`, descriptionKey: 'components.toast.interfaces.request.sticky' },
        { name: 'closable?', type: `boolean`, descriptionKey: 'components.toast.interfaces.request.closable' },
        { name: 'icon?', type: `string`, descriptionKey: 'components.toast.interfaces.request.icon' },
        { name: 'key?', type: `string`, descriptionKey: 'components.toast.interfaces.request.key' },
        { name: 'data?', type: `unknown`, descriptionKey: 'components.toast.interfaces.request.data' },
      ],
    },
    {
      name: 'CyrToastMessageContext',
      descriptionKey: 'components.toast.interfaces.context.description',
      props: [
        { name: '$implicit', type: `CyrToastItem`, descriptionKey: 'components.toast.interfaces.context.implicit' },
        { name: 'close', type: `() => void`, descriptionKey: 'components.toast.interfaces.context.close' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.toast.examples.basic.title',
      descriptionKey: 'components.toast.examples.basic.description',
      usageHtml: `<cyr-button (pressed)="showToast()">Show toast</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.toast.examples.severity.title',
      descriptionKey: 'components.toast.examples.severity.description',
      usageHtml: `@for (severity of toastSeverities; track severity) {
  <cyr-button variant="outline" (pressed)="notify(severity)">{{ severity }}</cyr-button>
}`,
      keyboard: [],
    },
    {
      id: 'position',
      titleKey: 'components.toast.examples.position.title',
      descriptionKey: 'components.toast.examples.position.description',
      usageHtml: `<cyr-toast position="top-center" key="top" />
<cyr-button variant="outline" (pressed)="notifyTop()">Top center</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'sticky',
      titleKey: 'components.toast.examples.sticky.title',
      descriptionKey: 'components.toast.examples.sticky.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="notifySticky()">Sticky</cyr-button>
<cyr-button variant="ghost" (pressed)="clearToasts()">Clear all</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.toast.examples.template.title',
      descriptionKey: 'components.toast.examples.template.description',
      usageHtml: `<cyr-toast key="invite" position="top-right">
  <ng-template #message let-toast let-close="close">
    <img class="size-10 shrink-0 rounded-full" [src]="toast.data" alt="" />
    <div class="min-w-0 flex-1">
      <p class="font-semibold">{{ toast.title }}</p>
      <p class="opacity-80">{{ toast.description }}</p>
      <div class="mt-3 flex gap-2">
        <cyr-button size="sm" (pressed)="close()">Accept</cyr-button>
        <cyr-button size="sm" variant="outline" (pressed)="close()">Later</cyr-button>
      </div>
    </div>
  </ng-template>
</cyr-toast>
<cyr-button variant="outline" (pressed)="notifyInvite()">Invitation</cyr-button>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.toast.accessibility.screenReader',
    snippet: `<cyr-toast ariaLabel="Notifications" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.toast.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.toast.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.toast.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
