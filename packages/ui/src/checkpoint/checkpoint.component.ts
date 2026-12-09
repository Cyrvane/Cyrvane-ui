import { Component, booleanAttribute, inject, input, output } from '@angular/core';
import { CyrButtonComponent } from '../button/button.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrI18n } from '../utils/i18n';

/**
 * Restore point between the turns of a conversation: a line with a label and a button that
 * goes back to that moment. The app decides what restoring means, usually dropping the later
 * messages and changes.
 */
@Component({
  selector: 'cyr-checkpoint',
  imports: [CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    <span class="h-px flex-1 bg-border" aria-hidden="true"></span>
    <span class="inline-flex min-w-0 items-center gap-ui-2 text-ui-xs text-muted-foreground">
      <cyr-builtin-icon [icon]="icon()" sizeClass="size-3.5" />
      <span class="truncate">{{ label() ?? texts().ai.checkpoint }}</span>
      @if (detail()) {
        <span class="shrink-0">· {{ detail() }}</span>
      }
    </span>
    <cyr-button
      size="small"
      outlined
      severity="secondary"
      icon="history"
      [label]="restoreLabel() ?? texts().ai.restore"
      [disabled]="disabled()"
      (onClick)="restore.emit()"
    />
    <span class="h-px flex-1 bg-border" aria-hidden="true"></span>
  `,
  host: {
    class: 'cyr-chrome flex w-full items-center gap-ui-3 font-theme',
    role: 'group',
    '[attr.aria-label]': 'label() ?? texts().ai.checkpoint',
  },
})
export class CyrCheckpointComponent {
  readonly label = input<string | undefined>(undefined);
  /** Secondary text, such as the time. */
  readonly detail = input<string | undefined>(undefined);
  readonly icon = input('bookmark');
  readonly restoreLabel = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly restore = output<void>();

  protected readonly texts = inject(CyrI18n).texts;
}
