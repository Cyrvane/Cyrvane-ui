// Live examples of the Overlay page. The code of each class is the one shown in the docs.
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { CyrOverlayRef, type CyrOverlaySide } from '@cyrvane/ui';

@Component({
  selector: 'app-overlay-status-demo',
  template: `
    <button
      #trigger
      type="button"
      class="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm"
      aria-haspopup="true"
      [attr.aria-expanded]="open()"
      (click)="toggle()"
    >
      Status: {{ status() }}
    </button>
    <ng-template #panel>
      <div
        role="group"
        aria-label="Status"
        class="cyr-overlay-panel fixed z-50 flex min-w-40 flex-col rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md"
        (keydown.escape)="close(true)"
      >
        @for (option of options; track option) {
          <button
            type="button"
            class="rounded-sm px-2 py-1.5 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            [attr.aria-pressed]="option === status()"
            (click)="choose(option)"
          >
            {{ option }}
          </button>
        }
      </div>
    </ng-template>
  `,
})
export class OverlayStatusDemo {
  readonly options = ['Online', 'Away', 'Busy'];
  readonly status = signal('Online');
  readonly open = signal(false);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<TemplateRef<void>>('panel');
  private readonly overlay = new CyrOverlayRef({
    viewContainer: inject(ViewContainerRef),
    template: () => this.panel(),
    anchor: () => this.trigger().nativeElement,
    placement: () => ({ matchWidth: 'min' }),
    outside: () => this.close(false),
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.overlay.detach(false));
  }

  toggle(): void {
    if (this.open()) {
      this.close(false);
      return;
    }
    this.open.set(true);
    this.overlay.attach()?.querySelector('button')?.focus();
  }

  choose(option: string): void {
    this.status.set(option);
    this.close(true);
  }

  close(restoreFocus: boolean): void {
    this.open.set(false);
    this.overlay.detach();
    if (restoreFocus) {
      this.trigger().nativeElement.focus();
    }
  }
}

@Component({
  selector: 'app-overlay-sides-demo',
  template: `
    <div class="flex flex-wrap gap-2">
      @for (side of sides; track side) {
        <button
          type="button"
          class="h-9 rounded-md border border-border bg-background px-3 text-sm capitalize"
          [attr.aria-expanded]="current() === side"
          [attr.aria-controls]="current() === side ? 'overlay-side-note' : null"
          (click)="show(side, $event)"
        >
          {{ side }}
        </button>
      }
    </div>
    <ng-template #note>
      <p
        id="overlay-side-note"
        role="status"
        class="cyr-overlay-panel fixed z-50 m-0 w-48 rounded-md border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md"
      >
        Opens on the {{ current() }} side, or on the opposite one when there is no room.
      </p>
    </ng-template>
  `,
})
export class OverlaySidesDemo {
  readonly sides: readonly CyrOverlaySide[] = ['top', 'right', 'bottom', 'left'];
  readonly current = signal<CyrOverlaySide | null>(null);

  private anchor: HTMLElement | undefined;
  private readonly injector = inject(Injector);
  private readonly note = viewChild.required<TemplateRef<void>>('note');
  private readonly overlay = new CyrOverlayRef({
    viewContainer: inject(ViewContainerRef),
    template: () => this.note(),
    anchor: () => this.anchor,
    placement: () => ({ side: this.current() ?? 'bottom', align: 'center', gap: 8 }),
    inside: () => [this.anchor?.parentElement],
    outside: () => this.hide(),
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.overlay.detach(false));
  }

  show(side: CyrOverlaySide, event: MouseEvent): void {
    if (this.current() === side) {
      this.hide();
      return;
    }
    this.anchor = event.currentTarget as HTMLElement;
    this.current.set(side);
    this.overlay.attach();
    // The text of the note changed with the side: place it again with its new size.
    afterNextRender(() => this.overlay.update(), { injector: this.injector });
  }

  hide(): void {
    this.current.set(null);
    this.overlay.detach();
  }
}

/** Live examples of the Overlay page. */
@Component({
  selector: 'app-overlay-demo',
  imports: [OverlayStatusDemo, OverlaySidesDemo],
  host: { class: 'contents' },
  template: `
    @switch (example()) {
      @case ('sides') {
        <app-overlay-sides-demo />
      }
      @default {
        <app-overlay-status-demo />
      }
    }
  `,
})
export class OverlayDemoComponent {
  readonly example = input('preview');
}
