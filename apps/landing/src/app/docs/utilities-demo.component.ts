// Live examples of the layout pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrButtonComponent,
  CyrAlertComponent,
  CyrCountdownComponent,
  CyrCountingNumberComponent,
  CyrCurrencyPipe,
  CyrFileSizePipe,
  CyrInfiniteScrollDirective,
  CyrIntersectionDirective,
  CyrNumberPipe,
  CyrQrCodeComponent,
  CyrRelativeTimePipe,
  CyrResizeDirective,
  CyrScrollAreaComponent,
} from '@cyrvane/ui';

@Component({
  selector: 'app-alert-basic-demo',
  imports: [CyrAlertComponent],
  template: `
    <div class="flex flex-col gap-3">
      <cyr-alert severity="info" header="New version" description="Version 4.2 adds dark mode to the reports." />
      <cyr-alert severity="success" header="Backup complete" description="All 1,204 files were saved." />
      <cyr-alert severity="warn" header="Payment due" description="Your plan renews in 3 days." />
      <cyr-alert severity="danger" header="Sync failed" description="Check your connection and try again." />
    </div>
  `,
})
export class AlertBasicDemo {}

@Component({
  selector: 'app-alert-actions-demo',
  imports: [CyrAlertComponent, CyrButtonComponent],
  template: `
    <cyr-alert severity="primary" variant="accent" closable header="Invite your team" description="Projects are easier with more people.">
      <cyr-button cyrAlertActions label="Send invites" size="small" />
      <cyr-button cyrAlertActions label="Later" size="small" outlined />
    </cyr-alert>
  `,
})
export class AlertActionsDemo {}

@Component({
  selector: 'app-alert-demo',
  imports: [AlertBasicDemo, AlertActionsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('actions') {
        <app-alert-actions-demo />
      }
      @default {
        <app-alert-basic-demo />
      }
    }
  `,
})
export class AlertDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-countdown-basic-demo',
  imports: [CyrCountdownComponent],
  template: `
    <cyr-countdown [to]="launch" />
  `,
})
export class CountdownBasicDemo {
  readonly launch = Date.now() + (26 * 3600 + 15 * 60) * 1000;
}

@Component({
  selector: 'app-countdown-inline-demo',
  imports: [CyrCountdownComponent],
  template: `
    <p class="m-0 text-sm">
      Offer ends in
      <cyr-countdown variant="inline" [to]="end" (finished)="done.set(true)">— time is up</cyr-countdown>
    </p>
    <p class="m-0 mt-2 text-sm text-muted-foreground">Finished: {{ done() }}</p>
  `,
})
export class CountdownInlineDemo {
  readonly end = Date.now() + 10_000;
  readonly done = signal(false);
}

@Component({
  selector: 'app-countdown-demo',
  imports: [CountdownBasicDemo, CountdownInlineDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('inline') {
        <app-countdown-inline-demo />
      }
      @default {
        <app-countdown-basic-demo />
      }
    }
  `,
})
export class CountdownDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-counting-number-basic-demo',
  imports: [CyrCountingNumberComponent],
  template: `
    <p class="m-0 text-4xl font-semibold"><cyr-counting-number [value]="12840" /></p>
  `,
})
export class CountingNumberBasicDemo {}

@Component({
  selector: 'app-counting-number-format-demo',
  imports: [CyrCountingNumberComponent, CyrButtonComponent],
  template: `
    <div class="flex flex-wrap items-center gap-6">
      <span class="text-3xl font-semibold"><cyr-counting-number prefix="$" [value]="revenue()" [decimals]="2" /></span>
      <span class="text-3xl font-semibold"><cyr-counting-number suffix="%" [value]="98.6" [decimals]="1" /></span>
      <span class="text-3xl font-semibold"><cyr-counting-number prefix="$" [value]="-1840" /></span>
      <cyr-button label="Add sale" outlined (click)="revenue.set(revenue() + 1250.5)" />
    </div>
  `,
})
export class CountingNumberFormatDemo {
  readonly revenue = signal(48210.75);
}

