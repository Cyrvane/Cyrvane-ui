import { Component, booleanAttribute, computed, input } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

export type CyrMarkerVariant = 'default' | 'border' | 'separator';

/**
 * Inline note inside a feed or conversation: a status ("Thinking…"), a system message
 * or a labelled separator such as a date.
 */
@Component({
  selector: 'cyr-marker',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div [class]="classes()" [attr.role]="live() ? 'status' : variant() === 'separator' ? 'separator' : null" [attr.aria-label]="variant() === 'separator' ? label() ?? null : null">
      @if (variant() === 'separator') {
        <span class="h-px flex-1 bg-border" aria-hidden="true"></span>
      }
      <span class="inline-flex min-w-0 items-center gap-ui-2">
        @if (icon(); as name) {
          <cyr-builtin-icon [icon]="name" sizeClass="size-3.5" [class.animate-spin]="name === 'spinner'" aria-hidden="true" />
        }
        <ng-content select="[cyrMarkerIcon]" />
        <span [class]="contentClasses()">
          @if (label(); as text) {
            {{ text }}
          }
          <ng-content />
        </span>
      </span>
      @if (variant() === 'separator') {
        <span class="h-px flex-1 bg-border" aria-hidden="true"></span>
      }
    </div>
  `,
  host: { class: 'block font-theme' },
})
export class CyrMarkerComponent {
  readonly variant = input<CyrMarkerVariant>('default');
  readonly label = input<string | undefined>(undefined);
  /** Built-in icon before the text; `spinner` turns. */
  readonly icon = input<string | undefined>(undefined);
  /** Announces changes of the text to screen readers (role status), for progress notes. */
  readonly live = input(false, { transform: booleanAttribute });
  /** Animated shine over the text, for work in progress. */
  readonly shimmer = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    cn(
      'flex items-center gap-ui-3 text-ui-xs text-muted-foreground',
      this.variant() === 'border' && 'border-b border-border pb-ui-2',
      this.variant() === 'separator' && 'w-full justify-center',
    ),
  );

  protected readonly contentClasses = computed(() => cn('min-w-0', this.shimmer() && 'cyr-marker-shimmer'));
}
