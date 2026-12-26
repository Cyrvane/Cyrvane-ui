import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
} from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrResizableOrientation = 'horizontal' | 'vertical';

let panelSequence = 0;

/** Panel of a resizable group. Its size is a percentage of the group. */
@Component({
  selector: 'cyr-resizable-panel',
  template: `<ng-content />`,
  host: {
    class: 'relative block min-h-0 min-w-0 overflow-hidden',
    '[id]': 'id',
    '[style.flex]': 'flex()',
  },
})
export class CyrResizablePanelComponent {
  /** Initial size in percent; panels without it share the rest. */
  readonly defaultSize = input<number | undefined, unknown>(undefined, { transform: (v: unknown) => (v == null || v === '' ? undefined : numberAttribute(v)) });
  readonly minSize = input(0, { transform: numberAttribute });
  readonly maxSize = input(100, { transform: numberAttribute });

  readonly id = `cyr-resizable-panel-${++panelSequence}`;
  private readonly group = inject(forwardRef(() => CyrResizableComponent));
  readonly size = computed(() => this.group.sizeOf(this));
  protected readonly flex = computed(() => `${this.size()} 1 0px`);
}

/** Bar between two panels that changes their sizes with the pointer or the keyboard. */
@Component({
  selector: 'cyr-resizable-handle',
  template: `
    @if (withHandle()) {
      <span [class]="gripClasses()" aria-hidden="true">
        <span class="size-0.5 rounded-full bg-muted-foreground"></span>
        <span class="size-0.5 rounded-full bg-muted-foreground"></span>
        <span class="size-0.5 rounded-full bg-muted-foreground"></span>
      </span>
    }
  `,
  host: {
    role: 'separator',
    tabindex: '0',
    '[class]': 'classes()',
    '[attr.aria-orientation]': "group.orientation() === 'horizontal' ? 'vertical' : 'horizontal'",
    '[attr.aria-label]': 'ariaLabel() ?? texts().common.resize',
    '[attr.aria-controls]': 'before()?.id ?? null',
    '[attr.aria-valuenow]': 'valueNow()',
    '[attr.aria-valuemin]': 'before()?.minSize() ?? 0',
    '[attr.aria-valuemax]': 'before()?.maxSize() ?? 100',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerUp($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CyrResizableHandleComponent {
  /** Shows a grip in the middle of the bar. */
  readonly withHandle = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Percentage moved by each arrow key. */
  readonly keyboardStep = input(5, { transform: numberAttribute });

  protected readonly group = inject(forwardRef(() => CyrResizableComponent));
  protected readonly texts = inject(CyrI18n).texts;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private drag: { start: number; sizes: number[] } | null = null;

  private readonly index = computed(() => this.group.handles().indexOf(this));
  protected readonly before = computed(() => this.group.panels()[this.index()]);
  protected readonly valueNow = computed(() => Math.round(this.before()?.size() ?? 0));

  protected readonly classes = computed(() =>
    cn(
      'relative flex shrink-0 touch-none select-none items-center justify-center bg-border outline-none transition-colors',
      'hover:bg-primary/60 focus-visible:bg-primary focus-visible:ring-2 focus-visible:ring-ring',
      "after:absolute after:content-['']",
      this.group.orientation() === 'horizontal'
        ? 'w-px cursor-col-resize after:inset-y-0 after:-inset-x-1.5'
        : 'h-px cursor-row-resize after:inset-x-0 after:-inset-y-1.5',
    ),
  );

  protected readonly gripClasses = computed(() =>
    cn(
      'z-10 flex items-center justify-center gap-0.5 rounded-sm border border-border bg-background',
      this.group.orientation() === 'horizontal' ? 'h-5 w-3 flex-col' : 'h-3 w-5',
    ),
  );

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    this.host.nativeElement.setPointerCapture(event.pointerId);
    this.host.nativeElement.focus();
    this.drag = { start: this.axis(event), sizes: [...this.group.sizes()] };
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.drag == null) {
      return;
    }
    const total = this.group.length();
    if (total <= 0) {
      return;
    }
    // Only the horizontal axis follows the reading direction.
    const reversed = this.group.orientation() === 'horizontal' && this.group.isRtl();
    const delta = ((this.axis(event) - this.drag.start) / total) * 100 * (reversed ? -1 : 1);
    this.group.resize(this.index(), delta, this.drag.sizes);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.drag == null) {
      return;
    }
    this.host.nativeElement.releasePointerCapture(event.pointerId);
    this.drag = null;
    this.group.commit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const horizontal = this.group.orientation() === 'horizontal';
    const step = this.keyboardStep();
    const rtl = horizontal && this.group.isRtl();
    let delta: number | null = null;
    switch (event.key) {
      case horizontal ? 'ArrowLeft' : 'ArrowUp':
        delta = rtl ? step : -step;
        break;
      case horizontal ? 'ArrowRight' : 'ArrowDown':
        delta = rtl ? -step : step;
        break;
      case 'Home':
        delta = -100;
        break;
      case 'End':
        delta = 100;
        break;
    }
    if (delta == null) {
      return;
    }
    event.preventDefault();
    this.group.resize(this.index(), delta, this.group.sizes());
    this.group.commit();
  }

  private axis(event: PointerEvent): number {
    return this.group.orientation() === 'horizontal' ? event.clientX : event.clientY;
  }
}

/** Group of panels separated by handles that change their sizes. */
@Component({
  selector: 'cyr-resizable',
  template: `<ng-content />`,
  host: {
    class: 'flex size-full overflow-hidden',
    '[class.flex-col]': "orientation() === 'vertical'",
  },
})
export class CyrResizableComponent {
  readonly orientation = input<CyrResizableOrientation>('horizontal');
  /** Emits the sizes in percent after each change. */
  readonly layoutChange = output<number[]>();

  readonly panels = contentChildren(CyrResizablePanelComponent);
  readonly handles = contentChildren(CyrResizableHandleComponent);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Sizes in percent, one per panel; reset when the panels change. */
  readonly sizes = linkedSignal<number[]>(() => {
    const panels = this.panels();
    const fixed = panels.reduce((sum, panel) => sum + (panel.defaultSize() ?? 0), 0);
    const free = panels.filter((panel) => panel.defaultSize() == null).length;
    const share = free > 0 ? Math.max(0, 100 - fixed) / free : 0;
    return panels.map((panel) => panel.defaultSize() ?? share);
  });

  sizeOf(panel: CyrResizablePanelComponent): number {
    return this.sizes()[this.panels().indexOf(panel)] ?? 0;
  }

  /** Length of the group along its axis, in pixels. */
  length(): number {
    const rect = this.host.nativeElement.getBoundingClientRect();
    return this.orientation() === 'horizontal' ? rect.width : rect.height;
  }

  isRtl(): boolean {
    return getComputedStyle(this.host.nativeElement).direction === 'rtl';
  }

  /** Moves `delta` percent from the panel after the handle to the one before it, within their limits. */
  resize(handleIndex: number, delta: number, from: readonly number[]): void {
    const panels = this.panels();
    const before = panels[handleIndex];
    const after = panels[handleIndex + 1];
    if (before == null || after == null) {
      return;
    }
    const pair = from[handleIndex] + from[handleIndex + 1];
    let next = from[handleIndex] + delta;
    next = Math.min(next, before.maxSize(), pair - after.minSize());
    next = Math.max(next, before.minSize(), pair - after.maxSize());
    const sizes = [...from];
    sizes[handleIndex] = next;
    sizes[handleIndex + 1] = pair - next;
    this.sizes.set(sizes);
  }

  /** Emits the current layout. */
  commit(): void {
    this.layoutChange.emit([...this.sizes()]);
  }
}
