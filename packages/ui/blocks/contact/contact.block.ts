import { Component, computed, signal } from '@angular/core';
import { FormField, email, form, required, submit, validate } from '@angular/forms/signals';
import { LucideBookOpen, LucideCircleCheck, LucideClock, LucideMail, LucideMapPin } from '@lucide/angular';
import { CyrButtonComponent, CyrCheckboxComponent, CyrInputTextComponent, CyrSelectButtonComponent, CyrSelectComponent, CyrTextareaComponent } from '@ui';

type Topic = 'sales' | 'support' | 'partners';

interface Message {
  name: string;
  email: string;
  company: string;
  size: string;
  account: string;
  message: string;
  consent: boolean;
}

const MAX = 1000;

/**
 * A contact page that routes the message: sales, support or partnerships change the fields asked and
 * the promised reply time, support points to the help center first, the form validates in place with
 * a character count, and the sent state says who answers and when. Offices and hours sit beside it.
 */
@Component({
  selector: 'app-contact-block',
  imports: [FormField, LucideBookOpen, LucideCircleCheck, LucideClock, LucideMail, LucideMapPin, CyrButtonComponent, CyrCheckboxComponent, CyrInputTextComponent, CyrSelectButtonComponent, CyrSelectComponent, CyrTextareaComponent],
  host: { class: 'block bg-background px-4 py-16 text-foreground sm:px-6 sm:py-20' },
  template: `
    <section class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]" aria-labelledby="contact-title">
      <div class="grid content-start gap-8">
        <div>
          <h2 id="contact-title" class="text-3xl font-semibold tracking-tight sm:text-4xl">Talk to us</h2>
          <p class="mt-3 text-muted-foreground">Tell us what you need and the right team answers.</p>
        </div>

        @if (sent()) {
          <div class="grid justify-items-start gap-3 rounded-xl border border-border p-8" role="status">
            <svg lucideCircleCheck size="32" class="text-green-600 dark:text-green-400" aria-hidden="true" />
            <p class="text-lg font-semibold">Thanks, {{ model().name.split(' ')[0] }}. Your message is with {{ team().name }}.</p>
            <p class="text-muted-foreground">{{ team().reply }} A copy went to {{ model().email }}.</p>
            <cyr-button variant="outline" (pressed)="reset()">Send another message</cyr-button>
          </div>
        } @else {
          <form class="grid gap-5" novalidate (submit)="send($event)">
            <div class="grid gap-2">
              <span id="topic-label" class="text-sm font-medium">What is it about?</span>
              <cyr-select-button ariaLabelledBy="topic-label" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="topics" [(value)]="topic" />
              <p class="text-sm text-muted-foreground">{{ team().reply }}</p>
            </div>

            @if (topic() === 'support') {
              <a class="flex items-center gap-3 rounded-lg bg-muted px-4 py-3 text-sm hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
                <svg lucideBookOpen size="18" class="shrink-0" aria-hidden="true" />
                <span><span class="font-medium">Most questions are answered in the help center.</span> <span class="text-muted-foreground">Search it first, it is faster.</span></span>
              </a>
            }

            <div class="grid gap-4 sm:grid-cols-2">
              <cyr-input-text label="Full name" autocomplete="name" [formField]="contactForm.name" />
              <cyr-input-text label="Work email" type="email" autocomplete="email" [formField]="contactForm.email" />
              @if (topic() === 'sales') {
                <cyr-input-text label="Company" autocomplete="organization" [formField]="contactForm.company" />
                <cyr-select label="Team size" placeholder="Choose a size" [options]="sizes" [formField]="contactForm.size" />
              } @else if (topic() === 'support') {
                <cyr-input-text class="sm:col-span-2" label="Workspace address" placeholder="acme.example.com/your-team" helpText="So we can look at your account. We never change anything without asking." [formField]="contactForm.account" />
              } @else {
                <cyr-input-text class="sm:col-span-2" label="Company" autocomplete="organization" [formField]="contactForm.company" />
              }
            </div>

            <div>
              <cyr-textarea label="Message" [rows]="5" [placeholder]="team().placeholder" [formField]="contactForm.message" />
              <p class="mt-1.5 text-right text-xs" [class.text-destructive]="model().message.length > max" [class.text-muted-foreground]="model().message.length <= max">{{ model().message.length }} / {{ max }}</p>
            </div>

            <cyr-checkbox [formField]="contactForm.consent">
              <span class="text-sm">Send me product news once a month. <span class="text-muted-foreground">Optional.</span></span>
            </cyr-checkbox>

            <div class="flex flex-wrap items-center gap-4">
              <cyr-button type="submit" size="lg" [loading]="sending()">Send message</cyr-button>
              <p class="text-xs text-muted-foreground">We use your details only to answer you. See the privacy policy.</p>
            </div>
          </form>
        }
      </div>

      <aside class="grid content-start gap-6 text-sm" aria-label="Other ways to reach us">
        <div class="grid gap-2 rounded-xl border border-border p-5">
          <p class="flex items-center gap-2 font-semibold"><svg lucideMail size="16" aria-hidden="true" />Email</p>
          <p><span class="text-muted-foreground">Sales</span> · sales&#64;acme.example</p>
          <p><span class="text-muted-foreground">Support</span> · help&#64;acme.example</p>
          <p><span class="text-muted-foreground">Press</span> · press&#64;acme.example</p>
        </div>
        <div class="grid gap-2 rounded-xl border border-border p-5">
          <p class="flex items-center gap-2 font-semibold"><svg lucideClock size="16" aria-hidden="true" />Hours</p>
          <p>Monday to Friday, 8 AM to 6 PM Pacific Time</p>
          <p class="flex items-center gap-2" [class.text-green-700]="openNow()" [class.dark:text-green-400]="openNow()" [class.text-muted-foreground]="!openNow()">
            <span class="size-2 rounded-full" [class]="openNow() ? 'bg-green-500' : 'bg-muted-foreground'" aria-hidden="true"></span>{{ openNow() ? 'Open now' : 'Closed now, we answer next business day' }}
          </p>
        </div>
        <div class="grid gap-3 rounded-xl border border-border p-5">
          <p class="flex items-center gap-2 font-semibold"><svg lucideMapPin size="16" aria-hidden="true" />Offices</p>
          @for (office of offices; track office.city) {
            <p><span class="block font-medium">{{ office.city }}</span><span class="text-muted-foreground">{{ office.address }}</span></p>
          }
        </div>
      </aside>
    </section>
  `,
})
export class ContactBlock {
  protected readonly max = MAX;
  protected readonly topics = [
    { value: 'sales', label: 'Sales' },
    { value: 'support', label: 'Support' },
    { value: 'partners', label: 'Partnerships' },
  ];
  protected readonly sizes = ['1–10', '11–50', '51–200', '201–1,000', 'More than 1,000'];
  protected readonly offices = [
    { city: 'Portland', address: '1200 Harbor Way, Suite 400, OR 97209' },
    { city: 'Lisbon', address: 'Rua do Alecrim 42, 1200-018' },
  ];

