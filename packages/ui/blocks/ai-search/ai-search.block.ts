import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { LucideFileText, LucideHistory, LucideLifeBuoy, LucideRefreshCw, LucideShare, LucideSquarePen, LucideThumbsDown, LucideThumbsUp } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCodeBlockComponent,
  CyrCopyComponent,
  CyrDialogComponent,
  CyrInlineCitationComponent,
  CyrInputTextComponent,
  CyrPromptInputComponent,
  CyrSelectButtonComponent,
  CyrTabComponent,
  CyrTabsComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  CyrTraceComponent,
  CyrTraceItemComponent,
  type CyrPromptInputStatus,
  type CyrSource,
  type CyrTraceStatus,
} from '@ui';

interface Part {
  text: string;
  sources?: CyrSource[];
}

interface Answer {
  parts: Part[];
  code?: { lang: string; code: string };
  sources: CyrSource[];
  related: string[];
  searched: number;
}

type Phase = 'searching' | 'reading' | 'writing' | 'done' | 'stopped';

interface Entry {
  id: number;
  question: string;
  scope: string;
  answer: Answer | null;
  phase: Phase;
  /** Words of the answer shown so far. */
  shown: number;
  vote: 'up' | 'down' | null;
  tab: number;
}

const ARTICLES: Record<string, CyrSource> = {
  partial: { url: 'https://help.acme.example/payments/partial-refunds', title: 'Give a partial refund', description: 'Refund part of an order from its payment, by amount or by item.' },
  fees: { url: 'https://help.acme.example/payments/refund-fees', title: 'Fees on refunds', description: 'Card fees are not returned on refunds.' },
  timing: { url: 'https://help.acme.example/payments/refund-timing', title: 'When the money arrives', description: 'Cards take 5 to 10 business days.' },
  credit: { url: 'https://help.acme.example/payments/store-credit', title: 'Store credit instead of a refund', description: 'Credit is instant and can be used on the next order.' },
  shipping: { url: 'https://help.acme.example/payments/refund-shipping', title: 'Refund shipping costs', description: 'Shipping can be refunded with the items or on its own.' },
  invoice: { url: 'https://help.acme.example/billing/edit-invoices', title: 'Change a sent invoice', description: 'Sent invoices cannot be edited; void and send a new one.' },
  void: { url: 'https://help.acme.example/billing/void', title: 'Void an invoice', description: 'The number stays used so the sequence has no gaps.' },
  carriers: { url: 'https://help.acme.example/shipping/carriers', title: 'Connect a carrier', description: 'Live rates and labels for each carrier.' },
  rates: { url: 'https://help.acme.example/shipping/rates', title: 'Shipping rates at checkout', description: 'Flat, free over an amount, or live from the carrier.' },
  apiRefunds: { url: 'https://docs.acme.example/api/refunds/create', title: 'Create a refund', description: 'POST /v1/refunds with the payment and an amount in cents.' },
  apiKeys: { url: 'https://docs.acme.example/api/authentication', title: 'Authentication', description: 'Use a secret key in the Authorization header.' },
  apiIdem: { url: 'https://docs.acme.example/api/idempotency', title: 'Safe retries', description: 'Send an Idempotency-Key so a retry does not refund twice.' },
};

