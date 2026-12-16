import { Component, computed, signal } from '@angular/core';
import { FormField, email, form, required, submit, validate } from '@angular/forms/signals';
import { LucideCalendarPlus, LucideCircleCheck, LucideClock, LucideMapPin, LucidePencil, LucideStar } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrInputMaskDirective,
  CyrInputTextComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrTextareaComponent,
} from '@ui';

interface Service {
  id: string;
  name: string;
  minutes: number;
  price: number;
  note: string;
}

interface Pro {
  id: string;
  name: string;
  role: string;
  rating: number;
  /** Working hours per weekday (0 is Sunday), in minutes of the day. Missing days are off. */
  hours: Partial<Record<number, [number, number]>>;
  /** Services they do not offer. */
  skips: readonly string[];
}

type Step = 'service' | 'pro' | 'time' | 'details';

const SERVICES: Service[] = [
  { id: 'cut', name: 'Haircut', minutes: 45, price: 55, note: 'Wash, cut and style' },
  { id: 'color', name: 'Color, roots', minutes: 90, price: 120, note: 'Single process, includes a toner' },
  { id: 'balayage', name: 'Balayage', minutes: 180, price: 260, note: 'Hand-painted highlights, a consultation first' },
  { id: 'beard', name: 'Beard trim', minutes: 20, price: 25, note: 'Shape and hot towel' },
];

const PROS: Pro[] = [
  { id: 'mila', name: 'Mila Costa', role: 'Senior stylist', rating: 4.9, hours: { 2: [600, 1140], 3: [600, 1140], 4: [600, 1140], 5: [540, 1080], 6: [540, 960] }, skips: ['beard'] },
  { id: 'jay', name: 'Jay Brooks', role: 'Barber', rating: 4.8, hours: { 1: [540, 1020], 2: [540, 1020], 3: [540, 1020], 5: [540, 1020], 6: [480, 900] }, skips: ['balayage', 'color'] },
  { id: 'noor', name: 'Noor Haddad', role: 'Color specialist', rating: 5, hours: { 3: [660, 1200], 4: [660, 1200], 5: [660, 1200], 6: [540, 1020] }, skips: ['beard'] },
];

const POLICY = 'Free to cancel or change up to 24 hours before. Later, or not showing up, costs 50% of the service.';

/** Busy time of each professional on a day, made up but stable for the same day. */
const busy = (pro: Pro, day: Date): [number, number][] => {
  const seed = day.getDate() * 7 + pro.id.length * 13 + day.getMonth();
  const blocks: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const start = 540 + ((seed * (i + 3)) % 18) * 30;
    blocks.push([start, start + (i % 2 ? 60 : 45)]);
  }
  return blocks;
};

const clock = (minute: number) => `${Math.floor(minute / 60) % 12 || 12}:${String(minute % 60).padStart(2, '0')} ${minute < 720 ? 'AM' : 'PM'}`;
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/**
 * Booking an appointment as a customer: a service with its length and price, a professional or whoever
 * is free first, the next two weeks with closed days marked, times grouped by part of the day that fit the
 * length of the service, contact details, and a confirmation to add to a calendar, with a summary always
 * in view and the cancellation policy before confirming.
 */