  protected readonly topic = signal<Topic>('sales');
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);
  protected readonly model = signal<Message>({ name: '', email: '', company: '', size: '', account: '', message: '', consent: false });
  protected readonly contactForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.email, { message: 'Enter your work email.' });
    email(path.email, { message: 'Enter a valid email.' });
    required(path.company, { when: () => this.topic() !== 'support', message: 'Enter your company.' });
    required(path.size, { when: () => this.topic() === 'sales', message: 'Choose the size of your team.' });
    required(path.message, { message: 'Write your message.' });
    validate(path.message, ({ value }) => {
      if (value().trim().length < 20) return { kind: 'short', message: 'Tell us a bit more, at least 20 characters.' };
      return value().length > MAX ? { kind: 'long', message: `Keep it under ${MAX} characters.` } : undefined;
    });
  });

  protected readonly team = computed(() => {
    switch (this.topic()) {
      case 'support':
        return { name: 'support', reply: 'Support answers within 4 business hours.', placeholder: 'What happened, what you expected, and any error message you saw.' };
      case 'partners':
        return { name: 'partnerships', reply: 'Partnerships answers within a week.', placeholder: 'Who you are and what you would like to build together.' };
      default:
        return { name: 'sales', reply: 'Sales answers within one business day.', placeholder: 'What your team works on and what you would like to see.' };
    }
  });

  protected readonly openNow = computed(() => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const day = parts.find((part) => part.type === 'weekday')?.value ?? '';
    const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
    return !['Sat', 'Sun'].includes(day) && hour >= 8 && hour < 18;
  });

  protected send(event: Event): void {
    event.preventDefault();
    void submit(this.contactForm, async () => {
      this.sending.set(true);
      await new Promise((resolve) => setTimeout(resolve, 900));
      this.sending.set(false);
      this.sent.set(true);
      return undefined;
    });
  }

  protected reset(): void {
    this.model.set({ name: '', email: '', company: '', size: '', account: '', message: '', consent: false });
    this.sent.set(false);
  }
}