const ANSWERS: { match: RegExp; answer: Answer }[] = [
  {
    match: /\bapi\b|endpoint|code/i,
    answer: {
      searched: 18,
      parts: [
        { text: 'Send a POST to /v1/refunds with the payment ID and the amount in cents; leave the amount out to refund the full payment.', sources: [ARTICLES['apiRefunds']] },
        { text: ' Authenticate with a secret key, never a publishable one.', sources: [ARTICLES['apiKeys']] },
        { text: ' Add an Idempotency-Key header so a network retry does not refund twice.', sources: [ARTICLES['apiIdem']] },
      ],
      code: { lang: 'bash', code: `curl https://api.acme.example/v1/refunds \\\n  -H "Authorization: Bearer $ACME_SECRET_KEY" \\\n  -H "Idempotency-Key: 6f1c-refund-1042" \\\n  -d payment=pay_8Kq2x \\\n  -d amount=2500 \\\n  -d reason=requested_by_customer` },
      sources: [ARTICLES['apiRefunds'], ARTICLES['apiKeys'], ARTICLES['apiIdem']],
      related: ['How do I know when a refund is complete?', 'Can I refund shipping costs?', 'What errors can a refund return?'],
    },
  },
  {
    match: /shipping cost|refund shipping/i,
    answer: {
      searched: 8,
      parts: [
        { text: 'Yes. When you refund an order, tick Refund shipping to add what the customer paid for it.', sources: [ARTICLES['shipping']] },
        { text: ' You can also refund only the shipping, for example when a parcel arrived late.', sources: [ARTICLES['shipping']] },
        { text: ' The label you bought from the carrier is not refunded by doing this.', sources: [ARTICLES['carriers']] },
      ],
      sources: [ARTICLES['shipping'], ARTICLES['carriers']],
      related: ['How do I create a refund with the API?', 'How do shipping rates work at checkout?'],
    },
  },
  {
    match: /refund/i,
    answer: {
      searched: 14,
      parts: [
        { text: 'Open the order, choose Refund and enter an amount lower than the total, or pick the items to refund one by one.', sources: [ARTICLES['partial']] },
        { text: ' The card fee of the original payment is not returned, so a $100 refund costs you the fee charged on the $100.', sources: [ARTICLES['fees']] },
        { text: ' The customer sees the money in 5 to 10 business days.', sources: [ARTICLES['timing']] },
        { text: ' If they agree, store credit is instant and keeps the sale.', sources: [ARTICLES['credit']] },
      ],
      sources: [ARTICLES['partial'], ARTICLES['fees'], ARTICLES['timing'], ARTICLES['credit']],
      related: ['Can I refund shipping costs?', 'How do I create a refund with the API?', 'Can customers request refunds themselves?'],
    },
  },
  {
    match: /invoice/i,
    answer: {
      searched: 9,
      parts: [
        { text: 'A sent invoice cannot be edited, because the customer may already have it.', sources: [ARTICLES['invoice']] },
        { text: ' Void it and send a new one: the old number stays used, so your numbering has no gaps.', sources: [ARTICLES['void']] },
      ],
      sources: [ARTICLES['invoice'], ARTICLES['void']],
      related: ['Does the customer get told when I void it?', 'Can I copy the items to the new invoice?'],
    },
  },
  {
    match: /ship|carrier|rate/i,
    answer: {
      searched: 11,
      parts: [
        { text: 'Connect a carrier in Settings, Shipping to get live rates and print labels.', sources: [ARTICLES['carriers']] },
        { text: ' At checkout you can show those live rates, a flat price or free shipping over an amount.', sources: [ARTICLES['rates']] },
      ],
      sources: [ARTICLES['carriers'], ARTICLES['rates']],
      related: ['Can I refund shipping costs?', 'How do I offer free shipping over $100?'],
    },
  },
];

const POPULAR = ['How do I give a customer a partial refund?', 'Can I change an invoice after sending it?', 'How do I create a refund with the API?', 'How do shipping rates work at checkout?'];
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/**
 * Random characters from the browser's cryptographic source, for keys, codes and links that must not
 * be guessed. Bytes that would favor some characters of the alphabet are skipped.
 */
function secureRandom(length: number, alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'): string {
  const limit = 256 - (256 % alphabet.length);
  let out = '';
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (byte < limit && out.length < length) out += alphabet[byte % alphabet.length];
    }
  }
  return out;
}


/**
 * An answer engine for a help center: ask in plain words within a scope, see what it searched and read,
 * get an answer written as it is found with a citation beside each claim, code when the question is about
 * the API, the sources as cards, and related questions. Follow-ups keep the thread; each answer can be
 * copied, shared, rewritten or rated, and an unanswered question goes to a person with the context.
 */
