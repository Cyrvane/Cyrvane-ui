import { Component, booleanAttribute, computed, inject, input, model, output } from '@angular/core';
import { CyrCopyComponent } from '../copy/copy.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/** An error as the stack trace receives it: the text of `error.stack`, or the error itself. */
export type CyrStackTraceError = string | { name?: string; message: string; stack?: string };

export interface CyrStackFrame {
  /** Function name; empty for anonymous code. */
  name: string;
  file: string;
  line?: number;
  column?: number;
  /** Code of a dependency or of the runtime, shown dimmed and folded. */
  internal: boolean;
  /** The line as written in the stack. */
  raw: string;
}

interface ParsedError {
  type: string;
  message: string;
  frames: CyrStackFrame[];
  raw: string;
}

type FrameGroup = { internal: false; frame: CyrStackFrame } | { internal: true; frames: CyrStackFrame[]; key: number };

/** Line and column at the end of a location, such as `:12:5` in `app.js:12:5`. */
const POSITION = /:(\d+)(?::(\d+))?$/;

/** End of a Gecko frame: a position, or the code of the browser. */
const GECKO_LOCATION = /(?::\d+|@\[native code\])$/;

/**
 * Name, file, line and column of one frame: V8 (`at name (file:1:2)` or `at file:1:2`) or Gecko
 * (`name@file:1:2`). Split with indexOf instead of one regular expression with several lazy
 * groups, which backtracks a lot on long lines.
 */
function parseFrame(line: string, gecko: boolean): [name: string, file: string, line?: string, column?: string] | null {
  const text = line.trim();
  let name = '';
  let location: string;
  if (/^at\s/.test(text)) {
    location = text.slice(3).trim();
    const open = location.indexOf(' (');
    if (open >= 0) {
      name = location.slice(0, open);
      location = location.slice(open + 2);
    }
    if (location.endsWith(')')) {
      location = location.slice(0, -1);
    }
  } else {
    // Messages have an @ too, in a package name or an email: a frame also says where it is, and has
    // no "Type: " before the @.
    const at = text.indexOf('@');
    if (!gecko || at < 0 || !GECKO_LOCATION.test(text) || text.slice(0, at).includes(': ')) {
      return null;
    }
    name = text.slice(0, at);
    location = text.slice(at + 1);
  }
  const position = POSITION.exec(location);
  const file = position ? location.slice(0, position.index) : location;
  return file ? [name, file, position?.[1], position?.[2]] : null;
}

/** Characters a type can have; a longer text before the first colon is part of the message. */
const MAX_TYPE = 200;

/** Type at the start of a message, such as `TypeError` in `TypeError: x is not a function`. */
function parseType(text: string): string | null {
  // Found with indexOf: a long message full of names like these made one expression backtrack for minutes.
  const end = text.slice(0, MAX_TYPE + 1).indexOf(':');
  const type = text.slice(0, Math.max(end, 0));
  return /^[\w$.]+$/.test(type) && /(?:Error|Exception|Warning)\b/.test(type) ? type : null;
}

/** Reads the type, the message and the frames of a stack in the V8 or Gecko format. */
export function cyrParseStackTrace(error: CyrStackTraceError): ParsedError {
  const raw = typeof error === 'string' ? error : (error.stack ?? `${error.name ?? 'Error'}: ${error.message}`);
  const lines = raw.split('\n');
  const frames: CyrStackFrame[] = [];
  const head: string[] = [];
  // A stack is written in one format: with V8 frames, a line with an @ is part of the message.
  const gecko = !lines.some((line) => /^\s*at\s/.test(line));
  for (const line of lines) {
    const match = parseFrame(line, gecko);
    if (match) {
      const [name, file, lineNumber, column] = match;
      frames.push({
        name: name.trim(),
        file,
        line: lineNumber ? Number(lineNumber) : undefined,
        column: column ? Number(column) : undefined,
        internal: /node_modules|^node:|^internal\/|^native$|^\[native code\]$|<anonymous>/.test(file),
        raw: line.trim(),
      });
    } else if (frames.length === 0 && line.trim()) {
      head.push(line.trim());
    }
  }
  const first = head.join('\n');
  const written = parseType(first);
  const type = typeof error === 'object' && error.name ? error.name : (written ?? 'Error');
  const message = typeof error === 'object' ? error.message : written !== null ? first.slice(written.length + 1).replace(/^\s/, '') : first;
  return { type, message, frames, raw };
}

