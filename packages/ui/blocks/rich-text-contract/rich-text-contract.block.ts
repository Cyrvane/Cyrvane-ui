import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import {
  LucideCheck,
  LucideChevronDown,
  LucideChevronUp,
  LucideDownload,
  LucideListChecks,
  LucideX,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  ConfirmationService,
  CyrDialogComponent,
  CyrDrawerComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrSelectButtonComponent,
  CyrTextEditorComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

type View = 'All markup' | 'Final' | 'Original';
type Kind = 'insert' | 'delete' | 'replace';

interface Change {
  id: string;
  author: string;
  time: string;
  kind: Kind;
  removed: string;
  added: string;
}

const AUTHORS: Record<string, string> = {
  'Nadia Rossi': 'NR',
  'Owen Hart': 'OH',
  You: 'YO',
};

const AGREEMENT = `<p>This agreement is made between <strong>Northwind Labs</strong> (the "Client") and <strong>Acme Studio</strong> (the "Provider").</p>
<h3>1. Services</h3>
<p>The Provider will design and build the customer portal described in Schedule A. Changes to the scope need a written change order signed by both parties.</p>
<h3>2. Fees and payment</h3>
<p>The Client will pay the fees in Schedule B. Invoices are due within <del data-suggestion="c1" data-author="Nadia Rossi" data-time="Mon 09:12">30 days</del><ins data-suggestion="c1" data-author="Nadia Rossi" data-time="Mon 09:12">45 days</ins> of receipt. Late payments accrue interest of 1% per month.</p>
<h3>3. Term and termination</h3>
<p>This agreement starts on the signing date and lasts twelve months.<ins data-suggestion="c2" data-author="Owen Hart" data-time="Mon 11:40"> It renews for further twelve-month periods unless either party gives notice.</ins> Either party may end it with <del data-suggestion="c3" data-author="Nadia Rossi" data-time="Tue 08:05">15</del><ins data-suggestion="c3" data-author="Nadia Rossi" data-time="Tue 08:05">30</ins> days of written notice.</p>
<h3>4. Confidentiality</h3>
<p>Each party will keep the other's confidential information secret<del data-suggestion="c4" data-author="Owen Hart" data-time="Tue 10:21">, forever and without exception</del>, during the term and for three years after it ends.</p>
<h3>5. Liability</h3>
<p>Neither party is liable for indirect or consequential damages. The total liability of each party is limited to the fees paid in the <del data-suggestion="c5" data-author="Owen Hart" data-time="Tue 14:33">three</del><ins data-suggestion="c5" data-author="Owen Hart" data-time="Tue 14:33">twelve</ins> months before the claim.</p>`;

const CHANGE = /<(ins|del)\b([^>]*)>([\s\S]*?)<\/\1>/g;

const attr = (attributes: string, name: string): string =>
  new RegExp(`${name}="([^"]*)"`).exec(attributes)?.[1] ?? '';
const plain = (html: string): string => stripTags(html).replace(/&nbsp;/g, ' ');

/** Keeps one side of the changes: accepting drops the deletions and keeps the insertions, rejecting the opposite. */
function resolve(html: string, keep: 'ins' | 'del', id?: string): string {
  return html.replace(CHANGE, (match, tag: string, attributes: string, inner: string) => {
    if (id !== undefined && attr(attributes, 'data-suggestion') !== id) {
      return match;
    }
    return tag === keep ? inner : '';
  });
}

/**
 * A contract in review: suggested insertions and deletions with their author and time, a margin to accept
 * or reject each one (a drawer on narrow screens), accept or reject all behind a confirmation, previous and
 * next, the markup, final and original views, new suggestions on the selected text and an export menu.
 */
@Component({
  selector: 'app-rich-text-contract-block',
  imports: [
    FormField,
    NgTemplateOutlet,
    LucideCheck,
    LucideChevronDown,
    LucideChevronUp,
    LucideDownload,
    LucideListChecks,
    LucideX,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDialogComponent,
    CyrDrawerComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrSelectButtonComponent,
    CyrTextEditorComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-center gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Northwind Labs: services agreement</h2>
        <p class="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {{ changes().length }} {{ changes().length === 1 ? 'change' : 'changes' }} to review
        </p>
      </div>
      <cyr-select-button
        ariaLabel="View"
        size="sm"
        [options]="views"
        [allowEmpty]="false"
        [(value)]="view"
      />
      <cyr-button outlined size="sm" ariaHaspopup="menu" (pressed)="exportMenu.toggle($event)">
        <svg lucideDownload size="16" /> Export
      </cyr-button>
      <cyr-button
        outlined
        size="sm"
        class="lg:hidden"
        ariaHaspopup="dialog"
        (click)="drawerOpen.set(true)"
      >
        <svg lucideListChecks size="16" /> Changes ({{ changes().length }})
      </cyr-button>
    </div>

    <div class="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <cyr-text-editor
        ariaLabel="Agreement"
        editorClass="min-h-[32rem] leading-relaxed [&_[data-active]]:outline-2 [&_[data-active]]:outline-offset-1 [&_[data-active]]:outline-ring"
        [toolbar]="toolbar"
        [readonly]="view() !== 'All markup'"
        [value]="shown()"
        (valueChange)="edited($event)"
        (click)="pick($event)"
        (keyup)="selectionChanged()"
        (mouseup)="selectionChanged()"
      >
        <ng-template #toolbarEnd>
          <cyr-button
            variant="ghost"
            size="sm"
            [disabled]="!hasSelection() || view() !== 'All markup'"
            (mousedown)="$event.preventDefault()"
            (click)="suggestDeletion()"
          >
            Suggest deletion
          </cyr-button>
          <cyr-button
            variant="ghost"
            size="sm"
            ariaHaspopup="dialog"
            [disabled]="!hasSelection() || view() !== 'All markup'"
            (mousedown)="$event.preventDefault()"
            (click)="startReplacement()"
          >
            Suggest replacement
          </cyr-button>
        </ng-template>
      </cyr-text-editor>

      <aside class="hidden lg:block" aria-label="Changes">
        <div class="sticky top-4">
          <ng-container *ngTemplateOutlet="review" />
        </div>
      </aside>
    </div>

    <ng-template #review>
      <div class="flex items-center gap-2">
        <h3 class="flex-1 text-sm font-semibold">Changes</h3>
        <cyr-button
          variant="ghost"
          size="icon"
          ariaLabel="Previous change"
          [disabled]="changes().length === 0"
          (click)="step(-1)"
        >
          <svg lucideChevronUp size="16" />
        </cyr-button>
        <cyr-button
          variant="ghost"
          size="icon"
          ariaLabel="Next change"
          [disabled]="changes().length === 0"
          (click)="step(1)"
        >
          <svg lucideChevronDown size="16" />
        </cyr-button>
      </div>
      <div class="mt-2 flex gap-2">
        <cyr-button
          size="sm"
          outlined
          class="flex-1"
          fluid
          [disabled]="changes().length === 0 || view() !== 'All markup'"
          (click)="confirmAll('accept')"
        >
          Accept all
        </cyr-button>
        <cyr-button
          size="sm"
          outlined
          class="flex-1"
          fluid
          [disabled]="changes().length === 0 || view() !== 'All markup'"
          (click)="confirmAll('reject')"
        >
          Reject all
        </cyr-button>
      </div>
      @if (changes().length === 0) {
        <p
          class="mt-6 rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground"
        >
          Every change is resolved. The agreement is ready to sign.
        </p>
      } @else {
        <ol class="mt-3 grid max-h-[30rem] gap-2 overflow-y-auto pe-1">
          @for (change of changes(); track change.id) {
            <li
              class="rounded-lg border p-3 text-sm transition-colors"
              [class]="
                change.id === activeId() ? 'border-ring bg-accent/50' : 'border-border bg-card'
              "
            >
              <button
                type="button"
                class="block w-full cursor-pointer text-start outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                [attr.aria-current]="change.id === activeId() ? 'true' : null"
                (click)="focusChange(change.id)"
              >
                <span class="flex items-center gap-2">
                  <cyr-avatar [initials]="initials(change.author)" size="sm" />
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-medium">{{ change.author }}</span>
                    <span class="block text-xs text-muted-foreground">{{ change.time }}</span>
                  </span>
                  <cyr-badge
                    size="sm"
                    [severity]="
                      change.kind === 'delete'
                        ? 'danger'
                        : change.kind === 'insert'
                          ? 'success'
                          : 'info'
                    "
                    [value]="kindLabel(change.kind)"
                  />
                </span>
                <span class="mt-2 block">
                  @if (change.removed) {
                    <del class="bg-red-500/10 text-red-700 dark:text-red-300">{{
                      change.removed
                    }}</del>
                  }
                  @if (change.removed && change.added) {
                    <span class="text-muted-foreground"> → </span>
                  }
                  @if (change.added) {
                    <ins class="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">{{
                      change.added
                    }}</ins>
                  }
                </span>
              </button>
              <div class="mt-2 flex justify-end gap-1">
                <cyr-button
                  size="sm"
                  variant="ghost"
                  [ariaLabel]="'Reject the change by ' + change.author"
                  [disabled]="view() !== 'All markup'"
                  (click)="decide(change.id, 'reject')"
                >
                  <svg lucideX size="14" /> Reject
                </cyr-button>
                <cyr-button
                  size="sm"
                  [ariaLabel]="'Accept the change by ' + change.author"
                  [disabled]="view() !== 'All markup'"
                  (click)="decide(change.id, 'accept')"
                >
                  <svg lucideCheck size="14" /> Accept
                </cyr-button>
              </div>
            </li>
          }
        </ol>
      }
    </ng-template>

    <cyr-drawer position="end" size="22rem" header="Changes" [(visible)]="drawerOpen">
      <ng-container *ngTemplateOutlet="review" />
    </cyr-drawer>

    <cyr-dialog width="28rem" header="Suggest a replacement" [(visible)]="replacing">
      <form class="grid gap-4" novalidate (submit)="addReplacement($event)">
        <p class="text-sm text-muted-foreground">
          Replaces <span class="font-medium text-foreground">“{{ pendingText() }}”</span>
        </p>
        <cyr-input-text label="New text" fluid [formField]="draft.text" />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="replacing.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Suggest</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-menu #exportMenu popup ariaLabel="Export" [items]="exportItems" />
    <cyr-confirm-dialog key="rich-text-contract" />
    <cyr-toast key="rich-text-contract" />
  `,
})
export class RichTextContractBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly editor = viewChild.required(CyrTextEditorComponent);

  readonly toolbar = [
    ['undo', 'redo'],
    ['heading'],
    ['bold', 'italic', 'underline'],
    ['bulletList', 'orderedList'],
  ] as const;
  readonly views: View[] = ['All markup', 'Final', 'Original'];

  readonly html = signal(AGREEMENT);
  readonly view = signal<View>('All markup');
  readonly activeId = signal<string | null>(null);
  readonly hasSelection = signal(false);
  readonly drawerOpen = signal(false);
  readonly replacing = signal(false);
  readonly pendingText = signal('');
  private sequence = 1;

  readonly model = signal({ text: '' });
  readonly draft = form(this.model, (path) => {
    required(path.text, { message: 'Write the new text.' });
  });

  readonly shown = computed(() => {
    const view = this.view();
    return view === 'Final'
      ? resolve(this.html(), 'ins')
      : view === 'Original'
        ? resolve(this.html(), 'del')
        : this.html();
  });

  readonly changes = computed<readonly Change[]>(() => {
    const byId = new Map<string, Change>();
    for (const [, tag, attributes, inner] of this.html().matchAll(CHANGE)) {
      const id = attr(attributes, 'data-suggestion');
      const change = byId.get(id) ?? {
        id,
        author: attr(attributes, 'data-author') || 'You',
        time: attr(attributes, 'data-time'),
        kind: 'insert' as Kind,
        removed: '',
        added: '',
      };
      if (tag === 'del') {
        change.removed = plain(inner).trim();
      } else {
        change.added = plain(inner).trim();
      }
      change.kind =
        change.removed && change.added ? 'replace' : change.removed ? 'delete' : 'insert';
      byId.set(id, change);
    }
    return [...byId.values()];
  });

  readonly exportItems = [
    {
      label: 'Copy the final text',
      command: () => this.copy(plain(resolve(this.html(), 'ins')), 'Final text copied'),
    },
    {
      label: 'Copy the original text',
      command: () => this.copy(plain(resolve(this.html(), 'del')), 'Original text copied'),
    },
    {
      label: 'Copy as redline HTML',
      command: () =>
        this.copy(this.html().replace(/ data-active(="")?/g, ''), 'Redline HTML copied'),
    },
  ];

  constructor() {
    // The outline of the active change is drawn in the editor after each render.
    effect(() => {
      const id = this.activeId();
      this.shown();
      untracked(() => queueMicrotask(() => this.markActive(id)));
    });
  }

  edited(value: string): void {
    if (this.view() === 'All markup') {
      this.html.set(value);
    }
  }

  initials(author: string): string {
    return AUTHORS[author] ?? author.slice(0, 2).toUpperCase();
  }

  kindLabel(kind: Kind): string {
    return kind === 'insert' ? 'Insert' : kind === 'delete' ? 'Delete' : 'Replace';
  }

  pick(event: MouseEvent): void {
    const mark = (event.target as HTMLElement).closest?.('[data-suggestion]');
    if (mark !== null && mark !== undefined) {
      this.activeId.set(mark.getAttribute('data-suggestion'));
    }
  }

  selectionChanged(): void {
    this.hasSelection.set(this.editor().selectedText().trim().length > 0);
  }

  focusChange(id: string): void {
    this.activeId.set(id);
    this.editor()
      .contentElement()
      ?.querySelector(`[data-suggestion="${id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  step(direction: 1 | -1): void {
    const list = this.changes();
    if (list.length === 0) {
      return;
    }
    const index = list.findIndex((change) => change.id === this.activeId());
    const next =
      index === -1
        ? direction === 1
          ? 0
          : list.length - 1
        : (index + direction + list.length) % list.length;
    this.focusChange(list[next].id);
  }

  decide(id: string, decision: 'accept' | 'reject'): void {
    const list = this.changes();
    const index = list.findIndex((change) => change.id === id);
    this.html.update((html) => resolve(html, decision === 'accept' ? 'ins' : 'del', id));
    const remaining = this.changes();
    this.activeId.set(remaining[Math.min(index, remaining.length - 1)]?.id ?? null);
    this.toasts.show({
      key: 'rich-text-contract',
      title: decision === 'accept' ? 'Change accepted' : 'Change rejected',
      severity: 'success',
      life: 2500,
    });
  }

  confirmAll(decision: 'accept' | 'reject'): void {
    const count = this.changes().length;
    this.confirmation.confirm({
      key: 'rich-text-contract',
      header: decision === 'accept' ? 'Accept every change?' : 'Reject every change?',
      message: `${count} ${count === 1 ? 'change' : 'changes'} ${decision === 'accept' ? 'will be applied to the agreement' : 'will be dropped and the text kept as it was'}.`,
      acceptLabel: decision === 'accept' ? 'Accept all' : 'Reject all',
      rejectLabel: 'Cancel',
      accept: () => {
        this.html.update((html) => resolve(html, decision === 'accept' ? 'ins' : 'del'));
        this.activeId.set(null);
        this.drawerOpen.set(false);
        this.toasts.show({
          key: 'rich-text-contract',
          title: `${count} changes ${decision === 'accept' ? 'accepted' : 'rejected'}`,
          severity: 'success',
        });
      },
    });
  }

  suggestDeletion(): void {
    const id = this.nextId();
    if (this.editor().wrapSelection('del', this.marks(id))) {
      this.activeId.set(id);
      this.hasSelection.set(false);
    }
  }

  startReplacement(): void {
    this.pendingText.set(this.editor().selectedText().trim());
    this.model.set({ text: '' });
    this.draft().reset();
    this.replacing.set(true);
  }

  addReplacement(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const id = this.nextId();
      const editor = this.editor();
      if (!editor.wrapSelection('del', this.marks(id))) {
        this.replacing.set(false);
        return;
      }
      // The new text goes right after the deleted one. The dialog keeps the focus, so it is added to the
      // content directly instead of through the editor's commands.
      const deleted = editor.contentElement()?.querySelector(`del[data-suggestion="${id}"]`);
      if (deleted) {
        const inserted = document.createElement('ins');
        for (const [name, value] of Object.entries(this.marks(id))) {
          inserted.setAttribute(name, value);
        }
        inserted.textContent = this.model().text;
        deleted.after(inserted);
        editor.syncContent();
      }
      this.replacing.set(false);
      this.hasSelection.set(false);
      this.activeId.set(id);
    });
  }

  private marks(id: string): Record<string, string> {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return { 'data-suggestion': id, 'data-author': 'You', 'data-time': `Today ${time}` };
  }

  private nextId(): string {
    return `you-${this.sequence++}`;
  }

  private copy(value: string, title: string): void {
    void navigator.clipboard?.writeText(value).catch(() => undefined);
    this.toasts.show({ key: 'rich-text-contract', title, life: 2500 });
  }

  private markActive(id: string | null): void {
    const root = this.editor().contentElement();
    root
      ?.querySelectorAll('[data-active]')
      .forEach((element) => element.removeAttribute('data-active'));
    if (id !== null) {
      root
        ?.querySelectorAll(`[data-suggestion="${id}"]`)
        .forEach((element) => element.setAttribute('data-active', ''));
    }
  }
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
