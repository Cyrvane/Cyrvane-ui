import { Component, computed, inject, signal, viewChild } from '@angular/core';
import {
  LucideCheck,
  LucideEllipsis,
  LucideFileText,
  LucideKeyboard,
  LucideLoaderCircle,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  ConfirmationService,
  CyrKbdComponent,
  CyrMenuComponent,
  CyrPopoverComponent,
  CyrSelectButtonComponent,
  CyrTextEditorComponent,
  CyrToastComponent,
  CyrToastService,
  type TextEditorTextChangeEvent,
  type TextEditorToolbar,
} from '@ui';

type Mode = 'Editing' | 'Viewing';

const BRIEF = `<p>Field teams lose their work when the connection drops. <strong>Offline mode</strong> keeps every change on the device and sends it when the network is back.</p>
<h3>Goals</h3>
<ul><li>No lost edits after a dropped connection.</li><li>Sync in under <em>five seconds</em> once online.</li><li>A clear state in the header: saved, waiting or syncing.</li></ul>
<h3>Launch checklist</h3>
<ul data-type="task"><li data-checked="true">Write the sync rules</li><li data-checked="true">Review the storage limits with security</li><li data-checked="false">Run the beta with two field teams</li><li data-checked="false">Publish the help article</li></ul>
<h3>How it works</h3>
<blockquote>Every change gets a version number. When two versions meet, the newest edit of each field wins.</blockquote>
<pre>sync.queue(change)  // stored on the device
sync.flush()        // sent when online</pre>
<p>Questions go to the <a href="#">launch channel</a>.</p>`;

const SHORTCUTS: readonly { keys: readonly string[]; label: string }[] = [
  { keys: ['Ctrl', 'B'], label: 'Bold' },
  { keys: ['Ctrl', 'I'], label: 'Italic' },
  { keys: ['Ctrl', 'U'], label: 'Underline' },
  { keys: ['Ctrl', 'K'], label: 'Link' },
  { keys: ['Ctrl', 'Enter'], label: 'Check a task' },
  { keys: ['Ctrl', 'Z'], label: 'Undo' },
  { keys: ['Ctrl', 'Y'], label: 'Redo' },
];

/** Reading speed used for the estimate in the footer. */
const WORDS_PER_MINUTE = 220;

/**
 * A document inside an app: a header with the save state and the view mode, the full toolbar, live word,
 * character and reading time counts in the footer, a popover with the shortcuts, and a document menu to copy
 * the content or clear it behind a confirmation, with an undo in the toast.
 */
