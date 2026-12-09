// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrRippleDirective,
  CyrToggleSwitchComponent,
} from '@cyrvane/ui';

@Component({
  selector: 'app-ripple-basic-demo',
  imports: [CyrRippleDirective],
  template: `
    <nav class="flex w-full max-w-xs flex-col rounded-lg border border-border p-1" aria-label="Workspace">
      @for (page of pages; track page) {
        <a class="rounded-md px-3 py-2 text-sm hover:bg-muted" href="#" cyrRipple (click)="$event.preventDefault()">{{ page }}</a>
      }
    </nav>
  `,
})
export class RippleBasicDemo {
  readonly pages = ['Inbox', 'Drafts', 'Shipments', 'Archive'];
}

@Component({
  selector: 'app-ripple-look-demo',
  imports: [CyrRippleDirective],
  template: `
    <div class="flex flex-wrap gap-3">
      <button type="button" class="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground" cyrRipple rippleColor="white">Light wave</button>
      <button type="button" class="rounded-md border border-border px-4 py-2 text-sm" cyrRipple rippleColor="var(--color-primary)" [rippleDuration]="1200">Slow wave</button>
      <button type="button" class="grid size-12 place-items-center rounded-full border border-border text-lg" cyrRipple rippleCentered aria-label="Add">+</button>
    </div>
  `,
})
export class RippleLookDemo {}

@Component({
  selector: 'app-ripple-trigger-demo',
  imports: [CyrRippleDirective, CyrToggleSwitchComponent],
  template: `
    <div class="flex flex-col items-start gap-4">
      <cyr-toggle-switch label="Wave on press" [(value)]="enabled" />
      <button type="button" class="w-64 rounded-lg border border-border p-4 text-start" #wave="cyrRipple" [cyrRipple]="enabled()" (keydown.enter)="wave.trigger()" (click)="count.set(count() + 1)">
        <span class="block text-sm font-medium">Release notes</span>
        <span class="block text-xs text-muted-foreground">Opened {{ count() }} times</span>
      </button>
    </div>
  `,
})
export class RippleTriggerDemo {
  readonly enabled = signal(true);
  readonly count = signal(0);
}

@Component({
  selector: 'app-ripple-demo',
  imports: [RippleBasicDemo, RippleLookDemo, RippleTriggerDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('look') {
        <app-ripple-look-demo />
      }
      @case ('trigger') {
        <app-ripple-trigger-demo />
      }
      @default {
        <app-ripple-basic-demo />
      }
    }
  `,
})
export class RippleDemoComponent {
  readonly example = input('preview');
}
