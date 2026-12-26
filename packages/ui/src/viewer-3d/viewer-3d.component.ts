import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { cyrLoadGltf, type CyrGltfModel, type CyrGltfNode } from './gltf-loader';
import { GlContextLost } from './gl-context';
import { CyrGltfRenderer, type CyrOrbit } from './renderer';
import type { Vec3 } from './math';
import { cyrNodeBounds, cyrNodeBranch, cyrRaycast } from './raycast';
import { cyrEnvironmentFromImage, cyrParseHdr, cyrStudioEnvironment, type CyrEnvironment } from './environment';

const MIN_PITCH = -Math.PI / 2 + 0.05;
const MAX_PITCH = Math.PI / 2 - 0.05;

const TRANSPARENT: [number, number, number, number] = [0, 0, 0, 0];

/** The built-in studio is made once and shared by every viewer. */
let studio: CyrEnvironment | null = null;
/** Photos already read, by address. */
const environments = new Map<string, Promise<CyrEnvironment>>();

function loadEnvironment(src: string): Promise<CyrEnvironment> {
  let pending = environments.get(src);
  if (!pending) {
    pending = fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
        return response.arrayBuffer();
      })
      .then((buffer) => cyrEnvironmentFromImage(cyrParseHdr(buffer)));
    // A failure may be temporary: the next viewer tries again.
    pending.catch(() => environments.delete(src));
    environments.set(src, pending);
  }
  return pending;
}

/** A numbered point of interest on the model. */
export interface CyrViewer3dAnnotation {
  readonly title: string;
  readonly description?: string;
  /** Point in scene coordinates, as `pick` gives it. */
  readonly position?: readonly [number, number, number];
  /** Name of a node: the point goes to the center of that part, which does not hide its own marker. */
  readonly node?: string;
  /**
   * Camera when the point is chosen. Angles in degrees; distance is a fraction of the starting
   * distance (0.55 when left out). Without it the camera looks at the point from outside the model.
   */
  readonly view?: { readonly yaw: number; readonly pitch: number; readonly distance?: number };
}

/** Where a double click met the model. */
export interface CyrViewer3dPick {
  readonly position: [number, number, number];
  /** Name of the node that was hit. */
  readonly node: string;
}

interface ResolvedPoint {
  readonly position: Vec3;
  readonly ignore?: ReadonlySet<number>;
  /** How much of the model may sit in front of the point and still count as its own surface. */
  readonly slack: number;
}

const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Children a node can have and still start open in the inspector: opening thousands of rows freezes the page. */
const MAX_OPEN_CHILDREN = 500;
/** Rows the nodes that start open can add up to. */
const MAX_OPEN_ROWS = 5000;
/** Root nodes shown at once. They have no parent to close, so the rest come after a button. */
const ROOTS_STEP = 500;

/** Root nodes that start open in the inspector. */
function openRoots(model: CyrGltfModel): number[] {
  let rows = 0;
  return model.roots.filter((root) => {
    const count = model.nodes[root].children.length;
    const open = count <= MAX_OPEN_CHILDREN && rows + count <= MAX_OPEN_ROWS;
    rows += open ? count : 0;
    return open;
  });
}

/** Counter for the ids of each instance, unique within the page. */
let nextId = 0;

/**
 * Viewer for glTF and GLB models, drawn with WebGL2: orbit camera with mouse, touch and keyboard,
 * physically based materials with textures, numbered points of interest, and an optional inspector
 * with the node tree.
 */

