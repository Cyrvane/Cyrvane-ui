import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

/** Compact element for an entity, a filter or a choice, with an optional image, icon and remove button. */
@Component({
  selector: 'cyr-chip',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <span [class]="classes()">
      @if (image(); as src) {
        <img class="-ms-ui-2 size-6 rounded-full object-cover" [src]="src" [alt]="imageAlt()" />
      } @else if (icon(); as name) {
        <cyr-builtin-icon [icon]="name" sizeClass="size-4" aria-hidden="true" />
      }
      @if (label(); as text) {
        <span>{{ text }}</span>
      }
      <ng-content />
      @if (removable()) {
        <button
          type="button"
          class="-me-ui-1 inline-flex size-5 cursor-pointer items-center justify-center rounded-full opacity-70 outline-none transition-opacity hover:bg-foreground/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
          [attr.aria-label]="removeLabel()"
          [disabled]="disabled()"
          (click)="removed.emit()"
          (keydown.backspace)="removed.emit()"
          (keydown.delete)="removed.emit()"
        >
          @if (removeIconTemplate(); as rmTpl) {
            <ng-container *ngTemplateOutlet="rmTpl" />
          } @else {
            <cyr-builtin-icon [icon]="removeIcon()" fallback="times" sizeClass="size-3.5" />
          }
        </button>
      }
    </span>
  `,
  host: { class: 'inline-flex cyr-chrome' },
})
export class CyrChipComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly label = input<string | undefined>(undefined);
  readonly icon = input<string | undefined>(undefined);
  readonly image = input<string | undefined>(undefined);
  readonly imageAlt = input('');
  readonly removable = input(false, { transform: booleanAttribute });
  readonly removeIcon = input<string | undefined>(undefined);
  /** Accessible name of the remove button. "Remove" followed by the label by default. */
  readonly removeAriaLabel = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly removed = output<void>();

  readonly removeIconTemplate = contentChild<TemplateRef<void>>('removeicon');

  protected readonly removeLabel = computed(
    () => this.removeAriaLabel() ?? [this.texts().common.remove, this.label()].filter(Boolean).join(' '),
  );
  protected readonly classes = computed(() =>
    cn(
      'inline-flex h-8 items-center gap-ui-2 rounded-full bg-secondary px-ui-3 font-theme text-ui font-ui tracking-ui text-secondary-foreground',
      this.disabled() && 'opacity-50',
    ),
  );
}
