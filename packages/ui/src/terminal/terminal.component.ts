import { Component, ElementRef, Injector, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export type CyrTerminalLineKind = 'command' | 'output' | 'error';

export interface CyrTerminalLine {
  kind: CyrTerminalLineKind;
  text: string;
}

export interface CyrTerminalCommandEvent {
  /** Full text typed. */
  command: string;
  /** First word. */
  name: string;
  /** Remaining words. */
  args: readonly string[];
}

/** Answer of a command: text to print, an error, nothing, or a promise of any of them. */
export type CyrTerminalResult = string | { error: string } | void | null | undefined;
export type CyrTerminalHandler = (event: CyrTerminalCommandEvent) => CyrTerminalResult | Promise<CyrTerminalResult>;

/**
 * Text console: the user types commands, the app answers them. Answers come from the commands
 * map or the handler; print adds lines at any time. `clear` is built in.
 */
@Component({
  selector: 'cyr-terminal',
  template: `
    <div
      #scroller
      class="flex size-full flex-col overflow-y-auto p-3 font-mono text-[0.8125rem] leading-relaxed"
      (click)="focusInput()"
    >
      @if (welcome()) {
        <p class="whitespace-pre-wrap text-zinc-400">{{ welcome() }}</p>
      }
      <div role="log" aria-live="polite" [attr.aria-label]="ariaLabel() ?? texts().terminal.terminal">
        @for (line of lines(); track $index) {
          <p [class]="lineClasses(line.kind)">
            @if (line.kind === 'command') {
              <span class="text-emerald-400" aria-hidden="true">{{ prompt() }} </span>
            }{{ line.text }}
          </p>
        }
      </div>
      <div class="flex items-center gap-2" [class.invisible]="busy()">
        <label [for]="inputId" class="shrink-0 text-emerald-400">
          <span aria-hidden="true">{{ prompt() }}</span>
          <span class="sr-only">{{ texts().terminal.command }}</span>
        </label>
        <input
          #field
          [id]="inputId"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          class="min-w-0 flex-1 border-0 bg-transparent p-0 text-zinc-100 caret-emerald-400 outline-none"
          [value]="draft()"
          [disabled]="busy()"
          (input)="draft.set($any($event.target).value)"
          (keydown)="onKeydown($event)"
        />
      </div>
    </div>
  `,
  host: {
    class: 'cyr-chrome block h-72 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100 focus-within:ring-2 focus-within:ring-ring',
  },
})
export class CyrTerminalComponent {
  /** Text shown above the first command. */
  readonly welcome = input<string | undefined>(undefined);
  readonly prompt = input('$');
  /** Answers by command name; a function gets the arguments. */
  readonly commands = input<Readonly<Record<string, string | ((args: readonly string[]) => CyrTerminalResult)>>>({});
  /** Answers every command the commands map does not know. */
  readonly handler = input<CyrTerminalHandler | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Emits every command typed, after the answer of the map or the handler, if any. */
  readonly command = output<CyrTerminalCommandEvent>();

  protected readonly texts = inject(CyrI18n).texts;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly injector = inject(Injector);

  private static nextId = 0;
  protected readonly inputId = `cyr-terminal-${CyrTerminalComponent.nextId++}`;
  readonly lines = signal<readonly CyrTerminalLine[]>([]);
  protected readonly draft = signal('');
  protected readonly busy = signal(false);
  private history: string[] = [];
  private historyIndex = 0;

  protected lineClasses(kind: CyrTerminalLineKind): string {
    return cn('whitespace-pre-wrap break-words', kind === 'error' && 'text-red-400', kind === 'output' && 'text-zinc-300');
  }

  /** Prints a line of output. */
  print(text: string, kind: CyrTerminalLineKind = 'output'): void {
    this.lines.update((lines) => [...lines, { kind, text }]);
    this.scrollDown();
  }

  /** Empties the screen. */
  clear(): void {
    this.lines.set([]);
  }

  /** Runs a command as if it was typed. */
  async run(text: string): Promise<void> {
    const command = text.trim();
    this.print(command, 'command');
    if (!command) {
      return;
    }
    this.history.push(command);
    this.historyIndex = this.history.length;
    const [name, ...args] = command.split(/\s+/);
    const event: CyrTerminalCommandEvent = { command, name, args };
    if (name === 'clear') {
      this.clear();
      this.command.emit(event);
      return;
    }
    // Own names only: "constructor" or "toString" are in every object, and are not commands.
    const commands = this.commands();
    const known = Object.hasOwn(commands, name) ? commands[name] : undefined;
    let result: CyrTerminalResult = undefined;
    if (known !== undefined) {
      try {
        result = typeof known === 'function' ? known(args) : known;
      } catch (error) {
        result = { error: error instanceof Error ? error.message : String(error) };
      }
    } else if (this.handler()) {
      this.busy.set(true);
      try {
        result = await this.handler()!(event);
      } catch (error) {
        result = { error: error instanceof Error ? error.message : String(error) };
      } finally {
        this.busy.set(false);
      }
    } else {
      result = { error: cyrFormat(this.texts().terminal.notFound, name) };
    }
    if (typeof result === 'string') {
      this.print(result);
    } else if (result && 'error' in result) {
      this.print(result.error, 'error');
    }
    this.command.emit(event);
    this.focusInput();
  }

  focusInput(): void {
    if (this.document?.getSelection()?.toString()) {
      return;
    }
    afterNextRender(() => this.field().nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  private get document(): Document | null {
    return this.field().nativeElement.ownerDocument;
  }

  private scrollDown(): void {
    afterNextRender(
      () => {
        const scroller = this.scroller().nativeElement;
        scroller.scrollTop = scroller.scrollHeight;
      },
      { injector: this.injector },
    );
  }

  protected onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Enter': {
        event.preventDefault();
        const text = this.draft();
        this.draft.set('');
        void this.run(text);
        return;
      }
      case 'ArrowUp':
        if (this.historyIndex > 0) {
          event.preventDefault();
          this.historyIndex--;
          this.draft.set(this.history[this.historyIndex]);
        }
        return;
      case 'ArrowDown':
        if (this.historyIndex < this.history.length) {
          event.preventDefault();
          this.historyIndex++;
          this.draft.set(this.history[this.historyIndex] ?? '');
        }
        return;
      case 'l':
        if (event.ctrlKey) {
          event.preventDefault();
          this.clear();
        }
        return;
    }
  }
}
