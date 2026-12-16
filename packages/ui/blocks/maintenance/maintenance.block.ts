import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideCheck, LucideCircleCheck, LucideLoaderCircle, LucideWrench } from '@lucide/angular';
import { CyrButtonComponent, CyrInputTextComponent, CyrProgressBarComponent } from '@ui';

type StepState = 'done' | 'running' | 'waiting';

interface Step {
  name: string;
  state: StepState;
}

/**
 * Planned maintenance: the window in the person's own time zone, a countdown to the expected end,
 * the steps of the work with the one running, updates from the team, and an email to be told when it
 * is back. Data and scheduled jobs are reassured as safe.
 */
@Component({
  selector: 'app-maintenance-block',
  imports: [FormField, LucideCheck, LucideCircleCheck, LucideLoaderCircle, LucideWrench, CyrButtonComponent, CyrInputTextComponent, CyrProgressBarComponent],
  host: { class: 'flex min-h-[36rem] flex-col bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 border-b border-border pb-4">
      <a class="flex items-center gap-2 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
        <span class="grid size-7 place-items-center rounded-md bg-primary text-sm text-primary-foreground" aria-hidden="true">A</span>Acme
      </a>
      <a class="text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">Status page</a>
    </header>
    <main class="grid flex-1 place-items-center">
    <div class="mx-auto grid w-full max-w-xl gap-8 py-12">
      <div>
        <span class="grid size-12 place-items-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400" aria-hidden="true"><svg lucideWrench size="22" /></span>
        <h2 class="mt-4 text-3xl font-semibold tracking-tight">We are upgrading the database</h2>
        <p class="mt-3 text-muted-foreground">
          The app is paused from {{ startText }} to {{ endText }} ({{ zone }}). Your data is safe and scheduled jobs run when we are back.
        </p>
      </div>

      <div class="grid gap-3 rounded-lg border border-border p-4">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <p class="text-sm font-medium">Expected back in</p>
          <p class="font-mono text-2xl font-semibold tabular-nums" aria-live="off">{{ countdown() }}</p>
        </div>
        <cyr-progress-bar size="sm" ariaLabel="Maintenance progress" [showValue]="false" [value]="progress()" />
        <ol class="grid gap-2 text-sm">
          @for (step of steps(); track step.name) {
            <li class="flex items-center gap-2" [class.text-muted-foreground]="step.state === 'waiting'">
              @switch (step.state) {
                @case ('done') { <svg lucideCheck size="16" class="text-green-600 dark:text-green-400" aria-hidden="true" /> }
                @case ('running') { <svg lucideLoaderCircle size="16" class="animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" /> }
                @default { <span class="size-4 rounded-full border-2 border-border" aria-hidden="true"></span> }
              }
              <span>{{ step.name }}<span class="sr-only">, {{ step.state === 'done' ? 'done' : step.state === 'running' ? 'in progress' : 'next' }}</span></span>
            </li>
          }
        </ol>
      </div>

      <section aria-labelledby="maintenance-updates">
        <h3 id="maintenance-updates" class="text-sm font-semibold">Updates</h3>
        <ul class="mt-3 grid gap-3 text-sm">
          <li><p class="text-muted-foreground">{{ minutesAgo(12) }}</p><p>Data copied to the new servers. Checking that every record arrived.</p></li>
          <li><p class="text-muted-foreground">{{ minutesAgo(41) }}</p><p>Maintenance started on time. Sign-ins are paused.</p></li>
        </ul>
      </section>

      <div class="border-t border-border pt-6" aria-live="polite">
        @if (subscribed()) {
          <p class="flex items-center gap-2 text-sm"><svg lucideCircleCheck size="16" class="text-green-600 dark:text-green-400" aria-hidden="true" />We will email {{ model().email }} as soon as it is back.</p>
        } @else {
          <form class="grid gap-2" novalidate (submit)="subscribe($event)">
            <div class="flex items-end gap-2">
              <cyr-input-text class="min-w-0 flex-1" label="Tell me when it is back" type="email" autocomplete="email" placeholder="you@example.com" [showInvalidText]="false" [formField]="subscribeForm.email" />
              <cyr-button type="submit" variant="outline">Notify me</cyr-button>
            </div>
            @if (error()) {
              <p class="text-sm text-destructive" role="alert">{{ error() }}</p>
            }
          </form>
        }
      </div>
    </div>
    </main>
  `,
})
export class MaintenanceBlock {
  private readonly start = new Date(Date.now() - 41 * 60_000);
  private readonly end = new Date(Date.now() + 37 * 60_000 + 12_000);
  private readonly format = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
  protected readonly startText = this.format.format(this.start);
  protected readonly endText = this.format.format(this.end);
  protected readonly zone = Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ');

  private readonly now = signal(Date.now());
  protected readonly subscribed = signal(false);
  protected readonly tried = signal(false);
  protected readonly model = signal({ email: '' });
  protected readonly subscribeForm = form(this.model, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });

  protected readonly error = computed(() => (this.tried() ? (this.subscribeForm.email().errors()[0]?.message ?? '') : ''));

  protected readonly countdown = computed(() => {
    const left = Math.max(0, Math.round((this.end.getTime() - this.now()) / 1000));
    return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  });

  protected readonly progress = computed(() => {
    const total = this.end.getTime() - this.start.getTime();
    return Math.min(100, Math.round(((this.now() - this.start.getTime()) / total) * 100));
  });

  protected readonly steps = computed<Step[]>(() => {
    const names = ['Back up every workspace', 'Copy the data to the new servers', 'Check that every record arrived', 'Switch the app to the new database', 'Turn sign-ins back on'];
    const running = Math.min(names.length - 1, Math.floor((this.progress() / 100) * names.length));
    return names.map((name, index) => ({ name, state: index < running ? 'done' : index === running ? 'running' : 'waiting' }));
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected minutesAgo(minutes: number): string {
    return this.format.format(new Date(Date.now() - minutes * 60_000));
  }

  protected subscribe(event: Event): void {
    event.preventDefault();
    this.tried.set(true);
    void submit(this.subscribeForm, async () => {
      this.subscribed.set(true);
      return undefined;
    });
  }
}
