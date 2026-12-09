import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrI18n } from '../utils/i18n';

/**
 * Row of ready-made prompts, usually above the message box. A click sends the text of the
 * suggestion. When the row is wider than its space it scrolls sideways and fades on the side
 * that has more.
 */
@Component({
  selector: 'cyr-suggestions',
  template: `
    <div
      #row
      role="group"
      [attr.aria-label]="ariaLabel() ?? texts().ai.suggestions"
      class="flex gap-ui-2 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      [style.mask-image]="mask()"
      (scroll)="measure()"
    >
      @for (suggestion of suggestions(); track suggestion) {
        <button
          type="button"
          class="inline-flex h-8 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border border-border bg-background px-ui-3 text-ui text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          [disabled]="disabled()"
          (click)="select.emit(suggestion)"
          (focus)="reveal($event)"
        >
          {{ suggestion }}
        </button>
      }
    </div>
  `,
  host: { class: 'cyr-chrome block min-w-0 font-theme' },
})
export class CyrSuggestionsComponent {
  readonly suggestions = input<readonly string[]>([]);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Emits the text of the chosen suggestion. */
  readonly select = output<string>();

  protected readonly texts = inject(CyrI18n).texts;
  private readonly row = viewChild.required<ElementRef<HTMLElement>>('row');
  private readonly start = signal(false);
  private readonly end = signal(false);

  protected readonly mask = computed(() => {
    if (!this.start() && !this.end()) {
      return null;
    }
    const from = this.start() ? 'transparent, #000 2rem' : '#000';
    const to = this.end() ? '#000 calc(100% - 2rem), transparent' : '#000';
    return `linear-gradient(to right, ${from}, ${to})`;
  });

  constructor() {
    afterNextRender(() => {
      const row = this.row().nativeElement;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(row);
      this.destroyRef.onDestroy(() => observer.disconnect());
      this.measure();
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  protected measure(): void {
    const row = this.row().nativeElement;
    const max = row.scrollWidth - row.clientWidth;
    // scrollLeft is negative in right-to-left rows.
    const offset = Math.abs(row.scrollLeft);
    const rtl = getComputedStyle(row).direction === 'rtl';
    const before = offset > 1;
    const after = offset < max - 1;
    this.start.set(rtl ? after : before);
    this.end.set(rtl ? before : after);
  }

  /** Keeps the focused suggestion fully visible when moving with Tab. */
  protected reveal(event: FocusEvent): void {
    (event.target as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