@Component({
  selector: 'app-counting-number-demo',
  imports: [CountingNumberBasicDemo, CountingNumberFormatDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('format') {
        <app-counting-number-format-demo />
      }
      @default {
        <app-counting-number-basic-demo />
      }
    }
  `,
})
export class CountingNumberDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-qr-code-basic-demo',
  imports: [CyrQrCodeComponent],
  template: `
    <cyr-qr-code value="https://example.com/menu" label="Menu of the restaurant" />
  `,
})
export class QrCodeBasicDemo {}

@Component({
  selector: 'app-qr-code-live-demo',
  imports: [CyrQrCodeComponent],
  template: `
    <label class="mb-3 flex max-w-sm flex-col gap-1 text-sm">
      Text
      <input class="h-9 rounded-md border border-border bg-background px-3" [value]="text()" (input)="text.set($any($event.target).value)" />
    </label>
    <div class="flex flex-wrap gap-4">
      <cyr-qr-code [value]="text()" level="L" />
      <cyr-qr-code [value]="text()" level="H" />
    </div>
  `,
})
export class QrCodeLiveDemo {
  readonly text = signal('WIFI:T:WPA;S:Guest network;P:sunny-garden-42;;');
}

@Component({
  selector: 'app-qr-code-colors-demo',
  imports: [CyrQrCodeComponent],
  template: `
    <cyr-qr-code value="https://example.com/tickets/8841" [size]="200" color="#1e3a8a" background="#eff6ff" class="rounded-lg" />
  `,
})
export class QrCodeColorsDemo {}

@Component({
  selector: 'app-qr-code-demo',
  imports: [QrCodeBasicDemo, QrCodeLiveDemo, QrCodeColorsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('live') {
        <app-qr-code-live-demo />
      }
      @case ('colors') {
        <app-qr-code-colors-demo />
      }
      @default {
        <app-qr-code-basic-demo />
      }
    }
  `,
})
export class QrCodeDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-infinite-scroll-basic-demo',
  imports: [CyrInfiniteScrollDirective, CyrScrollAreaComponent],
  template: `
    <cyr-scroll-area class="max-w-sm border border-border" maxHeight="240px" label="Activity">
      @for (item of items(); track item) {
        <p class="m-0 border-b border-border px-3 py-2 text-sm">Activity {{ item }}</p>
      }
      <div cyrInfiniteScroll [infiniteScrollDisabled]="loading() || items().length >= 60" (scrolled)="loadMore()"></div>
      <p class="m-0 px-3 py-2 text-xs text-muted-foreground" role="status">
        {{ loading() ? 'Loading…' : items().length >= 60 ? 'No more activity.' : items().length + ' items' }}
      </p>
    </cyr-scroll-area>
  `,
})
export class InfiniteScrollBasicDemo {
  readonly items = signal(Array.from({ length: 15 }, (_, i) => i + 1));
  readonly loading = signal(false);

  loadMore(): void {
    this.loading.set(true);
    setTimeout(() => {
      const next = this.items().length;
      this.items.set([...this.items(), ...Array.from({ length: 15 }, (_, i) => next + i + 1)]);
      this.loading.set(false);
    }, 600);
  }
}

@Component({
  selector: 'app-infinite-scroll-demo',
  imports: [InfiniteScrollBasicDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {

      @default {
        <app-infinite-scroll-basic-demo />
      }
    }
  `,
})
export class InfiniteScrollDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-observers-intersection-demo',
  imports: [CyrIntersectionDirective],
  template: `
    <p class="m-0 mb-2 text-sm" role="status">The box is {{ visible() ? 'visible' : 'hidden' }}.</p>
    <div class="h-40 max-w-sm overflow-y-auto rounded-md border border-border p-3" tabindex="0" aria-label="Scrollable area">
      <div class="h-56 text-sm text-muted-foreground">Scroll down.</div>
      <div class="rounded-md bg-primary p-3 text-sm text-primary-foreground" cyrIntersection [intersectionThreshold]="0.5" (visibleChange)="visible.set($event)">Watched box</div>
      <div class="h-56"></div>
    </div>
  `,
})
export class ObserversIntersectionDemo {
  readonly visible = signal(false);
}

@Component({
  selector: 'app-observers-resize-demo',
  imports: [CyrResizeDirective],
  template: `
    <div class="w-64 min-w-40 max-w-full resize-x overflow-auto rounded-md border border-border p-3 text-sm" (cyrResize)="width.set($event.width)">
      Width: {{ width() }} px — {{ width() < 240 ? 'compact' : 'wide' }} layout
    </div>
  `,
})
export class ObserversResizeDemo {
  readonly width = signal(0);
}

@Component({
  selector: 'app-observers-demo',
  imports: [ObserversIntersectionDemo, ObserversResizeDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('resize') {
        <app-observers-resize-demo />
      }
      @default {
        <app-observers-intersection-demo />
      }
    }
  `,
})
export class ObserversDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-pipes-basic-demo',
  imports: [CyrCurrencyPipe, CyrFileSizePipe, CyrNumberPipe, CyrRelativeTimePipe],
  template: `
    <dl class="m-0 grid max-w-md grid-cols-2 gap-x-6 gap-y-2 text-sm">
      <dt class="text-muted-foreground">Edited</dt>
      <dd class="m-0">{{ edited | cyrRelativeTime }}</dd>
      <dt class="text-muted-foreground">Release</dt>
      <dd class="m-0">{{ release | cyrRelativeTime }}</dd>
      <dt class="text-muted-foreground">Visits</dt>
      <dd class="m-0">{{ 1284903 | cyrNumber }}</dd>
      <dt class="text-muted-foreground">Followers</dt>
      <dd class="m-0">{{ 1284903 | cyrNumber: { notation: 'compact' } }}</dd>
      <dt class="text-muted-foreground">Price</dt>
      <dd class="m-0">{{ 1499.9 | cyrCurrency: 'EUR' }}</dd>
      <dt class="text-muted-foreground">Upload</dt>
      <dd class="m-0">{{ 3481231 | cyrFileSize }} ({{ 3481231 | cyrFileSize: 2 : true }})</dd>
    </dl>
  `,
})
export class PipesBasicDemo {
  readonly edited = Date.now() - 3 * 60 * 60 * 1000;
  readonly release = Date.now() + 5 * 24 * 60 * 60 * 1000;
}

@Component({
  selector: 'app-pipes-demo',
  imports: [PipesBasicDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {

      @default {
        <app-pipes-basic-demo />
      }
    }
  `,
})
export class PipesDemoComponent {
  readonly example = input('preview');
}
