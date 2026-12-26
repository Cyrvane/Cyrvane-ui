import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  numberAttribute,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import type { CyrVideoSource, CyrVideoTrack } from './video.models';
import { CYR_SPHERE_START, CyrSphereRenderer, cyrSphereDrag, cyrSphereKey, cyrSphereLookAt, type CyrSphereView } from '../utils/sphere';

/** Seconds that the arrows move the video. */
const SEEK_STEP = 5;
/** Seconds that Page Up and Page Down move the video. */
const SEEK_PAGE = 10;
const VOLUME_STEP = 0.1;
let nextId = 0;

/** Milliseconds without pointer activity before the controls hide while playing. */
const IDLE_DELAY = 2500;

/** Fullscreen on the video element itself, the only kind some mobile browsers support. */
interface CyrLegacyFullscreenVideo extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
}

/** `0:42`, `3:05` or `1:02:09`. */
function formatTime(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${minutes}:${secs}`;
}

/**
 * Video player with its own controls: play, a timeline with what is loaded, volume, captions, picture in
 * picture, theater mode and full screen, plus a settings menu for ambient mode, playback speed and captions,
 * all usable with the keyboard. The controls
 * hide while the video plays and come back with the pointer or the focus. `native` uses the controls
 * of the browser instead, and `controls="false"` shows the video alone, for muted background loops.
 */
@Component({
  selector: 'cyr-video',
  imports: [CyrBuiltinIconComponent],
  template: `
    @if (ambient()) {
      <video
        #glow
        class="pointer-events-none absolute inset-0 -z-10 size-full rounded-md object-cover"
        [style.opacity]="glowOpacity()"
        [style.filter]="glowFilter()"
        [attr.src]="singleSrc()"
        [attr.poster]="poster() ?? null"
        [attr.preload]="preload()"
        [attr.crossorigin]="crossorigin() ?? null"
        [loop]="loop()"
        [muted]="true"
        muted
        playsinline
        disablepictureinpicture
        disableremoteplayback
        tabindex="-1"
        aria-hidden="true"
      >
        @for (source of sourceList(); track source.src) {
          <source [src]="source.src" [attr.type]="source.type ?? null" />
        }
      </video>
    }
    <div
      #frame
      [class]="frameClasses()"
      [style.aspect-ratio]="isFullscreen() ? null : aspectRatio()"
      [attr.role]="custom() ? 'region' : null"
      [attr.aria-label]="custom() ? label() : null"
      [attr.aria-busy]="custom() && waiting() ? 'true' : null"
      [attr.aria-describedby]="sphereWanted() ? hintId : null"
      [attr.tabindex]="custom() ? 0 : null"
      (keydown)="onKeydown($event)"
      (pointermove)="wake()"
      (pointerdown)="wake()"
      (pointerleave)="hover.set(false)"
      (focusin)="focusInside.set(true)"
      (focusout)="onFocusOut($event)"
    >
      <video
        #video
        [class]="videoClasses()"
        [attr.src]="singleSrc()"
        [attr.poster]="poster() ?? null"
        [attr.preload]="preload()"
        [attr.crossorigin]="crossorigin() ?? null"
        [attr.aria-label]="custom() ? null : label()"
        [autoplay]="autoplay()"
        [attr.muted]="autoplay() ? '' : null"
        [loop]="loop()"
        [controls]="native()"
        playsinline
        (click)="custom() && toggle()"
        (play)="onPlayState(true)"
        (pause)="onPlayState(false)"
        (ended)="onEnded()"
        (waiting)="waiting.set(true)"
        (playing)="waiting.set(false)"
        (canplay)="waiting.set(false)"
        (loadedmetadata)="onMetadata()"
        (durationchange)="duration.set(video.duration)"
        (timeupdate)="onTimeUpdate()"
        (progress)="onProgress()"
        (volumechange)="onVolumeChange()"
        (ratechange)="rate.set(video.playbackRate); syncGlow()"
        (seeked)="videoStarted.set(true); syncGlow(); requestSphereFrame()"
        (loadeddata)="requestSphereFrame()"
        (enterpictureinpicture)="inPictureInPicture.set(true)"
        (leavepictureinpicture)="inPictureInPicture.set(false)"
        (error)="onError()"
      >
        @for (source of sourceList(); track source.src; let last = $last) {
          <source [src]="source.src" [attr.type]="source.type ?? null" (error)="last && onError()" />
        }
        @for (track of tracks(); track track.src) {
          <track [src]="track.src" [attr.srclang]="track.srclang" [attr.label]="track.label" [attr.kind]="track.kind ?? 'subtitles'" [attr.default]="native() && track.default ? '' : null" />
        }
      </video>

      @if (sphereWanted()) {
        <canvas
          #sphere
          [class]="sphereShown() ? 'absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing' : 'pointer-events-none absolute inset-0 size-full opacity-0'"
          aria-hidden="true"
          (pointerdown)="onSpherePointerDown($event)"
        ></canvas>
        @if (cueText()) {
          <div class="pointer-events-none absolute inset-x-0 flex justify-center px-ui-4 transition-[bottom] duration-200 motion-reduce:transition-none" [style.bottom]="controlsVisible() ? '5rem' : '1.5rem'">
            <span class="rounded bg-black/75 px-ui-2 py-0.5 text-center text-ui-sm whitespace-pre-line">{{ cueText() }}</span>
          </div>
        }
        <span class="sr-only" [id]="hintId">{{ texts().video.view360 }}</span>
      }

      @if (custom()) {
        @if (failed()) {
          <div class="absolute inset-0 flex items-center justify-center bg-black/80 p-ui-4 text-center text-ui-sm" role="status">
            {{ texts().video.error }}
          </div>
        } @else {
          @if (waiting() && playing()) {
            <span class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <cyr-builtin-icon icon="spinner" sizeClass="size-10" />
            </span>
          } @else if (!playing()) {
            <span class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <span class="flex size-14 items-center justify-center rounded-full bg-black/60 shadow-lg">
                <cyr-builtin-icon icon="play" sizeClass="size-7" />
              </span>
            </span>
          }

          @if (settingsOpen()) {
            <div
              #menu
              [id]="menuId"
              role="menu"
              [attr.aria-label]="texts().video.settings"
              class="absolute bottom-16 end-3 z-10 max-h-[calc(100%-5rem)] w-72 max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-xl bg-black/85 p-ui-1.5 text-ui-sm shadow-xl backdrop-blur-md"
              (keydown)="onMenuKeydown($event)"
              (focusout)="onMenuFocusOut($event)"
            >
              @switch (settingsView()) {
                @case ('speed') {
                  <button type="button" role="menuitem" data-back [class]="menuItemClasses" (click)="openView('main')">
                    <cyr-builtin-icon icon="chevron-left" sizeClass="size-4" />
                    <span class="font-medium">{{ texts().video.speed }}</span>
                  </button>
                  <div class="my-ui-1 h-px bg-white/15" role="separator"></div>
                  @for (option of playbackRates(); track option) {
                    <button type="button" role="menuitemradio" [attr.aria-checked]="option === rate()" [class]="menuItemClasses" (click)="setRate(option)">
                      <span class="inline-flex size-4 shrink-0 items-center justify-center">
                        @if (option === rate()) {
                          <cyr-builtin-icon icon="check" sizeClass="size-4" />
                        }
                      </span>
                      {{ rateText(option) }}
                    </button>
                  }
                }
                @case ('captions') {
                  <button type="button" role="menuitem" data-back [class]="menuItemClasses" (click)="openView('main')">
                    <cyr-builtin-icon icon="chevron-left" sizeClass="size-4" />
                    <span class="font-medium">{{ texts().video.captions }}</span>
                  </button>
                  <div class="my-ui-1 h-px bg-white/15" role="separator"></div>
                  <button type="button" role="menuitemradio" [attr.aria-checked]="captionIndex() < 0" [class]="menuItemClasses" (click)="setCaptions(-1)">
                    <span class="inline-flex size-4 shrink-0 items-center justify-center">
                      @if (captionIndex() < 0) {
                        <cyr-builtin-icon icon="check" sizeClass="size-4" />
                      }
                    </span>
                    {{ texts().video.off }}
                  </button>
                  @for (track of tracks(); track track.src; let index = $index) {
                    <button type="button" role="menuitemradio" [attr.aria-checked]="captionIndex() === index" [class]="menuItemClasses" (click)="setCaptions(index)">
                      <span class="inline-flex size-4 shrink-0 items-center justify-center">
                        @if (captionIndex() === index) {
                          <cyr-builtin-icon icon="check" sizeClass="size-4" />
                        }
                      </span>
                      {{ track.label }}
                    </button>
                  }
                }
                @default {
                  <button type="button" role="menuitemcheckbox" [attr.aria-checked]="ambient()" [class]="menuItemClasses" (click)="toggleAmbient()">
                    <cyr-builtin-icon icon="ambient" sizeClass="size-5" />
                    <span class="flex-1 whitespace-nowrap">{{ texts().video.ambientMode }}</span>
                    <span [class]="ambient() ? 'relative h-5 w-9 rounded-full bg-white transition-colors' : 'relative h-5 w-9 rounded-full bg-white/30 transition-colors'" aria-hidden="true">
                      <span [class]="ambient() ? 'absolute top-0.5 left-4.5 size-4 rounded-full bg-black transition-[left] motion-reduce:transition-none' : 'absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-[left] motion-reduce:transition-none'"></span>
                    </span>
                  </button>
                  @if (playbackRates().length > 1) {
                    <button type="button" role="menuitem" data-view="speed" [class]="menuItemClasses" (click)="openView('speed')">
                      <cyr-builtin-icon icon="gauge" sizeClass="size-5" />
                      <span class="flex-1 whitespace-nowrap">{{ texts().video.speed }}</span>
                      <span class="opacity-80">{{ rateText(rate()) }}</span>
                      <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" />
                    </button>
                  }
                  @if (tracks().length > 0) {
                    <button type="button" role="menuitem" data-view="captions" [class]="menuItemClasses" (click)="openView('captions')">
                      <cyr-builtin-icon icon="captions" sizeClass="size-5" />
                      <span class="flex-1">{{ texts().video.captions }}</span>
                      <span class="opacity-80">{{ captionText() }}</span>
                      <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" />
                    </button>
                  }
                }
              }
            </div>
          }

          <div [class]="barClasses()">
            <div
              #seekBar
              class="group/seek relative flex h-4 cursor-pointer touch-none items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white"
              dir="ltr"
              role="slider"
              tabindex="0"
              [attr.aria-label]="texts().video.seek"
              aria-valuemin="0"
              [attr.aria-valuemax]="seekMax()"
              [attr.aria-valuenow]="seekNow()"
              [attr.aria-valuetext]="timeText()"
              [attr.aria-disabled]="canSeek() ? null : 'true'"
              (pointerdown)="onSeekPointerDown($event)"
              (keydown)="onSeekKeydown($event)"
            >
              <span class="relative h-1 w-full overflow-hidden rounded-full bg-white/35 shadow-[0_0_3px_rgb(0_0_0/0.6)] transition-[height] group-hover/seek:h-1.5 motion-reduce:transition-none">
                <span class="absolute inset-y-0 left-0 bg-white/45" [style.width.%]="bufferedPercent()"></span>
                <span class="absolute inset-y-0 left-0 bg-primary" [style.width.%]="progressPercent()"></span>
              </span>
              <span class="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" [style.left.%]="progressPercent()" aria-hidden="true"></span>
            </div>

            <div class="flex items-center gap-ui-2">
              <div [class]="pillClasses()">
                <button type="button" [class]="buttonClasses" [attr.aria-label]="playLabel()" (click)="toggle()">
                  <cyr-builtin-icon [icon]="playing() ? 'pause' : atEnd() ? 'refresh' : 'play'" sizeClass="size-5" />
                </button>

                <div class="group/volume flex items-center">
                  <button type="button" [class]="buttonClasses" [attr.aria-label]="silent() ? texts().video.unmute : texts().video.mute" (click)="toggleMute()">
                    <cyr-builtin-icon [icon]="silent() ? 'volume-off' : 'volume'" sizeClass="size-5" />
                  </button>
                  <div
                    class="relative flex h-4 w-0 cursor-pointer touch-none items-center rounded-sm opacity-0 outline-none transition-[width,opacity,margin] duration-200 group-hover/volume:me-ui-2 group-hover/volume:w-16 group-hover/volume:opacity-100 group-focus-within/volume:me-ui-2 group-focus-within/volume:w-16 group-focus-within/volume:opacity-100 focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
                    dir="ltr"
                    role="slider"
                    tabindex="0"
                    [attr.aria-label]="texts().video.volume"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    [attr.aria-valuenow]="volumePercent()"
                    [attr.aria-valuetext]="volumePercent() + '%'"
                    (pointerdown)="onVolumePointerDown($event)"
                    (keydown)="onVolumeKeydown($event)"
                  >
                    <span class="relative h-1 w-full overflow-hidden rounded-full bg-white/30">
                      <span class="absolute inset-y-0 left-0 bg-white" [style.width.%]="volumePercent()"></span>
                    </span>
                    <span class="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" [style.left.%]="volumePercent()" aria-hidden="true"></span>
                  </div>
                </div>

                @if (canSeek()) {
                  <button type="button" [class]="timeClasses" [attr.aria-pressed]="showRemaining()" (click)="showRemaining.set(!showRemaining())">
                    <span>{{ showRemaining() ? '-' + remainingLabel() : currentLabel() }}</span><span class="opacity-80">&nbsp;/ {{ durationLabel() }}</span>
                    <span class="sr-only">, {{ texts().video.remainingTime }}</span>
                  </button>
                } @else {
                  <span class="px-ui-2 pe-ui-3 text-ui-xs tabular-nums whitespace-nowrap">{{ currentLabel() }}</span>
                }
              </div>

              <span class="flex-1"></span>

              <div [class]="pillClasses()">
                @if (tracks().length > 0) {
                  <button type="button" [class]="buttonClasses" [attr.aria-label]="captionsLabel()" [attr.aria-pressed]="captionIndex() >= 0" (click)="cycleCaptions()">
                    <cyr-builtin-icon icon="captions" sizeClass="size-5" />
                  </button>
                }
                <button
                  #settingsButton
                  type="button"
                  [class]="buttonClasses"
                  [attr.aria-label]="texts().video.settings"
                  aria-haspopup="menu"
                  [attr.aria-expanded]="settingsOpen()"
                  [attr.aria-controls]="settingsOpen() ? menuId : null"
                  (click)="toggleSettings()"
                >
                  <cyr-builtin-icon icon="settings" sizeClass="size-5" />
                </button>
                @if (pictureInPicture() && pictureInPictureSupported()) {
                  <button type="button" [class]="buttonClasses" [attr.aria-label]="texts().video.pictureInPicture" [attr.aria-pressed]="inPictureInPicture()" (click)="togglePictureInPicture()">
                    <cyr-builtin-icon icon="picture-in-picture" sizeClass="size-5" />
                  </button>
                }
                @if (theaterButton() && !isFullscreen()) {
                  <button type="button" [class]="buttonClasses" [attr.aria-label]="theaterOn() ? texts().video.exitTheater : texts().video.theater" (click)="toggleTheater()">
                    <cyr-builtin-icon [icon]="theaterOn() ? 'theater-exit' : 'theater'" sizeClass="size-5" />
                  </button>
                }
                @if (fullscreen()) {
                  <button type="button" [class]="buttonClasses" [attr.aria-label]="isFullscreen() ? texts().video.exitFullscreen : texts().video.fullscreen" (click)="toggleFullscreen()">
                    <cyr-builtin-icon [icon]="isFullscreen() ? 'minimize' : 'maximize'" sizeClass="size-5" />
                  </button>
                }
              </div>
            </div>
          </div>
        }
      }
    </div>
  `,
  host: { class: 'relative isolate block', '[attr.data-theater]': 'theaterOn() ? "" : null' },
})
export class CyrVideoComponent {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  /** Address of the video, or several files in different formats; the browser plays the first it supports. */
  readonly src = input.required<string | readonly CyrVideoSource[]>();
  /** Accessible name of the player, such as the title of the video. */
  readonly label = input.required<string>();
  /** Image shown before the video plays. */
  readonly poster = input<string | undefined>(undefined);
  /** Subtitles or captions, as WebVTT files. */
  readonly tracks = input<readonly CyrVideoTrack[]>([]);
  /** Starts playing on load. Browsers allow it only without sound, so it also mutes the video. */
  readonly autoplay = input(false, { transform: booleanAttribute });
  readonly loop = input(false, { transform: booleanAttribute });
  readonly preload = input<'none' | 'metadata' | 'auto'>('metadata');
  /** Needed to load tracks from another origin. */
  readonly crossorigin = input<'anonymous' | 'use-credentials' | undefined>(undefined);
  /** Width-to-height ratio of the frame, as a CSS value. */
  readonly aspectRatio = input('16 / 9');
  /** Shows the controls of the player. Without them, the video plays alone (for muted background loops). */
  readonly controls = input(true, { transform: booleanAttribute });
  /** Uses the controls of the browser instead of the ones of the component. */
  readonly native = input(false, { transform: booleanAttribute });
  /** Speeds offered in the settings menu. An empty list or a single speed hides the option. */
  readonly playbackRates = input<readonly number[]>([0.5, 1, 1.25, 1.5, 2]);
  /** Shows the picture in picture button, where the browser supports it. */
  readonly pictureInPicture = input(true, { transform: booleanAttribute });
  /** Shows the full screen button. */
  readonly fullscreen = input(true, { transform: booleanAttribute });
  /**
   * Bias lighting: a blurred copy of the video behind the player spills its colors around it.
   * The copy is muted and hidden from assistive technology, but the browser decodes the video twice.
   */
  readonly biasLighting = input(false, { transform: booleanAttribute });
  /** Emits when the user turns bias lighting on or off from the settings menu, so `[(biasLighting)]` works. */
  readonly biasLightingChange = output<boolean>();
  /** Strength of the bias lighting, from 0 to 1. */
  readonly biasLightingOpacity = input(0.7, { transform: numberAttribute });
  /** How far the bias lighting spreads, as the blur radius in pixels. */
  readonly biasLightingBlur = input(64, { transform: numberAttribute });
  /** Shows the theater mode button (and the T key). The page decides what theater mode looks like. */
  readonly theaterButton = input(false, { transform: booleanAttribute });
  /** Theater mode: a wider player. Bind it with `[(theater)]` to resize the layout around the player. */
  readonly theater = input(false, { transform: booleanAttribute });
  readonly theaterChange = output<boolean>();
  /**
   * How the frames are drawn. `equirectangular` shows a 360° video that the user looks around by dragging or
   * with the arrow keys; it needs WebGL, and a video from another origin needs CORS (`crossorigin`).
   * The controls of the browser (`native`) always show the flat frame.
   */
  readonly projection = input<'flat' | 'equirectangular'>('flat');
  /** Adds a dark gradient behind the controls. By default, each group of controls has its own background. */
  readonly controlsGradient = input(false, { transform: booleanAttribute });
  /** Whether the video is playing; set it to play or pause. */
  readonly playing = model(false);
  readonly muted = model(false);
  /** Volume from 0 to 1. */
  readonly volume = model(1);
  readonly class = input('');
  readonly videoClass = input('');
  /** Current position in seconds, while the video plays or after a seek. */
  readonly timeUpdate = output<number>();
  readonly ended = output<void>();
  readonly loadError = output<MediaError | null>();

  protected readonly frameRef = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly videoRef = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly seekRef = viewChild<ElementRef<HTMLElement>>('seekBar');
  private readonly glowRef = viewChild<ElementRef<HTMLVideoElement>>('glow');
  private readonly menuRef = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly settingsButtonRef = viewChild<ElementRef<HTMLButtonElement>>('settingsButton');
  private readonly injector = inject(Injector);

  protected readonly menuId = `cyr-video-menu-${nextId++}`;
  /** Bias lighting as the user left it: starts from the input, changes from the settings menu. */
  protected readonly ambient = linkedSignal(() => this.biasLighting());
  protected readonly theaterOn = linkedSignal(() => this.theater());
  protected readonly settingsOpen = signal(false);
  protected readonly settingsView = signal<'main' | 'speed' | 'captions'>('main');
  protected readonly showRemaining = signal(false);
  protected readonly hintId = `cyr-video-hint-${nextId++}`;
  private readonly sphereRef = viewChild<ElementRef<HTMLCanvasElement>>('sphere');
  private sphere: CyrSphereRenderer | null = null;
  private sphereFrame = 0;
  private readonly sphereFailed = signal(false);
  private readonly sphereHasFrame = signal(false);
  /** Until the video plays or seeks, the 360° view shows the poster: the first frame is often black. */
  protected readonly videoStarted = linkedSignal({ source: this.src, computation: () => false });
  private posterImage: HTMLImageElement | null = null;
  /** Where the 360° camera looks. */
  protected readonly view = signal<CyrSphereView>(CYR_SPHERE_START);
  /** Text of the captions shown over a 360° video, which draws its own. */
  protected readonly cueText = signal('');
  protected readonly sphereWanted = computed(() => this.projection() === 'equirectangular' && this.custom() && !this.sphereFailed());
  protected readonly sphereShown = computed(() => this.sphereWanted() && this.sphereHasFrame());

  protected readonly glowOpacity = computed(() => Math.min(1, Math.max(0, this.biasLightingOpacity())));
  protected readonly glowFilter = computed(() => `blur(${Math.max(0, this.biasLightingBlur())}px) saturate(1.5)`);
  protected readonly custom = computed(() => this.controls() && !this.native());
  protected readonly singleSrc = computed(() => {
    const src = this.src();
    return typeof src === 'string' ? src : null;
  });
  protected readonly sourceList = computed(() => {
    const src = this.src();
    return typeof src === 'string' ? [] : src;
  });

  // A new source starts over: at the beginning, with nothing known about it, and not failed.
  protected readonly currentTime = linkedSignal({ source: this.src, computation: () => 0 });
  protected readonly duration = linkedSignal({ source: this.src, computation: () => 0 });
  protected readonly bufferedEnd = linkedSignal({ source: this.src, computation: () => 0 });
  protected readonly rate = signal(1);
  protected readonly waiting = signal(false);
  protected readonly inPictureInPicture = signal(false);
  protected readonly isFullscreen = signal(false);
  protected readonly pictureInPictureSupported = signal(false);
  protected readonly hover = signal(false);
  protected readonly focusInside = signal(false);
  protected readonly atEnd = linkedSignal({ source: this.src, computation: () => false });
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  /** Index of the track shown, or -1 for none. */
  protected readonly captionIndex = linkedSignal({
    source: this.tracks,
    computation: (tracks) => tracks.findIndex((track) => track.default),
  });

  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private dragging = false;
  /** Autoplay starts muted until the user turns the sound on. */
  private soundAllowed = false;

  protected readonly canSeek = computed(() => Number.isFinite(this.duration()) && this.duration() > 0);
  protected readonly seekMax = computed(() => (this.canSeek() ? Math.floor(this.duration()) : 0));
  protected readonly seekNow = computed(() => Math.floor(this.currentTime()));
  protected readonly progressPercent = computed(() => (this.canSeek() ? Math.min(100, (this.currentTime() / this.duration()) * 100) : 0));
  protected readonly bufferedPercent = computed(() => (this.canSeek() ? Math.min(100, (this.bufferedEnd() / this.duration()) * 100) : 0));
  protected readonly currentLabel = computed(() => formatTime(this.currentTime()));
  protected readonly durationLabel = computed(() => formatTime(this.duration()));
  protected readonly remainingLabel = computed(() => formatTime(this.duration() - this.currentTime()));
  protected readonly captionText = computed(() => this.tracks()[this.captionIndex()]?.label ?? this.texts().video.off);
  protected readonly timeText = computed(() =>
    this.canSeek() ? cyrFormat(this.texts().video.timeOf, this.currentLabel(), this.durationLabel()) : this.currentLabel(),
  );
  protected readonly silent = computed(() => this.muted() || this.volume() === 0);
  protected readonly volumePercent = computed(() => (this.muted() ? 0 : Math.round(this.volume() * 100)));
  protected readonly playLabel = computed(() => {
    const texts = this.texts().video;
    return this.playing() ? texts.pause : this.atEnd() ? texts.replay : texts.play;
  });
  protected readonly captionsLabel = computed(() => {
    const track = this.tracks()[this.captionIndex()];
    return this.tracks().length > 1 && track ? `${this.texts().video.captions}: ${track.label}` : this.texts().video.captions;
  });
  protected readonly controlsVisible = computed(() => !this.playing() || this.hover() || this.focusInside() || this.settingsOpen());

  protected readonly frameClasses = computed(() =>
    cn(
      '@container group/video relative w-full overflow-hidden rounded-md bg-black text-white outline-none',
      this.custom() && 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
      this.custom() && !this.controlsVisible() && 'cursor-none',
      this.theaterOn() && !this.isFullscreen() && 'max-h-[85vh] rounded-none',
      this.class(),
    ),
  );
  protected readonly videoClasses = computed(() => cn('block size-full object-contain', this.sphereShown() && 'opacity-0', this.videoClass()));
  protected readonly barClasses = computed(() =>
    cn(
      'absolute inset-x-0 bottom-0 flex flex-col gap-ui-1.5 px-ui-3 pb-ui-2 transition-opacity duration-200 motion-reduce:transition-none',
      this.controlsGradient() ? 'bg-linear-to-t from-black/85 via-black/50 to-transparent pt-ui-6' : 'pt-ui-2',
      this.controlsVisible() ? 'opacity-100' : 'pointer-events-none opacity-0',
    ),
  );
  protected readonly pillClasses = computed(() =>
    cn('flex items-center rounded-full', !this.controlsGradient() && 'bg-black/55 backdrop-blur-sm'),
  );
  protected readonly buttonClasses =
    'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none';
  protected readonly timeClasses =
    'inline-flex h-9 cursor-pointer items-center rounded-full px-ui-2 pe-ui-3 text-ui-xs tabular-nums whitespace-nowrap text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none';
  protected readonly menuItemClasses =
    'flex w-full cursor-pointer items-center gap-ui-3 rounded-lg px-ui-3 py-ui-2 text-start text-white outline-none transition-colors hover:bg-white/15 focus-visible:bg-white/15 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none';

  protected get video(): HTMLVideoElement {
    return this.videoRef().nativeElement;
  }

  constructor() {
    let wasMuted = false;
    afterRenderEffect(() => {
      const video = this.videoRef().nativeElement;
      const volume = Math.min(1, Math.max(0, this.volume()));
      // The app turned the sound on.
      if (wasMuted && !this.muted()) this.soundAllowed = true;
      wasMuted = this.muted();
      const muted = this.muted() || (this.autoplay() && !this.soundAllowed);
      if (video.volume !== volume) video.volume = volume;
      if (video.muted !== muted) video.muted = muted;
    });
    // Several files: the browser reads the <source> list again when it changes.
    afterRenderEffect(() => {
      if (this.sourceList().length > 0) {
        this.videoRef().nativeElement.load();
        this.glowRef()?.nativeElement.load();
      }
    });
    // Plays or pauses when `playing` is set from outside. A new source stops the video without a
    // `pause` event, so it plays again; this goes after `load`, which would stop it once more.
    afterRenderEffect(() => {
      this.src();
      const wanted = this.playing();
      const video = this.videoRef().nativeElement;
      if (wanted && video.paused) {
        video.play().catch((error: unknown) => {
          // Another source interrupted this one, and it is the one that plays now.
          const replaced = (error as Error | undefined)?.name === 'AbortError' && !video.paused;
          if (!replaced) this.playing.set(false);
        });
      } else if (!wanted && !video.paused) {
        video.pause();
      }
    });
    afterRenderEffect(() => {
      const index = this.captionIndex();
      this.sphereWanted();
      if (this.custom()) this.showTrack(index);
    });
    // 360°: creates the renderer when the canvas appears and draws again when the view changes.
    afterRenderEffect(() => {
      const canvas = this.sphereRef()?.nativeElement;
      if (!canvas) {
        this.destroySphere();
        return;
      }
      if (!this.sphere) {
        this.sphere = CyrSphereRenderer.create(canvas);
        if (!this.sphere) {
          this.sphereFailed.set(true);
          return;
        }
      }
      this.view();
      this.requestSphereFrame();
    });
    // 360°: loads the poster to show it on the sphere until the video starts.
    afterRenderEffect(() => {
      const poster = this.poster();
      if (!this.sphereWanted() || !poster) {
        this.posterImage = null;
        return;
      }
      const image = new Image();
      const cors = this.crossorigin();
      if (cors) image.crossOrigin = cors;
      image.onload = () => this.requestSphereFrame();
      image.src = poster;
      this.posterImage = image;
    });
    // The bias lighting copy starts on the current frame when it is turned on.
    afterRenderEffect(() => {
      if (this.ambient()) this.syncGlow();
    });
    // Captions move above the controls while they are visible.
    afterRenderEffect(() => {
      this.controlsVisible();
      this.isFullscreen();
      this.captionIndex();
      this.placeCues();
    });

    afterNextRender(() => {
      const doc = this.document as Document & { pictureInPictureEnabled?: boolean };
      this.pictureInPictureSupported.set(doc.pictureInPictureEnabled === true && 'requestPictureInPicture' in this.video);
      const onFullscreen = (): void => this.isFullscreen.set(this.document.fullscreenElement === this.frameRef().nativeElement);
      this.document.addEventListener('fullscreenchange', onFullscreen);
      // A press outside the menu and its button closes the menu.
      const onPointerDown = (event: PointerEvent): void => {
        if (!this.settingsOpen()) return;
        const target = event.target as Node;
        if (this.menuRef()?.nativeElement.contains(target) || this.settingsButtonRef()?.nativeElement.contains(target)) return;
        this.closeSettings(false);
      };
      this.document.addEventListener('pointerdown', onPointerDown, true);
      this.destroyRef.onDestroy(() => {
        this.destroySphere();
        this.document.removeEventListener('fullscreenchange', onFullscreen);
        this.document.removeEventListener('pointerdown', onPointerDown, true);
        clearTimeout(this.idleTimer);
      });
    });
  }

  /** Starts playing. Resolves when it starts, or rejects if the browser does not allow it. */
  play(): Promise<void> {
    return this.video.play();
  }

  pause(): void {
    this.video.pause();
  }

  toggle(): void {
    if (this.video.paused) {
      this.video.play().catch(() => undefined);
    } else {
      this.video.pause();
    }
  }

  /** Moves to a position, in seconds. In a live stream, within what the browser can still play. */
  seek(seconds: number): void {
    let start = 0;
    let end = Infinity;
    if (this.canSeek()) {
      end = this.duration();
    } else if (this.video.readyState > 0) {
      const { seekable } = this.video;
      if (seekable.length === 0) return;
      start = seekable.start(0);
      end = seekable.end(seekable.length - 1);
    }
    // Before the video loads there is no end yet: the browser keeps the position and starts there.
    const time = Math.min(end, Math.max(start, seconds));
    if (!Number.isFinite(time)) return;
    this.video.currentTime = time;
    this.currentTime.set(time);
    this.timeUpdate.emit(time);
  }

  toggleFullscreen(): void {
    const frame = this.frameRef().nativeElement;
    if (this.document.fullscreenElement) {
      void this.document.exitFullscreen();
    } else if (frame.requestFullscreen) {
      void frame.requestFullscreen().catch(() => undefined);
    } else {
      (this.video as CyrLegacyFullscreenVideo).webkitEnterFullscreen?.();
    }
  }

  /** Turns theater mode on or off and emits `theaterChange`. */
  toggleTheater(): void {
    const next = !this.theaterOn();
    this.theaterOn.set(next);
    this.theaterChange.emit(next);
  }

  togglePictureInPicture(): void {
    const doc = this.document as Document & { pictureInPictureElement?: Element | null; exitPictureInPicture?: () => Promise<void> };
    if (doc.pictureInPictureElement) {
      void doc.exitPictureInPicture?.();
    } else {
      void this.video.requestPictureInPicture().catch(() => undefined);
    }
  }

  protected toggleAmbient(): void {
    const next = !this.ambient();
    this.ambient.set(next);
    this.biasLightingChange.emit(next);
  }

  protected toggleSettings(): void {
    if (this.settingsOpen()) {
      this.closeSettings(true);
    } else {
      this.settingsView.set('main');
      this.settingsOpen.set(true);
      this.focusMenuItem();
    }
  }

  protected closeSettings(restoreFocus: boolean): void {
    this.settingsOpen.set(false);
    this.settingsView.set('main');
    if (restoreFocus) this.settingsButtonRef()?.nativeElement.focus();
  }

  /** Shows a page of the menu; going back focuses the item that opened it. */
  protected openView(view: 'main' | 'speed' | 'captions'): void {
    const from = this.settingsView();
    this.settingsView.set(view);
    this.focusMenuItem(view === 'main' ? `[data-view="${from}"]` : '[aria-checked="true"]');
  }

  protected setRate(rate: number): void {
    this.video.playbackRate = rate;
    this.openView('main');
  }

  protected setCaptions(index: number): void {
    this.captionIndex.set(index);
    this.openView('main');
  }

  protected rateText(rate: number): string {
    return rate === 1 ? this.texts().video.normalSpeed : `${rate}×`;
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    const items = this.menuItems();
    const index = items.indexOf(this.document.activeElement as HTMLElement);
    const focusAt = (next: number): void => items[(next + items.length) % items.length]?.focus();
    const current = items[index];
    switch (event.key) {
      case 'ArrowDown':
        focusAt(index + 1);
        break;
      case 'ArrowUp':
        focusAt(index - 1);
        break;
      case 'Home':
        focusAt(0);
        break;
      case 'End':
        focusAt(items.length - 1);
        break;
      case 'ArrowRight': {
        const view = current?.dataset['view'];
        if (view === 'speed' || view === 'captions') this.openView(view);
        break;
      }
      case 'ArrowLeft':
        if (this.settingsView() !== 'main') this.openView('main');
        break;
      case 'Escape':
        this.closeSettings(true);
        break;
      case 'Tab':
        this.closeSettings(false);
        event.stopPropagation();
        return;
      default:
        // Enter and Space reach the buttons; other keys must not trigger the player shortcuts.
        event.stopPropagation();
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  protected onMenuFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next) return;
    if (this.menuRef()?.nativeElement.contains(next) || this.settingsButtonRef()?.nativeElement.contains(next)) return;
    this.closeSettings(false);
  }

  private menuItems(): HTMLElement[] {
    const menu = this.menuRef()?.nativeElement;
    return menu ? Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')) : [];
  }

  /** Focuses a menu item after the menu renders: the one matching `selector`, or the first. */
  private focusMenuItem(selector?: string): void {
    afterNextRender(
      () => {
        const menu = this.menuRef()?.nativeElement;
        const item = (selector ? menu?.querySelector<HTMLElement>(selector) : null) ?? this.menuItems()[0];
        item?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Turns the 360° camera to a direction, in degrees: yaw to the right, pitch up. */
  lookAt(yaw: number, pitch: number, fov = this.view().fov): void {
    this.view.set(cyrSphereLookAt(yaw, pitch, fov));
  }

  private onLookKey(key: string): boolean {
    const next = cyrSphereKey(this.view(), key);
    if (!next) return false;
    this.view.set(next);
    return true;
  }

  /** Drag to look around; a press without movement plays or pauses. */
  protected onSpherePointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const canvas = event.currentTarget as HTMLCanvasElement;
    canvas.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY, view: this.view() };
    let moved = false;
    const move = (e: PointerEvent): void => {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      this.view.set(cyrSphereDrag(start.view, dx, dy, canvas.clientHeight));
    };
    const up = (): void => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      if (!moved) this.toggle();
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  /** Draws the next 360° frame; keeps drawing while the video plays. */
  protected requestSphereFrame(): void {
    if (this.sphereFrame || !this.sphere) return;
    this.sphereFrame = requestAnimationFrame(() => {
      this.sphereFrame = 0;
      const sphere = this.sphere;
      if (!sphere) return;
      try {
        const poster = this.posterImage;
        const source = !this.videoStarted() && poster?.complete && poster.naturalWidth > 0 ? poster : this.video;
        if (sphere.draw(source, this.view())) this.sphereHasFrame.set(true);
      } catch {
        // A cross-origin video without CORS cannot be read by WebGL: show it flat.
        this.sphereFailed.set(true);
        return;
      }
      if (!this.video.paused) this.requestSphereFrame();
    });
  }

  private destroySphere(): void {
    if (this.sphereFrame) cancelAnimationFrame(this.sphereFrame);
    this.sphereFrame = 0;
    this.sphere?.destroy();
    this.sphere = null;
    this.sphereHasFrame.set(false);
  }

  protected toggleMute(): void {
    this.soundAllowed = true;
    if (this.silent()) {
      if (this.volume() === 0) this.volume.set(0.5);
      this.muted.set(false);
    } else {
      this.muted.set(true);
    }
  }

  protected cycleCaptions(): void {
    const count = this.tracks().length;
    // One track turns on and off; several go through each language, then off.
    this.captionIndex.update((index) => (index + 1 >= count ? -1 : index + 1));
  }


  protected wake(): void {
    this.hover.set(true);
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (!this.dragging) this.hover.set(false);
    }, IDLE_DELAY);
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !this.frameRef().nativeElement.contains(next)) this.focusInside.set(false);
  }

  protected onPlayState(playing: boolean): void {
    if (playing) {
      this.atEnd.set(false);
      this.videoStarted.set(true);
    }
    this.playing.set(playing);
    if (playing) this.wake();
    this.syncGlow();
    if (playing) this.requestSphereFrame();
  }

  protected onEnded(): void {
    this.atEnd.set(true);
    this.ended.emit();
  }

  protected onMetadata(): void {
    this.duration.set(this.video.duration);
    this.rate.set(this.video.playbackRate);
    this.failed.set(false);
    if (this.custom()) this.showTrack(this.captionIndex());
  }

  protected onTimeUpdate(): void {
    if (this.dragging) return;
    this.currentTime.set(this.video.currentTime);
    this.timeUpdate.emit(this.video.currentTime);
    this.onProgress();
    this.syncGlow();
  }

  /** Keeps the bias lighting copy on the same frame, speed and play state as the video. */
  protected syncGlow(): void {
    const glow = this.glowRef()?.nativeElement;
    if (!glow) return;
    const video = this.video;
    if (glow.playbackRate !== video.playbackRate) glow.playbackRate = video.playbackRate;
    if (Math.abs(glow.currentTime - video.currentTime) > 0.3) glow.currentTime = video.currentTime;
    if (video.paused && !glow.paused) {
      glow.pause();
    } else if (!video.paused && glow.paused) {
      glow.play().catch(() => undefined);
    }
  }

  protected onProgress(): void {
    const { buffered, currentTime } = this.video;
    let end = 0;
    for (let i = 0; i < buffered.length; i++) {
      if (buffered.start(i) <= currentTime + 0.5) end = Math.max(end, buffered.end(i));
    }
    this.bufferedEnd.set(end);
  }

  protected onVolumeChange(): void {
    // The controls of the browser can turn the sound on too.
    if (this.autoplay() && !this.video.muted) this.soundAllowed = true;
    this.muted.set(this.video.muted);
    this.volume.set(this.video.volume);
  }

  protected onError(): void {
    this.failed.set(true);
    this.waiting.set(false);
    this.loadError.emit(this.video.error);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.custom() || event.altKey || event.ctrlKey || event.metaKey) return;
    const onFrame = event.target === this.frameRef().nativeElement;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (onFrame && this.sphereWanted() && this.onLookKey(key)) {
      event.preventDefault();
      this.wake();
      return;
    }
    let handled = true;
    switch (key) {
      case ' ':
        if (!onFrame) return;
        this.toggle();
        break;
      case 'k':
        this.toggle();
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        if (!onFrame) return;
        this.seek(this.currentTime() + (key === 'ArrowRight' ? SEEK_STEP : -SEEK_STEP));
        break;
      case 'j':
      case 'l':
        this.seek(this.currentTime() + (key === 'l' ? SEEK_PAGE : -SEEK_PAGE));
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        if (!onFrame) return;
        this.setVolume(this.volume() + (key === 'ArrowUp' ? VOLUME_STEP : -VOLUME_STEP));
        break;
      case 'Home':
      case 'End':
        if (!onFrame) return;
        this.seek(key === 'Home' ? 0 : this.duration());
        break;
      case 'm':
        this.toggleMute();
        break;
      case 'c':
        if (this.tracks().length === 0) return;
        this.cycleCaptions();
        break;
      case 'f':
        if (!this.fullscreen()) return;
        this.toggleFullscreen();
        break;
      case 't':
        if (!this.theaterButton() || this.isFullscreen()) return;
        this.toggleTheater();
        break;
      default:
        handled = false;
    }
    if (handled) {
      event.preventDefault();
      this.wake();
    }
  }

  protected onSeekKeydown(event: KeyboardEvent): void {
    const steps: Record<string, number> = {
      ArrowRight: SEEK_STEP,
      ArrowUp: SEEK_STEP,
      ArrowLeft: -SEEK_STEP,
      ArrowDown: -SEEK_STEP,
      PageUp: SEEK_PAGE,
      PageDown: -SEEK_PAGE,
    };
    if (event.key in steps) {
      this.seek(this.currentTime() + steps[event.key]);
    } else if (event.key === 'Home') {
      this.seek(0);
    } else if (event.key === 'End') {
      this.seek(this.duration());
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  protected onVolumeKeydown(event: KeyboardEvent): void {
    const steps: Record<string, number> = { ArrowRight: VOLUME_STEP, ArrowUp: VOLUME_STEP, ArrowLeft: -VOLUME_STEP, ArrowDown: -VOLUME_STEP };
    if (event.key in steps) {
      this.setVolume(this.volumePercent() / 100 + steps[event.key]);
    } else if (event.key === 'Home' || event.key === 'End') {
      this.setVolume(event.key === 'Home' ? 0 : 1);
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  protected onSeekPointerDown(event: PointerEvent): void {
    if (!this.canSeek()) return;
    this.drag(event, (fraction) => {
      const time = fraction * this.duration();
      this.currentTime.set(time);
      this.video.currentTime = time;
    });
  }

  protected onVolumePointerDown(event: PointerEvent): void {
    this.drag(event, (fraction) => this.setVolume(fraction));
  }

  private setVolume(value: number): void {
    this.soundAllowed = true;
    const volume = Math.round(Math.min(1, Math.max(0, value)) * 100) / 100;
    this.volume.set(volume);
    this.muted.set(volume === 0);
  }

  /** Follows the pointer over a slider and calls `apply` with its position from 0 to 1. */
  private drag(event: PointerEvent, apply: (fraction: number) => void): void {
    if (event.button !== 0) return;
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const at = (x: number): number => Math.min(1, Math.max(0, (x - rect.left) / rect.width));
    target.setPointerCapture(event.pointerId);
    this.dragging = true;
    apply(at(event.clientX));
    const move = (e: PointerEvent): void => apply(at(e.clientX));
    const up = (): void => {
      this.dragging = false;
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      this.onTimeUpdate();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }

  private showTrack(index: number): void {
    const list = this.video.textTracks;
    for (let i = 0; i < list.length; i++) {
      const track = list[i];
      // A 360° video draws its own captions, so the browser keeps the track hidden.
      track.mode = i === index ? (this.sphereWanted() ? 'hidden' : 'showing') : 'disabled';
      track.oncuechange = i === index ? () => this.onCueChange(track) : null;
    }
    if (index < 0) this.cueText.set('');
  }

  private onCueChange(track: TextTrack): void {
    if (this.sphereWanted()) {
      const cues = Array.from(track.activeCues ?? []);
      this.cueText.set(cues.map((cue) => (cue instanceof VTTCue ? cue.text : '')).join('\n'));
    } else {
      this.placeCues();
    }
  }

  /** Lifts the captions over the controls bar while it is visible, and puts them back when it hides. */
  private placeCues(): void {
    if (!this.custom() || typeof VTTCue === 'undefined') return;
    const track = Array.from(this.video.textTracks).find((item) => item.mode === 'showing');
    if (!track?.cues) return;
    const seek = this.seekRef()?.nativeElement;
    const box = this.video.getBoundingClientRect();
    // With snapToLines, a negative line counts lines from the bottom, and a line is 5% of the video height.
    const covered = this.controlsVisible() && seek && box.height > 0 ? box.bottom - seek.getBoundingClientRect().top : 0;
    const line: number | 'auto' = covered > 0 ? -(Math.ceil(covered / (box.height * 0.05)) + 1) : 'auto';
    for (const cue of Array.from(track.cues)) {
      if (cue instanceof VTTCue && cue.line !== line) {
        cue.snapToLines = true;
        cue.line = line;
      }
    }
  }
}
