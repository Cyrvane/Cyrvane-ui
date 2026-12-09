import { Component, computed, input } from '@angular/core';
import { cn } from '../utils/cn';

export type CyrKbdSize = 'sm' | 'md';

/**
 * Keyboard key or shortcut. With `keys`, each key gets its own `<kbd>` inside one `<kbd>`,
 * which is how HTML marks up a combination.
 */
@Component({
  selector: 'cyr-kbd',
  template: `
    @if (keys(); as list) {
      <kbd [class]="groupClasses()">
        @for (key of list; track $index; let last = $last) {
          <kbd [class]="keyClasses()">{{ key }}</kbd>
          @if (!last) {
            <span class="text-muted-foreground" aria-hidden="true">{{ separator() }}</span>
          }
        }
      </kbd>
    } @else {
      <kbd [class]="keyClasses()"><ng-content /></kbd>
    }
  `,
  host: { class: 'inline-flex align-middle' },
})
export class CyrKbdComponent {
  /** Keys of a combination, e.g. `['Ctrl', 'K']`. Without it, the content is a single key. */
  readonly keys = input<readonly string[] | undefined>(undefined);
  readonly separator = input('+');
  readonly size = input<CyrKbdSize>('md');

  protected readonly groupClasses = computed(() => cn('inline-flex items-center gap-1 font-theme', this.size() === 'sm' ? 'text-[0.7rem]' : 'text-ui-xs'));

  protected readonly keyClasses = computed(() =>
    cn(
      'inline-flex select-none items-center justify-center rounded-md border border-border border-b-2 bg-muted font-mono font-medium text-foreground',
      this.size() === 'sm' ? 'h-5 min-w-5 px-1 text-[0.7rem]' : 'h-6 min-w-6 px-1.5 text-ui-xs',
    ),
  );
}
