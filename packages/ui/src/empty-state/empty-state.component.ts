import { Component, booleanAttribute, computed, input, numberAttribute } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import type { BuiltinIconKind } from '../icon/icon.models';
import { cn } from '../utils/cn';

export type CyrEmptyStateSize = 'sm' | 'md';

/**
 * Message for a place with nothing to show yet: an empty list, a search without results.
 * Elements with `cyrEmptyStateIcon` replace the icon, and `cyrEmptyStateActions` go below.
 */
@Component({
  selector: 'cyr-empty-state',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div [class]="iconBoxClasses()" aria-hidden="true">
      <ng-content select="[cyrEmptyStateIcon]" />
      @if (icon(); as kind) {
        <cyr-builtin-icon [icon]="kind" [sizeClass]="size() === 'sm' ? 'size-5' : 'size-6'" />
      }
    </div>
    <div role="heading" [attr.aria-level]="headingLevel()" [class]="titleClasses()">{{ header() }}</div>
    @if (description()) {
      <p class="m-0 max-w-sm text-ui-sm text-muted-foreground">{{ description() }}</p>
    }
    <ng-content />
    <div class="mt-ui-2 flex flex-wrap justify-center gap-ui-2 empty:hidden"><ng-content select="[cyrEmptyStateActions]" /></div>
  `,
  host: { '[class]': 'hostClasses()' },
})
export class CyrEmptyStateComponent {
  readonly header = input.required<string>();
  readonly description = input<string | undefined>(undefined);
  /** Built-in icon. Leave it undefined to use your own with `cyrEmptyStateIcon`. */
  readonly icon = input<BuiltinIconKind | undefined>('folder');
  readonly headingLevel = input(3, { transform: numberAttribute });
  readonly size = input<CyrEmptyStateSize>('md');
  /** Adds a dashed border around the message. */
  readonly bordered = input(false, { transform: booleanAttribute });
  readonly class = input('');

  protected readonly hostClasses = computed(() =>
    cn(
      'flex flex-col items-center justify-center gap-ui-2 text-center font-theme text-ui cyr-chrome',
      this.size() === 'sm' ? 'p-ui-4' : 'p-ui-6',
      this.bordered() && 'rounded-lg border border-dashed border-border',
      this.class(),
    ),
  );
  protected readonly iconBoxClasses = computed(() =>
    cn(
      'mb-ui-1 flex items-center justify-center rounded-full bg-muted text-muted-foreground empty:hidden',
      this.size() === 'sm' ? 'size-10' : 'size-12',
    ),
  );
  protected readonly titleClasses = computed(() =>
    cn('font-semibold text-foreground', this.size() === 'sm' ? 'text-ui' : 'text-ui-lg'),
  );
}
