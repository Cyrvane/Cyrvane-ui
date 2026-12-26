import {
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export interface CyrGalleryImage {
  src: string;
  alt: string;
  /** Smaller image for the strip; the full image is used when missing. */
  thumbnail?: string;
  caption?: string;
  description?: string;
}

export type CyrGalleryThumbnailsPosition = 'bottom' | 'top' | 'start' | 'end' | 'none';

export interface CyrGalleryImageContext {
  $implicit: CyrGalleryImage;
  index: number;
  active: boolean;
}

/** Replaces the caption under the image: `<ng-template cyrGalleryCaption let-image>`. */
@Directive({ selector: 'ng-template[cyrGalleryCaption]' })
export class CyrGalleryCaptionDirective {
  readonly template = inject<TemplateRef<CyrGalleryImageContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrGalleryCaptionDirective, context: unknown): context is CyrGalleryImageContext {
    return true;
  }
}

/** Replaces each thumbnail: `<ng-template cyrGalleryThumbnail let-image let-active="active">`. */
@Directive({ selector: 'ng-template[cyrGalleryThumbnail]' })
export class CyrGalleryThumbnailDirective {
  readonly template = inject<TemplateRef<CyrGalleryImageContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrGalleryThumbnailDirective, context: unknown): context is CyrGalleryImageContext {
    return true;
  }
}

let nextId = 0;

/**
 * Image viewer with a strip of thumbnails, arrows, autoplay and a full screen view.
 */