@Component({
  selector: 'app-ai-search-block',
  imports: [
    LucideFileText,
    LucideHistory,
    LucideLifeBuoy,
    LucideRefreshCw,
    LucideShare,
    LucideSquarePen,
    LucideThumbsDown,
    LucideThumbsUp,
    CyrButtonComponent,
    CyrCodeBlockComponent,
    CyrCopyComponent,
    CyrDialogComponent,
    CyrInlineCitationComponent,
    CyrInputTextComponent,
    CyrPromptInputComponent,
    CyrSelectButtonComponent,
    CyrTabComponent,
    CyrTabsComponent,
    CyrTextareaComponent,
    CyrToastComponent,
    CyrTraceComponent,
    CyrTraceItemComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6', '(document:keydown)': 'slash($event)' },
  template: `
    <div class="flex h-[44rem] w-full flex-col overflow-hidden rounded-xl border border-border">
      @if (!entries().length) {
        <div class="grid min-h-0 flex-1 content-center overflow-y-auto px-4 py-10">
          <div class="mx-auto grid w-full max-w-2xl gap-6">
            <header class="text-center">
              <h2 class="text-2xl font-semibold tracking-tight">How can we help?</h2>
              <p class="mt-1 text-sm text-muted-foreground">Ask in your own words. Every answer links to the articles it comes from.</p>
            </header>
            <form class="grid gap-3" role="search" novalidate (submit)="search($event)">
              <cyr-input-text #box icon="search" ariaLabel="Question" placeholder="Ask a question" [(value)]="query" />
              <div class="flex flex-wrap items-center justify-between gap-2">
                <cyr-select-button size="sm" ariaLabel="Search in" [allowEmpty]="false" [options]="scopes" [(value)]="scope" />
                <span class="hidden text-xs text-muted-foreground sm:inline">Press / to search</span>
              </div>
            </form>
            <div class="grid gap-2">
              <h3 class="text-sm font-medium text-muted-foreground">Popular questions</h3>
              <ul class="grid gap-1">
                @for (question of popular; track question) {
                  <li><cyr-button variant="ghost" [fluid]="true" buttonClass="!h-auto !justify-start !py-2 !text-left !whitespace-normal" (pressed)="ask(question)"><svg lucideFileText size="14" class="shrink-0 text-muted-foreground" aria-hidden="true" />{{ question }}</cyr-button></li>
                }
              </ul>
            </div>
            @if (recent().length) {
              <div class="grid gap-2">
                <h3 class="text-sm font-medium text-muted-foreground">Your recent searches</h3>
                <ul class="grid gap-1">
                  @for (question of recent(); track question) {
                    <li><cyr-button variant="ghost" [fluid]="true" buttonClass="!h-auto !justify-start !py-2 !text-left !whitespace-normal" (pressed)="ask(question)"><svg lucideHistory size="14" class="shrink-0 text-muted-foreground" aria-hidden="true" />{{ question }}</cyr-button></li>
                  }
                </ul>
              </div>
            }
          </div>
        </div>
      } @else {
        <header class="flex items-center gap-2 border-b border-border px-3 py-2">
          <h2 class="min-w-0 flex-1 truncate px-1 text-sm font-medium">{{ entries()[0].question }}</h2>
          <cyr-button size="sm" variant="ghost" (pressed)="share()"><svg lucideShare size="14" aria-hidden="true" />Share</cyr-button>
          <cyr-button size="sm" variant="outline" (pressed)="reset()"><svg lucideSquarePen size="14" aria-hidden="true" />New search</cyr-button>
        </header>
        <div #scroller class="min-h-0 flex-1 overflow-y-auto">
          <div class="mx-auto grid w-full max-w-3xl gap-10 px-4 py-6">
            @for (entry of entries(); track entry.id; let last = $last) {
              <article class="grid gap-3" [attr.aria-labelledby]="'q-' + entry.id">
                <h3 [id]="'q-' + entry.id" class="scroll-mt-4 text-xl font-semibold tracking-tight">{{ entry.question }}</h3>
                <cyr-tabs [ariaLabel]="'Views of the answer to ' + entry.question" [selected]="entry.tab" (selectedChange)="patch(entry.id, { tab: $event })">
                  <cyr-tab header="Answer">
                    <div class="grid gap-4 pt-4" aria-live="polite" [attr.aria-busy]="entry.phase !== 'done' && entry.phase !== 'stopped'">
                      @if (entry.answer && entry.phase !== 'searching') {
                        <ol class="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Sources">
                          @for (source of entry.answer.sources.slice(0, 4); track source.url; let i = $index) {
                            <li>
                              <a class="grid h-full content-between gap-1 rounded-lg border border-border p-2.5 text-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [href]="source.url" target="_blank" rel="noopener">
                                <span class="line-clamp-2 font-medium">{{ source.title }}</span>
                                <span class="flex min-w-0 items-center gap-1 text-muted-foreground"><span class="grid size-4 shrink-0 place-items-center rounded-full bg-muted text-[0.625rem] font-semibold" aria-hidden="true">{{ i + 1 }}</span><span class="truncate">{{ host(source.url) }}</span></span>
                              </a>
                            </li>
                          }
                        </ol>
                      }
                      @if (entry.phase === 'searching' || entry.phase === 'reading') {
                        <p class="flex items-center gap-2 text-sm text-muted-foreground"><span class="size-2 animate-pulse rounded-full bg-foreground motion-reduce:animate-none" aria-hidden="true"></span>{{ entry.phase === 'searching' ? 'Searching ' + scopeName(entry.scope) + '…' : 'Reading ' + entry.answer?.searched + ' articles…' }}</p>
                      }
                      @if (entry.answer; as answer) {
                        @if (entry.shown) {
                          <p class="leading-relaxed">
                            @for (part of partsUpTo(answer, entry.shown); track $index) {
                              @if (part.sources) {
                                <cyr-inline-citation [sources]="part.sources">{{ part.text }}</cyr-inline-citation>
                              } @else {
                                {{ part.text }}
                              }
                            }
                            @if (entry.phase === 'writing') { <span class="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-foreground align-middle motion-reduce:animate-none" aria-hidden="true"></span> }
                          </p>
                        }
                        @if (answer.code && entry.phase === 'done') {
                          <cyr-code-block [language]="answer.code.lang" title="Request" [code]="answer.code.code" [highlight]="true" />
                        }
                        @if (entry.phase === 'stopped') {
                          <p class="flex items-center gap-2 text-sm text-muted-foreground">Stopped.<cyr-button size="sm" variant="outline" (pressed)="rewrite(entry)"><svg lucideRefreshCw size="14" aria-hidden="true" />Write it again</cyr-button></p>
                        }
                      } @else if (entry.phase === 'done') {
                        <div class="grid gap-3 rounded-lg border border-border p-4">
                          <p>There is no clear answer to this in {{ scopeName(entry.scope) }} yet. These articles come closest:</p>
                          <ul class="grid gap-1">
                            @for (article of fallback; track article.url) {
                              <li><a class="flex items-start gap-3 rounded-md p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [href]="article.url" target="_blank" rel="noopener"><svg lucideFileText size="16" class="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" /><span><span class="block font-medium">{{ article.title }}</span><span class="block text-sm text-muted-foreground">{{ article.description }}</span></span></a></li>
                            }
                          </ul>
                          <cyr-button class="justify-self-start" (pressed)="openEscalate(entry.question)"><svg lucideLifeBuoy size="16" aria-hidden="true" />Ask our team</cyr-button>
                        </div>
                      }

                      @if (entry.phase === 'done' && entry.answer) {
                        <div class="flex flex-wrap items-center gap-1 border-t border-border pt-3 text-muted-foreground">
                          <cyr-copy variant="ghost" size="md" label="Copy" copiedLabel="Copied" [value]="plain(entry)" />
                          <cyr-button size="sm" variant="ghost" [disabled]="status() !== 'ready'" (pressed)="rewrite(entry)"><svg lucideRefreshCw size="14" aria-hidden="true" />Rewrite</cyr-button>
                          <span class="ml-auto flex items-center gap-1 text-sm">
                            @if (entry.vote) {
                              <span role="status">{{ entry.vote === 'up' ? 'Thanks for telling us.' : 'Thanks. A person will review this answer.' }}</span>
                            } @else {
                              <span>Helpful?</span>
                              <cyr-button size="icon" variant="ghost" ariaLabel="Helpful" (pressed)="patch(entry.id, { vote: 'up' })"><svg lucideThumbsUp size="16" /></cyr-button>
                              <cyr-button size="icon" variant="ghost" ariaLabel="Not helpful" (pressed)="patch(entry.id, { vote: 'down' })"><svg lucideThumbsDown size="16" /></cyr-button>
                            }
                          </span>
                        </div>
                        @if (entry.vote === 'down') {
                          <p class="flex flex-wrap items-center gap-2 text-sm">Still stuck? Our team gets this answer with your question.<cyr-button size="sm" variant="outline" (pressed)="openEscalate(entry.question)"><svg lucideLifeBuoy size="14" aria-hidden="true" />Ask our team</cyr-button></p>
                        }
                        @if (last) {
                          <div class="grid gap-1">
                            <h4 class="text-sm font-semibold">Related</h4>
                            <ul class="divide-y divide-border">
                              @for (question of entry.answer.related; track question) {
                                <li><cyr-button variant="ghost" [fluid]="true" buttonClass="!h-auto !justify-between !px-1 !py-2 !text-left !whitespace-normal" (pressed)="ask(question)">{{ question }}<span aria-hidden="true">+</span></cyr-button></li>
                              }
                            </ul>
                          </div>
                        }
                      }
                    </div>
                  </cyr-tab>
                  <cyr-tab [header]="'Sources' + (entry.answer ? ' (' + entry.answer.sources.length + ')' : '')" [disabled]="!entry.answer || entry.phase === 'searching'">
                    <ul class="grid gap-1 pt-4">
                      @for (source of entry.answer?.sources ?? []; track source.url; let i = $index) {
                        <li><a class="flex items-start gap-3 rounded-md p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [href]="source.url" target="_blank" rel="noopener"><span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold" aria-hidden="true">{{ i + 1 }}</span><span class="min-w-0"><span class="block font-medium">{{ source.title }}</span><span class="block text-sm text-muted-foreground">{{ source.description }}</span><span class="block truncate text-xs text-muted-foreground">{{ source.url }}</span></span></a></li>
                      }
                    </ul>
                  </cyr-tab>
                  <cyr-tab header="Steps">
                    <cyr-trace class="block pt-4" ariaLabel="What it did">
                      <cyr-trace-item [label]="'Searched ' + scopeName(entry.scope)" [status]="stepStatus(entry, 0)" [detail]="entry.answer ? entry.answer.searched + ' results' : entry.phase === 'done' ? 'No good match' : undefined" />
                      <cyr-trace-item label="Read the closest articles" [status]="stepStatus(entry, 1)" [detail]="entry.answer ? entry.answer.sources.length + ' used' : undefined" />
                      <cyr-trace-item label="Wrote the answer with citations" [status]="stepStatus(entry, 2)" />
                    </cyr-trace>
                  </cyr-tab>
                </cyr-tabs>
              </article>
            }
          </div>
        </div>
        <div class="mx-auto w-full max-w-3xl px-4 pb-3 pt-1">
          <cyr-prompt-input placeholder="Ask a follow-up" [(value)]="followUp" [status]="status()" (submitted)="ask($event.text)" (stop)="stop()" />
          <p class="mt-1.5 text-center text-xs text-muted-foreground">Answers are written from our docs and can be wrong. Check the linked article.</p>
        </div>
      }
    </div>

    <cyr-dialog width="30rem" header="Ask our team" [(visible)]="escalating">
      <form class="grid grid-cols-[minmax(0,1fr)] gap-4" novalidate (submit)="sendEscalation($event)">
        <p class="text-sm text-muted-foreground">We reply by email within a business day. Your question and the answer you got are attached, so you do not have to repeat yourself.</p>
        <cyr-textarea label="What do you need?" [rows]="4" [(value)]="escalation" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="escalating.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [disabled]="!escalation().trim()">Send</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-toast key="ai-search" />
  `,
})
export class AiSearchBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly injector = inject(Injector);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly box = viewChild<CyrInputTextComponent>('box');

  protected readonly scopes = ['All', 'Help center', 'API docs', 'Community'];
  protected readonly popular = POPULAR;
  protected readonly fallback = [ARTICLES['partial'], ARTICLES['invoice'], ARTICLES['rates']];
  protected readonly query = signal('');
  protected readonly followUp = signal('');
  protected readonly scope = signal('All');
  protected readonly entries = signal<Entry[]>([]);
  protected readonly recent = signal<string[]>(['Can I change an invoice after sending it?']);
  protected readonly escalating = signal(false);
  protected readonly escalation = signal('');
  private sequence = 0;
  private stopped = false;
  private alive = true;

  protected readonly status = computed<CyrPromptInputStatus>(() => {
    const phase = this.entries().at(-1)?.phase;
    if (phase === 'searching' || phase === 'reading') return 'submitted';
    return phase === 'writing' ? 'streaming' : 'ready';
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.alive = false));
  }

  protected slash(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.key !== '/' || this.entries().length || target.closest('input, textarea, [contenteditable]')) return;
    event.preventDefault();
    this.box()?.focus();
  }

  protected search(event: Event): void {
    event.preventDefault();
    void this.ask(this.query());
  }

  protected reset(): void {
    this.stop();
    this.entries.set([]);
    this.query.set('');
  }

  protected stop(): void {
    this.stopped = true;
  }

  protected scopeName(scope: string): string {
    return scope === 'All' ? 'all docs' : scope === 'API docs' ? 'the API docs' : `the ${scope.toLowerCase()}`;
  }

  protected async ask(question: string): Promise<void> {
    const text = question.trim();
    if (!text || this.status() !== 'ready') return;
    this.followUp.set('');
    this.recent.update((list) => [text, ...list.filter((item) => item !== text)].slice(0, 4));
    const found = ANSWERS.find((item) => item.match.test(text))?.answer ?? null;
    const entry: Entry = { id: ++this.sequence, question: text, scope: this.scope(), answer: found, phase: 'searching', shown: 0, vote: null, tab: 0 };
    this.entries.update((list) => [...list, entry]);
    this.scrollTo(entry.id);
    await this.write(entry.id, found);
  }

  protected async rewrite(entry: Entry): Promise<void> {
    if (this.status() !== 'ready' || !entry.answer) return;
    this.patch(entry.id, { phase: 'reading', shown: 0, vote: null, tab: 0 });
    await this.write(entry.id, entry.answer, true);
  }

  protected share(): void {
    void navigator.clipboard?.writeText(`https://help.acme.example/ask/${secureRandom(12)}`);
    this.toasts.show({ key: 'ai-search', title: 'Link copied', description: 'Anyone with it sees these questions and answers.', severity: 'success', life: 3000 });
  }

  protected openEscalate(question: string): void {
    this.escalation.set(question);
    this.escalating.set(true);
  }

  protected sendEscalation(event: Event): void {
    event.preventDefault();
    this.escalating.set(false);
    this.toasts.show({ key: 'ai-search', title: 'Sent to our team', description: 'You will get a reply by email within a business day.', severity: 'success', life: 3500 });
  }

  protected patch(id: number, change: Partial<Entry>): void {
    this.entries.update((list) => list.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));
  }

  protected partsUpTo(answer: Answer, budget: number): Part[] {
    const out: Part[] = [];
    let left = budget;
    for (const part of answer.parts) {
      if (left <= 0) break;
      const count = words(part.text);
      out.push(count <= left ? part : { ...part, text: part.text.split(/(\s+)/).slice(0, left * 2 + 1).join('') });
      left -= count;
    }
    return out;
  }

  protected plain(entry: Entry): string {
    const answer = entry.answer;
    if (!answer) return '';
    const text = answer.parts.map((part) => part.text).join('').trim();
    const links = answer.sources.map((source, i) => `[${i + 1}] ${source.title}: ${source.url}`).join('\n');
    return `${text}${answer.code ? '\n\n' + answer.code.code : ''}\n\n${links}`;
  }

  protected host(url: string): string {
    return new URL(url).host;
  }

  protected stepStatus(entry: Entry, step: number): CyrTraceStatus {
    if (entry.phase === 'done') return !entry.answer && step > 0 ? 'none' : 'done';
    if (entry.phase === 'stopped') return step < 2 ? 'done' : 'error';
    const at = (['searching', 'reading', 'writing'] as Phase[]).indexOf(entry.phase);
    return step < at ? 'done' : step === at ? 'running' : 'pending';
  }

  private async write(id: number, answer: Answer | null, again = false): Promise<void> {
    this.stopped = false;
    if (!again) {
      await wait(800);
      if (!this.alive) return;
      if (!answer || this.stopped) {
        this.patch(id, { phase: answer ? 'stopped' : 'done' });
        return;
      }
      this.patch(id, { phase: 'reading' });
    }
    await wait(900);
    if (!this.alive) return;
    if (this.stopped || !answer) {
      this.patch(id, { phase: 'stopped' });
      return;
    }
    this.patch(id, { phase: 'writing' });
    const total = answer.parts.reduce((sum, part) => sum + words(part.text), 0);
    for (let shown = 1; shown <= total; shown++) {
      if (!this.alive) return;
      if (this.stopped) {
        this.patch(id, { phase: 'stopped' });
        return;
      }
      await wait(28);
      this.patch(id, { shown });
    }
    this.patch(id, { phase: 'done' });
  }

  private scrollTo(id: number): void {
    afterNextRender(() => {
      this.scroller()?.nativeElement.querySelector(`#q-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, { injector: this.injector });
  }
}
