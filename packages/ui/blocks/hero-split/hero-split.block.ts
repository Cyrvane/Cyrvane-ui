import { Component, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideCheck, LucideCircleCheck, LucideTrendingUp, LucideZap } from '@lucide/angular';
import { CyrButtonComponent, CyrInputTextComponent, CyrProgressBarComponent } from '@ui';

/**
 * The opening of a product site, split: the promise and three concrete benefits beside a sign-up with
 * the work email that validates and confirms in place, and on the other side the product with the kind
 * of result it brings, shown as cards over a dashboard.
 */
@Component({
  selector: 'app-hero-split-block',
  imports: [FormField, LucideCheck, LucideCircleCheck, LucideTrendingUp, LucideZap, CyrButtonComponent, CyrInputTextComponent, CyrProgressBarComponent],
  host: { class: 'block overflow-hidden bg-background px-4 py-16 text-foreground sm:px-6 sm:py-20' },
  template: `
    <section class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-2" aria-labelledby="split-title">
      <div class="grid gap-6">
        <p class="text-sm font-semibold text-primary">For operations teams</p>
        <h2 id="split-title" class="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Every project on time, without chasing anyone</h2>
        <p class="text-lg text-muted-foreground">Acme reminds owners before work slips, rolls up status for you every Friday, and shows where the team is overloaded.</p>
        <ul class="grid gap-2">
          @for (point of points; track point) {
            <li class="flex items-start gap-2"><svg lucideCheck size="18" class="mt-0.5 shrink-0 text-primary" aria-hidden="true" />{{ point }}</li>
          }
        </ul>

        <div class="min-h-28" aria-live="polite">
          @if (done()) {
            <div class="flex items-start gap-3 rounded-lg border border-border p-4">
              <svg lucideCircleCheck size="20" class="mt-0.5 shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />
              <div>
                <p class="font-medium">Check {{ model().email }}</p>
                <p class="text-sm text-muted-foreground">We sent a link to set up your workspace. It works for 24 hours.</p>
              </div>
            </div>
          } @else {
            <form class="grid gap-2" novalidate (submit)="start($event)">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-end">
                <cyr-input-text class="min-w-0 flex-1" label="Work email" type="email" autocomplete="email" placeholder="you@company.com" [showInvalidText]="false" [formField]="signup.email" />
                <cyr-button type="submit" size="lg" [loading]="sending()">Get started free</cyr-button>
              </div>
              @if (error()) {
                <p class="text-sm text-destructive" role="alert">{{ error() }}</p>
              } @else {
                <p class="text-sm text-muted-foreground">14 days free on any plan. By signing up you agree to the terms.</p>
              }
            </form>
          }
        </div>
      </div>

      <figure class="relative pb-20 pt-12 sm:px-6" aria-label="A dashboard of project health with alerts">
        <div class="rounded-xl border border-border bg-card p-5 shadow-xl" aria-hidden="true">
          <p class="text-sm font-semibold">Projects this quarter</p>
          <ul class="mt-4 grid gap-4">
            @for (project of projects; track project.name) {
              <li class="grid gap-1.5">
                <p class="flex justify-between text-sm"><span>{{ project.name }}</span><span [class]="project.late ? 'text-destructive' : 'text-muted-foreground'">{{ project.state }}</span></p>
                <cyr-progress-bar size="sm" [showValue]="false" [value]="project.progress" [severity]="project.late ? 'danger' : 'primary'" />
              </li>
            }
          </ul>
        </div>
        <div class="absolute bottom-0 left-0 hidden w-60 rounded-lg border border-border bg-background p-4 shadow-lg sm:block" aria-hidden="true">
          <p class="flex items-center gap-2 text-sm font-medium"><svg lucideZap size="16" class="text-amber-500" />Reminder sent</p>
          <p class="mt-1 text-xs text-muted-foreground">Jordan was told the vendor contract is due Thursday.</p>
        </div>
        <div class="absolute right-0 top-0 hidden rounded-lg border border-border bg-background px-4 py-3 shadow-lg sm:block" aria-hidden="true">
          <p class="flex items-center gap-1.5 text-2xl font-semibold"><svg lucideTrendingUp size="20" class="text-green-600" />92%</p>
          <p class="text-xs text-muted-foreground">on time, up from 71%</p>
        </div>
        <figcaption class="sr-only">Four projects with their progress, one late; a reminder sent automatically; 92% of work on time.</figcaption>
      </figure>
    </section>
  `,
})
export class HeroSplitBlock {
  protected readonly points = ['Reminders before deadlines, not after', 'A status report written for you each week', 'Workload by person, so nobody burns out'];
  protected readonly projects = [
    { name: 'Website relaunch', progress: 82, state: 'On track', late: false },
    { name: 'Vendor contracts', progress: 45, state: '3 days late', late: true },
    { name: 'Q1 hiring', progress: 60, state: 'On track', late: false },
    { name: 'Warehouse move', progress: 30, state: 'On track', late: false },
  ];

  protected readonly model = signal({ email: '' });
  protected readonly signup = form(this.model, (path) => {
    required(path.email, { message: 'Enter your work email.' });
    email(path.email, { message: 'Enter a valid email, like you@company.com.' });
  });
  protected readonly tried = signal(false);
  protected readonly sending = signal(false);
  protected readonly done = signal(false);

  protected error(): string {
    return this.tried() ? (this.signup.email().errors()[0]?.message ?? '') : '';
  }

  protected start(event: Event): void {
    event.preventDefault();
    this.tried.set(true);
    void submit(this.signup, async () => {
      this.sending.set(true);
      await new Promise((resolve) => setTimeout(resolve, 800));
      this.sending.set(false);
      this.done.set(true);
      return undefined;
    });
  }
}
