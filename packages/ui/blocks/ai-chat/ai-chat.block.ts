import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import {
  LucideArrowDown,
  LucideBrain,
  LucideChevronLeft,
  LucideChevronRight,
  LucideEllipsis,
  LucideFolder,
  LucideGlobe,
  LucideMenu,
  LucideMessageSquareDashed,
  LucideMic,
  LucidePanelLeft,
  LucidePencil,
  LucidePin,
  LucidePlay,
  LucideRefreshCw,
  LucideShare,
  LucideSquarePen,
  LucideThumbsDown,
  LucideThumbsUp,
  LucideVolume2,
  LucideVolumeX,
} from '@lucide/angular';
import {
  ConfirmationService,
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrCodeBlockComponent,
  CyrConfirmDialogComponent,
  CyrCopyComponent,
  CyrDialogComponent,
  CyrDrawerComponent,
  CyrInlineCitationComponent,
  CyrInputTextComponent,
  CyrKbdComponent,
  CyrMenuComponent,
  CyrPromptInputComponent,
  CyrReasoningComponent,
  CyrSourcesComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  CyrToolComponent,
  CyrTooltipDirective,
  type CyrPromptInputStatus,
  type CyrPromptInputSubmitEvent,
  type CyrSource,
  type CyrToolState,
} from '@ui';

/** A run of text with its formatting. */
interface Seg {
  text: string;
  bold?: boolean;
  code?: boolean;
  cite?: CyrSource[];
}

/** A block of an answer, already structured so it streams word by word. */
type Block =
  | { kind: 'p'; segs: Seg[] }
  | { kind: 'h'; text: string }
  | { kind: 'ul' | 'ol'; items: Seg[][] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'table'; head: string[]; rows: string[][] };

interface ToolRun {
  name: string;
  icon: string;
  state: CyrToolState;
  input: unknown;
  output?: unknown;
  detail?: string;
}

interface Reply {
  model: string;
  blocks: Block[];
  reasoning: string;
  seconds: number;
  tools: ToolRun[];
  sources: CyrSource[];
  status: 'thinking' | 'streaming' | 'done' | 'stopped';
  /** Words shown so far, to stream the blocks. */
  shown: number;
  feedback?: 'good' | 'bad';
}

interface Ask {
  text: string;
  files: string[];
}

interface Version {
  ask: Ask;
  replies: Reply[];
  active: number;
  /** The turns that came after this version, kept to come back to it. */
  tail: Pair[];
}

interface Pair {
  id: number;
  versions: Version[];
  active: number;
}

interface Conversation {
  id: number;
  title: string;
  pinned: boolean;
  project?: string;
  /** Days ago, to group the list. */
  age: number;
  pairs: Pair[];
}

/** A message and the chat it belongs to, so an answer reaches it whatever chat is open. */
interface Turn {
  chatId: number;
  pairId: number;
}

const MODELS = [
  { id: 'Acme 4 Fast', hint: 'Quick answers for everyday questions' },
  { id: 'Acme 4', hint: 'Best for most tasks' },
  { id: 'Acme 4 Reasoning', hint: 'Thinks longer on hard problems' },
];

const STARTERS = [
  { icon: 'code', title: 'Write a SQL query', prompt: 'Write a SQL query for the top 10 customers by revenue this year' },
  { icon: 'table', title: 'Compare plans', prompt: 'Compare our three plans for a team of 25 people' },
  { icon: 'mail', title: 'Draft a reply', prompt: 'Draft a reply to a customer asking for a refund after 40 days' },
  { icon: 'globe', title: 'Search the web', prompt: 'What are the new card payment rules in the EU this year?' },
];

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const p = (...segs: (string | Seg)[]): Block => ({ kind: 'p', segs: segs.map((s) => (typeof s === 'string' ? { text: s } : s)) });

const SQL_SOURCES: CyrSource[] = [];
const EU_SOURCES: CyrSource[] = [
  { url: 'https://finance.example.org/payments/strong-customer-authentication', title: 'Strong customer authentication, explained', description: 'Two of three factors for most online card payments.' },
  { url: 'https://news.example.com/2026/instant-payments-rules', title: 'Instant payments: what changes for merchants', description: 'Same fees as regular transfers, verification of the payee name.' },
  { url: 'https://help.example.com/payments/europe', title: 'Selling to customers in Europe', description: 'How the store handles authentication.' },
];

