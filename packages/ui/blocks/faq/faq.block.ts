import { Component, computed, signal } from '@angular/core';
import { LucideMessageCircle, LucideSearchX, LucideThumbsDown, LucideThumbsUp } from '@lucide/angular';
import { CyrAccordionComponent, CyrAccordionItemComponent, CyrButtonComponent, CyrInputTextComponent, CyrSelectButtonComponent } from '@ui';

interface Question {
  id: string;
  topic: 'Billing' | 'Product' | 'Security';
  question: string;
  answer: string;
}

const QUESTIONS: Question[] = [
  { id: 'trial', topic: 'Billing', question: 'What happens when the free trial ends?', answer: 'You choose a plan or your workspace moves to Free. Nothing is deleted: projects over the Free limits become read-only until you upgrade.' },
  { id: 'seats', topic: 'Billing', question: 'Do I pay for guests?', answer: 'No. Guests can see and comment on the projects you share with them at no cost. Only members who can create and edit work take a paid seat.' },
  { id: 'change', topic: 'Billing', question: 'Can I change plans or cancel at any time?', answer: 'Yes. Upgrades apply right away and are prorated. Downgrades and cancellations take effect at the end of the period you already paid for.' },
  { id: 'invoice', topic: 'Billing', question: 'Can you send an invoice instead of charging a card?', answer: 'On yearly Business plans and above, yes. Contact sales and we set up invoicing with 30-day terms.' },
  { id: 'import', topic: 'Product', question: 'Can I bring my tasks from spreadsheets or another tool?', answer: 'Yes. Import a CSV file and match its columns to fields. Most teams move everything in an afternoon.' },
  { id: 'offline', topic: 'Product', question: 'Does it work without a connection?', answer: 'The mobile apps keep your recent projects on the device and send your changes when the connection returns.' },
  { id: 'api', topic: 'Product', question: 'Is there an API?', answer: 'Yes, on every paid plan, with webhooks for the events you choose. Keys are managed in Settings, API.' },
  { id: 'data', topic: 'Security', question: 'Where is my data stored?', answer: 'In data centers in the United States by default. Enterprise plans can keep data in the European Union instead.' },
  { id: 'sso', topic: 'Security', question: 'Do you support single sign-on?', answer: 'Business and Enterprise plans support single sign-on through any identity provider that speaks SAML or OpenID Connect.' },
  { id: 'export', topic: 'Security', question: 'Can I get all my data out?', answer: 'Yes. Admins can export every project, task, comment and file at any time, as CSV and JSON, from Settings, Data.' },
];

/**
 * Frequent questions that people can actually search: by topic or by words in the question and the
 * answer, with the count of matches, answers that ask whether they helped, and a way to reach a person
 * when nothing matches.
 */
@Component({
  selector: 'app-faq-block',
  imports: [LucideMessageCircle, LucideSearchX, LucideThumbsDown, LucideThumbsUp, CyrAccordionComponent, CyrAccordionItemComponent, CyrButtonComponent, CyrInputTextComponent, CyrSelectButtonComponent],
  host: { class: 'block bg-background px-4 py-16 text-foreground sm:px-6 sm:py-20' },
  template: `
    <section class="mx-auto grid w-full max-w-3xl gap-8" aria-labelledby="faq-title">
      <div class="text-center">
        <h2 id="faq-title" class="text-3xl font-semibold tracking-tight sm:text-4xl">Frequently asked questions</h2>
        <p class="mt-3 text-muted-foreground">Quick answers about plans, the product and your data.</p>
      </div>

      <div class="grid gap-3">
        <cyr-input-text icon="search" ariaLabel="Search the questions" placeholder="Search, for example “guests” or “export”" [(value)]="query" />
        <div class="flex flex-wrap items-center justify-between gap-3">
          <cyr-select-button ariaLabel="Topic" [allowEmpty]="false" [options]="topics" [(value)]="topic" />
          <p class="text-sm text-muted-foreground" aria-live="polite">{{ shown().length }} {{ shown().length === 1 ? 'question' : 'questions' }}</p>
        </div>
      </div>

      <div class="min-h-[24rem]">
        @if (shown().length) {
          <cyr-accordion [(value)]="open">
            @for (item of shown(); track item.id) {
              <cyr-accordion-item [value]="item.id" [header]="item.question">
                <p class="text-muted-foreground">{{ item.answer }}</p>
                <div class="mt-3 flex items-center gap-2 text-sm" aria-live="polite">
                  @if (votes()[item.id]) {
                    <span class="text-muted-foreground">{{ votes()[item.id] === 'up' ? 'Thanks for telling us.' : 'Thanks. We will make this answer clearer.' }}</span>
                  } @else {
                    <span class="text-muted-foreground">Did this help?</span>
                    <cyr-button size="icon" variant="ghost" [ariaLabel]="'Yes, it helped: ' + item.question" (pressed)="vote(item.id, 'up')"><svg lucideThumbsUp size="16" /></cyr-button>
                    <cyr-button size="icon" variant="ghost" [ariaLabel]="'No, it did not help: ' + item.question" (pressed)="vote(item.id, 'down')"><svg lucideThumbsDown size="16" /></cyr-button>
                  }
                </div>
              </cyr-accordion-item>
            }
          </cyr-accordion>
        } @else {
          <div class="grid justify-items-center gap-3 rounded-xl border border-dashed border-border p-10 text-center">
            <svg lucideSearchX size="24" class="text-muted-foreground" aria-hidden="true" />
            <p class="font-medium">No question matches “{{ query() }}”</p>
            <p class="text-sm text-muted-foreground">Ask us instead. A person answers within a business day.</p>
          </div>
        }
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-muted p-6">
        <div>
          <p class="font-medium">Still have a question?</p>
          <p class="text-sm text-muted-foreground">Our team answers Monday to Friday, 8 AM to 6 PM Pacific Time.</p>
        </div>
        <cyr-button variant="outline"><svg lucideMessageCircle size="16" aria-hidden="true" />Chat with us</cyr-button>
      </div>
    </section>
  `,
})
export class FaqBlock {
  protected readonly topics = ['All', 'Billing', 'Product', 'Security'];
  protected readonly topic = signal('All');
  protected readonly query = signal('');
  protected readonly open = signal<string | null>('trial');
  protected readonly votes = signal<Record<string, 'up' | 'down'>>({});

  protected readonly shown = computed(() => {
    const words = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    return QUESTIONS.filter(
      (item) =>
        (this.topic() === 'All' || item.topic === this.topic()) &&
        words.every((word) => `${item.question} ${item.answer}`.toLowerCase().includes(word)),
    );
  });

  protected vote(id: string, value: 'up' | 'down'): void {
    this.votes.update((votes) => ({ ...votes, [id]: value }));
  }
}