@Component({
  selector: 'app-booking-block',
  imports: [
    FormField,
    LucideCalendarPlus,
    LucideCircleCheck,
    LucideClock,
    LucideMapPin,
    LucidePencil,
    LucideStar,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrInputMaskDirective,
    CyrInputTextComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="mx-auto mb-4 w-full max-w-5xl">
      <h2 class="text-2xl font-semibold tracking-tight">Book at Studio Norte</h2>
      <p class="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><svg lucideMapPin size="14" aria-hidden="true" />214 Alder Street, Portland</p>
    </header>
    @if (confirmed()) {
      <section class="mx-auto grid w-full max-w-lg justify-items-center gap-4 py-10 text-center" aria-live="polite">
        <svg lucideCircleCheck size="48" class="text-green-600 dark:text-green-400" aria-hidden="true" />
        <h3 class="text-2xl font-semibold">You are booked</h3>
        <p class="text-muted-foreground">{{ service()!.name }} with {{ chosenPro()!.name }}<br />{{ longDay(day()!) }} at {{ clock(time()!) }}</p>
        <p class="text-sm text-muted-foreground">We sent the details to {{ contact().email }} and will text a reminder the day before.</p>
        <div class="flex flex-wrap justify-center gap-2">
          <cyr-button variant="outline"><svg lucideCalendarPlus size="16" aria-hidden="true" />Add to calendar</cyr-button>
          <cyr-button variant="ghost" (pressed)="reschedule()">Change the time</cyr-button>
        </div>
      </section>
    } @else {
      <div class="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div class="grid min-w-0 content-start gap-4">

          <section class="rounded-xl border border-border" aria-labelledby="step-service">
            <div class="flex items-center justify-between gap-2 p-4">
              <h3 id="step-service" class="font-semibold">1. Service</h3>
              @if (step() !== 'service' && service()) {
                <cyr-button size="sm" variant="ghost" [ariaLabel]="'Change the service, ' + service()!.name" (pressed)="step.set('service')"><svg lucidePencil size="14" aria-hidden="true" />Change</cyr-button>
              }
            </div>
            @if (step() === 'service') {
              <div class="px-4 pb-4">
                <cyr-radio-group ariaLabel="Service" [value]="serviceId()" (valueChange)="chooseService($event)">
                  @for (item of services; track item.id) {
                    <div class="flex items-start justify-between gap-4">
                      <cyr-radio-button [option]="item.id" [ariaLabel]="item.name + ', ' + duration(item.minutes) + ', $' + item.price">
                        <span><span class="font-medium">{{ item.name }}</span><span class="block text-sm text-muted-foreground">{{ item.note }} · {{ duration(item.minutes) }}</span></span>
                      </cyr-radio-button>
                      <span class="pt-0.5 font-medium tabular-nums" aria-hidden="true">\${{ item.price }}</span>
                    </div>
                  }
                </cyr-radio-group>
              </div>
            } @else if (service(); as chosen) {
              <p class="px-4 pb-4 text-sm text-muted-foreground">{{ chosen.name }} · {{ duration(chosen.minutes) }} · \${{ chosen.price }}</p>
            }
          </section>

          <section class="rounded-xl border border-border" [class.opacity-60]="!service()" aria-labelledby="step-pro">
            <div class="flex items-center justify-between gap-2 p-4">
              <h3 id="step-pro" class="font-semibold">2. Professional</h3>
              @if (step() !== 'pro' && pro() && stepIndex() > 1) {
                <cyr-button size="sm" variant="ghost" ariaLabel="Change the professional" (pressed)="step.set('pro')"><svg lucidePencil size="14" aria-hidden="true" />Change</cyr-button>
              }
            </div>
            @if (step() === 'pro') {
              <div class="px-4 pb-4">
                <cyr-radio-group ariaLabel="Professional" [value]="pro()" (valueChange)="choosePro($event)">
                  <cyr-radio-button option="any">
                    <span><span class="font-medium">Whoever is free first</span><span class="block text-sm text-muted-foreground">Shows the most times</span></span>
                  </cyr-radio-button>
                  @for (person of pros(); track person.id) {
                    <cyr-radio-button [option]="person.id">
                      <span class="flex items-center gap-3">
                        <cyr-avatar size="sm" [initials]="initials(person.name)" />
                        <span><span class="font-medium">{{ person.name }}</span><span class="block text-sm text-muted-foreground">{{ person.role }} · <svg lucideStar size="12" class="inline fill-current text-amber-500" aria-hidden="true" /> {{ person.rating }}</span></span>
                      </span>
                    </cyr-radio-button>
                  }
                </cyr-radio-group>
              </div>
            } @else if (stepIndex() > 1) {
              <p class="px-4 pb-4 text-sm text-muted-foreground">{{ pro() === 'any' ? 'Whoever is free first' : proName(pro()) }}</p>
            }
          </section>

          <section class="rounded-xl border border-border" [class.opacity-60]="stepIndex() < 2" aria-labelledby="step-time">
            <div class="flex items-center justify-between gap-2 p-4">
              <h3 id="step-time" class="font-semibold">3. Day and time</h3>
              @if (step() === 'details') {
                <cyr-button size="sm" variant="ghost" ariaLabel="Change the day and time" (pressed)="step.set('time')"><svg lucidePencil size="14" aria-hidden="true" />Change</cyr-button>
              }
            </div>
            @if (step() === 'time') {
              <div class="grid gap-4 px-4 pb-4">
                <div class="grid grid-cols-7 gap-1.5" role="group" aria-label="Day">
                  @for (option of days(); track option.date.getTime()) {
                    <cyr-button
                      [variant]="!!day() && sameDay(option.date, day()!) ? 'primary' : 'outline'"
                      [fluid]="true" buttonClass="!h-auto !flex-col !gap-0 !px-0 !py-2"
                      [disabled]="!option.count"
                      [ariaPressed]="!!day() && sameDay(option.date, day()!)"
                      (pressed)="chooseDay(option.date)"
                    >
                      <span class="text-xs opacity-80">{{ option.weekday }}<span class="sr-only">, {{ monthOf(option.date) }}</span></span>
                      <span class="text-lg font-semibold">{{ option.date.getDate() }}<span class="sr-only">,</span></span>
                      <span class="text-[0.65rem] opacity-80">{{ option.count ? option.count + ' left' : 'Closed' }}</span>
                    </cyr-button>
                  }
                </div>
                <div class="grid min-h-56 content-start gap-4">
                @if (day()) {
                  @for (group of slotGroups(); track group.name) {
                    <div>
                      <h4 class="mb-2 text-sm font-medium">{{ group.name }}</h4>
                      <div class="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2" role="group" [attr.aria-label]="group.name">
                        @for (minute of group.slots; track minute) {
                          <cyr-button [variant]="time() === minute ? 'primary' : 'outline'" [fluid]="true" [ariaPressed]="time() === minute" (pressed)="chooseTime(minute)">{{ clock(minute) }}</cyr-button>
                        }
                      </div>
                    </div>
                  } @empty {
                    <p class="text-sm text-muted-foreground">No times left that day. Try the next one.</p>
                  }
                } @else {
                  <p class="text-sm text-muted-foreground">Choose a day to see the times.</p>
                }
                </div>
              </div>
            } @else if (step() === 'details' && day() && time() !== null) {
              <p class="px-4 pb-4 text-sm text-muted-foreground">{{ longDay(day()!) }} at {{ clock(time()!) }}</p>
            }
          </section>

          <section class="rounded-xl border border-border" [class.opacity-60]="step() !== 'details'" aria-labelledby="step-details">
            <h3 id="step-details" class="p-4 font-semibold">4. Your details</h3>
            @if (step() === 'details') {
              <form class="grid gap-4 px-4 pb-4 sm:grid-cols-2" novalidate (submit)="confirm($event)">
                <cyr-input-text label="Name" autocomplete="name" [formField]="contactForm.name" />
                <cyr-input-text label="Mobile" type="tel" autocomplete="tel" cyrInputMask="(999) 999-9999" helpText="For the reminder text." [formField]="contactForm.phone" />
                <cyr-input-text class="sm:col-span-2" label="Email" type="email" autocomplete="email" [formField]="contactForm.email" />
                <cyr-textarea class="sm:col-span-2" label="Anything we should know? (optional)" [rows]="2" [formField]="contactForm.notes" />
                <p class="text-sm text-muted-foreground sm:col-span-2">{{ policy }}</p>
                <div class="sm:col-span-2"><cyr-button type="submit" size="lg" [loading]="saving()">Confirm booking</cyr-button></div>
              </form>
            }
          </section>
        </div>

        <aside class="h-fit rounded-xl border border-border p-5 lg:sticky lg:top-6" aria-label="Summary">
          <h3 class="font-semibold">Summary</h3>
          @if (service(); as chosen) {
            <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt class="text-muted-foreground">Service</dt><dd class="text-right">{{ chosen.name }}</dd>
              <dt class="text-muted-foreground">With</dt><dd class="text-right">{{ chosenPro()?.name ?? (pro() === 'any' ? 'First free' : '—') }}</dd>
              <dt class="text-muted-foreground">When</dt><dd class="text-right">{{ day() && time() !== null ? shortDay(day()!) + ', ' + clock(time()!) : '—' }}</dd>
              <dt class="flex items-center gap-1 text-muted-foreground"><svg lucideClock size="12" aria-hidden="true" />Length</dt><dd class="text-right">{{ duration(chosen.minutes) }}</dd>
              <dt class="border-t border-border pt-2 font-semibold">Total</dt><dd class="border-t border-border pt-2 text-right font-semibold">\${{ chosen.price }}</dd>
            </dl>
            <p class="mt-3 text-xs text-muted-foreground">Pay at the salon. {{ policy }}</p>
          } @else {
            <p class="mt-2 text-sm text-muted-foreground">Choose a service to start.</p>
          }
        </aside>
      </div>
    }
  `,
})
export class BookingBlock {
  protected readonly services = SERVICES;
  protected readonly policy = POLICY;
  protected readonly clock = clock;
  protected readonly sameDay = sameDay;

  protected readonly step = signal<Step>('service');
  protected readonly serviceId = signal('');
  protected readonly pro = signal('');
  protected readonly day = signal<Date | null>(null);
  protected readonly time = signal<number | null>(null);
  protected readonly assigned = signal('');
  protected readonly saving = signal(false);
  protected readonly confirmed = signal(false);
  protected readonly contact = signal({ name: '', phone: '', email: '', notes: '' });
  protected readonly contactForm = form(this.contact, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.phone, { message: 'Enter your mobile.' });
    validate(path.phone, ({ value }) => (value().replace(/\D/g, '').length === 10 ? undefined : { kind: 'phone', message: 'Enter the 10 digits of your mobile.' }));
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });

  protected readonly service = computed(() => SERVICES.find((item) => item.id === this.serviceId()) ?? null);
  protected readonly pros = computed(() => PROS.filter((person) => !person.skips.includes(this.serviceId())));
  protected readonly stepIndex = computed(() => ['service', 'pro', 'time', 'details'].indexOf(this.step()));
  protected readonly chosenPro = computed(() => PROS.find((person) => person.id === (this.pro() === 'any' ? this.assigned() : this.pro())) ?? null);

  protected readonly days = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 14 }, (_, i) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      return { date, weekday: date.toLocaleDateString('en-US', { weekday: 'short' }), count: this.slotsOn(date).length };
    });
  });

  protected readonly slotGroups = computed(() => {
    const day = this.day();
    if (!day) return [];
    const slots = this.slotsOn(day).map((slot) => slot.minute);
    const groups = [
      { name: 'Morning', slots: slots.filter((minute) => minute < 720) },
      { name: 'Afternoon', slots: slots.filter((minute) => minute >= 720 && minute < 1020) },
      { name: 'Evening', slots: slots.filter((minute) => minute >= 1020) },
    ];
    return groups.filter((group) => group.slots.length);
  });

  protected chooseService(id: string): void {
    this.serviceId.set(id);
    if (this.pro() && this.pro() !== 'any' && !this.pros().some((person) => person.id === this.pro())) {
      this.pro.set('');
    }
    this.day.set(null);
    this.time.set(null);
    this.step.set('pro');
  }

  protected choosePro(id: string): void {
    this.pro.set(id);
    this.time.set(null);
    const first = this.days().find((option) => option.count);
    this.day.set(first?.date ?? null);
    this.step.set('time');
  }

  protected chooseDay(date: Date): void {
    this.day.set(date);
    this.time.set(null);
  }

  protected chooseTime(minute: number): void {
    this.time.set(minute);
    this.assigned.set(this.slotsOn(this.day()!).find((slot) => slot.minute === minute)?.pro ?? '');
    this.step.set('details');
  }

  protected confirm(event: Event): void {
    event.preventDefault();
    void submit(this.contactForm, async () => {
      this.saving.set(true);
      await new Promise((resolve) => setTimeout(resolve, 900));
      this.saving.set(false);
      this.confirmed.set(true);
      return undefined;
    });
  }

  protected reschedule(): void {
    this.confirmed.set(false);
    this.step.set('time');
  }

  protected proName(id: string): string {
    return PROS.find((person) => person.id === id)?.name ?? '';
  }

  protected initials(name: string): string {
    return name.split(' ').map((part) => part[0]).join('');
  }

  protected duration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
  }

  protected monthOf(date: Date): string {
    return date.toLocaleDateString('en-US', { month: 'long' });
  }

  protected longDay(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  protected shortDay(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  /** Start times that fit the service, every 15 minutes, with the first professional free at each. */
  private slotsOn(day: Date): { minute: number; pro: string }[] {
    const service = this.service();
    if (!service || !this.pro()) return [];
    const candidates = this.pro() === 'any' ? this.pros() : this.pros().filter((person) => person.id === this.pro());
    const now = new Date();
    const earliest = sameDay(day, now) ? now.getHours() * 60 + now.getMinutes() + 60 : 0;
    const result = new Map<number, string>();
    for (const person of candidates) {
      const hours = person.hours[day.getDay()];
      if (!hours) continue;
      const taken = busy(person, day);
      for (let minute = hours[0]; minute + service.minutes <= hours[1]; minute += 15) {
        if (minute < earliest || result.has(minute)) continue;
        if (taken.some(([from, to]) => minute < to && from < minute + service.minutes)) continue;
        result.set(minute, person.id);
      }
    }
    return [...result.entries()].sort((a, b) => a[0] - b[0]).map(([minute, pro]) => ({ minute, pro }));
  }
}
