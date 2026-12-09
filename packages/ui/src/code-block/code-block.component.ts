import { Component, booleanAttribute, computed, inject, input, numberAttribute } from '@angular/core';
import { CyrCopyComponent } from '../copy/copy.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import { CYR_CODE_TOKEN_CLASS, CYR_CODE_TOKEN_CLASS_HIGHLIGHTED, type CyrCodeToken, cyrTokenizeCodeLine } from './code-highlight';

export type CyrCodeLineKind = 'default' | 'added' | 'removed' | 'highlighted';
export type CyrCodeBlockSize = 'sm' | 'md';

interface CodeLine {
  text: string;
  tokens: CyrCodeToken[] | null;
  number: number;
  kind: CyrCodeLineKind;
}

const LINE_CLASS: Record<CyrCodeLineKind, string> = {
  default: '',
  added: 'bg-emerald-500/12 text-emerald-900 dark:text-emerald-200',
  removed: 'bg-red-500/12 text-red-900 dark:text-red-200',
  highlighted: 'bg-primary/10',
};

const LINE_SIGN: Record<CyrCodeLineKind, string> = { default: ' ', added: '+', removed: '-', highlighted: ' ' };

/**
 * Block of code, terminal output or a diff, with an optional header, line numbers and a copy
 * button. It shows plain text: highlight the syntax before passing it, or project your own markup.
 */
@Component({
  selector: 'cyr-code-block',
  imports: [CyrCopyComponent],
  template: `
    <figure [class]="rootClasses()">
      @if (title() || language()) {
        <figcaption class="flex items-center justify-between gap-ui-2 border-b border-border px-ui-3 py-ui-1.5">
          <span class="min-w-0 truncate text-ui-xs font-medium text-muted-foreground">{{ title() ?? language() }}</span>
          <span class="flex items-center gap-ui-1">
            <ng-content select="[cyrCodeBlockActions]" />
            @if (copyable()) {
              <cyr-copy [value]="copyValue()" />
            }
          </span>
        </figcaption>
      }
      <div class="relative">
        @if (copyable() && !title() && !language()) {
          <cyr-copy class="absolute end-ui-2 top-ui-2 z-10 rounded-md bg-background/80" [value]="copyValue()" />
        }
        <pre
          [class]="preClasses()"
          [style.max-height]="maxHeight() ?? null"
          tabindex="0"
          [attr.aria-label]="title() ?? language() ?? texts().common.code"
        ><code class="block min-w-fit">@for (line of lines(); track $index) {<span [class]="lineClasses(line)">@if (lineNumbers()) {<span class="sticky start-0 inline-block w-10 shrink-0 select-none pe-ui-3 text-end text-muted-foreground" aria-hidden="true">{{ line.number }}</span>}@if (diff()) {<span class="inline-block w-4 shrink-0 select-none text-muted-foreground">{{ sign(line) }}</span>}<span [class]="wrap() ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'">@if (line.tokens; as tokens) {@for (token of tokens; track $index) {<span [class]="(line.kind === 'highlighted' ? strongTokenClass : tokenClass)[token.kind]">{{ token.text }}</span>}@if (tokens.length === 0) { }} @else {{{ line.text || ' ' }}}</span></span>}</code></pre>
      </div>
      <ng-content />
    </figure>
  `,
  host: { class: 'block min-w-0' },
})
export class CyrCodeBlockComponent {
  readonly code = input('');
  /** Language shown in the header, such as `ts` or `bash`. */
  readonly language = input<string | undefined>(undefined);
  /** Header text, such as a file name. Takes the place of the language. */
  readonly title = input<string | undefined>(undefined);
  readonly lineNumbers = input(false, { transform: booleanAttribute });
  readonly startLine = input(1, { transform: numberAttribute });
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Treats lines starting with `+` or `-` as added or removed. */
  readonly diff = input(false, { transform: booleanAttribute });
  /** Line numbers (as shown, counting from startLine) to highlight. */
  readonly highlightLines = input<readonly number[]>([]);
  readonly copyable = input(true, { transform: booleanAttribute });
  /**
   * Colors keywords, strings, numbers, comments, punctuation and more with a small built-in
   * highlighter. It works line by line and does not depend on the language.
   */
  readonly highlight = input(false, { transform: booleanAttribute });
  /** CSS max height; the code scrolls beyond it. */
  readonly maxHeight = input<string | undefined>(undefined);
  readonly size = input<CyrCodeBlockSize>('md');
  readonly variant = input<'default' | 'destructive'>('default');

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly tokenClass = CYR_CODE_TOKEN_CLASS;
  protected readonly strongTokenClass = CYR_CODE_TOKEN_CLASS_HIGHLIGHTED;

  protected readonly lines = computed<CodeLine[]>(() => {
    const highlighted = new Set(this.highlightLines());
    return this.code()
      .replace(/\n$/, '')
      .split('\n')
      .map((raw, index) => {
        const number = this.startLine() + index;
        let kind: CyrCodeLineKind = highlighted.has(number) ? 'highlighted' : 'default';
        let text = raw;
        if (this.diff() && (raw.startsWith('+') || raw.startsWith('-'))) {
          kind = raw.startsWith('+') ? 'added' : 'removed';
          text = raw.slice(1);
        }
        return { text, number, kind, tokens: this.highlight() ? cyrTokenizeCodeLine(text) : null };
      });
  });

  /** In a diff, the copied text leaves out the removed lines and the signs. */
  protected readonly copyValue = computed(() =>
    this.diff()
      ? this.lines()
          .filter((line) => line.kind !== 'removed')
          .map((line) => line.text)
          .join('\n')
      : this.code(),
  );

  protected readonly rootClasses = computed(() =>
    cn(
      'm-0 overflow-hidden rounded-lg border bg-muted/40 font-theme text-foreground',
      this.variant() === 'destructive' ? 'border-destructive/50 bg-destructive/5' : 'border-border',
    ),
  );

  protected readonly preClasses = computed(() =>
    cn(
      'm-0 overflow-auto py-ui-3 font-mono outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      this.size() === 'sm' ? 'text-[0.75rem] leading-5' : 'text-ui-sm leading-6',
      this.variant() === 'destructive' && 'text-red-800 dark:text-red-300',
    ),
  );

  protected lineClasses(line: CodeLine): string {
    return cn('flex px-ui-3', LINE_CLASS[line.kind]);
  }

  protected sign(line: CodeLine): string {
    return LINE_SIGN[line.kind];
  }
}
