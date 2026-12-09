import { Component, computed, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { LucideArrowLeft, LucideArrowRight, LucideRocket } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrInputTextComponent,
  CyrLinkDirective,
  CyrProgressBarComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrToggleSwitchComponent,
} from '@ui';

interface Choice {
  label: string;
  value: string;
}

interface Profile {
  name: string;
  role: string;
  workspace: string;
  teamSize: string;
  summary: boolean;
  tips: boolean;
}

const STEPS = ['About you', 'Your team', 'Notifications'] as const;

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-onboarding-block',
  imports: [
    FormField,
    LucideArrowLeft,
    LucideArrowRight,
    LucideRocket,
    CyrButtonComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
    CyrProgressBarComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrToggleSwitchComponent,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      @if (done()) {
        <div class="text-center" role="status">
          <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideRocket size="22" /></span>
          <h2 class="mt-4 text-xl font-semibold">{{ model().workspace }} is ready</h2>
          <p class="mt-2 text-sm text-muted-foreground">
            Welcome, {{ firstName() }}. Invite your team from the workspace settings whenever you like.
          </p>
          <a cyrLink variant="primary" class="mt-6 inline-block text-sm" href="/workspace">Go to the workspace</a>
        </div>
      } @else {
        <p class="text-sm font-medium text-muted-foreground">Step {{ step() + 1 }} of {{ steps.length }}</p>
        <cyr-progress-bar
          class="mt-2"
          size="sm"
          [value]="progress()"
          [showValue]="false"
          ariaLabel="Setup progress"
          [valueText]="'Step ' + (step() + 1) + ' of ' + steps.length"
        />
        <h2 class="mt-5 text-xl font-semibold">{{ steps[step()] }}</h2>

        <form class="mt-5 grid gap-4" novalidate (submit)="next($event)">
          @switch (step()) {
            @case (0) {
              <p class="-mt-3 text-sm text-muted-foreground">Tell us who you are so your teammates recognize you.</p>
              <cyr-input-text label="Full name" autocomplete="name" fluid [formField]="profile.name" />
              <cyr-select label="Role" placeholder="Choose a role" [options]="roles" optionLabel="label" optionValue="value" fluid [formField]="profile.role" />
            }
            @case (1) {
              <p class="-mt-3 text-sm text-muted-foreground">A workspace holds the projects and people of a team.</p>
              <cyr-input-text label="Workspace name" autocomplete="organization" fluid [formField]="profile.workspace" />
              <cyr-select-button label="Team size" [options]="sizes" optionLabel="label" optionValue="value" fluid [formField]="profile.teamSize" />
            }
            @default {
              <p class="-mt-3 text-sm text-muted-foreground">Choose what we email you. You can change it later.</p>
              <cyr-toggle-switch label="Weekly summary of the activity" [formField]="profile.summary" />
              <cyr-toggle-switch label="Tips to get more out of the product" [formField]="profile.tips" />
            }
          }

          <div class="mt-2 flex items-center justify-between gap-3">
            @if (step() > 0) {
              <cyr-button variant="ghost" (onClick)="back()"><svg lucideArrowLeft size="16" /> Back</cyr-button>
            } @else {
              <span></span>
            }
            <cyr-button type="submit" [loading]="saving()">
              @if (last()) {
                Finish setup
              } @else {
                Continue <svg lucideArrowRight size="16" />
              }
            </cyr-button>
          </div>
        </form>
      }
    </div>
  `,
})
export class OnboardingBlock {
  readonly steps = STEPS;
  readonly roles: readonly Choice[] = [
    { label: 'Design', value: 'design' },
    { label: 'Engineering', value: 'engineering' },
    { label: 'Product', value: 'product' },
    { label: 'Marketing', value: 'marketing' },
    { label: 'Other', value: 'other' },
  ];
  readonly sizes: readonly Choice[] = [
    { label: 'Just me', value: '1' },
    { label: '2–10', value: '10' },
    { label: '11–50', value: '50' },
    { label: '51+', value: '51' },
  ];
  readonly model = signal<Profile>({ name: '', role: '', workspace: '', teamSize: '10', summary: true, tips: false });
  readonly profile = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.role, { message: 'Choose a role.' });
    required(path.workspace, { message: 'Name the workspace.' });
  });
  readonly step = signal(0);
  readonly saving = signal(false);
  readonly done = signal(false);
  readonly last = computed(() => this.step() === STEPS.length - 1);
  readonly progress = computed(() => Math.round(((this.step() + 1) / STEPS.length) * 100));

  firstName(): string {
    return this.model().name.trim().split(/\s+/)[0];
  }

  async next(event: Event): Promise<void> {
    event.preventDefault();
    const fields = [[this.profile.name, this.profile.role], [this.profile.workspace], []][this.step()];
    fields.forEach((field) => field().markAsTouched());
    if (fields.some((field) => field().invalid())) {
      return;
    }
    if (!this.last()) {
      this.step.update((value) => value + 1);
      return;
    }
    this.saving.set(true);
    await wait(800);
    this.saving.set(false);
    this.done.set(true);
  }

  back(): void {
    this.step.update((value) => Math.max(0, value - 1));
  }
}
