import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'notification-center',
  name: 'Notification Center',
  category: 'overlay',
  descriptionKey: 'components.notification-center.description',
  importStatement: `import { CyrNotificationCenterComponent, type CyrNotification } from '@cyrvane/ui';`,
  selector: 'cyr-notification-center',
  usageHtml: `<cyr-notification-center [(notifications)]="notifications" />`,
  api: [
    { name: 'notifications', type: `readonly CyrNotification[]`, defaultValue: `[]`, descriptionKey: 'components.notification-center.api.notifications' },
    { name: 'header', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.notification-center.api.header' },
    { name: 'unreadCount', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.notification-center.api.unreadCount' },
    { name: 'closeOnItemClick', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.notification-center.api.closeOnItemClick' },
  ],
  templates: [
    { name: 'item', type: `TemplateRef<CyrNotificationContext>`, descriptionKey: 'components.notification-center.templates.item' },
  ],
  emitters: [
    { name: 'itemClick', parameters: 'CyrNotification', descriptionKey: 'components.notification-center.emitters.itemClick' },
    { name: 'removed', parameters: 'CyrNotification', descriptionKey: 'components.notification-center.emitters.removed' },
    { name: 'markedRead', parameters: 'CyrNotification', descriptionKey: 'components.notification-center.emitters.markedRead' },
    { name: 'markedAllRead', parameters: 'void', descriptionKey: 'components.notification-center.emitters.markedAllRead' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.notification-center.examples.basic.title',
      descriptionKey: 'components.notification-center.examples.basic.description',
      usageHtml: `<div class="flex items-center gap-3">
  <cyr-notification-center [(notifications)]="notifications" (itemClick)="opened.set($event.title)" />
  <span class="text-sm text-muted-foreground" role="status">{{ opened() ? 'Opened: ' + opened() : '' }}</span>
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrNotificationCenterComponent, type CyrNotification } from '@cyrvane/ui';

@Component({
  selector: 'app-notification-center-basic-example',
  imports: [CyrNotificationCenterComponent],
  templateUrl: './notification-center-basic-example.html',
})
export class NotificationCenterBasicExample {
  readonly notifications = signal<CyrNotification[]>([
    { id: '1', title: 'Ana commented on Roadmap', body: 'Can we move the beta to May?', date: Date.now() - 5 * 60_000, icon: 'pencil', severity: 'info' },
    { id: '2', title: 'Deploy finished', body: 'Version 2.8.0 is live.', date: Date.now() - 2 * 3_600_000, icon: 'check', severity: 'success' },
    { id: '3', title: 'Storage almost full', body: '92% of 50 GB used.', date: Date.now() - 26 * 3_600_000, icon: 'warning', severity: 'warn', read: true },
  ]);
  readonly opened = signal('');
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.notification-center.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
