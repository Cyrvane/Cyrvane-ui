import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideCircleCheck, LucideExternalLink, LucideLifeBuoy, LucideRotateCw, LucideServerCrash } from '@lucide/angular';
import { CyrButtonComponent, CyrCopyComponent } from '@ui';

const ERROR_ID = 'req_8f3a2c91d4e7';
const AUTO_RETRY = 20;

/**
 * An error on the server side that does not blame the person: a retry that runs by itself after a
 * countdown, the reference to give support with a copy button, the current state of the service, and
 * a way to reach support. The first retry fails and the second one works, to show both outcomes.
 */
@Component({
  selector: 'app-server-error-block',
  imports: [LucideCircleCheck, LucideExternalLink, LucideLifeBuoy, LucideRotateCw, LucideServerCrash, CyrButtonComponent, CyrCopyComponent],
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
      @if (recovered()) {
        <div class="grid justify-items-start gap-3" role="status">
          <svg lucideCircleCheck size="40" class="text-green-600 dark:text-green-400" aria-hidden="true" />
          <h2 class="text-3xl font-semibold tracking-tight">Back to normal</h2>
          <p class="text-muted-foreground">The page loaded this time. Anything you had not saved before the error is still in the form.</p>
          <cyr-button class="mt-2">Continue</cyr-button>
        </div>
      } @else {
        <div>
          <span class="grid size-12 place-items-center rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400" aria-hidden="true"><svg lucideServerCrash size="22" /></span>
          <p class="mt-4 font-mono text-sm font-semibold text-destructive">Error 500</p>
          <h2 class="mt-2 text-3xl font-semibold tracking-tight">Something went wrong on our side</h2>
          <p class="mt-3 text-muted-foreground">It is not something you did. Your data is safe; this page just could not load.</p>
        </div>

        <div class="grid gap-2 rounded-lg border border-border p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="text-sm" aria-live="polite">
              @if (retrying()) {
                Trying again…
              } @else if (failedAgain()) {
                Still not working. Trying again in {{ seconds() }} seconds.
              } @else {
                Trying again in {{ seconds() }} seconds.
              }
            </p>
            <cyr-button [loading]="retrying()" (pressed)="retry()"><svg lucideRotateCw size="16" aria-hidden="true" />Try now</cyr-button>
          </div>
          <div class="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div class="h-full bg-primary transition-[width] duration-1000 ease-linear motion-reduce:transition-none" [style.width.%]="(seconds() / autoRetry) * 100"></div>
          </div>
        </div>

        <div class="grid gap-3 rounded-lg bg-muted p-4 text-sm">
          <p class="flex items-center gap-2">
            <span class="size-2 rounded-full bg-amber-500" aria-hidden="true"></span>
            <span><span class="font-medium">Investigating</span> · some pages load slowly or fail since 2:14 PM.</span>
          </p>
          <a class="inline-flex w-fit items-center gap-1 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
            Status page<svg lucideExternalLink size="14" aria-hidden="true" />
          </a>
        </div>

        <div class="grid gap-2 border-t border-border pt-6 text-sm">
          <p class="text-muted-foreground">If it keeps happening, write to support with this reference:</p>
          <div class="flex flex-wrap items-center gap-2">
            <code class="rounded-md bg-muted px-3 py-1.5 font-mono">{{ errorId }}</code>
            <cyr-copy variant="outline" size="md" label="Copy" copiedLabel="Copied" ariaLabel="Copy the reference" [value]="errorId" />
            <cyr-button variant="ghost"><svg lucideLifeBuoy size="16" aria-hidden="true" />Contact support</cyr-button>
          </div>
        </div>
      }
    </div>
    </main>
  `,
})
export class ServerErrorBlock {
  protected readonly errorId = ERROR_ID;
  protected readonly autoRetry = AUTO_RETRY;
  protected readonly seconds = signal(AUTO_RETRY);
  protected readonly retrying = signal(false);
  protected readonly failedAgain = signal(false);
  protected readonly recovered = signal(false);
  private attempts = 0;

  constructor() {
    const timer = setInterval(() => {
      if (this.recovered() || this.retrying()) return;
      if (this.seconds() <= 1) {
        void this.retry();
      } else {
        this.seconds.update((value) => value - 1);
      }
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected async retry(): Promise<void> {
    this.retrying.set(true);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    this.retrying.set(false);
    this.attempts++;
    if (this.attempts >= 2) {
      this.recovered.set(true);
      return;
    }
    this.failedAgain.set(true);
    this.seconds.set(AUTO_RETRY);
  }
}