@Component({
  selector: 'cyr-viewer-3d',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div [class]="frameClasses()" [style.height]="height()">
      <div class="relative min-w-0 flex-1" [style.background]="background() === 'transparent' ? null : background()">
        <canvas
          #canvas
          class="block size-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          [class.cursor-grab]="state() === 'ready'"
          tabindex="0"
          role="img"
          [attr.aria-label]="label()"
          [attr.aria-describedby]="hintId"
          (pointerdown)="onPointerDown($event)"
          (wheel)="onWheel($event)"
          (keydown)="onKeydown($event)"
          (contextmenu)="$event.preventDefault()"
          (dblclick)="onDoubleClick($event)"
        ></canvas>
        <p [id]="hintId" class="sr-only">{{ texts().viewer3d.hint }}</p>
        @if (state() === 'ready' && points().length) {
          <!-- Markers are placed by the draw loop, which writes their position straight to the DOM. -->
          <ol class="pointer-events-none absolute inset-0 m-0 list-none overflow-hidden p-0" [attr.aria-label]="texts().viewer3d.annotations">
            @for (point of points(); track $index) {
              <li #marker class="absolute left-0 top-0 invisible transition-opacity duration-200 will-change-transform motion-reduce:transition-none">
                @if (point) {
                  <button
                    type="button"
                    [class]="activeAnnotation() === $index ? markerActiveClasses : markerClasses"
                    tabindex="-1"
                    [attr.aria-label]="pointLabel($index)"
                    [attr.aria-pressed]="activeAnnotation() === $index"
                    (click)="toggleAnnotation($index)"
                  >
                    {{ $index + 1 }}
                  </button>
                }
              </li>
            }
          </ol>
          @if (activePoint(); as item) {
            <div
              #card
              class="invisible absolute left-0 top-0 z-10 w-64 max-w-[calc(100%-1rem)] rounded-lg border border-border bg-popover p-ui-3 text-popover-foreground shadow-md"
              role="group"
              [attr.aria-labelledby]="cardId"
            >
              <div class="flex items-start gap-ui-2">
                <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-ui-xs font-semibold text-primary-foreground" aria-hidden="true">{{ activeAnnotation()! + 1 }}</span>
                <h3 [id]="cardId" class="m-0 min-w-0 flex-1 pt-0.5 text-ui-sm font-semibold">{{ item.title }}</h3>
                <button type="button" class="-me-1 -mt-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" [attr.aria-label]="texts().viewer3d.close" (click)="activeAnnotation.set(null)">
                  <cyr-builtin-icon icon="times" sizeClass="size-4" />
                </button>
              </div>
              @if (item.description) {
                <p class="m-0 mt-ui-2 text-ui-sm text-muted-foreground">{{ item.description }}</p>
              }
            </div>
          }
          @if (annotationNav()) {
            <div class="pointer-events-none absolute inset-x-0 bottom-ui-2 flex justify-center px-ui-2">
              <div class="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-border bg-background/90 p-1 shadow-sm" role="group" [attr.aria-label]="texts().viewer3d.annotations">
                <button type="button" [class]="navClasses" [attr.aria-label]="texts().viewer3d.previous" [title]="texts().viewer3d.previous" (click)="stepAnnotation(-1)">
                  <cyr-builtin-icon icon="chevron-left" sizeClass="size-4" class="rtl:-scale-x-100" />
                </button>
                <span class="min-w-0 truncate px-ui-2 text-ui-sm tabular-nums">{{ navText() }}</span>
                <button type="button" [class]="navClasses" [attr.aria-label]="texts().viewer3d.next" [title]="texts().viewer3d.next" (click)="stepAnnotation(1)">
                  <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" class="rtl:-scale-x-100" />
                </button>
              </div>
            </div>
          }
          <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
        }
        @if (state() === 'loading') {
          <div class="absolute inset-0 flex items-center justify-center gap-ui-2 text-ui-sm text-muted-foreground" role="status">
            <span class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" aria-hidden="true"></span>
            {{ texts().viewer3d.loading }}
          </div>
        } @else if (state() === 'error') {
          <div class="absolute inset-0 flex flex-col items-center justify-center gap-ui-1 p-ui-4 text-center text-ui-sm" role="alert">
            <span class="font-medium text-foreground">{{ errorText() }}</span>
            @if (errorDetail()) {
              <span class="text-ui-xs text-muted-foreground">{{ errorDetail() }}</span>
            }
          </div>
        }
        @if (controls() && state() === 'ready') {
          <div class="absolute end-ui-2 top-ui-2 flex gap-1">
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().viewer3d.reset" [title]="texts().viewer3d.reset" (click)="resetView()">
              <cyr-builtin-icon icon="refresh" sizeClass="size-4" />
            </button>
            <button
              type="button"
              [class]="toolClasses"
              [attr.aria-label]="texts().viewer3d.autoRotate"
              [title]="texts().viewer3d.autoRotate"
              [attr.aria-pressed]="rotating()"
              (click)="rotating.set(!rotating())"
            >
              <cyr-builtin-icon [icon]="rotating() ? 'pause' : 'play'" sizeClass="size-4" />
            </button>
          </div>
        }
        <ng-content />
      </div>

      @if (inspector()) {
        <aside class="flex w-64 shrink-0 flex-col border-s border-border text-ui-sm" [attr.aria-label]="texts().viewer3d.inspector">
          @if (model(); as m) {
          <section class="border-b border-border p-ui-3">
            <h3 class="m-0 mb-ui-2 text-ui-xs font-semibold uppercase tracking-wide text-muted-foreground">{{ texts().viewer3d.stats }}</h3>
            <dl class="m-0 grid grid-cols-2 gap-x-ui-3 gap-y-1">
              @for (stat of statsList(); track stat.label) {
                <dt class="text-muted-foreground">{{ stat.label }}</dt>
                <dd class="m-0 text-end tabular-nums">{{ stat.value }}</dd>
              }
            </dl>
            @if (m.ignoredExtensions.length) {
              <p class="m-0 mt-ui-2 text-ui-xs text-muted-foreground">{{ ignoredText() }}</p>
            }
          </section>
          <section class="flex min-h-0 flex-1 flex-col">
            <h3 class="m-0 px-ui-3 pb-1 pt-ui-3 text-ui-xs font-semibold uppercase tracking-wide text-muted-foreground">{{ texts().viewer3d.scene }}</h3>
            <ul class="cyr-scroll-area m-0 min-h-0 flex-1 list-none overflow-auto px-ui-2 pb-ui-2" role="tree" [attr.aria-label]="texts().viewer3d.scene">
              @for (root of shownRoots(); track root) {
                <ng-container *ngTemplateOutlet="nodeTpl; context: { $implicit: m.nodes[root], level: 1 }" />
              }
              @if (m.roots.length > shownRoots().length) {
                <li role="treeitem" aria-level="1" aria-selected="false">
                  <button
                    type="button"
                    class="w-full cursor-pointer rounded-sm px-1 py-0.5 text-start text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    (click)="showMoreRoots($event)"
                  >
                    {{ moreRootsText() }}
                  </button>
                </li>
              }
            </ul>
          </section>
          }
        </aside>
      }
    </div>

    <ng-template #nodeTpl let-node let-level="level">
      <li role="treeitem" [attr.aria-level]="level" [attr.aria-expanded]="node.children.length ? expanded().has(node.index) : null" [attr.aria-selected]="selected() === node.index">
        <div class="flex items-center gap-1 rounded-sm py-0.5" [class.bg-primary/10]="selected() === node.index" [style.padding-inline-start.px]="(level - 1) * 12">
          @if (node.children.length) {
            <button type="button" class="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-muted" tabindex="-1" aria-hidden="true" (click)="toggleExpanded(node.index)">
              <cyr-builtin-icon icon="chevron-right" sizeClass="size-3.5" [class.rotate-90]="expanded().has(node.index)" class="transition-transform rtl:-scale-x-100" />
            </button>
          } @else {
            <span class="size-5 shrink-0"></span>
          }
          <input
            type="checkbox"
            class="size-3.5 shrink-0 cursor-pointer accent-primary"
            [checked]="!hidden().has(node.index)"
            [attr.aria-label]="show(node)"
            (change)="toggleHidden(node.index)"
          />
          <button
            type="button"
            class="min-w-0 flex-1 cursor-pointer truncate rounded-sm px-1 text-start outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            [attr.aria-label]="select(node)"
            [attr.aria-pressed]="selected() === node.index"
            [title]="node.name"
            (click)="selectNode(node.index)"
            (keydown)="onTreeKeydown($event, node)"
          >
            {{ node.name }}
          </button>
        </div>
        @if (node.children.length && expanded().has(node.index)) {
          <ul class="m-0 list-none p-0" role="group">
            @for (child of node.children; track child) {
              <ng-container *ngTemplateOutlet="nodeTpl; context: { $implicit: model()!.nodes[child], level: level + 1 }" />
            }
          </ul>
        }
      </li>
    </ng-template>
  `,
  host: { class: 'block' },
})
export class CyrViewer3dComponent {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly injector = inject(Injector);

  /** Address of a .gltf (with its files next to it) or .glb model. */
  readonly src = input.required<string>();
  /** Text that describes the model, for screen readers. */
  readonly label = input.required<string>();
  readonly height = input('420px');
  /** Turns the model slowly until the user moves it. Off when the system asks for less motion. */
  readonly autoRotate = input(false, { transform: booleanAttribute });
  /** Shows the panel with the model data and the node tree. */
  readonly inspector = input(false, { transform: booleanAttribute });
  /** Shows the buttons to reset the view and rotate. */
  readonly controls = input(true, { transform: booleanAttribute });
  /** Background as CSS: a color, a gradient or an image. Transparent shows the page. */
  readonly background = input('transparent');
  readonly exposure = input(1, { transform: numberAttribute });
  /** The light casts soft shadows on the model and on the ground. */
  readonly shadows = input(true, { transform: booleanAttribute });
  /** A see-through floor under the model that catches its shadows. */
  readonly ground = input(true, { transform: booleanAttribute });
  /**
   * Address of an equirectangular .hdr image that lights the model and shows in its reflections.
   * Empty uses the built-in studio.
   */
  readonly environment = input('');
  readonly environmentIntensity = input(1, { transform: numberAttribute });
  /** Turn of the environment around the vertical axis, in degrees. */
  readonly environmentRotation = input(0, { transform: numberAttribute });
  /** Starting angles of the camera, in degrees. */
  readonly yaw = input(35, { transform: numberAttribute });
  readonly pitch = input(18, { transform: numberAttribute });
  /** Field of view in degrees. */
  readonly fov = input(40, { transform: numberAttribute });
  readonly class = input('');
  /** Numbered points of interest drawn over the model. */
  readonly annotations = input<readonly CyrViewer3dAnnotation[]>([]);
  /** Index of the open point, or null. Choosing one moves the camera to it. */
  readonly activeAnnotation = model<number | null>(null);
  /** Shows the bar to go through the points. */
  readonly annotationNav = input(true, { transform: booleanAttribute });
  readonly loaded = output<CyrGltfModel>();
  readonly failed = output<Error>();
  /** A node was chosen in the inspector, or null when cleared. */
  readonly selectionChange = output<CyrGltfNode | null>();
  /** A double click met the model: handy to find the position of an annotation. */
  readonly pick = output<CyrViewer3dPick>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly markers = viewChildren<ElementRef<HTMLElement>>('marker');
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');
  private readonly uid = nextId++;
  protected readonly hintId = `cyr-viewer-3d-hint-${this.uid}`;
  protected readonly cardId = `cyr-viewer-3d-card-${this.uid}`;
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly errorDetail = signal('');
  protected readonly unsupported = signal(false);
  readonly model = signal<CyrGltfModel | null>(null);
  readonly selected = signal<number | null>(null);
  readonly hidden = signal<ReadonlySet<number>>(new Set());
  protected readonly expanded = signal<ReadonlySet<number>>(new Set());
  private readonly rootCount = signal(ROOTS_STEP);
  protected readonly shownRoots = computed(() => this.model()?.roots.slice(0, this.rootCount()) ?? []);
  protected readonly moreRootsText = computed(() =>
    cyrFormat(this.texts().calendar.more, ((this.model()?.roots.length ?? 0) - this.shownRoots().length).toLocaleString()),
  );
  protected readonly rotating = signal(false);
  private readonly orbit = signal<CyrOrbit>({ yaw: 0, pitch: 0, distance: 5, target: [0, 0, 0] });
  private home: CyrOrbit = { yaw: 0, pitch: 0, distance: 5, target: [0, 0, 0] };
  private renderer: CyrGltfRenderer | null = null;
  private frame = 0;
  private lastTime = 0;
  private request = 0;
  private radius = 1;
  private tween: { from: CyrOrbit; to: CyrOrbit; start: number; duration: number } | null = null;
  private occlusionTimer: ReturnType<typeof setTimeout> | undefined;
  private reduceMotion = false;

  protected readonly toolClasses =
    'inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background/90 text-foreground shadow-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring';
  protected readonly frameClasses = computed(() =>
    cn('relative flex overflow-hidden rounded-lg border border-border bg-muted/30', this.class()),
  );
  private readonly markerBase =
    'pointer-events-auto inline-flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-background text-ui-xs font-semibold shadow-md outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none';
  protected readonly markerClasses = `${this.markerBase} bg-foreground/85 text-background`;
  protected readonly markerActiveClasses = `${this.markerBase} scale-110 bg-primary text-primary-foreground`;
  protected readonly navClasses =
    'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring';

  /** Each annotation placed in the scene; null when its node does not exist. */
  protected readonly points = computed<(ResolvedPoint | null)[]>(() => {
    const model = this.model();
    if (!model) return [];
    const radius = Math.hypot(model.max[0] - model.min[0], model.max[1] - model.min[1], model.max[2] - model.min[2]) / 2 || 1;
    return this.annotations().map((item) => {
      if (item.position) return { position: [...item.position] as Vec3, slack: radius * 0.02 };
      const index = item.node === undefined ? -1 : model.nodes.findIndex((node) => node.name === item.node);
      const bounds = index < 0 ? null : cyrNodeBounds(model, index);
      if (!bounds) return null;
      return {
        position: [0, 1, 2].map((k) => (bounds.min[k] + bounds.max[k]) / 2) as Vec3,
        ignore: cyrNodeBranch(model, index),
        // The center of a part is inside it, and parts nest: allow half its size.
        slack: Math.hypot(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1], bounds.max[2] - bounds.min[2]) / 2,
      };
    });
  });
  protected readonly activePoint = computed(() => {
    const index = this.activeAnnotation();
    return index !== null && this.points()[index] ? this.annotations()[index] : null;
  });
  protected readonly navText = computed(() => {
    const index = this.activeAnnotation();
    const item = this.activePoint();
    const t = this.texts().viewer3d;
    return item && index !== null ? `${cyrFormat(t.counter, index + 1, this.annotations().length)} · ${item.title}` : t.annotations;
  });
  protected readonly announcement = computed(() => {
    const index = this.activeAnnotation();
    const item = this.activePoint();
    if (!item || index === null) return '';
    const head = cyrFormat(this.texts().viewer3d.counter, index + 1, this.annotations().length);
    return [`${head}: ${item.title}.`, item.description ?? ''].join(' ').trim();
  });

  protected readonly errorText = computed(() => (this.unsupported() ? this.texts().viewer3d.unsupported : this.texts().viewer3d.error));
  protected readonly statsList = computed(() => {
    const stats = this.model()?.stats;
    const t = this.texts().viewer3d;
    const format = (value: number): string => value.toLocaleString();
    return stats
      ? [
          { label: t.nodes, value: format(stats.nodes) },
          { label: t.meshes, value: format(stats.meshes) },
          { label: t.triangles, value: format(stats.triangles) },
          { label: t.vertices, value: format(stats.vertices) },
          { label: t.materials, value: format(stats.materials) },
          { label: t.textures, value: format(stats.textures) },
        ]
      : [];
  });
  protected readonly ignoredText = computed(() => cyrFormat(this.texts().viewer3d.ignored, this.model()?.ignoredExtensions.join(', ') ?? ''));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      if (!this.start(canvas)) return;
      this.started = true;
      // The browser can take the context away (a page with many canvases, the graphics card restarting)
      // and give it back empty: the model is still here to be drawn again.
      const lost = (event: Event): void => {
        event.preventDefault();
        this.renderer?.clear();
        this.renderer = null;
      };
      const restored = (): void => {
        this.start(canvas);
      };
      canvas.addEventListener('webglcontextlost', lost);
      canvas.addEventListener('webglcontextrestored', restored);
      destroyRef.onDestroy(() => {
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', restored);
      });
      const view = canvas.ownerDocument.defaultView;
      if (view?.ResizeObserver) {
        const observer = new view.ResizeObserver(() => this.resize());
        observer.observe(canvas);
        destroyRef.onDestroy(() => observer.disconnect());
      }
      this.resize();
      this.useEnvironment(this.environment());
      const reduce = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      this.reduceMotion = reduce;
      this.rotating.set(this.autoRotate() && !reduce);
      this.load(this.src());
    });
    // A new src loads again once the viewer is ready.
    effect(() => {
      const src = this.src();
      untracked(() => {
        if (this.started) this.load(src);
      });
    });
    // A new environment loads once the viewer is ready.
    effect(() => {
      const src = this.environment();
      untracked(() => {
        if (this.started) this.useEnvironment(src);
      });
    });
    // Redraw when anything visible changes.
    effect(() => {
      this.shadows();
      this.ground();
      this.environmentIntensity();
      this.environmentRotation();
      this.orbit();
      this.hidden();
      this.selected();
      this.exposure();
      this.background();
      this.fov();
      untracked(() => this.schedule());
    });
    effect(() => {
      if (this.rotating()) untracked(() => this.schedule());
    });
    // Choosing a point, here or from outside, flies the camera to it.
    effect(() => {
      const index = this.activeAnnotation();
      const point = index === null ? null : this.points()[index];
      untracked(() => {
        if (point && index !== null) this.flyTo(point, this.annotations()[index]);
      });
    });
    // New markers need a place and a visibility test.
    effect(() => {
      this.markers();
      this.card();
      untracked(() => {
        this.schedule();
        this.queueOcclusion();
      });
    });
    destroyRef.onDestroy(() => {
      // On the server there are no animation frames to cancel.
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.frame);
      }
      this.request++;
      this.environmentRequest++;
      clearTimeout(this.occlusionTimer);
      this.renderer?.dispose();
      this.renderer = null;
    });
  }

  /** True once the canvas has WebGL2, also while its context is lost. */
  private started = false;
  private environmentRequest = 0;
  private lighting: CyrEnvironment | null = null;

  /** Makes the renderer of the canvas, with what there is to draw. False where there is no WebGL2. */
  private start(canvas: HTMLCanvasElement): boolean {
    try {
      this.renderer = new CyrGltfRenderer(canvas);
    } catch (error) {
      if (error instanceof GlContextLost) return true;
      // Without WebGL2 there is nothing to add; a shader that fails says why.
      const message = error instanceof Error ? error.message : '';
      if (message !== 'WebGL2 is not available') this.errorDetail.set(message);
      this.unsupported.set(true);
      this.state.set('error');
      return false;
    }
    studio ??= cyrStudioEnvironment();
    this.lighting ??= studio;
    this.renderer.setEnvironment(this.lighting);
    const model = this.model();
    if (model) this.renderer.setModel(model, () => this.schedule());
    this.schedule();
    return true;
  }

  private light(environment: CyrEnvironment): void {
    this.lighting = environment;
    this.renderer?.setEnvironment(environment);
    this.schedule();
  }

  /** Lights with an image; the studio stays meanwhile, and also when the image fails. */
  private async useEnvironment(src: string): Promise<void> {
    if (!this.browser) return;
    const request = ++this.environmentRequest;
    if (!src) {
      studio ??= cyrStudioEnvironment();
      if (this.lighting !== studio) this.light(studio);
      return;
    }
    try {
      const environment = await loadEnvironment(src);
      if (request === this.environmentRequest) this.light(environment);
    } catch {
      // The studio keeps lighting the model.
    }
  }

  private async load(src: string): Promise<void> {
    if (!this.browser) return;
    const request = ++this.request;
    this.state.set('loading');
    this.errorDetail.set('');
    try {
      const model = await cyrLoadGltf(src);
      if (request !== this.request) return;
      this.model.set(model);
      this.selected.set(null);
      this.hidden.set(new Set());
      this.rootCount.set(ROOTS_STEP);
      this.expanded.set(new Set(openRoots(model)));
      this.renderer?.setModel(model, () => this.schedule());
      this.frameModel(model);
      this.state.set('ready');
      this.loaded.emit(model);
    } catch (error) {
      if (request !== this.request) return;
      this.fail(error);
    }
    this.schedule();
  }

  /** Shows the error in place of the model, which leaves the canvas too. */
  private fail(error: unknown): void {
    this.model.set(null);
    this.renderer?.clear();
    this.tween = null;
    this.errorDetail.set(error instanceof Error ? error.message : '');
    this.state.set('error');
    this.failed.emit(error instanceof Error ? error : new Error(String(error)));
  }

  /** Places the camera so the whole model fits. */
  private frameModel(model: CyrGltfModel): void {
    const center: Vec3 = [0, 1, 2].map((k) => (model.min[k] + model.max[k]) / 2) as Vec3;
    const radius = Math.hypot(model.max[0] - model.min[0], model.max[1] - model.min[1], model.max[2] - model.min[2]) / 2 || 1;
    this.radius = radius;
    // Fit the narrower of the two fields of view, so a slim viewer still shows the whole model.
    const canvas = this.canvas().nativeElement;
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight) || 1;
    const half = (this.fov() * Math.PI) / 360;
    const narrow = Math.min(half, Math.atan(Math.tan(half) * aspect));
    const distance = (radius / Math.sin(narrow)) * 0.85;
    this.home = { yaw: (this.yaw() * Math.PI) / 180, pitch: (this.pitch() * Math.PI) / 180, distance, target: center };
    this.orbit.set({ ...this.home, target: [...center] as Vec3 });
  }

  /** Back to the starting view. */
  resetView(): void {
    this.tween = null;
    this.orbit.set({ ...this.home, target: [...this.home.target] as Vec3 });
  }

  private resize(): void {
    const canvas = this.canvas().nativeElement;
    const ratio = Math.min(canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      this.schedule();
    }
  }

  private schedule(): void {
    if (!this.renderer || this.frame) return;
    this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  private draw(time: number): void {
    this.frame = 0;
    if (!this.renderer) return;
    if (this.tween) {
      const { from, to, start, duration } = this.tween;
      const t = Math.min(1, (time - (start || time)) / duration);
      if (!start) this.tween.start = time;
      const k = ease(t);
      const mix = (a: number, b: number): number => a + (b - a) * k;
      this.orbit.set({
        yaw: mix(from.yaw, to.yaw),
        pitch: mix(from.pitch, to.pitch),
        distance: mix(from.distance, to.distance),
        target: [0, 1, 2].map((i) => mix(from.target[i], to.target[i])) as Vec3,
      });
      if (t >= 1) this.tween = null;
    } else if (this.rotating() && this.state() === 'ready') {
      const delta = this.lastTime ? Math.min(time - this.lastTime, 50) : 16;
      this.orbit.update((orbit) => ({ ...orbit, yaw: orbit.yaw + delta * 0.0004 }));
      this.lastTime = time;
    } else {
      this.lastTime = 0;
    }
    try {
      this.renderer.render(this.orbit(), {
        hidden: this.hidden(),
        selected: this.selected(),
        exposure: this.exposure(),
        background: TRANSPARENT,
        fov: (this.fov() * Math.PI) / 180,
        shadows: this.shadows(),
        ground: this.ground(),
        environmentIntensity: this.environmentIntensity(),
        environmentRotation: (this.environmentRotation() * Math.PI) / 180,
      });
    } catch (error) {
      // A model that cannot be drawn would fail again on every frame.
      this.fail(error);
      this.schedule();
      return;
    }
    this.placeMarkers();
    if ((this.rotating() && this.state() === 'ready') || this.tween) this.schedule();
  }

  /** Projects each point to the screen and moves its marker and the open card there. */
  private placeMarkers(): void {
    const markers = this.markers();
    if (!markers.length || !this.renderer) return;
    const canvas = this.canvas().nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const m = this.renderer.camera(this.orbit(), (this.fov() * Math.PI) / 180).viewProjection;
    const points = this.points();
    const active = this.activeAnnotation();
    let anchor: [number, number] | null = null;
    markers.forEach((ref, i) => {
      const element = ref.nativeElement;
      const p = points[i]?.position;
      const w = p ? m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15] : 0;
      if (!p || w <= 0) {
        element.style.visibility = 'hidden';
        return;
      }
      const x = ((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * 0.5 * width + width / 2;
      const y = height / 2 - ((m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * 0.5 * height;
      // translate3d keeps its own layer, so slow movement stays smooth instead of snapping to pixels.
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      element.style.visibility = 'visible';
      if (i === active) anchor = [x, y];
    });
    const card = this.card()?.nativeElement;
    if (card) {
      const [x, y] = anchor ?? [width / 2, height / 2];
      const gap = 22;
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      // Beside the marker, on the side with room; kept inside the viewer and above the bar.
      const left = x + gap + w <= width - 8 ? x + gap : x - gap - w;
      const bottom = height - (this.annotationNav() ? 56 : 8);
      card.style.transform = `translate(${Math.round(Math.max(8, Math.min(left, width - w - 8)))}px, ${Math.round(Math.max(8, Math.min(y - 18, bottom - h)))}px)`;
      card.style.visibility = anchor ? 'visible' : 'hidden';
    }
    // While the camera moves, test now and then; the cost of the rays sets how often.
    const now = performance.now();
    if (now - this.occlusionTime > Math.max(120, this.occlusionCost * 12)) this.updateOcclusion();
    this.queueOcclusion();
  }

  /** Once the camera rests, a last test places every marker right. */
  private queueOcclusion(): void {
    clearTimeout(this.occlusionTimer);
    if (typeof setTimeout !== 'function') return;
    this.occlusionTimer = setTimeout(() => this.updateOcclusion(), 120);
  }

  private occlusionTime = 0;
  private occlusionCost = 0;

  /** Dims the markers that the model hides. */
  private updateOcclusion(): void {
    const model = this.model();
    if (!model || !this.renderer) return;
    const start = performance.now();
    this.occlusionTime = start;
    const { eye } = this.renderer.camera(this.orbit(), (this.fov() * Math.PI) / 180);
    const points = this.points();
    const hidden = this.hidden();
    this.markers().forEach((ref, i) => {
      const point = points[i];
      if (!point) return;
      const delta = point.position.map((v, k) => v - eye[k]) as Vec3;
      const length = Math.hypot(...delta) || 1;
      const dir = delta.map((v) => v / length) as Vec3;
      const hit = cyrRaycast(model, eye, dir, {
        hidden,
        ignore: point.ignore,
        maxDistance: length - point.slack,
        any: true,
      });
      ref.nativeElement.style.opacity = hit && i !== this.activeAnnotation() ? '0.35' : '';
    });
    this.occlusionCost = performance.now() - start;
  }

  /** Turns the camera toward a point, smoothly unless the system asks for less motion. */
  private flyTo(point: ResolvedPoint, item: CyrViewer3dAnnotation): void {
    const model = this.model();
    if (!model) return;
    this.rotating.set(false);
    const from = this.orbit();
    let yaw: number;
    let pitch: number;
    if (item.view) {
      yaw = (item.view.yaw * Math.PI) / 180;
      pitch = (item.view.pitch * Math.PI) / 180;
    } else {
      // From the center of the model out through the point, so the camera sees its outside.
      const center = [0, 1, 2].map((k) => (model.min[k] + model.max[k]) / 2);
      const dir = point.position.map((v, k) => v - center[k]);
      const length = Math.hypot(...dir);
      yaw = length > this.radius * 0.05 ? Math.atan2(dir[0], dir[2]) : from.yaw;
      pitch = length > this.radius * 0.05 ? Math.asin(dir[1] / length) : from.pitch;
      pitch = Math.min((60 * Math.PI) / 180, Math.max((-10 * Math.PI) / 180, pitch));
    }
    // The short way around.
    const turn = Math.PI * 2;
    yaw = from.yaw + ((((yaw - from.yaw) % turn) + turn * 1.5) % turn) - Math.PI;
    const to: CyrOrbit = {
      yaw,
      pitch: Math.min(MAX_PITCH, Math.max(MIN_PITCH, pitch)),
      distance: this.home.distance * (item.view?.distance ?? 0.55),
      target: [...point.position] as Vec3,
    };
    if (this.reduceMotion) {
      this.tween = null;
      this.orbit.set(to);
      return;
    }
    this.tween = { from: { ...from, target: [...from.target] as Vec3 }, to, start: 0, duration: 700 };
    this.schedule();
  }

  /** Next or previous point; from none, the first or the last. */
  stepAnnotation(step: 1 | -1): void {
    const count = this.annotations().length;
    if (!count) return;
    const current = this.activeAnnotation();
    const next = current === null ? (step > 0 ? 0 : count - 1) : (current + step + count) % count;
    this.activeAnnotation.set(next);
  }

  protected toggleAnnotation(index: number): void {
    this.activeAnnotation.set(this.activeAnnotation() === index ? null : index);
  }

  protected pointLabel(index: number): string {
    return cyrFormat(this.texts().viewer3d.point, index + 1, this.annotations()[index]?.title ?? '');
  }

  protected onDoubleClick(event: MouseEvent): void {
    const model = this.model();
    if (this.state() !== 'ready' || !model || !this.renderer) return;
    const canvas = this.canvas().nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const y = 1 - ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2;
    const orbit = this.orbit();
    const { eye } = this.renderer.camera(orbit, (this.fov() * Math.PI) / 180);
    const normalize = (v: Vec3): Vec3 => {
      const length = Math.hypot(...v) || 1;
      return v.map((c) => c / length) as Vec3;
    };
    const forward = normalize(orbit.target.map((v, k) => v - eye[k]) as Vec3);
    const right = normalize([-forward[2], 0, forward[0]]);
    const up: Vec3 = [
      right[1] * forward[2] - right[2] * forward[1],
      right[2] * forward[0] - right[0] * forward[2],
      right[0] * forward[1] - right[1] * forward[0],
    ];
    const tan = Math.tan((this.fov() * Math.PI) / 360);
    const aspect = rect.width / Math.max(1, rect.height);
    const dir = normalize([0, 1, 2].map((k) => forward[k] + right[k] * x * tan * aspect + up[k] * y * tan) as Vec3);
    const hit = cyrRaycast(model, eye, dir, { hidden: this.hidden() });
    if (hit) {
      const round = (v: number): number => Math.round(v * 1000) / 1000;
      this.pick.emit({ position: hit.point.map(round) as [number, number, number], node: model.nodes[hit.node].name });
    }
  }

  private rotate(dYaw: number, dPitch: number): void {
    this.orbit.update((o) => ({ ...o, yaw: o.yaw + dYaw, pitch: Math.min(MAX_PITCH, Math.max(MIN_PITCH, o.pitch + dPitch)) }));
  }

  private zoom(factor: number): void {
    const limit = this.home.distance;
    this.orbit.update((o) => ({ ...o, distance: Math.min(limit * 6, Math.max(limit * 0.05, o.distance * factor)) }));
  }

  /** Moves the target across the screen; dx and dy are fractions of the view. */
  private pan(dx: number, dy: number): void {
    this.orbit.update((o) => {
      const right: Vec3 = [Math.cos(o.yaw), 0, -Math.sin(o.yaw)];
      const up: Vec3 = [-Math.sin(o.pitch) * Math.sin(o.yaw), Math.cos(o.pitch), -Math.sin(o.pitch) * Math.cos(o.yaw)];
      const scale = o.distance * Math.tan((this.fov() * Math.PI) / 360) * 2;
      const target = o.target.map((v, k) => v - right[k] * dx * scale + up[k] * dy * scale) as Vec3;
      return { ...o, target };
    });
  }

  private readonly pointers = new Map<number, { x: number; y: number }>();

  protected onPointerDown(event: PointerEvent): void {
    if (this.state() !== 'ready') return;
    this.tween = null;
    const canvas = this.canvas().nativeElement;
    canvas.focus();
    canvas.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.rotating.set(false);
    const panning = event.button === 2 || event.shiftKey;
    const move = (e: PointerEvent): void => {
      const last = this.pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      if (this.pointers.size === 2) {
        // Pinch: the change of distance between the two fingers zooms.
        const [a, b] = [...this.pointers.values()];
        const before = Math.hypot(a.x - b.x, a.y - b.y);
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [c, d] = [...this.pointers.values()];
        const after = Math.hypot(c.x - d.x, c.y - d.y);
        if (before > 0 && after > 0) this.zoom(before / after);
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (panning) this.pan(dx / canvas.clientHeight, dy / canvas.clientHeight);
      else this.rotate(-dx * 0.008, dy * 0.008);
    };
    const up = (e: PointerEvent): void => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) {
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', up);
        canvas.removeEventListener('pointercancel', up);
      }
    };
    if (this.pointers.size === 1) {
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
    }
  }

  protected onWheel(event: WheelEvent): void {
    if (this.state() !== 'ready') return;
    event.preventDefault();
    this.tween = null;
    this.zoom(Math.exp(event.deltaY * 0.001));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.state() !== 'ready') return;
    const step = 0.12;
    const actions: Record<string, () => void> = event.shiftKey
      ? {
          ArrowLeft: () => this.pan(-0.05, 0),
          ArrowRight: () => this.pan(0.05, 0),
          ArrowUp: () => this.pan(0, -0.05),
          ArrowDown: () => this.pan(0, 0.05),
        }
      : {
          ArrowLeft: () => this.rotate(step, 0),
          ArrowRight: () => this.rotate(-step, 0),
          ArrowUp: () => this.rotate(0, step),
          ArrowDown: () => this.rotate(0, -step),
        };
    Object.assign(actions, { '+': () => this.zoom(0.85), '=': () => this.zoom(0.85), '-': () => this.zoom(1.18), '0': () => this.resetView() });
    if (this.annotations().length) {
      Object.assign(actions, {
        PageDown: () => this.stepAnnotation(1),
        PageUp: () => this.stepAnnotation(-1),
        ...(this.activeAnnotation() !== null ? { Escape: () => this.activeAnnotation.set(null) } : {}),
      });
    }
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      this.rotating.set(false);
      if (!event.key.startsWith('Page') && event.key !== 'Escape') this.tween = null;
      action();
    }
  }

  protected show(node: CyrGltfNode): string {
    return cyrFormat(this.texts().viewer3d.show, node.name);
  }

  protected select(node: CyrGltfNode): string {
    return cyrFormat(this.texts().viewer3d.select, node.name);
  }

  /** Highlights a node and its children; choosing it again clears the selection. */
  selectNode(index: number | null): void {
    const next = this.selected() === index ? null : index;
    this.selected.set(next);
    this.selectionChange.emit(next === null ? null : (this.model()?.nodes[next] ?? null));
  }

  toggleHidden(index: number): void {
    this.hidden.update((set) => {
      const next = new Set(set);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  protected toggleExpanded(index: number): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  /** Shows more of the root nodes, and leaves the focus on the first new one. */
  protected showMoreRoots(event: Event): void {
    const row = (event.currentTarget as HTMLElement).parentElement;
    const last = row?.previousElementSibling;
    this.rootCount.update((count) => count + ROOTS_STEP);
    afterNextRender(() => last?.nextElementSibling?.querySelector<HTMLElement>('button[title]')?.focus(), { injector: this.injector });
  }

  /** Right opens a branch and left closes it, as in a tree. */
  protected onTreeKeydown(event: KeyboardEvent, node: CyrGltfNode): void {
    if (!node.children.length) return;
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const open = event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const close = event.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
    if ((open && !this.expanded().has(node.index)) || (close && this.expanded().has(node.index))) {
      event.preventDefault();
      this.toggleExpanded(node.index);
    }
  }
}