/**
 * An error and the functions it went through. The line reads "Failed: TypeError" and opens to
 * show the message and the frames: the app's own frames are buttons that emit `frameClick`, and
 * the frames of dependencies fold into their own line.
 */
@Component({
  selector: 'cyr-stack-trace',
  imports: [CyrBuiltinIconComponent, CyrCopyComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item status="error" statusLabel="" [label]="label()" [detail]="detail()" [(open)]="open">
      @if (copyable()) {
        <cyr-copy cyrTraceActions [value]="parsed().raw" [ariaLabel]="texts().ai.copyError" />
      }
      <ng-template cyrTraceContent>
        <p class="m-0 mb-ui-2 whitespace-pre-wrap break-words text-foreground">{{ parsed().message }}</p>
        @if (parsed().frames.length > 0) {
          <ol class="m-0 flex list-none flex-col gap-0.5 overflow-x-auto rounded-md bg-muted/50 p-ui-2 font-mono text-ui-xs">
            @for (group of groups(); track $index) {
              @if (group.internal) {
                <li>
                  <cyr-trace-item icon="layers" statusLabel="" [label]="internalLabel(group.frames.length)">
                    <ng-template cyrTraceContent>
                      <ol class="m-0 flex list-none flex-col gap-0.5 p-0">
                        @for (frame of group.frames; track $index) {
                          <li class="whitespace-nowrap text-muted-foreground/80">{{ frame.raw }}</li>
                        }
                      </ol>
                    </ng-template>
                  </cyr-trace-item>
                </li>
              } @else {
                <li class="flex min-h-6 items-center gap-ui-2 whitespace-nowrap">
                  <span class="text-foreground">{{ group.frame.name || '(anonymous)' }}</span>
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    (click)="frameClick.emit(group.frame)"
                  >
                    <cyr-builtin-icon icon="file-code" sizeClass="size-3" />
                    {{ location(group.frame) }}
                  </button>
                </li>
              }
            }
          </ol>
        }
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrStackTraceComponent {
  readonly error = input.required<CyrStackTraceError>();
  /** Secondary text, such as the tool that failed. */
  readonly detail = input<string | undefined>(undefined);
  /** Shows a button that copies the whole error. */
  readonly copyable = input(true, { transform: booleanAttribute });
  /** Shows the message and the frames. Supports two-way binding. */
  readonly open = model(false);
  /** Emits a frame of the app's own code when it is clicked, to open the file. */
  readonly frameClick = output<CyrStackFrame>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly parsed = computed(() => cyrParseStackTrace(this.error()));
  protected readonly label = computed(() => cyrFormat(this.texts().ai.stackFailed, this.parsed().type));

  protected readonly groups = computed<FrameGroup[]>(() => {
    const groups: FrameGroup[] = [];
    for (const frame of this.parsed().frames) {
      const last = groups[groups.length - 1];
      if (frame.internal && last?.internal) {
        last.frames.push(frame);
      } else if (frame.internal) {
        groups.push({ internal: true, frames: [frame], key: groups.length });
      } else {
        groups.push({ internal: false, frame });
      }
    }
    return groups;
  });

  protected internalLabel(count: number): string {
    return cyrFormat(this.texts().ai.internalFrames, count);
  }

  protected location(frame: CyrStackFrame): string {
    // Only the scheme and the host go: `file:///home/app.js` has no host, and bundlers add `/.`.
    const file = frame.file.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*(?:\/\.(?=\/))?/i, '');
    return [file, frame.line, frame.column].filter((part) => part !== undefined).join(':');
  }
}