/** The answers this example knows; anything else gets a general one built from the question. */
function compose(question: string, model: string, web: boolean, think: boolean, variant: 'normal' | 'shorter' | 'longer'): Omit<Reply, 'status' | 'shown'> {
  const q = question.toLowerCase();
  const base = { model, feedback: undefined, tools: [] as ToolRun[], sources: [] as CyrSource[] };
  const thinkMore = think || model.includes('Reasoning');
  if (q.includes('sql') || q.includes('query')) {
    const blocks: Block[] = [
      p('Here is a query that sums the paid orders of each customer this year and keeps the top 10. It leaves out refunds so the totals match your payouts.'),
      { kind: 'code', lang: 'sql', code: `SELECT c.id,\n       c.name,\n       SUM(o.total) - COALESCE(SUM(r.amount), 0) AS revenue,\n       COUNT(DISTINCT o.id) AS orders\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nLEFT JOIN refunds r ON r.order_id = o.id\nWHERE o.status = 'paid'\n  AND o.created_at >= DATE_TRUNC('year', CURRENT_DATE)\nGROUP BY c.id, c.name\nORDER BY revenue DESC\nLIMIT 10;` },
    ];
    if (variant !== 'shorter') {
      blocks.push(
        { kind: 'h', text: 'What it does' },
        { kind: 'ul', items: [[{ text: 'Paid orders only', bold: true }, { text: ': drafts and cancelled orders do not count.' }], [{ text: 'Refunds subtracted', bold: true }, { text: ', with ' }, { text: 'COALESCE', code: true }, { text: ' so customers without refunds keep their total.' }], [{ text: 'This calendar year', bold: true }, { text: ', from January 1 in the time zone of the database.' }]] },
      );
    }
    if (variant === 'longer') {
      blocks.push({ kind: 'h', text: 'Example result' }, { kind: 'table', head: ['Customer', 'Revenue', 'Orders'], rows: [['Harbor Logistics', '$48,200', '12'], ['Northwind Traders', '$39,410', '9'], ['Orbit Labs', '$31,060', '7']] });
    }
    blocks.push(p('Want it by month, or limited to customers who joined this year?'));
    return { ...base, blocks, sources: SQL_SOURCES, seconds: thinkMore ? 9 : 3, reasoning: 'They want revenue per customer this year. Revenue should exclude refunds and unpaid orders, otherwise the top 10 would not match payouts. A LEFT JOIN on refunds keeps customers without refunds. Group by customer, order by the net total, limit 10.' };
  }
  if (q.includes('plan') || q.includes('compare')) {
    const blocks: Block[] = [
      p('For ', { text: '25 people', bold: true }, ', Free is out (up to 3) and the choice is between Team and Business:'),
      { kind: 'table', head: ['', 'Team', 'Business'], rows: [['Price per person, yearly', '$10 / month', '$20 / month'], ['Total for 25 people', '$3,000 / year', '$6,000 / year'], ['Automation runs', '5,000 / month', '50,000 / month'], ['Single sign-on', 'No', 'Yes'], ['Audit log', 'No', '1 year']] },
    ];
    if (variant !== 'shorter') blocks.push(p({ text: 'My suggestion:', bold: true }, ' start on Team. Move to Business only if you need single sign-on for your security review, or you go past 5,000 automation runs a month (you used 3,800 last month).'));
    return { ...base, blocks, seconds: thinkMore ? 7 : 2, reasoning: 'Free allows 3 people, so it does not fit. Compare Team and Business on price for 25 people and on the features that usually decide it: SSO, audit log and automation volume. Check their current usage before recommending.' };
  }
  if (q.includes('refund') || q.includes('reply') || q.includes('draft')) {
    const blocks: Block[] = [
      { kind: 'h', text: 'Subject: About your refund request' },
      p('Hi Marta,'),
      p('Thank you for writing, and I am sorry the chinos did not work out. Our return window is 30 days, and your order arrived 40 days ago, so I cannot refund it to your card.'),
      p('What I can do is offer ', { text: 'store credit for the full $59', bold: true }, ', which you can use right away on another size or anything else in the store. If you would like that, just reply to this email and I will send the code today.'),
      p('Best,', ' Avery'),
    ];
    if (variant === 'shorter') blocks.splice(2, 1, p('Our return window is 30 days and your order arrived 40 days ago, so I cannot refund it.'));
    return { ...base, blocks, seconds: thinkMore ? 6 : 2, reasoning: 'The policy is 30 days, they are at 40. Be warm, state the rule once, and offer a concrete alternative (store credit) so the reply does not end in a no.' };
  }
  if (web || q.includes('eu') || q.includes('rules') || q.includes('news')) {
    return {
      ...base,
      tools: [{ name: 'web_search', icon: 'globe', state: 'output-available', input: { query: question }, output: { results: 8, read: 3 }, detail: '1.8 s' }],
      sources: EU_SOURCES,
      blocks: [
        p('Two changes matter most for an online store:'),
        { kind: 'ol', items: [[{ text: 'Strong customer authentication', bold: true }, { text: ' still applies to most card payments: the customer confirms with two of three factors, usually the bank app.', cite: [EU_SOURCES[0]] }], [{ text: 'Instant transfers', bold: true }, { text: ' now cost the same as regular transfers, and the bank checks that the payee name matches the account before sending.', cite: [EU_SOURCES[1]] }]] },
        p({ text: 'Your checkout already asks for authentication when the bank requires it, so nothing changes for card payments in the store.', cite: [EU_SOURCES[2]] }),
      ],
      seconds: thinkMore ? 8 : 3,
      reasoning: 'Search for recent rules on card payments and transfers in the EU, keep what affects an online store, and check the store help center for how checkout already handles it.',
    };
  }
  const topic = question.replace(/[?.!]+$/, '');
  const blocks: Block[] = [
    p('Here is how I would approach ', { text: topic.length > 60 ? topic.slice(0, 60) + '…' : topic, bold: true }, ':'),
    { kind: 'ol', items: [[{ text: 'Start from the data you already have', bold: true }, { text: ' in the store: orders, customers and tickets usually answer most of it.' }], [{ text: 'Write down the decision', bold: true }, { text: ' you need to make, so the answer stays short.' }], [{ text: 'Check it with one person', bold: true }, { text: ' who deals with it every day before you change anything.' }]] },
  ];
  if (variant !== 'shorter') blocks.push(p('If you tell me more about the context, I can look up the numbers or draft the next step.'));
  return { ...base, blocks, seconds: thinkMore ? 5 : 1, reasoning: thinkMore ? 'The question is open. Give a short plan the person can act on, and offer to go deeper with their data.' : '' };
}

function seed(id: number, title: string, age: number, prompt: string, extra: Partial<Conversation> = {}): Conversation {
  const reply = compose(prompt, 'Acme 4', false, false, 'normal');
  const total = reply.blocks.reduce((sum, block) => sum + blockWords(block), 0);
  return { id, title, age, pinned: false, ...extra, pairs: [{ id: id * 100, active: 0, versions: [{ ask: { text: prompt, files: [] }, replies: [{ ...reply, status: 'done', shown: total }], active: 0, tail: [] }] }] };
}

function blockWords(block: Block): number {
  switch (block.kind) {
    case 'p':
      return block.segs.reduce((sum, seg) => sum + words(seg.text), 0);
    case 'h':
      return words(block.text);
    case 'ul':
    case 'ol':
      return block.items.reduce((sum, item) => sum + item.reduce((s, seg) => s + words(seg.text), 0), 0);
    default:
      return 8;
  }
}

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
 * A full assistant app for a team: conversations grouped by date with search, pins, rename, share and
 * delete; a model picker, temporary chats and a share link; answers with formatted text, code with copy,
 * tables, reasoning, web search with citations; editing a question and going back to earlier versions,
 * regenerating (also shorter or longer), feedback, read aloud and continuing a stopped answer; and a
 * composer with files, web search, longer thinking, dictation and a stop button.
 */