@Component({
  selector: 'app-rich-text-document-block',
  imports: [
    LucideCheck,
    LucideEllipsis,
    LucideFileText,
    LucideKeyboard,
    LucideLoaderCircle,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrKbdComponent,
    CyrMenuComponent,
    CyrPopoverComponent,
    CyrSelectButtonComponent,
    CyrTextEditorComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div
      class="mx-auto flex max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <header class="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <span class="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
          <svg lucideFileText size="18" />
        </span>
        <div class="min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-0">
          <h2 class="truncate text-sm font-semibold">Launch brief: Offline mode</h2>
          <p class="flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">
            @if (saving()) {
              <svg lucideLoaderCircle size="12" class="animate-spin" /> Saving…
            } @else {
              <svg lucideCheck size="12" /> Saved {{ savedAt() }}
            }
          </p>
        </div>
        <div class="flex items-center -space-x-2" aria-label="People with access" role="group">
          <cyr-avatar initials="AO" size="sm" ariaLabel="Ana Ortiz" class="ring-2 ring-card" />
          <cyr-avatar initials="TK" size="sm" ariaLabel="Tomás Klein" class="ring-2 ring-card" />
          <cyr-avatar initials="LM" size="sm" ariaLabel="Lucía Méndez" class="ring-2 ring-card" />
        </div>
        <cyr-select-button
          ariaLabel="Mode"
          size="sm"
          [options]="modes"
          [allowEmpty]="false"
          [(value)]="mode"
        />
        <cyr-button
          variant="ghost"
          size="icon"
          ariaLabel="Keyboard shortcuts"
          ariaHaspopup="dialog"
          [ariaExpanded]="shortcutsOpen()"
          (pressed)="shortcuts.toggle($event)"
        >
          <svg lucideKeyboard size="16" />
        </cyr-button>
        <cyr-button
          variant="ghost"
          size="icon"
          ariaLabel="Document actions"
          ariaHaspopup="menu"
          (pressed)="documentMenu.toggle($event)"
        >
          <svg lucideEllipsis size="16" />
        </cyr-button>
      </header>

      <div class="p-2 sm:p-4">
        <cyr-text-editor
          ariaLabel="Launch brief"
          editorClass="min-h-96"
          placeholder="Start writing the brief"
          [toolbar]="toolbar"
          [readonly]="mode() === 'Viewing'"
          [showToolbar]="mode() === 'Editing'"
          [(value)]="content"
          (onTextChange)="changed($event)"
        />
      </div>

      <footer
        class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-2 text-xs text-muted-foreground"
      >
        <span>{{ words() }} {{ words() === 1 ? 'word' : 'words' }}</span>
        <span>{{ characters() }} characters</span>
        <span>{{ readingTime() }} min read</span>
        <span class="ms-auto">{{ mode() === 'Viewing' ? 'View only' : 'Editing' }}</span>
      </footer>
    </div>

    <cyr-popover
      #shortcuts
      ariaLabel="Keyboard shortcuts"
      (onShow)="shortcutsOpen.set(true)"
      (onHide)="shortcutsOpen.set(false)"
    >
      <div class="w-64">
        <h3 class="text-sm font-semibold">Keyboard shortcuts</h3>
        <dl class="mt-2 grid gap-1.5">
          @for (shortcut of shortcuts_; track shortcut.label) {
            <div class="flex items-center justify-between gap-3 text-sm">
              <dt class="text-muted-foreground">{{ shortcut.label }}</dt>
              <dd><cyr-kbd size="sm" [keys]="shortcut.keys" /></dd>
            </div>
          }
        </dl>
        <p class="mt-3 text-xs text-muted-foreground">On a Mac, use ⌘ instead of Ctrl.</p>
      </div>
    </cyr-popover>

    <cyr-menu #documentMenu popup ariaLabel="Document actions" [items]="menuItems()" />
    <cyr-confirm-dialog key="rich-text-document" />
    <cyr-toast key="rich-text-document" position="bottom-right">
      <ng-template #message let-toast let-close="close">
        <div class="flex flex-1 items-center justify-between gap-3">
          <p class="text-sm">{{ toast.title }}</p>
          @if (toast.data) {
            <cyr-button size="sm" outlined (click)="undoClear(); close()">Undo</cyr-button>
          }
        </div>
      </ng-template>
    </cyr-toast>
  `,
})
export class RichTextDocumentBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly editor = viewChild.required(CyrTextEditorComponent);

  readonly toolbar: TextEditorToolbar = [
    ['undo', 'redo'],
    ['heading'],
    ['bold', 'italic', 'underline', 'strike', 'code'],
    ['highlight'],
    ['link'],
    ['bulletList', 'orderedList', 'taskList'],
    ['blockquote', 'codeBlock', 'divider'],
  ];
  readonly modes: Mode[] = ['Editing', 'Viewing'];
  readonly shortcuts_ = SHORTCUTS;

  readonly content = signal(BRIEF);
  readonly text = signal(textOf(BRIEF));
  readonly mode = signal<Mode>('Editing');
  readonly saving = signal(false);
  readonly savedAt = signal('just now');
  readonly shortcutsOpen = signal(false);

  readonly words = computed(() => {
    const text = this.text().trim();
    return text.length === 0 ? 0 : text.split(/\s+/).length;
  });
  readonly characters = computed(() => this.text().replace(/\s/g, '').length);
  readonly readingTime = computed(() =>
    this.words() === 0 ? 0 : Math.max(1, Math.round(this.words() / WORDS_PER_MINUTE)),
  );

  readonly menuItems = computed(() => [
    { label: 'Copy as HTML', command: () => this.copy('html') },
    { label: 'Copy as plain text', command: () => this.copy('text') },
    { separator: true },
    {
      label: this.mode() === 'Viewing' ? 'Switch to editing' : 'Switch to view only',
      command: () => this.mode.update((mode) => (mode === 'Viewing' ? 'Editing' : 'Viewing')),
    },
    { separator: true },
    {
      label: 'Clear document',
      disabled: this.mode() === 'Viewing',
      command: () => this.confirmClear(),
    },
  ]);

  private saveTimer?: ReturnType<typeof setTimeout>;
  private cleared: string | null = null;

  changed(event: TextEditorTextChangeEvent): void {
    this.text.set(event.textValue);
    // The save is simulated: it settles a moment after the last change.
    this.saving.set(true);
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saving.set(false);
      this.savedAt.set(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 800);
  }

  copy(format: 'html' | 'text'): void {
    const value = format === 'html' ? this.content() : this.text();
    void navigator.clipboard?.writeText(value).catch(() => undefined);
    this.toasts.show({
      key: 'rich-text-document',
      title: format === 'html' ? 'HTML copied to the clipboard' : 'Text copied to the clipboard',
      life: 3000,
    });
  }

  confirmClear(): void {
    this.confirmation.confirm({
      key: 'rich-text-document',
      header: 'Clear the document?',
      message: 'Everything in the brief will be removed. You can undo it right after.',
      acceptLabel: 'Clear',
      rejectLabel: 'Cancel',
      acceptButtonClass:
        'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => this.clear(),
    });
  }

  undoClear(): void {
    if (this.cleared !== null) {
      this.content.set(this.cleared);
      this.text.set(textOf(this.cleared));
      this.cleared = null;
    }
  }

  private clear(): void {
    this.cleared = this.content();
    this.content.set('');
    this.text.set('');
    this.toasts.show({
      key: 'rich-text-document',
      title: 'Document cleared',
      data: true,
      life: 6000,
    });
    this.editor().focus();
  }
}

function textOf(html: string): string {
  return stripTags(html.replace(/<\/(p|h\d|li|pre|blockquote)>/g, ' ')).replace(/&nbsp;/g, ' ');
}

/** Text of an HTML string: everything between < and > is dropped, character by character. */
function stripTags(html: string): string {
  let text = '';
  let inTag = false;
  for (const char of html) {
    if (char === '<') {
      inTag = true;
    } else if (char === '>' && inTag) {
      inTag = false;
    } else if (!inTag) {
      text += char;
    }
  }
  return text;
}
