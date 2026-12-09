import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { CyrButtonComponent } from '../button/button.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

let confirmationSequence = 0;

export type CyrConfirmationState = 'requested' | 'approved' | 'denied';

/**
 * Asks the user to approve an action of an agent before it runs, such as a command or a
 * payment. Once answered it becomes a short line with the decision.
 */
@Component({
  selector: 'cyr-confirmation',
  imports: [CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    @if (state() === 'requested') {
      <div
        role="group"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="description() ? descriptionId : null"
        class="flex flex-wrap items-center gap-ui-3 rounded-lg border border-border bg-background p-ui-3"
      >
        <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <cyr-builtin-icon [icon]="icon()" sizeClass="size-4" />
        </span>
        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span [id]="titleId" class="break-words font-medium text-foreground">{{ title() }}</span>
          @if (description()) {
            <span [id]="descriptionId" class="break-words text-ui-xs text-muted-foreground">{{ description() }}</span>
          }
        </div>
        <div class="ms-auto flex shrink-0 items-center gap-ui-2">
          <cyr-button
            size="small"
            outlined
            severity="secondary"
            [label]="denyLabel() ?? texts().ai.deny"
            [disabled]="disabled()"
            (onClick)="deny.emit()"
          />
          <cyr-button
            size="small"
            [label]="approveLabel() ?? texts().ai.approve"
            [disabled]="disabled()"
            (onClick)="approve.emit()"
          />
        </div>
      </div>
    } @else {
      <div class="flex min-h-7 items-center gap-ui-2 text-ui text-muted-foreground" role="status">
        <cyr-builtin-icon [icon]="state() === 'approved' ? 'circle-check' : 'danger'" sizeClass="size-4" [class]="answerIconClass()" />
        <span class="min-w-0 truncate">{{ title() }}</span>
        <span class="shrink-0 text-ui-xs">· {{ state() === 'approved' ? texts().ai.approved : texts().ai.denied }}</span>
      </div>
    }
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrConfirmationComponent {
  /** What will happen, such as "Run npm install?". */
  readonly title = input('');
  readonly description = input<string | undefined>(undefined);
  readonly state = input<CyrConfirmationState>('requested');
  readonly icon = input('terminal');
  readonly approveLabel = input<string | undefined>(undefined);
  readonly denyLabel = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly approve = output<void>();
  readonly deny = output<void>();

  protected readonly texts = inject(CyrI18n).texts;
  private readonly id = ++confirmationSequence;
  protected readonly titleId = `cyr-confirmation-${this.id}-title`;
  protected readonly descriptionId = `cyr-confirmation-${this.id}-description`;
  protected readonly answerIconClass = computed(() =>
    cn(this.state() === 'approved' ? 'text-muted-foreground' : 'text-destructive'),
  );
}