@Component({
  selector: 'app-ai-chat-block',
  imports: [
    NgTemplateOutlet,
    LucideArrowDown,
    LucideBrain,
    LucideChevronLeft,
    LucideChevronRight,
    LucideEllipsis,
    LucideFolder,
    LucideGlobe,
    LucideMenu,
    LucideMessageSquareDashed,
    LucideMic,
    LucidePanelLeft,
    LucidePencil,
    LucidePin,
    LucidePlay,
    LucideRefreshCw,
    LucideShare,
    LucideSquarePen,
    LucideThumbsDown,
    LucideThumbsUp,
    LucideVolume2,
    LucideVolumeX,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrCodeBlockComponent,
    CyrConfirmDialogComponent,
    CyrCopyComponent,
    CyrDialogComponent,
    CyrDrawerComponent,
    CyrInlineCitationComponent,
    CyrInputTextComponent,
    CyrKbdComponent,
    CyrMenuComponent,
    CyrPromptInputComponent,
    CyrReasoningComponent,
    CyrSourcesComponent,
    CyrTextareaComponent,
    CyrToastComponent,
    CyrToolComponent,
    CyrTooltipDirective,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6', '(keydown)': 'shortcut($event)' },
  template: `
    <div class="flex h-[44rem] overflow-hidden rounded-xl border border-border">
      @if (sidebar()) {
        <aside class="hidden w-64 shrink-0 flex-col border-r border-border bg-muted/40 md:flex" aria-label="Chats">
          <ng-container *ngTemplateOutlet="sideTpl" />
        </aside>
      }

      <section class="flex min-w-0 flex-1 flex-col" aria-labelledby="chat-title">
        <header class="flex items-center gap-1 border-b border-border px-2 py-2">
          <cyr-button class="md:hidden" size="icon" variant="ghost" ariaLabel="Open chats" (pressed)="drawer.set(true)"><svg lucideMenu size="18" /></cyr-button>
          <span class="hidden md:contents"><cyr-button size="icon" variant="ghost" [ariaLabel]="sidebar() ? 'Close the sidebar' : 'Open the sidebar'" [ariaPressed]="sidebar()" (pressed)="sidebar.set(!sidebar())"><svg lucidePanelLeft size="18" /></cyr-button></span>
          <cyr-button variant="ghost" ariaHaspopup="menu" (pressed)="modelMenu.toggle($event)">{{ model() }}<svg lucideChevronRight size="14" class="rotate-90" aria-hidden="true" /></cyr-button>
          <h2 id="chat-title" class="sr-only">{{ current()?.title ?? 'New chat' }}</h2>
          <div class="ml-auto flex items-center gap-1">
            @if (current() && !temporary()) {
              <cyr-button variant="ghost" (pressed)="openShare()"><svg lucideShare size="16" aria-hidden="true" />Share</cyr-button>
              <cyr-button size="icon" variant="ghost" ariaLabel="More for this chat" ariaHaspopup="menu" (pressed)="openChatMenu($event, current()!.id)"><svg lucideEllipsis size="18" /></cyr-button>
            } @else {
              <cyr-button variant="ghost" ariaLabel="Temporary chat" [ariaPressed]="temporary()" [cyrTooltip]="temporary() ? 'Turn off temporary chat' : 'Temporary chat: not saved, not used to learn'" (pressed)="toggleTemporary()">
                <svg lucideMessageSquareDashed size="16" aria-hidden="true" />{{ temporary() ? 'Temporary' : '' }}
              </cyr-button>
            }
          </div>
        </header>

        <div #scroller class="relative min-h-0 flex-1 overflow-y-auto" (scroll)="onScroll()">
          @if (!current() || !visiblePairs().length) {
            <div class="mx-auto grid h-full w-full max-w-2xl content-center gap-8 px-4 py-10">
              <div class="text-center">
                @if (temporary()) {
                  <p class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium"><svg lucideMessageSquareDashed size="12" aria-hidden="true" />Temporary chat</p>
                }
                <p class="text-2xl font-semibold tracking-tight">{{ temporary() ? 'This chat will not be saved' : 'Good morning, Avery' }}</p>
                <p class="mt-1 text-muted-foreground">{{ temporary() ? 'It disappears when you leave and is not used to improve the models.' : 'What are we working on today?' }}</p>
              </div>
              <ul class="grid gap-2 sm:grid-cols-2" aria-label="Suggestions">
                @for (starter of starters; track starter.title) {
                  <li>
                    <cyr-button variant="outline" [fluid]="true" buttonClass="!h-auto !flex-col !items-start !gap-0.5 !p-3 !text-left !whitespace-normal" (pressed)="send(starter.prompt, [])">
                      <span class="font-medium">{{ starter.title }}</span>
                      <span class="text-sm font-normal text-muted-foreground">{{ starter.prompt }}</span>
                    </cyr-button>
                  </li>
                }
              </ul>
            </div>
          } @else {
            <ol class="mx-auto grid w-full max-w-3xl gap-8 px-4 py-6" aria-label="Messages">
              @for (pair of visiblePairs(); track pair.id; let last = $last) {
                @let version = pair.versions[pair.active];
                @let reply = version.replies[version.active];
                <li class="grid justify-items-end gap-1.5" aria-label="You">
                  @if (editing() === pair.id) {
                    <form class="grid w-full max-w-xl gap-2 rounded-2xl bg-muted p-3" novalidate (submit)="saveEdit($event, pair)">
                      <cyr-textarea ariaLabel="Edit your message" [rows]="3" [autofocus]="true" [(value)]="editText" />
                      <div class="flex justify-end gap-2">
                        <cyr-button size="sm" variant="ghost" (pressed)="editing.set(null)">Cancel</cyr-button>
                        <cyr-button type="submit" size="sm" [disabled]="!editText().trim()">Send</cyr-button>
                      </div>
                    </form>
                  } @else {
                    @if (version.ask.files.length) {
                      <ul class="flex flex-wrap justify-end gap-1.5" aria-label="Attached files">
                        @for (file of version.ask.files; track file) { <li class="rounded-lg border border-border px-2.5 py-1 text-xs">{{ file }}</li> }
                      </ul>
                    }
                    <p class="max-w-xl whitespace-pre-wrap rounded-2xl bg-muted px-4 py-2.5">{{ version.ask.text }}</p>
                    <div class="flex items-center gap-0.5 text-muted-foreground">
                      @if (pair.versions.length > 1) {
                        <ng-container *ngTemplateOutlet="pager; context: { index: pair.active, count: pair.versions.length, label: 'message', pair: pair }" />
                      }
                      <cyr-copy ariaLabel="Copy your message" [value]="version.ask.text" />
                      <cyr-button size="icon" variant="ghost" ariaLabel="Edit your message" [disabled]="busy()" (pressed)="startEdit(pair)"><svg lucidePencil size="14" /></cyr-button>
                    </div>
                  }
                </li>

                <li class="grid gap-3" aria-label="Assistant">
                  @if (reply.reasoning) {
                    <cyr-reasoning [text]="reply.reasoning" [streaming]="reply.status === 'thinking'" [duration]="reply.status === 'thinking' ? undefined : reply.seconds" />
                  }
                  @for (tool of reply.tools; track $index) {
                    <cyr-tool [name]="tool.name" [icon]="tool.icon" [state]="tool.state" [input]="tool.input" [output]="tool.output" [detail]="tool.detail" />
                  }
                  @if (reply.status === 'thinking' && !reply.reasoning) {
                    <p class="flex items-center gap-2 text-sm text-muted-foreground"><span class="size-2 animate-pulse rounded-full bg-foreground motion-reduce:animate-none" aria-hidden="true"></span>Thinking…</p>
                  }
                  <div class="grid gap-3 leading-relaxed" [attr.aria-busy]="reply.status === 'streaming'">
                    @for (block of reply.blocks; track $index; let b = $index) {
                      @let from = start(reply, b);
                      @if (reply.shown > from) {
                        @switch (block.kind) {
                          @case ('h') { <h3 class="pt-1 text-base font-semibold">{{ cut(block.text, reply.shown - from) }}</h3> }
                          @case ('p') {
                            <p><ng-container *ngTemplateOutlet="segsTpl; context: { $implicit: block.segs, budget: reply.shown - from }" /></p>
                          }
                          @case ('ul') {
                            <ul class="grid list-disc gap-1 pl-5">
                              @for (item of block.items; track $index; let i = $index) {
                                @if (reply.shown - from > itemStart(block.items, i)) {
                                  <li><ng-container *ngTemplateOutlet="segsTpl; context: { $implicit: item, budget: reply.shown - from - itemStart(block.items, i) }" /></li>
                                }
                              }
                            </ul>
                          }
                          @case ('ol') {
                            <ol class="grid list-decimal gap-1 pl-5">
                              @for (item of block.items; track $index; let i = $index) {
                                @if (reply.shown - from > itemStart(block.items, i)) {
                                  <li><ng-container *ngTemplateOutlet="segsTpl; context: { $implicit: item, budget: reply.shown - from - itemStart(block.items, i) }" /></li>
                                }
                              }
                            </ol>
                          }
                          @case ('code') { <cyr-code-block [language]="block.lang" [title]="block.lang.toUpperCase()" [code]="block.code" [highlight]="true" /> }
                          @case ('table') {
                            <div class="overflow-x-auto rounded-lg border border-border">
                              <table class="w-full text-sm">
                                <thead><tr class="bg-muted/50 text-left">@for (cell of block.head; track $index) { <th scope="col" class="px-3 py-2 font-medium">{{ cell }}</th> }</tr></thead>
                                <tbody>@for (row of block.rows; track $index) { <tr class="border-t border-border">@for (cell of row; track $index; let c = $index) { @if (c === 0) { <th scope="row" class="px-3 py-2 text-left font-medium">{{ cell }}</th> } @else { <td class="px-3 py-2">{{ cell }}</td> } }</tr> }</tbody>
                              </table>
                            </div>
                          }
                        }
                      }
                    }
                    @if (reply.status === 'streaming') { <span class="inline-block h-4 w-1.5 animate-pulse bg-foreground motion-reduce:animate-none" aria-hidden="true"></span> }
                  </div>

                  @if (reply.status === 'done' && reply.sources.length) {
                    <cyr-sources [sources]="reply.sources" />
                  }
                  @if (reply.status === 'stopped') {
                    <div class="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>Stopped.</span>
                      <cyr-button size="sm" variant="outline" [disabled]="busy()" (pressed)="continueReply(pair)"><svg lucidePlay size="14" aria-hidden="true" />Continue</cyr-button>
                    </div>
                  }
                  @if (reply.status === 'done' || reply.status === 'stopped') {
                    <div class="flex flex-wrap items-center gap-0.5 text-muted-foreground">
                      @if (version.replies.length > 1) {
                        <ng-container *ngTemplateOutlet="pager; context: { index: version.active, count: version.replies.length, label: 'answer', pair: pair }" />
                      }
                      <cyr-copy ariaLabel="Copy the answer" [value]="plain(reply)" />
                      <cyr-button size="icon" variant="ghost" ariaLabel="Good answer" [ariaPressed]="reply.feedback === 'good'" (pressed)="rate(pair, 'good')">
                        <svg lucideThumbsUp size="14" [class.fill-current]="reply.feedback === 'good'" />
                      </cyr-button>
                      <cyr-button size="icon" variant="ghost" ariaLabel="Bad answer" [ariaPressed]="reply.feedback === 'bad'" (pressed)="rate(pair, 'bad')">
                        <svg lucideThumbsDown size="14" [class.fill-current]="reply.feedback === 'bad'" />
                      </cyr-button>
                      <cyr-button size="icon" variant="ghost" [ariaLabel]="speaking() === reply ? 'Stop reading aloud' : 'Read aloud'" [ariaPressed]="speaking() === reply" (pressed)="speak(reply)">
                        @if (speaking() === reply) { <svg lucideVolumeX size="14" /> } @else { <svg lucideVolume2 size="14" /> }
                      </cyr-button>
                      <cyr-button size="icon" variant="ghost" ariaLabel="Regenerate" ariaHaspopup="menu" [disabled]="busy()" (pressed)="openRegen($event, pair)"><svg lucideRefreshCw size="14" /></cyr-button>
                      <span class="ml-2 text-xs">{{ reply.model }}</span>
                    </div>
                  }
                </li>
              }
            </ol>
          }
          @if (awayFromEnd()) {
            <cyr-button class="sticky bottom-3 left-1/2 block w-fit -translate-x-1/2" size="icon" variant="outline" buttonClass="!rounded-full !shadow-md" ariaLabel="Scroll to the latest message" (pressed)="toEnd(true)"><svg lucideArrowDown size="16" /></cyr-button>
          }
        </div>

        <div class="mx-auto w-full max-w-3xl px-4 pb-3">
          <cyr-prompt-input
            #composer
            [placeholder]="temporary() ? 'Ask anything, nothing is saved' : 'Ask anything'"
            [(value)]="draft"
            [(files)]="files"
            [status]="status()"
            (submitted)="submit($event)"
            (stop)="stop()"
          >
            <div cyrPromptInputTools class="flex items-center gap-1">
              <cyr-button size="sm" [variant]="web() ? 'secondary' : 'ghost'" [ariaPressed]="web()" buttonClass="!rounded-full" ariaLabel="Search the web" (pressed)="web.set(!web())"><svg lucideGlobe size="14" aria-hidden="true" /><span class="hidden sm:inline">Search</span></cyr-button>
              <cyr-button size="sm" [variant]="think() ? 'secondary' : 'ghost'" [ariaPressed]="think()" buttonClass="!rounded-full" ariaLabel="Think longer" (pressed)="think.set(!think())"><svg lucideBrain size="14" aria-hidden="true" /><span class="hidden sm:inline">Think longer</span></cyr-button>
              <cyr-button size="icon" variant="ghost" buttonClass="!rounded-full" [ariaLabel]="listening() ? 'Stop dictation' : 'Dictate'" [ariaPressed]="listening()" (pressed)="dictate()"><svg lucideMic size="16" [class.text-red-600]="listening()" /></cyr-button>
            </div>
          </cyr-prompt-input>
          <p class="mt-2 text-center text-xs text-muted-foreground">Acme Assistant can make mistakes. Check important information.</p>
        </div>
      </section>
    </div>

    <ng-template #sideTpl>
      <div class="grid gap-1 p-2">
        <cyr-button variant="ghost" [fluid]="true" buttonClass="!justify-start" (pressed)="newChat()"><svg lucideSquarePen size="16" aria-hidden="true" /><span class="flex-1 text-left">New chat</span><span class="hidden lg:contents"><cyr-kbd>Ctrl Shift O</cyr-kbd></span></cyr-button>
        <cyr-input-text icon="search" size="sm" ariaLabel="Search chats" placeholder="Search chats" [(value)]="search" />
      </div>
      <nav class="min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label="Chat history">
        @if (!search()) {
          <h3 class="px-2 pb-1 pt-3 text-xs font-semibold text-muted-foreground">Projects</h3>
          <ul class="grid gap-0.5 text-sm">
            @for (project of projects; track project) {
              <li><a class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-background" href="#" (click)="$event.preventDefault()"><svg lucideFolder size="14" class="text-muted-foreground" aria-hidden="true" />{{ project }}</a></li>
            }
          </ul>
        }
        @for (group of groups(); track group.name) {
          <h3 class="px-2 pb-1 pt-4 text-xs font-semibold text-muted-foreground">{{ group.name }}</h3>
          <ul class="grid gap-0.5 text-sm">
            @for (chat of group.chats; track chat.id) {
              <li class="group relative">
                @if (renaming() === chat.id) {
                  <form class="px-1" (submit)="saveRename($event, chat.id)"><cyr-input-text size="sm" ariaLabel="Chat name" [autofocus]="true" [(value)]="renameText" (focusout)="saveRename($event, chat.id)" /></form>
                } @else {
                  <a class="flex items-center gap-2 rounded-md py-1.5 pl-2 pr-8" [class]="chat.id === currentId() ? 'bg-background font-medium shadow-sm' : 'hover:bg-background'" href="#" [attr.aria-current]="chat.id === currentId() ? 'page' : null" (click)="$event.preventDefault(); open(chat.id)">
                    @if (chat.pinned) { <svg lucidePin size="12" class="shrink-0 text-muted-foreground" aria-hidden="true" /> }
                    <span class="truncate">{{ chat.title }}</span>
                  </a>
                  <cyr-button class="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 focus-within:opacity-100 group-hover:opacity-100" size="icon" variant="ghost" buttonClass="!size-7" [ariaLabel]="'Options for ' + chat.title" ariaHaspopup="menu" (pressed)="openChatMenu($event, chat.id)"><svg lucideEllipsis size="14" /></cyr-button>
                }
              </li>
            }
          </ul>
        } @empty {
          <p class="px-2 py-4 text-sm text-muted-foreground">No chats match “{{ search() }}”.</p>
        }
      </nav>
      <div class="border-t border-border p-2">
        <cyr-button variant="ghost" [fluid]="true" buttonClass="!h-auto !justify-start !py-2" ariaHaspopup="menu" (pressed)="userMenu.toggle($event)">
          <cyr-avatar size="sm" initials="AC" />
          <span class="text-left text-sm"><span class="block font-medium">Avery Chen</span><span class="block text-xs font-normal text-muted-foreground">Team plan</span></span>
        </cyr-button>
      </div>
    </ng-template>

    <ng-template #segsTpl let-segs let-budget="budget">
      @for (seg of segsUpTo(segs, budget); track $index) {
        @if (seg.cite) {
          <cyr-inline-citation [sources]="seg.cite">{{ seg.text }}</cyr-inline-citation>
        } @else if (seg.code) {
          <code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{{ seg.text }}</code>
        } @else if (seg.bold) {
          <strong class="font-semibold">{{ seg.text }}</strong>
        } @else {
          {{ seg.text }}
        }
      }
    </ng-template>

    <ng-template #pager let-index="index" let-count="count" let-label="label" let-pair="pair">
      <span class="mr-1 flex items-center text-xs" role="group" [attr.aria-label]="'Versions of this ' + label">
        <cyr-button size="icon" variant="ghost" buttonClass="!size-7" [ariaLabel]="'Previous ' + label" [disabled]="index === 0 || busy()" (pressed)="page(pair, label, index - 1)"><svg lucideChevronLeft size="14" /></cyr-button>
        <span class="tabular-nums">{{ index + 1 }} / {{ count }}</span>
        <cyr-button size="icon" variant="ghost" buttonClass="!size-7" [ariaLabel]="'Next ' + label" [disabled]="index === count - 1 || busy()" (pressed)="page(pair, label, index + 1)"><svg lucideChevronRight size="14" /></cyr-button>
      </span>
    </ng-template>

    <cyr-drawer header="Chats" size="18rem" [(visible)]="drawer">
      <div class="-m-4 flex h-[calc(100%+2rem)] flex-col"><ng-container *ngTemplateOutlet="sideTpl" /></div>
    </cyr-drawer>

    <cyr-menu #modelMenu popup ariaLabel="Model" [items]="modelItems()" />
    <cyr-menu #chatMenu popup ariaLabel="Chat options" [items]="chatItems()" />
    <cyr-menu #regenMenu popup ariaLabel="Regenerate" [items]="regenItems()" />
    <cyr-menu #userMenu popup ariaLabel="Account" [items]="userItems" />

    <cyr-dialog width="30rem" header="Share this chat" [(visible)]="sharing">
      <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
        <p class="text-sm text-muted-foreground">Anyone with the link can read the chat up to now. Messages you send after sharing stay private.</p>
        @if (shareLink()) {
          <div class="flex items-center gap-2">
            <code class="min-w-0 flex-1 truncate rounded-md bg-muted px-3 py-2 text-sm">{{ shareLink() }}</code>
            <cyr-copy class="shrink-0" variant="outline" size="md" label="Copy link" copiedLabel="Copied" [value]="shareLink()" />
          </div>
          <cyr-checkbox label="Show my name on the shared page" [(value)]="shareName" />
        } @else {
          <cyr-button (pressed)="createLink()">Create link</cyr-button>
        }
      </div>
    </cyr-dialog>

    <cyr-dialog width="30rem" header="What went wrong?" [(visible)]="reporting">
      <form class="grid grid-cols-[minmax(0,1fr)] gap-4" novalidate (submit)="sendReport($event)">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Reasons">
          @for (reason of reasons; track reason) {
            <cyr-button size="sm" [variant]="picked().includes(reason) ? 'primary' : 'outline'" [ariaPressed]="picked().includes(reason)" buttonClass="!rounded-full" (pressed)="pick(reason)">{{ reason }}</cyr-button>
          }
        </div>
        <cyr-textarea label="Tell us more (optional)" [rows]="3" [(value)]="reportText" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="reporting.set(false)">Skip</cyr-button>
          <cyr-button type="submit">Send</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-confirm-dialog key="ai-chat" />
    <cyr-toast key="ai-chat" />
  `,
})
export class AiChatBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly injector = inject(Injector);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly composer = viewChild<CyrPromptInputComponent>('composer');
  private readonly chatMenu = viewChild.required<CyrMenuComponent>('chatMenu');
  private readonly regenMenu = viewChild.required<CyrMenuComponent>('regenMenu');

  protected readonly starters = STARTERS;
  protected readonly projects = ['Holiday campaign', 'Q1 hiring'];
  protected readonly reasons = ['Not true', 'Did not follow the request', 'Too long', 'Unsafe or offensive', 'Other'];
  protected readonly userItems = [{ label: 'Settings', icon: 'settings' }, { label: 'Help', icon: 'question' }, { separator: true }, { label: 'Sign out' }];

  protected readonly conversations = signal<Conversation[]>([
    seed(1, 'Top customers SQL', 0, 'Write a SQL query for the top 10 customers by revenue this year', { pinned: true }),
    seed(2, 'Refund reply after 40 days', 0, 'Draft a reply to a customer asking for a refund after 40 days'),
    seed(3, 'Team or Business plan?', 1, 'Compare our three plans for a team of 25 people'),
    seed(4, 'Holiday hours email', 4, 'Draft the email with our holiday opening hours', { project: 'Holiday campaign' }),
    seed(5, 'Interview questions for support', 12, 'Interview questions for a support lead', { project: 'Q1 hiring' }),
  ]);
  protected readonly currentId = signal<number | null>(1);
  protected readonly model = signal('Acme 4');
  protected readonly temporary = signal(false);
  protected readonly sidebar = signal(true);
  protected readonly drawer = signal(false);
  protected readonly search = signal('');
  protected readonly draft = signal('');
  protected readonly files = signal<readonly File[]>([]);
  protected readonly web = signal(false);
  protected readonly think = signal(false);
  protected readonly listening = signal(false);
  protected readonly status = signal<CyrPromptInputStatus>('ready');
  protected readonly editing = signal<number | null>(null);
  protected readonly editText = signal('');
  protected readonly renaming = signal<number | null>(null);
  protected readonly renameText = signal('');
  protected readonly menuChat = signal<number | null>(null);
  protected readonly regenPair = signal<Pair | null>(null);
  protected readonly awayFromEnd = signal(false);
  protected readonly speaking = signal<Reply | null>(null);
  protected readonly sharing = signal(false);
  protected readonly shareLink = signal('');
  protected readonly shareName = signal(false);
  protected readonly reporting = signal(false);
  protected readonly picked = signal<string[]>([]);
  protected readonly reportText = signal('');
  /** The answer being written; the steps of any other one end as soon as they see it changed. */
  private active: Turn | null = null;
  private recognition: SpeechLike | null = null;
  private sequence = 1000;
  private follow = true;

  protected readonly busy = computed(() => this.status() !== 'ready');
  protected readonly current = computed(() => this.conversations().find((chat) => chat.id === this.currentId()) ?? null);
  protected readonly visiblePairs = computed(() => this.current()?.pairs ?? []);

  protected readonly groups = computed(() => {
    const query = this.search().trim().toLowerCase();
    const list = this.conversations().filter((chat) => !query || chat.title.toLowerCase().includes(query) || chat.pairs.some((pair) => pair.versions.some((v) => v.ask.text.toLowerCase().includes(query))));
    const groups = [
      { name: 'Pinned', chats: list.filter((chat) => chat.pinned) },
      { name: 'Today', chats: list.filter((chat) => !chat.pinned && chat.age === 0) },
      { name: 'Yesterday', chats: list.filter((chat) => !chat.pinned && chat.age === 1) },
      { name: 'Previous 7 days', chats: list.filter((chat) => !chat.pinned && chat.age > 1 && chat.age <= 7) },
      { name: 'Older', chats: list.filter((chat) => !chat.pinned && chat.age > 7) },
    ];
    return groups.filter((group) => group.chats.length);
  });

  protected readonly modelItems = computed(() =>
    MODELS.map((item) => ({ label: `${item.id} · ${item.hint}`, icon: item.id === this.model() ? 'check' : 'circle', itemClass: item.id === this.model() ? '' : '[&_cyr-builtin-icon]:invisible', command: () => this.model.set(item.id) })),
  );

  protected readonly chatItems = computed(() => {
    const chat = this.conversations().find((item) => item.id === this.menuChat());
    if (!chat) return [];
    return [
      { label: 'Share', icon: 'external-link', command: () => { this.open(chat.id); this.openShare(); } },
      { label: 'Rename', icon: 'pencil', command: () => this.startRename(chat) },
      { label: chat.pinned ? 'Unpin' : 'Pin', icon: 'bookmark', command: () => this.patchChat(chat.id, { pinned: !chat.pinned }) },
      { separator: true },
      { label: 'Delete', icon: 'trash', itemClass: 'text-destructive', command: () => this.remove(chat) },
    ];
  });

  protected readonly regenItems = computed(() => {
    const pair = this.regenPair();
    if (!pair) return [];
    return [
      { label: 'Try again', icon: 'refresh', command: () => this.regenerate(pair, 'normal') },
      { label: 'Make it shorter', icon: 'minimize', command: () => this.regenerate(pair, 'shorter') },
      { label: 'Make it longer', icon: 'maximize', command: () => this.regenerate(pair, 'longer') },
      { separator: true },
      ...MODELS.filter((item) => item.id !== this.model()).map((item) => ({ label: `Try with ${item.id}`, command: () => this.regenerate(pair, 'normal', item.id) })),
    ];
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.active = null;
      this.recognition?.stop();
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    });
  }

  // Keyboard

  protected shortcut(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'o') {
      event.preventDefault();
      this.newChat();
    } else if (event.key === 'Escape' && this.busy()) {
      this.stop();
    }
  }

  // Sidebar

  protected newChat(): void {
    this.stop();
    this.currentId.set(null);
    this.drawer.set(false);
    afterNextRender(() => this.composer()?.focus(), { injector: this.injector });
  }

  protected open(id: number): void {
    if (id !== this.currentId()) this.stop();
    this.temporary.set(false);
    this.currentId.set(id);
    this.drawer.set(false);
    this.toEnd(false);
  }

  protected toggleTemporary(): void {
    this.stop();
    this.temporary.set(!this.temporary());
    this.currentId.set(null);
  }

  protected openChatMenu(event: Event, id: number): void {
    this.menuChat.set(id);
    this.chatMenu().toggle(event);
  }

  protected startRename(chat: Conversation): void {
    this.renameText.set(chat.title);
    this.renaming.set(chat.id);
    this.sidebar.set(true);
  }

  protected saveRename(event: Event, id: number): void {
    event.preventDefault();
    if (this.renaming() !== id) return;
    const title = this.renameText().trim();
    if (title) this.patchChat(id, { title });
    this.renaming.set(null);
  }

  private remove(chat: Conversation): void {
    this.confirmation.confirm({
      key: 'ai-chat',
      header: 'Delete this chat?',
      message: `“${chat.title}” and its shared link are deleted for good.`,
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonClass: 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => {
        if (this.active?.chatId === chat.id) this.stop();
        this.conversations.update((list) => list.filter((item) => item.id !== chat.id));
        if (this.currentId() === chat.id) this.currentId.set(null);
      },
    });
  }

  // Share and feedback

  protected openShare(): void {
    this.shareLink.set('');
    this.sharing.set(true);
  }

  protected createLink(): void {
    this.shareLink.set(`https://chat.acme.example/share/${secureRandom(12)}`);
  }

  protected rate(pair: Pair, feedback: 'good' | 'bad'): void {
    const reply = this.activeReply(pair);
    const next = reply.feedback === feedback ? undefined : feedback;
    this.patchReply({ chatId: this.currentId()!, pairId: pair.id }, { feedback: next });
    if (next === 'bad') {
      this.picked.set([]);
      this.reportText.set('');
      this.reporting.set(true);
    } else if (next === 'good') {
      this.toasts.show({ key: 'ai-chat', title: 'Thanks for the feedback', severity: 'success', life: 2500 });
    }
  }

  protected pick(reason: string): void {
    this.picked.update((list) => (list.includes(reason) ? list.filter((item) => item !== reason) : [...list, reason]));
  }

  protected sendReport(event: Event): void {
    event.preventDefault();
    this.reporting.set(false);
    this.toasts.show({ key: 'ai-chat', title: 'Thanks, we will look at it', description: 'Feedback helps improve the answers.', severity: 'success', life: 3000 });
  }

  protected speak(reply: Reply): void {
    if (typeof speechSynthesis === 'undefined') {
      this.toasts.show({ key: 'ai-chat', title: 'Read aloud is not available', description: 'This browser cannot speak text.', severity: 'info', life: 3000 });
      return;
    }
    speechSynthesis.cancel();
    if (this.speaking() === reply) {
      this.speaking.set(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(this.plain(reply));
    utterance.onend = () => this.speaking.set(null);
    this.speaking.set(reply);
    speechSynthesis.speak(utterance);
  }

  protected dictate(): void {
    const Recognition = (globalThis as unknown as { SpeechRecognition?: new () => SpeechLike; webkitSpeechRecognition?: new () => SpeechLike }).SpeechRecognition ?? (globalThis as unknown as { webkitSpeechRecognition?: new () => SpeechLike }).webkitSpeechRecognition;
    if (!Recognition) {
      this.toasts.show({ key: 'ai-chat', title: 'Dictation is not available', description: 'This browser cannot turn speech into text.', severity: 'info', life: 3000 });
      return;
    }
    if (this.recognition) {
      // Turns the microphone off; what was said until now still reaches the draft.
      this.recognition.stop();
      this.endDictation();
      return;
    }
    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.onresult = (event) => this.draft.set((this.draft() + ' ' + event.results[0][0].transcript).trim());
    recognition.onend = () => {
      if (this.recognition === recognition) this.endDictation();
    };
    this.recognition = recognition;
    this.listening.set(true);
    recognition.start();
  }

  private endDictation(): void {
    this.recognition = null;
    this.listening.set(false);
  }

  // Messages

  protected submit(event: CyrPromptInputSubmitEvent): void {
    void this.send(event.text, event.files.map((file) => file.name));
  }

  protected async send(text: string, files: string[]): Promise<void> {
    const question = text.trim();
    if (!question || this.busy()) return;
    this.draft.set('');
    this.files.set([]);
    let id = this.currentId();
    if (id === null) {
      id = ++this.sequence;
      const title = question.length > 42 ? question.slice(0, 42) + '…' : question;
      const chat: Conversation = { id, title, age: 0, pinned: false, pairs: [] };
      this.conversations.update((list) => (this.temporary() ? [...list, { ...chat, age: -1 }] : [chat, ...list]));
      this.currentId.set(id);
    }
    const pair: Pair = { id: ++this.sequence, active: 0, versions: [{ ask: { text: question, files }, replies: [], active: 0, tail: [] }] };
    this.updatePairs(id, (pairs) => [...pairs, pair]);
    this.follow = true;
    await this.answer({ chatId: id, pairId: pair.id }, question, 'normal', this.model());
  }

  protected startEdit(pair: Pair): void {
    this.editText.set(pair.versions[pair.active].ask.text);
    this.editing.set(pair.id);
  }

  protected async saveEdit(event: Event, pair: Pair): Promise<void> {
    event.preventDefault();
    const text = this.editText().trim();
    if (!text) return;
    this.stop();
    this.editing.set(null);
    const chatId = this.currentId()!;
    this.updatePairs(chatId, (pairs) => {
      const index = pairs.findIndex((item) => item.id === pair.id);
      const live = pairs[index];
      const versions = live.versions.map((v, i) => (i === live.active ? { ...v, tail: pairs.slice(index + 1) } : v));
      const next: Pair = { ...live, versions: [...versions, { ask: { text, files: live.versions[live.active].ask.files }, replies: [], active: 0, tail: [] }], active: versions.length };
      return [...pairs.slice(0, index), next];
    });
    await this.answer({ chatId, pairId: pair.id }, text, 'normal', this.model());
  }

  protected page(pair: Pair, kind: string, index: number): void {
    if (kind === 'message') this.goVersion(pair, index);
    else this.goReply(pair, index);
  }

  protected goVersion(pair: Pair, index: number): void {
    this.updatePairs(this.currentId()!, (pairs) => {
      const at = pairs.findIndex((item) => item.id === pair.id);
      const live = pairs[at];
      const versions = live.versions.map((v, i) => (i === live.active ? { ...v, tail: pairs.slice(at + 1) } : v));
      return [...pairs.slice(0, at), { ...live, versions, active: index }, ...versions[index].tail];
    });
  }

  protected goReply(pair: Pair, index: number): void {
    this.updatePair({ chatId: this.currentId()!, pairId: pair.id }, (live) => ({ ...live, versions: live.versions.map((v, i) => (i === live.active ? { ...v, active: index } : v)) }));
  }

  protected openRegen(event: Event, pair: Pair): void {
    this.regenPair.set(pair);
    this.regenMenu().toggle(event);
  }

  protected async regenerate(pair: Pair, variant: 'normal' | 'shorter' | 'longer', model = this.model()): Promise<void> {
    if (this.busy()) return;
    await this.answer({ chatId: this.currentId()!, pairId: pair.id }, pair.versions[pair.active].ask.text, variant, model);
  }

  protected async continueReply(pair: Pair): Promise<void> {
    if (this.busy()) return;
    const reply = this.activeReply(pair);
    await this.stream({ chatId: this.currentId()!, pairId: pair.id }, reply.shown, this.total(reply));
  }

  /** Stops the answer at once, so its chat and any other one can go on; a search that did not finish is dropped. */
  protected stop(): void {
    const turn = this.active;
    if (!turn) return;
    this.active = null;
    this.patchReply(turn, (reply) => ({ status: 'stopped', tools: reply.tools.filter((tool) => tool.state === 'output-available') }));
    this.status.set('ready');
  }

  private async answer(turn: Turn, question: string, variant: 'normal' | 'shorter' | 'longer', model: string): Promise<void> {
    this.active = turn;
    const body = compose(question, model, this.web(), this.think(), variant);
    const reply: Reply = { ...body, reasoning: '', tools: [], status: 'thinking', shown: 0 };
    this.updatePair(turn, (pair) => ({
      ...pair,
      versions: pair.versions.map((v, i) => (i === pair.active ? { ...v, replies: [...v.replies, reply], active: v.replies.length } : v)),
    }));
    this.status.set('submitted');
    this.toEnd(false);
    for (const word of body.reasoning.split(' ').filter(Boolean)) {
      await wait(18);
      if (this.active !== turn) return;
      this.patchReply(turn, (live) => ({ reasoning: `${live.reasoning} ${word}`.trim() }));
    }
    for (const tool of body.tools) {
      this.patchReply(turn, (live) => ({ tools: [...live.tools, { ...tool, state: 'input-available', output: undefined }] }));
      await wait(1200);
      if (this.active !== turn) return;
      this.patchReply(turn, (live) => ({ tools: live.tools.map((item) => (item.name === tool.name ? tool : item)) }));
    }
    await this.stream(turn, 0, this.total(reply));
  }

  private async stream(turn: Turn, from: number, total: number): Promise<void> {
    this.active = turn;
    this.patchReply(turn, { status: 'streaming' });
    this.status.set('streaming');
    for (let shown = from + 1; shown <= total; shown++) {
      await wait(22);
      if (this.active !== turn) return;
      this.patchReply(turn, { shown });
      if (this.follow) this.toEnd(false);
    }
    this.active = null;
    this.patchReply(turn, { status: 'done', shown: total });
    this.status.set('ready');
  }

  // Rendering helpers

  protected start(reply: Reply, index: number): number {
    return reply.blocks.slice(0, index).reduce((sum, block) => sum + blockWords(block), 0);
  }

  protected itemStart(items: Seg[][], index: number): number {
    return items.slice(0, index).reduce((sum, item) => sum + item.reduce((s, seg) => s + words(seg.text), 0), 0);
  }

  protected cut(text: string, budget: number): string {
    return text.split(/\s+/).slice(0, Math.max(0, budget)).join(' ');
  }

  protected segsUpTo(segs: Seg[], budget: number): Seg[] {
    const out: Seg[] = [];
    let left = budget;
    for (const seg of segs) {
      if (left <= 0) break;
      const count = words(seg.text);
      if (count <= left) {
        out.push(seg);
        left -= count;
      } else {
        out.push({ ...seg, text: seg.text.split(/(\s+)/).slice(0, left * 2).join('') });
        left = 0;
      }
    }
    return out;
  }

  protected plain(reply: Reply): string {
    const segs = (list: Seg[]) => list.map((seg) => seg.text).join('');
    return reply.blocks
      .map((block) => {
        switch (block.kind) {
          case 'p':
            return segs(block.segs);
          case 'h':
            return block.text;
          case 'ul':
          case 'ol':
            return block.items.map((item, i) => `${block.kind === 'ol' ? i + 1 + '.' : '-'} ${segs(item)}`).join('\n');
          case 'code':
            return '```' + block.lang + '\n' + block.code + '\n```';
          default:
            return [block.head.join(' | '), ...block.rows.map((row) => row.join(' | '))].join('\n');
        }
      })
      .join('\n\n');
  }

  protected onScroll(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    const away = el.scrollHeight - el.scrollTop - el.clientHeight > 120;
    this.awayFromEnd.set(away);
    this.follow = !away;
  }

  protected toEnd(smooth: boolean): void {
    afterNextRender(() => {
      const el = this.scroller()?.nativeElement;
      el?.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
      if (smooth) this.follow = true;
    }, { injector: this.injector });
  }

  private total(reply: Reply): number {
    return reply.blocks.reduce((sum, block) => sum + blockWords(block), 0);
  }

  // State helpers

  private activeReply(pair: Pair): Reply {
    const version = pair.versions[pair.active];
    return version.replies[version.active];
  }

  private patchChat(id: number, change: Partial<Conversation>): void {
    this.conversations.update((list) => list.map((chat) => (chat.id === id ? { ...chat, ...change } : chat)));
  }

  private updatePairs(chatId: number, change: (pairs: Pair[]) => Pair[]): void {
    this.conversations.update((list) => list.map((chat) => (chat.id === chatId ? { ...chat, pairs: change(chat.pairs) } : chat)));
  }

  private updatePair({ chatId, pairId }: Turn, change: (pair: Pair) => Pair): void {
    this.updatePairs(chatId, (pairs) => pairs.map((pair) => (pair.id === pairId ? change(pair) : pair)));
  }

  private patchReply(turn: Turn, change: Partial<Reply> | ((reply: Reply) => Partial<Reply>)): void {
    this.updatePair(turn, (pair) => ({
      ...pair,
      versions: pair.versions.map((v, i) => (i === pair.active ? { ...v, replies: v.replies.map((r, j) => (j === v.active ? { ...r, ...(typeof change === 'function' ? change(r) : change) } : r)) } : v)),
    }));
  }
}

/** The part of the speech recognition API this block uses. */
interface SpeechLike {
  lang: string;
  onresult: (event: { results: { 0: { 0: { transcript: string } } } }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
}
