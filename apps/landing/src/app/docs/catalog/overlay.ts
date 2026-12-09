import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'overlay',
  name: 'Overlay',
  category: 'utility',
  descriptionKey: 'components.overlay.description',
  importStatement: `import { CyrOverlayRef, type CyrOverlayPlacementOptions } from '@cyrvane/ui';`,
  selector: 'CyrOverlayRef',
  usageHtml: `<ng-template #panel>
  <div class="fixed z-50 rounded-md border border-border bg-popover p-1 shadow-md">...</div>
</ng-template>`,
  api: [
    { name: 'viewContainer', type: `ViewContainerRef`, defaultValue: `—`, descriptionKey: 'components.overlay.api.viewContainer' },
    { name: 'template', type: `() => TemplateRef<C> | undefined`, defaultValue: `—`, descriptionKey: 'components.overlay.api.template' },
    { name: 'anchor', type: `() => HTMLElement | undefined`, defaultValue: `—`, descriptionKey: 'components.overlay.api.anchor' },
    { name: 'container', type: `() => HTMLElement`, defaultValue: `document.body`, descriptionKey: 'components.overlay.api.container' },
    { name: 'placement', type: `() => CyrOverlayPlacementOptions`, defaultValue: `{}`, descriptionKey: 'components.overlay.api.placement' },
    { name: 'place', type: `(panel, anchor, container) => boolean`, defaultValue: `undefined`, descriptionKey: 'components.overlay.api.place' },
    { name: 'inside', type: `() => readonly (Element | null | undefined)[]`, defaultValue: `[]`, descriptionKey: 'components.overlay.api.inside' },
    { name: 'outside', type: `(event: PointerEvent) => void`, defaultValue: `undefined`, descriptionKey: 'components.overlay.api.outside' },
    { name: 'placed', type: `(placement: CyrOverlayPlacement | undefined) => void`, defaultValue: `undefined`, descriptionKey: 'components.overlay.api.placed' },
    { name: 'context', type: `() => C`, defaultValue: `undefined`, descriptionKey: 'components.overlay.api.context' },
  ],
  methods: [
    { name: 'attach', parameters: '', descriptionKey: 'components.overlay.methods.attach' },
    { name: 'update', parameters: '', descriptionKey: 'components.overlay.methods.update' },
    { name: 'detach', parameters: 'animate = true', descriptionKey: 'components.overlay.methods.detach' },
  ],
  interfaces: [
    {
      name: 'CyrOverlayPlacementOptions',
      descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.description',
      props: [
        { name: 'side', type: `'top' | 'right' | 'bottom' | 'left'`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.side' },
        { name: 'align', type: `'start' | 'center' | 'end'`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.align' },
        { name: 'gap', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.gap' },
        { name: 'margin', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.margin' },
        { name: 'flip', type: `boolean`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.flip' },
        { name: 'flipAlign', type: `boolean`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.flipAlign' },
        { name: 'rtl', type: `boolean`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.rtl' },
        { name: 'matchWidth', type: `'none' | 'min' | 'equal'`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacementOptions.matchWidth' },
      ],
    },
    {
      name: 'CyrOverlayPlacement',
      descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.description',
      props: [
        { name: 'top', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.top' },
        { name: 'left', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.left' },
        { name: 'side', type: `CyrOverlaySide`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.side' },
        { name: 'arrowOffset', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.arrowOffset' },
        { name: 'width', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.width' },
        { name: 'height', type: `number`, descriptionKey: 'components.overlay.interfaces.CyrOverlayPlacement.height' },
      ],
    },
  ],
  services: [
    {
      name: 'Functions',
      descriptionKey: 'components.overlay.functions.description',
      methods: [
        { name: 'cyrComputeOverlayPlacement', parameters: `anchor: CyrOverlayRect, panel: CyrOverlaySize, viewport: CyrOverlaySize, options?`, descriptionKey: 'components.overlay.functions.cyrComputeOverlayPlacement' },
        { name: 'cyrPlaceOverlay', parameters: `panel: HTMLElement, anchor: HTMLElement | CyrOverlayRect, options?`, descriptionKey: 'components.overlay.functions.cyrPlaceOverlay' },
        { name: 'cyrAnchorHidden', parameters: `anchor: Element, ignore?: readonly (Element | null | undefined)[]`, descriptionKey: 'components.overlay.functions.cyrAnchorHidden' },
        { name: 'cyrHideWithAnchor', parameters: `panel: HTMLElement, anchor: Element`, descriptionKey: 'components.overlay.functions.cyrHideWithAnchor' },
        { name: 'cyrListenOverlay', parameters: `document: Document, listeners: CyrOverlayListeners`, descriptionKey: 'components.overlay.functions.cyrListenOverlay' },
        { name: 'cyrAttachPortal', parameters: `viewContainer, template, container, context?`, descriptionKey: 'components.overlay.functions.cyrAttachPortal' },
        { name: 'cyrResolveOverlayContainer', parameters: `target: CyrAppendToTarget, self: HTMLElement, document: Document, fallback?: 'body' | 'self'`, descriptionKey: 'components.overlay.functions.cyrResolveOverlayContainer' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.overlay.examples.basic.title',
      descriptionKey: 'components.overlay.examples.basic.description',
      usageHtml: `<button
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
</ng-template>`,
      usageTs: `import { Component, DestroyRef, ElementRef, TemplateRef, ViewContainerRef, inject, signal, viewChild } from '@angular/core';
import { CyrOverlayRef } from '@cyrvane/ui';

@Component({
  selector: 'app-status-picker',
  template: \`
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
  \`,
})
export class StatusPicker {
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
`,
      keyboard: [],
    },
    {
      id: 'sides',
      titleKey: 'components.overlay.examples.sides.title',
      descriptionKey: 'components.overlay.examples.sides.description',
      usageHtml: `<div class="flex flex-wrap gap-2">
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
</ng-template>`,
      usageTs: `import {
  Component,
  DestroyRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CyrOverlayRef, type CyrOverlaySide } from '@cyrvane/ui';

@Component({
  selector: 'app-side-notes',
  template: \`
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
  \`,
})
export class SideNotes {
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
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.overlay.accessibility.screenReader',
    keyboard: [
      { key: 'escape', descriptionKey: 'components.overlay.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
