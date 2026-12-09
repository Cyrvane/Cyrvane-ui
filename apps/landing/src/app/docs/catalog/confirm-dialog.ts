import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'confirm-dialog',
  name: 'Confirm Dialog',
  category: 'overlay',
  descriptionKey: 'components.confirm-dialog.description',
  importStatement: `import { CyrConfirmDialogComponent, ConfirmationService } from '@cyrvane/ui';`,
  selector: 'cyr-confirm-dialog',
  usageHtml: `<cyr-confirm-dialog />`,
  api: [
    {
      name: 'header',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.header',
    },
    {
      name: 'icon',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.icon',
    },
    {
      name: 'message',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.message',
    },
    {
      name: 'acceptIcon',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.acceptIcon',
    },
    {
      name: 'acceptLabel',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.acceptLabel',
    },
    {
      name: 'closeAriaLabel',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.closeAriaLabel',
    },
    {
      name: 'acceptAriaLabel',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.acceptAriaLabel',
    },
    {
      name: 'acceptVisible',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.acceptVisible',
    },
    {
      name: 'rejectIcon',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.rejectIcon',
    },
    {
      name: 'rejectLabel',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.rejectLabel',
    },
    {
      name: 'rejectAriaLabel',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.rejectAriaLabel',
    },
    {
      name: 'rejectVisible',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.rejectVisible',
    },
    {
      name: 'acceptButtonClass',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.acceptButtonClass',
    },
    {
      name: 'rejectButtonClass',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.rejectButtonClass',
    },
    {
      name: 'closeOnEscape',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.closeOnEscape',
    },
    {
      name: 'dismissableMask',
      type: 'boolean | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.dismissableMask',
    },
    {
      name: 'blockScroll',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.blockScroll',
    },
    {
      name: 'closable',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.closable',
    },
    {
      name: 'key',
      type: 'string | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.key',
    },
    {
      name: 'autoZIndex',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.autoZIndex',
    },
    {
      name: 'baseZIndex',
      type: 'number',
      defaultValue: '0',
      descriptionKey: 'components.confirm-dialog.api.baseZIndex',
    },
    {
      name: 'motionOptions',
      type: 'MotionOptions | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.motionOptions',
    },
    {
      name: 'maskMotionOptions',
      type: 'MotionOptions | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.maskMotionOptions',
    },
    {
      name: 'focusTrap',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.focusTrap',
    },
    {
      name: 'defaultFocus',
      type: `'accept' | 'reject' | 'close' | 'none'`,
      defaultValue: `'accept'`,
      descriptionKey: 'components.confirm-dialog.api.defaultFocus',
    },
    {
      name: 'breakpoints',
      type: 'Record<string, string> | undefined',
      defaultValue: 'undefined',
      descriptionKey: 'components.confirm-dialog.api.breakpoints',
    },
    {
      name: 'modal',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.modal',
    },
    {
      name: 'visible',
      type: 'boolean',
      defaultValue: 'false',
      descriptionKey: 'components.confirm-dialog.api.visible',
    },
    {
      name: 'position',
      type: `'center' | 'top' | 'bottom' | 'left' | 'right' | 'topleft' | 'topright' | 'bottomleft' | 'bottomright'`,
      defaultValue: `'center'`,
      descriptionKey: 'components.confirm-dialog.api.position',
    },
    {
      name: 'draggable',
      type: 'boolean',
      defaultValue: 'true',
      descriptionKey: 'components.confirm-dialog.api.draggable',
    },
  ],
  emitters: [
    {
      name: 'onHide',
      parameters: 'event: ConfirmEventType | undefined',
      descriptionKey: 'components.confirm-dialog.emitters.onHide',
    },
  ],
  templates: [
    {
      name: 'header',
      type: 'TemplateRef<void> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.header',
    },
    {
      name: 'footer',
      type: 'TemplateRef<void> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.footer',
    },
    {
      name: 'rejecticon',
      type: 'TemplateRef<void> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.rejecticon',
    },
    {
      name: 'accepticon',
      type: 'TemplateRef<void> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.accepticon',
    },
    {
      name: 'message',
      type: 'TemplateRef<ConfirmDialogMessageTemplateContext> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.message',
    },
    {
      name: 'icon',
      type: 'TemplateRef<void> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.icon',
    },
    {
      name: 'headless',
      type: 'TemplateRef<ConfirmDialogHeadlessTemplateContext> | undefined',
      descriptionKey: 'components.confirm-dialog.templates.headless',
    },
  ],
  interfaces: [
    {
      name: 'ConfirmDialogHeadlessTemplateContext',
      descriptionKey: 'components.confirm-dialog.interfaces.headlessContext.description',
      props: [
        {
          name: '$implicit',
          type: 'Confirmation | null | undefined',
          descriptionKey: 'components.confirm-dialog.interfaces.headlessContext.implicit',
        },
        {
          name: 'onAccept',
          type: '() => void',
          descriptionKey: 'components.confirm-dialog.interfaces.headlessContext.onAccept',
        },
        {
          name: 'onReject',
          type: '() => void',
          descriptionKey: 'components.confirm-dialog.interfaces.headlessContext.onReject',
        },
      ],
    },
    {
      name: 'ConfirmDialogMessageTemplateContext',
      descriptionKey: 'components.confirm-dialog.interfaces.messageContext.description',
      props: [
        {
          name: '$implicit',
          type: 'Confirmation | null | undefined',
          descriptionKey: 'components.confirm-dialog.interfaces.messageContext.implicit',
        },
      ],
    },
    {
      name: 'Confirmation',
      descriptionKey: 'components.confirm-dialog.interfaces.confirmation.description',
      props: [
        {
          name: 'message',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.message',
        },
        {
          name: 'key',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.key',
        },
        {
          name: 'icon',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.icon',
        },
        {
          name: 'header',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.header',
        },
        {
          name: 'accept',
          type: '() => void',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.accept',
        },
        {
          name: 'reject',
          type: '(type?: ConfirmEventType) => void',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.reject',
        },
        {
          name: 'acceptLabel',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.acceptLabel',
        },
        {
          name: 'rejectLabel',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.rejectLabel',
        },
        {
          name: 'acceptIcon',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.acceptIcon',
        },
        {
          name: 'rejectIcon',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.rejectIcon',
        },
        {
          name: 'acceptAriaLabel',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.acceptAriaLabel',
        },
        {
          name: 'rejectAriaLabel',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.rejectAriaLabel',
        },
        {
          name: 'closeAriaLabel',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.closeAriaLabel',
        },
        {
          name: 'acceptVisible',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.acceptVisible',
        },
        {
          name: 'rejectVisible',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.rejectVisible',
        },
        {
          name: 'blockScroll',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.blockScroll',
        },
        {
          name: 'closeOnEscape',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.closeOnEscape',
        },
        {
          name: 'dismissableMask',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.dismissableMask',
        },
        {
          name: 'defaultFocus',
          type: `'accept' | 'reject' | 'close' | 'none'`,
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.defaultFocus',
        },
        {
          name: 'acceptButtonClass',
          type: 'string',
          descriptionKey:
            'components.confirm-dialog.interfaces.confirmation.acceptButtonClass',
        },
        {
          name: 'rejectButtonClass',
          type: 'string',
          descriptionKey:
            'components.confirm-dialog.interfaces.confirmation.rejectButtonClass',
        },
        {
          name: 'target',
          type: 'EventTarget',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.target',
        },
        {
          name: 'acceptEvent',
          type: 'EventEmitter<void>',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.acceptEvent',
        },
        {
          name: 'rejectEvent',
          type: 'EventEmitter<ConfirmEventType>',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.rejectEvent',
        },
        {
          name: 'acceptButtonProps',
          type: 'ConfirmButtonProps',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.acceptButtonProps',
        },
        {
          name: 'rejectButtonProps',
          type: 'ConfirmButtonProps',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.rejectButtonProps',
        },
        {
          name: 'closeButtonProps',
          type: 'ConfirmButtonProps',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.closeButtonProps',
        },
        {
          name: 'closable',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.closable',
        },
        {
          name: 'position',
          type: 'CyrDialogPosition',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.position',
        },
        {
          name: 'modal',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmation.modal',
        },
      ],
    },
    {
      name: 'ConfirmButtonProps',
      descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.description',
      props: [
        {
          name: 'label',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.label',
        },
        {
          name: 'icon',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.icon',
        },
        {
          name: 'severity',
          type: 'ConfirmButtonSeverity',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.severity',
        },
        {
          name: 'variant',
          type: 'CyrButtonVariant',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.variant',
        },
        {
          name: 'outlined',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.outlined',
        },
        {
          name: 'text',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.text',
        },
        {
          name: 'link',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.link',
        },
        {
          name: 'size',
          type: 'CyrButtonSize',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.size',
        },
        {
          name: 'disabled',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.disabled',
        },
        {
          name: 'buttonClass',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.buttonClass',
        },
        {
          name: 'ariaLabel',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.buttonProps.ariaLabel',
        },
      ],
    },
    {
      name: 'MotionOptions',
      descriptionKey: 'components.confirm-dialog.interfaces.motionOptions.description',
      props: [
        {
          name: 'disabled',
          type: 'boolean',
          descriptionKey: 'components.confirm-dialog.interfaces.motionOptions.disabled',
        },
        {
          name: 'duration',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.motionOptions.duration',
        },
        {
          name: 'easing',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.motionOptions.easing',
        },
        {
          name: 'enterClass',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.motionOptions.enterClass',
        },
        {
          name: 'leaveClass',
          type: 'string',
          descriptionKey: 'components.confirm-dialog.interfaces.motionOptions.leaveClass',
        },
      ],
    },
    {
      name: 'ConfirmEventType',
      descriptionKey: 'components.confirm-dialog.interfaces.confirmEventType.description',
      props: [
        {
          name: 'ACCEPT',
          type: '0',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmEventType.accept',
        },
        {
          name: 'REJECT',
          type: '1',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmEventType.reject',
        },
        {
          name: 'CANCEL',
          type: '2',
          descriptionKey: 'components.confirm-dialog.interfaces.confirmEventType.cancel',
        },
      ],
    },
  ],
  services: [
    {
      name: 'ConfirmationService',
      descriptionKey: 'components.confirm-dialog.service.description',
      methods: [
        {
          name: 'confirm',
          parameters: 'confirmation: Confirmation',
          descriptionKey: 'components.confirm-dialog.service.confirm',
        },
        {
          name: 'close',
          parameters: '—',
          descriptionKey: 'components.confirm-dialog.service.close',
        },
        {
          name: 'onAccept',
          parameters: '—',
          descriptionKey: 'components.confirm-dialog.service.onAccept',
        },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.confirm-dialog.examples.basic.title',
      descriptionKey: 'components.confirm-dialog.examples.basic.description',
      usageHtml: `<cyr-toast />
<cyr-confirm-dialog />
<cyr-button variant="outline" (pressed)="confirmSave($event)">Save</cyr-button>
<cyr-button variant="destructive" (pressed)="confirmDelete($event)">Delete</cyr-button>`,
      usageTs: `import { Component, inject } from '@angular/core';
import {
  ConfirmationService,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrToastComponent,
  CyrToastService,
} from '@cyrvane/ui';

@Component({
  selector: 'app-confirm-dialog-basic',
  imports: [CyrButtonComponent, CyrConfirmDialogComponent, CyrToastComponent],
  templateUrl: './confirm-dialog-basic.html',
})
export class ConfirmDialogBasicDemo {
  private readonly confirmationService = inject(ConfirmationService);
  private readonly toastService = inject(CyrToastService);

  confirmSave(event: MouseEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      target,
      header: 'Please confirm',
      message: 'Publish the new schedule for the whole team?',
      icon: 'warning',
      rejectButtonProps: {
        label: 'Cancel',
        severity: 'secondary',
        outlined: true,
      },
      acceptButtonProps: {
        label: 'Save',
      },
      accept: () => {
        this.toastService.show({ severity: 'info', title: 'Confirmed', description: 'The change was applied.' });
      },
      reject: () => {
        this.toastService.show({ severity: 'danger', title: 'Rejected', description: 'Nothing was changed.' });
      },
    });
  }

  confirmDelete(event: MouseEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      target,
      header: 'Delete draft',
      message: 'Delete the draft? It cannot be recovered.',
      icon: 'info',
      rejectButtonProps: {
        label: 'Cancel',
        severity: 'secondary',
        outlined: true,
      },
      acceptButtonProps: {
        label: 'Delete',
        severity: 'danger',
      },
      accept: () => {
        this.toastService.show({ severity: 'info', title: 'Confirmed', description: 'Record deleted' });
      },
      reject: () => {
        this.toastService.show({ severity: 'danger', title: 'Rejected', description: 'Nothing was changed.' });
      },
    });
  }
}`,
      keyboard: [],
    },
    {
      id: 'position',
      titleKey: 'components.confirm-dialog.examples.position.title',
      descriptionKey: 'components.confirm-dialog.examples.position.description',
      usageHtml: `<cyr-confirm-dialog key="positionDialog" [position]="position()" />
<cyr-button variant="outline" (pressed)="confirmPosition('top')">Top</cyr-button>`,
      usageTs: `import { Component, inject, signal } from '@angular/core';
import {
  ConfirmationService,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  type CyrDialogPosition,
} from '@cyrvane/ui';

@Component({
  selector: 'app-confirm-dialog-position',
  imports: [CyrButtonComponent, CyrConfirmDialogComponent],
  templateUrl: './confirm-dialog-position.html',
})
export class ConfirmDialogPositionDemo {
  private readonly confirmationService = inject(ConfirmationService);
  readonly position = signal<CyrDialogPosition>('center');

  confirmPosition(position: CyrDialogPosition): void {
    this.position.set(position);
    this.confirmationService.confirm({
      key: 'positionDialog',
      position,
      header: 'Please confirm',
      message: 'Save the changes to this note?',
      icon: 'info',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
      acceptButtonProps: { label: 'Save' },
    });
  }
}`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.confirm-dialog.examples.template.title',
      descriptionKey: 'components.confirm-dialog.examples.template.description',
      usageHtml: `<cyr-confirm-dialog #cd key="templateDialog">
  <ng-template #header>
    <span class="font-semibold">Confirm action</span>
  </ng-template>
  <ng-template #message let-message>
    <p class="border-b border-border pb-ui-3">{{ message.message }}</p>
  </ng-template>
  <ng-template #footer>
    <cyr-button variant="outline" (pressed)="cd.onReject()">Cancel</cyr-button>
    <cyr-button (pressed)="cd.onAccept()">Save</cyr-button>
  </ng-template>
</cyr-confirm-dialog>
<cyr-button (pressed)="confirmTemplate()">Confirm</cyr-button>`,
      usageTs: `import { Component, inject } from '@angular/core';
import { ConfirmationService, CyrButtonComponent, CyrConfirmDialogComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-confirm-dialog-template',
  imports: [CyrButtonComponent, CyrConfirmDialogComponent],
  templateUrl: './confirm-dialog-template.html',
})
export class ConfirmDialogTemplateDemo {
  private readonly confirmationService = inject(ConfirmationService);

  confirmTemplate(): void {
    this.confirmationService.confirm({
      key: 'templateDialog',
      message: 'Please confirm to proceed moving forward.',
    });
  }
}`,
      keyboard: [],
    },
    {
      id: 'headless',
      titleKey: 'components.confirm-dialog.examples.headless.title',
      descriptionKey: 'components.confirm-dialog.examples.headless.description',
      usageHtml: `<cyr-confirm-dialog key="headlessDialog">
  <ng-template #headless let-message let-onAccept="onAccept" let-onReject="onReject">
    <div class="flex w-80 flex-col items-center rounded-xl border border-border bg-card p-ui-6 text-center shadow-xl">
      <div class="-mt-12 flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
        ?
      </div>
      <span class="mt-ui-4 text-xl font-bold">{{ message.header }}</span>
      <p class="mt-ui-2 text-ui text-muted-foreground">{{ message.message }}</p>
      <div class="mt-ui-6 flex w-full gap-ui-2">
        <cyr-button buttonClass="w-full" (pressed)="onAccept()">Save</cyr-button>
        <cyr-button variant="outline" buttonClass="w-full" (pressed)="onReject()">Cancel</cyr-button>
      </div>
    </div>
  </ng-template>
</cyr-confirm-dialog>
<cyr-button (pressed)="confirmHeadless()">Save</cyr-button>`,
      usageTs: `import { Component, inject } from '@angular/core';
import { ConfirmationService, CyrButtonComponent, CyrConfirmDialogComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-confirm-dialog-headless',
  imports: [CyrButtonComponent, CyrConfirmDialogComponent],
  templateUrl: './confirm-dialog-headless.html',
})
export class ConfirmDialogHeadlessDemo {
  private readonly confirmationService = inject(ConfirmationService);

  confirmHeadless(): void {
    this.confirmationService.confirm({
      key: 'headlessDialog',
      header: 'Are you sure?',
      message: 'Please confirm to proceed.',
    });
  }
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.confirm-dialog.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.confirm-dialog.accessibility.tab' },
      { key: 'shift + tab', descriptionKey: 'components.confirm-dialog.accessibility.shiftTab' },
      { key: 'escape', descriptionKey: 'components.confirm-dialog.accessibility.escape' },
    ],
    buttonKeyboard: [
      { key: 'enter', descriptionKey: 'components.confirm-dialog.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.confirm-dialog.accessibility.space' },
    ],
  },
};