@Component({
  selector: 'cyr-gallery',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <ng-template #viewer let-full="full">
      <section
        [class]="layoutClasses(full)"
        aria-roledescription="carousel"
        [attr.aria-label]="ariaLabel() ?? texts().gallery.gallery"
        (keydown)="onKeydown($event)"
      >
        <div class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg bg-muted">
          @if (current(); as image) {
            <figure
              class="relative m-0 flex min-h-0 flex-1 items-center justify-center"
              role="group"
              aria-roledescription="slide"
              [attr.aria-label]="positionText()"
            >
              <img
                [src]="image.src"
                [alt]="image.alt"
                [class]="full ? 'max-h-[85dvh] max-w-full object-contain' : 'size-full object-cover'"
                [style.aspect-ratio]="full ? null : aspectRatio()"
                draggable="false"
              />
              @if (showCaption() && (image.caption || captionTemplate())) {
                <figcaption class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-8 pb-3 text-start text-white">
                  @if (captionTemplate(); as custom) {
                    <ng-container [ngTemplateOutlet]="custom.template" [ngTemplateOutletContext]="context(image, active())" />
                  } @else {
                    <p class="text-sm font-semibold">{{ image.caption }}</p>
                    @if (image.description) {
                      <p class="text-xs text-white/80">{{ image.description }}</p>
                    }
                  }
                </figcaption>
              }
            </figure>
          }
          @if (showArrows() && images().length > 1) {
            <button type="button" [class]="arrowClasses('start')" [attr.aria-label]="texts().gallery.previous" [disabled]="!canGo(-1)" (click)="go(-1)">
              <cyr-builtin-icon icon="chevron-left" sizeClass="size-5" class="rtl:-scale-x-100" aria-hidden="true" />
            </button>
            <button type="button" [class]="arrowClasses('end')" [attr.aria-label]="texts().gallery.next" [disabled]="!canGo(1)" (click)="go(1)">
              <cyr-builtin-icon icon="chevron-right" sizeClass="size-5" class="rtl:-scale-x-100" aria-hidden="true" />
            </button>
          }
          <div class="absolute end-2 top-2 flex gap-1">
            @if (autoPlay() !== undefined) {
              <button type="button" [class]="toolClasses" [attr.aria-label]="playing() ? texts().gallery.pause : texts().gallery.play" (click)="togglePlay()">
                <cyr-builtin-icon [icon]="playing() ? 'pause' : 'play'" sizeClass="size-4" aria-hidden="true" />
              </button>
            }
            @if (full) {
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts().gallery.close" (click)="closeFullScreen()">
                <cyr-builtin-icon icon="times" sizeClass="size-4" aria-hidden="true" />
              </button>
            } @else if (fullScreen()) {
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts().gallery.fullScreen" (click)="openFullScreen()">
                <cyr-builtin-icon icon="maximize" sizeClass="size-4" aria-hidden="true" />
              </button>
            }
          </div>
          <span class="sr-only" aria-live="polite" aria-atomic="true">{{ playing() ? '' : positionText() }}</span>
        </div>

        @if (thumbnailsPosition() !== 'none' && images().length > 1) {
          <div
            role="group"
            [attr.aria-label]="texts().gallery.thumbnails"
            [class]="stripClasses()"
          >
            @for (image of images(); track $index; let i = $index) {
              <button
                type="button"
                [class]="thumbClasses(i)"
                [attr.aria-label]="image.alt"
                [attr.aria-current]="i === active() || null"
                (click)="select(i)"
              >
                @if (thumbnailTemplate(); as custom) {
                  <ng-container [ngTemplateOutlet]="custom.template" [ngTemplateOutletContext]="context(image, i)" />
                } @else {
                  <img [src]="image.thumbnail ?? image.src" alt="" class="size-full object-cover" draggable="false" />
                }
              </button>
            }
          </div>
        }
      </section>
    </ng-template>

    <ng-container [ngTemplateOutlet]="viewer" [ngTemplateOutletContext]="{ full: false }" />

    @if (fullScreen()) {
      <dialog
        #dialog
        class="m-auto size-full max-h-none max-w-none bg-transparent p-4 backdrop:bg-black/90"
        [attr.aria-label]="ariaLabel() ?? texts().gallery.gallery"
        (close)="onDialogClosed()"
        (keydown.escape)="onDialogEscape($event)"
        (click)="onDialogClick($event)"
      >
        @if (fullOpen()) {
          <div class="dark flex size-full items-center justify-center">
            <ng-container [ngTemplateOutlet]="viewer" [ngTemplateOutletContext]="{ full: true }" />
          </div>
        }
      </dialog>
    }
  `,
  host: { class: 'cyr-chrome block' },
})
export class CyrGalleryComponent {
  readonly images = input.required<readonly CyrGalleryImage[]>();
  /** Index of the image shown. Supports two-way binding. */
  readonly active = model(0);
  readonly thumbnailsPosition = input<CyrGalleryThumbnailsPosition>('bottom');
  readonly showArrows = input(true, { transform: booleanAttribute });
  readonly showCaption = input(true, { transform: booleanAttribute });
  /** Goes from the last image back to the first one. */
  readonly circular = input(false, { transform: booleanAttribute });
  /** Milliseconds between images. Shows a play and pause button; starts paused. */
  readonly autoPlay = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined || value === null || value === '' ? undefined : numberAttribute(value, 4000)),
  });
  /** Adds a button that opens the image over the whole page. */
  readonly fullScreen = input(false, { transform: booleanAttribute });
  /** Shape of the main image, as a CSS aspect-ratio. */
  readonly aspectRatio = input('16 / 9');
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly captionTemplate = contentChild(CyrGalleryCaptionDirective);
  protected readonly thumbnailTemplate = contentChild(CyrGalleryThumbnailDirective);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  protected readonly id = `cyr-gallery-${nextId++}`;
  readonly playing = signal(false);
  protected readonly fullOpen = signal(false);
  private returnFocus: HTMLElement | null = null;

  protected readonly current = computed(() => this.images()[this.active()]);
  protected readonly positionText = computed(() =>
    cyrFormat(this.texts().gallery.imageOf, this.active() + 1, this.images().length),
  );

  protected readonly toolClasses =
    'inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white outline-none transition-colors hover:bg-black/75 focus-visible:ring-2 focus-visible:ring-white';

  constructor() {
    // With fewer images than before, or an index past the end, the last one shows.
    effect(() => {
      const last = this.images().length - 1;
      if (last >= 0 && this.active() > last) {
        this.active.set(last);
      }
    });
    effect((onCleanup) => {
      const delay = this.autoPlay();
      if (!this.playing() || delay === undefined) {
        return;
      }
      const timer = setInterval(() => this.go(1, true), delay);
      onCleanup(() => clearInterval(timer));
    });
    inject(DestroyRef).onDestroy(() => this.playing.set(false));
  }

  protected context(image: CyrGalleryImage, index: number): CyrGalleryImageContext {
    return { $implicit: image, index, active: index === this.active() };
  }

  protected layoutClasses(full: boolean): string {
    const position = this.thumbnailsPosition();
    return cn(
      'flex gap-2',
      position === 'top' && 'flex-col-reverse',
      position === 'bottom' && 'flex-col',
      position === 'end' && 'flex-row',
      position === 'start' && 'flex-row-reverse',
      position === 'none' && 'flex-col',
      full && 'size-full max-w-6xl',
    );
  }

  protected stripClasses(): string {
    const vertical = this.thumbnailsPosition() === 'start' || this.thumbnailsPosition() === 'end';
    return cn('flex shrink-0 gap-2 p-0.5', vertical ? 'w-20 flex-col overflow-y-auto' : 'overflow-x-auto');
  }

  protected thumbClasses(index: number): string {
    return cn(
      'relative aspect-[4/3] w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 outline-none transition focus-visible:ring-2 focus-visible:ring-ring',
      index === this.active() ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100',
    );
  }

  protected arrowClasses(side: 'start' | 'end'): string {
    return cn(this.toolClasses, 'absolute top-1/2 size-9 -translate-y-1/2 disabled:pointer-events-none disabled:opacity-0', side === 'start' ? 'start-2' : 'end-2');
  }

  protected canGo(step: number): boolean {
    const next = this.active() + step;
    return this.circular() || (next >= 0 && next < this.images().length);
  }

  /** Moves by a number of images. */
  go(step: number, wrap = this.circular()): void {
    const count = this.images().length;
    if (count === 0) {
      return;
    }
    let next = this.active() + step;
    if (wrap) {
      next = ((next % count) + count) % count;
    } else if (next < 0 || next >= count) {
      this.playing.set(false);
      return;
    }
    this.active.set(next);
  }

  select(index: number): void {
    if (index >= 0 && index < this.images().length) {
      this.active.set(index);
    }
  }

  togglePlay(): void {
    this.playing.update((playing) => !playing);
  }

  openFullScreen(): void {
    const dialog = this.dialog()?.nativeElement;
    if (!dialog || dialog.open) {
      return;
    }
    const focused = this.document.activeElement;
    this.returnFocus = focused instanceof HTMLElement ? focused : null;
    this.fullOpen.set(true);
    dialog.showModal();
    afterNextRender(() => dialog.querySelector<HTMLElement>('button')?.focus(), { injector: this.injector });
  }

  closeFullScreen(): void {
    this.dialog()?.nativeElement.close();
  }

  /** The key is for the full screen view: a dialog that holds the gallery does not close too. */
  protected onDialogEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.closeFullScreen();
  }

  protected onDialogClosed(): void {
    this.fullOpen.set(false);
    if (this.returnFocus?.isConnected) {
      this.returnFocus.focus();
    }
    this.returnFocus = null;
  }

  protected onDialogClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target === this.dialog()?.nativeElement || target.classList.contains('dark')) {
      this.closeFullScreen();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.target as HTMLElement).closest('input, textarea')) {
      return;
    }
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    switch (event.key) {
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        this.go(1);
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        this.go(-1);
        break;
      case 'Home':
        this.select(0);
        break;
      case 'End':
        this.select(this.images().length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
    this.playing.set(false);
  }
}
