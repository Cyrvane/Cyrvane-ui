import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { cn } from '../utils/cn';
import { cyrSafeColor } from '../utils/css-color';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { anchor, center, edgePath, EdgeRouter, facingSide, markerInset, markerShape, NORMALS, type Box, type Controls, type Elbow, type MarkerShape, type Point } from './diagram-geometry';
import { cyrDiagramLayout, type CyrDiagramLayoutOptions } from './diagram-layout';
import type {
  CyrDiagramConnection,
  CyrDiagramEdge,
  CyrDiagramEdgeKind,
  CyrDiagramEdgeType,
  CyrDiagramGrid,
  CyrDiagramLane,
  CyrDiagramMarker,
  CyrDiagramNode,
  CyrDiagramNodeContext,
  CyrDiagramPort,
  CyrDiagramSide,
  CyrDiagramTool,
  CyrDiagramViewport,
} from './diagram.models';

/**
 * Template of the nodes: `<ng-template cyrDiagramNode let-node let-selected="selected">`. With a
 * name, `<ng-template cyrDiagramNode="table">`, it draws only the nodes of that `type`.
 */
@Directive({ selector: 'ng-template[cyrDiagramNode]' })
export class CyrDiagramNodeDirective<T = unknown> {
  readonly type = input('', { alias: 'cyrDiagramNode' });
  readonly template = inject<TemplateRef<CyrDiagramNodeContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_directive: CyrDiagramNodeDirective<T>, context: unknown): context is CyrDiagramNodeContext<T> {
    return true;
  }
}

interface Snapshot {
  readonly nodes: readonly CyrDiagramNode[];
  readonly edges: readonly CyrDiagramEdge[];
}

interface PortView {
  readonly id: string;
  readonly left: number;
  readonly top: number;
  readonly shown: boolean;
}

interface NodeView {
  readonly node: CyrDiagramNode;
  readonly key: string;
  readonly box: Box;
  readonly selected: boolean;
  readonly dimmed: boolean;
  readonly linking: boolean;
  /** Lane and connections, read after the name, which is the text the node shows. */
  readonly description: string;
  readonly template: TemplateRef<CyrDiagramNodeContext>;
  readonly context: CyrDiagramNodeContext;
  readonly ports: readonly PortView[];
}

interface EdgeView {
  readonly edge: CyrDiagramEdge;
  readonly key: string;
  readonly d: string;
  readonly middle: Point;
  readonly color: string;
  readonly dash: string | null;
  readonly animated: boolean;
  readonly selected: boolean;
  readonly dimmed: boolean;
  readonly start: MarkerShape;
  readonly end: MarkerShape;
  readonly aria: string;
  /** Color without the selection and the highlight, for the export. */
  readonly baseColor: string;
  readonly from: Point;
  readonly to: Point;
  readonly fromNormal: Point;
  readonly toNormal: Point;
  /** Where the drawn line starts and ends, after the gaps for the markers. */
  readonly pathFrom: Point;
  readonly pathTo: Point;
  /** Control points of a curve drawn without a detour, for the bend handles. */
  readonly c1: Point | null;
  readonly c2: Point | null;
  /** Middle segment of a right-angle route drawn without a detour, for its handle. */
  readonly elbow: Elbow | null;
  /** Shape as drawn: the one set, or straight or curved when none is. */
  readonly kind: CyrDiagramEdgeKind;
}

interface Guide {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

interface Magnet {
  readonly node: string;
  readonly port?: string;
  readonly point: Point;
  readonly side: CyrDiagramSide;
}

type ResizeHandle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

type Gesture =
  | { readonly kind: 'pan'; readonly x: number; readonly y: number; readonly origin: CyrDiagramViewport; moved: boolean; readonly button?: number }
  | {
      readonly kind: 'resize';
      readonly x: number;
      readonly y: number;
      readonly id: string;
      readonly handle: ResizeHandle;
      readonly box: Box;
      readonly before: Snapshot;
      moved: boolean;
    }
  | { readonly kind: 'elbow'; readonly x: number; readonly y: number; readonly edge: string; readonly before: Snapshot; moved: boolean }
  | { readonly kind: 'curve'; readonly x: number; readonly y: number; readonly edge: string; readonly end: 'source' | 'target'; readonly start: Controls; readonly before: Snapshot; moved: boolean }
  | {
      readonly kind: 'drag';
      readonly x: number;
      readonly y: number;
      origins: ReadonlyMap<string, Point>;
      /** Box around the dragged nodes when the drag started. */
      group: Box;
      readonly before: Snapshot;
      moved: boolean;
      /** With Ctrl held: the node pressed. A drag moves copies; a click without moving toggles it in the selection. */
      readonly copy?: string;
    }
  | { readonly kind: 'reconnect'; readonly x: number; readonly y: number }
  | { readonly kind: 'pinch'; readonly distance: number; readonly middle: Point; readonly origin: CyrDiagramViewport }
  | { readonly kind: 'minimap' }
  | { readonly kind: 'marquee'; readonly x: number; readonly y: number; readonly base: readonly string[] }
  | { readonly kind: 'connect'; readonly x: number; readonly y: number; moved: boolean };

const SIDES: readonly CyrDiagramSide[] = ['top', 'right', 'bottom', 'left'];

interface EndOption {
  readonly id: 'forward' | 'backward' | 'both' | 'none' | 'oneToOne' | 'oneToMany' | 'oneToZeroOrMany' | 'manyToMany';
  readonly start: CyrDiagramMarker;
  readonly end: CyrDiagramMarker;
  readonly icon: string;
}

const DIRECTIONS: readonly EndOption[] = [
  { id: 'forward', start: 'none', end: 'arrow', icon: 'M3 12h16M14 7l5 5-5 5' },
  { id: 'backward', start: 'arrow', end: 'none', icon: 'M21 12H5M10 7l-5 5 5 5' },
  { id: 'both', start: 'arrow', end: 'arrow', icon: 'M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4' },
  { id: 'none', start: 'none', end: 'none', icon: 'M4 12h16' },
];

/** Crow's foot ends of a relation, from the source table to the target one. */
const CARDINALITIES: readonly EndOption[] = [
  { id: 'oneToOne', start: 'only-one', end: 'only-one', icon: 'M3 12h18M6 8v8M9 8v8M15 8v8M18 8v8' },
  { id: 'oneToMany', start: 'only-one', end: 'one-or-many', icon: 'M3 12h18M6 8v8M9 8v8M13 8v8M21 7l-5 5 5 5' },
  { id: 'oneToZeroOrMany', start: 'only-one', end: 'zero-or-many', icon: 'M3 12h8M15 12h6M6 8v8M9 8v8M11 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M21 7l-5 5 5 5' },
  { id: 'manyToMany', start: 'one-or-many', end: 'one-or-many', icon: 'M3 12h18M3 7l5 5-5 5M11 8v8M13 8v8M21 7l-5 5 5 5' },
];
const HANDLES: readonly ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const MIN_SIZE = { width: 80, height: 40 };
const DEFAULT_SIZE = { width: 160, height: 64 };
/** Size of the minimap in pixels, and its scale when the nodes take little and a lot of room. */
const MINIMAP = { width: 176, height: 112, closest: 0.12, farthest: 0.03 };

const ICONS = {
  select: 'M4 4l7.07 17 2.51-7.39L21 11.07z',
  pan: 'M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15',
  connect: 'M5 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6.5 17.5C12 17 9 7 17.5 6.5',
  zoomOut: 'M5 12h14',
  zoomIn: 'M5 12h14M12 5v14',
  fit: 'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3',
  duplicate: 'M9 9h11v11H9zM5 15H4V4h11v1',
  delete: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  redo: 'm15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',
  curve: 'M4 19C4 10 20 14 20 5',
  step: 'M4 19h7V5h9',
  straight: 'M4 19 20 5',
  solid: 'M3 12h18',
  dashed: 'M3 12h4M10 12h4M17 12h4',
  animated: 'M3 12h3M9 12h3M15 12h5M17 8l4 4-4 4',
  arrowEnd: 'M3 12h16M14 7l5 5-5 5',
  rename: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z',
  reset: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
} as const;

let nextId = 0;

/** Controls of a node that are used by dragging too: to select their text, or to move their value. */
const FIELD =
  'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"]), ' +
  '[contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="spinbutton"], [role="slider"]';
/** Any control of a node. */
const CONTROL = `${FIELD}, input, button, a[href], label, summary, [tabindex]`;

/** Element that matches a selector inside a node or a connection, around the target; the node itself does not count. */
function within(target: EventTarget | null, selector: string): Element | null {
  const item = target instanceof Element ? target.closest('[data-key]') : null;
  const found = item ? (target as Element).closest(selector) : null;
  return found && found !== item && item!.contains(found) ? found : null;
}

/**
 * Canvas of nodes joined by connections: move the view and zoom, drag the nodes, join them from
 * their ports and undo the changes. Every action also works with the keyboard. The nodes are
 * drawn by templates, so the same canvas serves flows, data models or system maps.
 */
@Component({
  selector: 'cyr-diagram',
  imports: [NgTemplateOutlet],
  host: { class: 'block' },
  template: `
    <div
      #frame
      [class]="frameClasses()"
      [style.height]="height()"
      [style.cursor]="cursor()"
      [style.background-image]="grid().image"
      [style.background-size]="grid().size"
      [style.background-position]="grid().position"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerUp($event)"
      (wheel)="onWheel($event)"
      (contextmenu)="onContextMenu($event)"
      (dblclick)="onDoubleClick($event)"
      (pointerenter)="hovering = true"
      (pointerleave)="hovering = false; lastPointer = null"
    >
      <div
        role="group"
        class="absolute top-0 left-0 origin-top-left"
        [class]="smooth() ? 'transition-transform duration-300 ease-out motion-reduce:transition-none' : ''"
        [style.transform]="transform()"
        [attr.aria-roledescription]="texts().diagram"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="id + '-hint'"
        (keydown)="onKeydown($event)"
      >
        @for (lane of laneViews(); track lane.id) {
          <div
            class="pointer-events-none absolute flex border-x border-b border-border"
            [class.border-t]="lane.first"
            [style.left.px]="lane.x"
            [style.top.px]="lane.y"
            [style.width.px]="lane.width"
            [style.height.px]="lane.height"
            aria-hidden="true"
          >
            <div class="flex w-32 shrink-0 items-center justify-center border-e border-border bg-muted/60 px-3 text-center text-sm font-semibold text-foreground">
              {{ lane.label }}
            </div>
          </div>
        }
        <svg class="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
          @for (view of edgeViews(); track view.key) {
            <g class="transition-opacity duration-200" [attr.opacity]="view.dimmed ? 0.25 : 1">
              @if (view.selected) {
                <path [attr.d]="view.d" fill="none" stroke="var(--color-primary)" stroke-opacity="0.25" stroke-width="8" stroke-linecap="round" />
              }
              <path
                [attr.d]="view.d"
                fill="none"
                stroke-width="1.75"
                stroke-linecap="round"
                [attr.stroke]="view.color"
                [attr.stroke-dasharray]="view.dash"
                [class.cyr-diagram-flow]="view.animated"
              />
              @for (shape of [view.start, view.end]; track $index) {
                @if (shape.stroke) {
                  <path [attr.d]="shape.stroke" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" [attr.stroke]="view.color" />
                }
                @if (shape.fill) {
                  <path [attr.d]="shape.fill" [attr.fill]="view.color" />
                }
                @for (circle of shape.circles; track $index) {
                  <circle r="4" fill="var(--color-background)" stroke-width="1.75" [attr.cx]="circle.cx" [attr.cy]="circle.cy" [attr.stroke]="view.color" />
                }
              }
              <path class="cursor-pointer [pointer-events:stroke]" fill="none" stroke="transparent" stroke-width="14" [attr.d]="view.d" [attr.data-edge-id]="view.edge.id" />
            </g>
          }
          @if (preview(); as path) {
            <path [attr.d]="path" fill="none" stroke="var(--color-primary)" stroke-width="1.75" stroke-dasharray="6 4" />
          }
          @for (handle of curveHandles(); track handle.end) {
            <line
              stroke="var(--color-primary)"
              stroke-width="1"
              stroke-dasharray="4 3"
              vector-effect="non-scaling-stroke"
              [attr.x1]="handle.from.x"
              [attr.y1]="handle.from.y"
              [attr.x2]="handle.x"
              [attr.y2]="handle.y"
            />
          }
          @for (guide of guideLines(); track $index) {
            <line
              stroke="var(--color-primary)"
              stroke-width="1"
              stroke-dasharray="4 3"
              vector-effect="non-scaling-stroke"
              [attr.x1]="guide.x1"
              [attr.y1]="guide.y1"
              [attr.x2]="guide.x2"
              [attr.y2]="guide.y2"
            />
          }
        </svg>

        @for (view of nodeViews(); track view.key; let index = $index) {
          <div
            #nodeElement
            role="button"
            class="group absolute rounded-xl outline-none transition-[opacity,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            [class]="view.node.draggable === false || !editable() ? '' : 'cursor-grab'"
            [class.ring-2]="view.selected || view.linking"
            [class.ring-primary]="view.selected || view.linking"
            [class.ring-offset-2]="view.selected || view.linking"
            [class.ring-offset-background]="view.selected || view.linking"
            [style.left.px]="view.node.x"
            [style.top.px]="view.node.y"
            [style.width.px]="view.node.width"
            [style.height.px]="view.node.height"
            [style.opacity]="view.dimmed ? 0.35 : null"
            [attr.data-node-id]="view.node.id"
            [attr.data-key]="view.key"
            [attr.tabindex]="tabStop() === view.key ? 0 : -1"
            [attr.aria-roledescription]="texts().node"
            [attr.aria-describedby]="view.description ? id + '-node-' + index : null"
            [attr.aria-pressed]="view.selected"
            (focus)="focusKey.set(view.key)"
            (click)="onNodeClick($event)"
            (dblclick)="onNodeDoubleClick($event, view.node)"
          >
            <ng-container *ngTemplateOutlet="view.template; context: view.context" />
            @for (port of view.ports; track port.id + $index) {
              <span
                class="absolute z-10 size-3 -translate-x-1/2 -translate-y-1/2 cursor-crosshair rounded-full border-2 border-primary bg-background transition-opacity duration-150 before:absolute before:-inset-2 before:content-['']"
                [class]="port.shown ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
                [style.left.%]="port.left"
                [style.top.%]="port.top"
                [attr.data-port-id]="port.id"
                aria-hidden="true"
              ></span>
            }
          </div>
          @if (view.description) {
            <span hidden [id]="id + '-node-' + index">{{ view.description }}</span>
          }
        }

        @for (view of edgeViews(); track view.key) {
          <div
            role="button"
            class="absolute -translate-x-1/2 -translate-y-1/2 rounded-md outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-ring"
            [style.left.px]="view.middle.x"
            [style.top.px]="view.middle.y"
            [style.opacity]="view.dimmed ? 0.35 : null"
            [attr.data-edge-id]="view.edge.id"
            [attr.data-key]="view.key"
            [attr.tabindex]="tabStop() === view.key ? 0 : -1"
            [attr.aria-roledescription]="texts().connection"
            [attr.aria-label]="view.aria"
            [attr.aria-pressed]="view.selected"
            (focus)="focusKey.set(view.key)"
          >
            @if (view.edge.label) {
              <span
                class="block cursor-pointer rounded-md border bg-background px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground"
                [class]="view.selected ? 'border-primary' : 'border-border'"
                >{{ view.edge.label }}</span
              >
            } @else {
              <span class="block size-3 cursor-pointer"></span>
            }
          </div>
        }
        @if (editing(); as edit) {
          <input
            #editor
            data-editor
            class="absolute z-30 rounded-md border border-primary bg-background px-2 py-1 text-sm font-medium text-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            [class]="edit.centered ? '-translate-x-1/2 -translate-y-1/2' : ''"
            [style.left.px]="edit.x"
            [style.top.px]="edit.y"
            [style.width.px]="edit.width"
            [value]="edit.value"
            [attr.aria-label]="texts().name"
            (input)="editValue = editor.value"
            (keydown)="onEditorKeydown($event)"
            (blur)="commitRename(false)"
          />
        }
        @for (handle of curveHandles(); track handle.end) {
          <span
            class="absolute z-20 size-3.5 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-full border-2 border-primary bg-background before:absolute before:-inset-2 before:content-[''] after:absolute after:inset-[3px] after:rounded-full after:bg-primary after:content-['']"
            [style.left.px]="handle.x"
            [style.top.px]="handle.y"
            [attr.data-curve]="handle.edge"
            [attr.data-end]="handle.end"
            aria-hidden="true"
          ></span>
        }
        @if (elbowHandle(); as handle) {
          <span
            class="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background before:absolute before:-inset-2 before:content-['']"
            [class]="handle.axis === 'x' ? 'h-4 w-2 cursor-ew-resize' : 'h-2 w-4 cursor-ns-resize'"
            [style.left.px]="handle.x"
            [style.top.px]="handle.y"
            [attr.data-elbow]="handle.edge"
            aria-hidden="true"
          ></span>
        }
        @for (handle of resizeHandles(); track handle.handle) {
          <span
            class="absolute z-20 -translate-x-1/2 -translate-y-1/2 border-2 border-primary bg-background before:absolute before:-inset-1.5 before:content-['']"
            [class]="handle.corner ? 'size-2.5 rounded-[3px]' : 'size-2 rounded-full'"
            [style.left.px]="handle.x"
            [style.top.px]="handle.y"
            [style.cursor]="handle.cursor"
            [attr.data-resize]="handle.handle"
            [attr.data-resize-node]="handle.node"
            aria-hidden="true"
          ></span>
        }
        @for (end of endHandles(); track end.end) {
          <span
            class="absolute z-20 size-3.5 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-full border-2 border-primary bg-background before:absolute before:-inset-2 before:content-['']"
            [style.left.px]="end.x"
            [style.top.px]="end.y"
            [attr.data-reconnect]="end.edge"
            [attr.data-end]="end.end"
            aria-hidden="true"
          ></span>
        }
      </div>

      @if (marquee(); as box) {
        <div
          class="pointer-events-none absolute rounded-sm border border-primary bg-primary/10"
          [style.left.px]="box.x"
          [style.top.px]="box.y"
          [style.width.px]="box.width"
          [style.height.px]="box.height"
        ></div>
      }

      @if (edgeBar(); as bar) {
        <div
          role="toolbar"
          class="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-0.5 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
          [attr.aria-label]="texts().edgeToolbar"
          (keydown)="onToolbarKeydown($event)"
        >
          @if (edgeTypes().length > 0) {
            <div role="group" class="flex items-center gap-0.5" [attr.aria-label]="texts().type">
              @for (type of edgeTypes(); track type.id) {
                <button type="button" [class]="toolClasses" [attr.aria-label]="type.name" [attr.title]="type.name" [disabled]="!bar.active" [attr.aria-pressed]="bar.active && bar.type === type.id" (click)="setEdgeType(type.id)">
                  <span class="size-3 rounded-full" [style.background]="typeColor(type)" aria-hidden="true"></span>
                </button>
              }
            </div>
            <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
          }
          <div role="group" class="flex items-center gap-0.5" [attr.aria-label]="texts().line">
            @for (kind of kinds; track kind) {
              <button type="button" [class]="toolClasses" [attr.aria-label]="kindLabel(kind)" [attr.title]="kindLabel(kind)" [disabled]="!bar.active" [attr.aria-pressed]="bar.active && bar.kind === kind" (click)="updateSelectedEdges({ kind, controls: undefined, elbow: undefined })">
                <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="kindIcon(kind)" /></svg>
              </button>
            }
          </div>
          <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
          <div role="group" class="flex items-center gap-0.5" [attr.aria-label]="texts().pattern">
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().solid" [attr.title]="texts().solid" [disabled]="!bar.active" [attr.aria-pressed]="bar.active && !bar.dashed && !bar.animated" (click)="updateSelectedEdges({ dashed: false, animated: false })">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.solid" /></svg>
            </button>
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().dashed" [attr.title]="texts().dashed" [disabled]="!bar.active" [attr.aria-pressed]="bar.active && bar.dashed" (click)="updateSelectedEdges({ dashed: true, animated: false })">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.dashed" /></svg>
            </button>
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().animated" [attr.title]="texts().animated" [disabled]="!bar.active" [attr.aria-pressed]="bar.active && bar.animated" (click)="updateSelectedEdges({ animated: true })">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.animated" /></svg>
            </button>
          </div>
          <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
          <div role="group" class="flex items-center gap-0.5" [attr.aria-label]="notation() === 'erd' ? texts().cardinality : texts().direction">
            @for (direction of endOptions(); track direction.id) {
              <button type="button" [class]="toolClasses" [attr.aria-label]="texts()[direction.id]" [attr.title]="texts()[direction.id]" [disabled]="!bar.active" [attr.aria-pressed]="bar.active && bar.direction === direction.id" (click)="updateSelectedEdges({ startMarker: direction.start, endMarker: direction.end })">
                <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="direction.icon" /></svg>
              </button>
            }
          </div>
          <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().rename" [attr.title]="texts().rename" [disabled]="!bar.active" (click)="renameSelectedEdge()">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.rename" /></svg>
          </button>
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().resetShape" [attr.title]="texts().resetShape" [disabled]="!bar.shaped" (click)="updateSelectedEdges({ controls: undefined, elbow: undefined })">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.reset" /></svg>
          </button>
        </div>
      }

      @if (minimapView(); as map) {
        <div
          data-minimap
          class="absolute top-3 right-3 cursor-pointer overflow-hidden rounded-lg border border-border bg-popover/95 shadow-md"
          [style.width.px]="map.width"
          [style.height.px]="map.height"
          aria-hidden="true"
        >
          <svg class="block size-full" [attr.viewBox]="map.viewBox" preserveAspectRatio="xMidYMid meet">
            @for (box of map.nodes; track $index) {
              <rect [attr.x]="box.x" [attr.y]="box.y" [attr.width]="box.width" [attr.height]="box.height" [attr.rx]="map.radius" fill="var(--color-muted-foreground)" fill-opacity="0.4" />
            }
            <rect
              fill="var(--color-primary)"
              fill-opacity="0.08"
              stroke="var(--color-primary)"
              vector-effect="non-scaling-stroke"
              stroke-width="1.5"
              [attr.x]="map.view.x"
              [attr.y]="map.view.y"
              [attr.width]="map.view.width"
              [attr.height]="map.view.height"
            />
          </svg>
        </div>
      }

      @if (controls()) {
        <div
          role="toolbar"
          class="absolute bottom-3 left-3 flex items-center gap-0.5 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
          [attr.aria-label]="texts().controls"
          (keydown)="onToolbarKeydown($event)"
        >
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().select" [attr.aria-pressed]="tool() === 'select'" (click)="tool.set('select')">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.select" /></svg>
          </button>
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().pan" [attr.aria-pressed]="tool() === 'pan'" (click)="tool.set('pan')">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.pan" /></svg>
          </button>
          @if (editable()) {
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().connect" [attr.aria-pressed]="tool() === 'connect'" (click)="tool.set('connect')">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.connect" /></svg>
            </button>
          }
          <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().zoomOut" [disabled]="viewport().zoom <= minZoom()" (click)="zoomOut()">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.zoomOut" /></svg>
          </button>
          <button type="button" [class]="zoomClasses" [attr.aria-label]="zoomLabel()" (click)="zoomTo(1)">
            {{ zoomText() }}
          </button>
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().zoomIn" [disabled]="viewport().zoom >= maxZoom()" (click)="zoomIn()">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.zoomIn" /></svg>
          </button>
          <button type="button" [class]="toolClasses" [attr.aria-label]="texts().fit" (click)="fitView()">
            <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.fit" /></svg>
          </button>
          @if (editable()) {
            <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().duplicate" [disabled]="selectedNodes().length === 0" (click)="duplicateSelection()">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.duplicate" /></svg>
            </button>
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().delete" [disabled]="!hasSelection()" (click)="deleteSelection()">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.delete" /></svg>
            </button>
            <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().undo" [disabled]="!canUndo()" (click)="undo()">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.undo" /></svg>
            </button>
            <button type="button" [class]="toolClasses" [attr.aria-label]="texts().redo" [disabled]="!canRedo()" (click)="redo()">
              <svg [class]="iconClasses" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.redo" /></svg>
            </button>
          }
        </div>
      }
    </div>

    <p [id]="id + '-hint'" class="sr-only">{{ editable() ? texts().hint : texts().readonlyHint }}</p>
    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    @if (table().length > 0) {
      <!-- A table ignores the 1px box of sr-only, so a wrapper clips it. -->
      <div class="sr-only">
        <table>
          <caption>{{ caption() }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ texts().source }}</th>
              <th scope="col">{{ texts().target }}</th>
              <th scope="col">{{ texts().label }}</th>
            </tr>
          </thead>
          <tbody>
            @for (row of table(); track $index) {
              <tr>
                <th scope="row">{{ row[0] }}</th>
                <td>{{ row[1] }}</td>
                <td>{{ row[2] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <ng-template #defaultNode let-node>
      <div class="h-full min-w-36 rounded-xl border border-border bg-card px-4 py-3 text-card-foreground shadow-sm">
        <p class="text-sm font-semibold">{{ node.label }}</p>
        @if (node.description) {
          <p class="mt-0.5 text-xs text-muted-foreground">{{ node.description }}</p>
        }
      </div>
    </ng-template>
  `,
  styles: `
    .cyr-diagram-flow {
      animation: cyr-diagram-flow 0.8s linear infinite;
    }

    @keyframes cyr-diagram-flow {
      to {
        stroke-dashoffset: -12;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-diagram-flow {
        animation: none;
      }
    }
  `,
})
export class CyrDiagramComponent {
  readonly nodes = model.required<readonly CyrDiagramNode[]>();
  readonly edges = model<readonly CyrDiagramEdge[]>([]);
  readonly selectedNodes = model<readonly string[]>([]);
  readonly selectedEdges = model<readonly string[]>([]);
  readonly viewport = model<CyrDiagramViewport>({ x: 0, y: 0, zoom: 1 });
  /** What a pointer drag on the empty canvas does. */
  readonly tool = model<CyrDiagramTool>('select');
  /** False: the diagram can be explored but not changed. */
  readonly editable = input(true, { transform: booleanAttribute });
  /** Shows the toolbar of tools, zoom, history and selection. */
  readonly controls = input(true, { transform: booleanAttribute });
  readonly background = input<CyrDiagramGrid>('dots');
  /** Size of the grid, in diagram units; also the step of the arrow keys and of `snap`. */
  readonly gridSize = input(20, { transform: numberAttribute });
  /** Rounds the positions of moved nodes to the grid. */
  readonly snap = input(false, { transform: booleanAttribute });
  readonly minZoom = input(0.25, { transform: numberAttribute });
  readonly maxZoom = input(2, { transform: numberAttribute });
  /** Fits the nodes in the view on the first render. */
  readonly fit = input(true, { transform: booleanAttribute });
  /** Values of the new connections and of the ones that leave them out. */
  readonly edgeDefaults = input<Partial<Omit<CyrDiagramEdge, 'id' | 'source' | 'target'>>>({});
  /** Decides if a connection can be made; the diagram already rejects loops and repeated ones. */
  readonly canConnect = input<((connection: CyrDiagramConnection) => boolean) | undefined>(undefined);
  /** Ids of the nodes and connections to emphasize; the rest fade. `cyrDiagramReach` builds it. */
  readonly highlight = input<readonly string[] | null>(null);
  /** CSS height of the canvas. */
  readonly height = input('28rem');
  /** Accessible name of the diagram. */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly class = input('');
  /** Horizontal bands behind the nodes, such as the roles of a process. */
  readonly lanes = input<readonly CyrDiagramLane[]>([]);
  /** Shows alignment guides while dragging and snaps to the edges and centers of the other nodes. */
  readonly guides = input(true, { transform: booleanAttribute });
  /** Shows a small map of the whole diagram in the top right corner; a click there moves the view. */
  readonly minimap = input(false, { transform: booleanAttribute });
  /** Shows handles on the selected node to resize it; a node with `resizable: false` keeps its size. */
  readonly resizable = input(true, { transform: booleanAttribute });
  /** Draws the connections around the nodes in their way instead of under them. */
  readonly route = input(true, { transform: booleanAttribute });
  /** Named looks for the connections, offered in the toolbar of the connections. */
  readonly edgeTypes = input<readonly CyrDiagramEdgeType[]>([]);
  /**
   * What the connections mean: `flow` offers arrows in the toolbar; `erd` offers the cardinality
   * of a relation (one to one, one to many, one to zero or many, many to many) with crow's feet.
   */
  readonly notation = input<'flow' | 'erd'>('flow');
  /** Shows a toolbar in the top left corner that changes the look of the selected connections. */
  readonly edgeToolbar = input(true, { transform: booleanAttribute });

  /** Double click or Enter on a node. */
  readonly nodeActivate = output<CyrDiagramNode>();
  readonly edgeActivate = output<CyrDiagramEdge>();
  /** A connection made by the user, already added to `edges`. */
  readonly connect = output<CyrDiagramEdge>();

  protected readonly id = `cyr-diagram-${nextId++}`;
  protected readonly icons = ICONS;
  protected readonly kinds: readonly CyrDiagramEdgeKind[] = ['bezier', 'step', 'straight'];

  protected kindLabel(kind: CyrDiagramEdgeKind): string {
    return this.texts()[kind === 'bezier' ? 'curve' : kind === 'step' ? 'steps' : 'straight'];
  }

  protected kindIcon(kind: CyrDiagramEdgeKind): string {
    return ICONS[kind === 'bezier' ? 'curve' : kind === 'step' ? 'step' : 'straight'];
  }
  protected readonly iconClasses = 'size-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]';
  protected readonly toolClasses =
    'inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 aria-pressed:bg-primary/15 aria-pressed:text-primary';

  protected readonly zoomClasses =
    'inline-flex h-8 min-w-12 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs font-medium text-foreground tabular-nums outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring';

  private readonly i18n = inject(CyrI18n);
  protected readonly texts = computed(() => this.i18n.texts().diagram);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly nodeElements = viewChildren('nodeElement', { read: ElementRef });
  private readonly defaultNode = viewChild.required<TemplateRef<CyrDiagramNodeContext>>('defaultNode');
  private readonly templates = contentChildren(CyrDiagramNodeDirective);

  /** Measured size of each node, in diagram units. */
  private readonly sizes = signal<Readonly<Record<string, { width: number; height: number }>>>({});
  private readonly frameSize = signal({ width: 0, height: 0 });
  /** The part of the diagram the minimap shows while it is dragged, so it does not move under the pointer. */
  private readonly minimapHold = signal<Box | null>(null);
  protected readonly focusKey = signal<string | null>(null);
  protected readonly smooth = signal(false);
  protected readonly marquee = signal<Box | null>(null);
  /** Connection being made: its source and, while dragging, the pointer in diagram units. */
  private readonly linking = signal<{ source: string; sourcePort?: string; pointer: Point | null } | null>(null);
  protected readonly announcement = signal('');
  private readonly past = signal<readonly Snapshot[]>([]);
  private readonly future = signal<readonly Snapshot[]>([]);
  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  protected readonly guideLines = signal<readonly Guide[]>([]);
  /** Connection whose end is being dragged to another node. */
  private readonly reconnecting = signal<{ edge: string; end: 'source' | 'target'; pointer: Point } | null>(null);
  private readonly touches = new Map<number, Point>();
  /** Name being edited in place, over its node or connection. */
  protected readonly editing = signal<{ key: string; value: string; x: number; y: number; width: number; centered: boolean } | null>(null);
  protected editValue = '';
  /** Space is held down: a drag moves the view. */
  protected readonly spaceDown = signal(false);
  protected readonly grabbing = signal(false);
  protected hovering = false;
  /** The last press was on a control of a node, not on the node. */
  private pressedControl = false;
  private spacePanned = false;
  private pendingToggle: string | null = null;
  /** Last pointer position over the canvas, to move the view while Space is held. */
  protected lastPointer: Point | null = null;
  private readonly editor = viewChild<ElementRef<HTMLInputElement>>('editor');
  private animation = 0;
  private gesture: Gesture | null = null;
  private smoothTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    afterNextRender(() => {
      const frame = this.frame().nativeElement;
      // A diagram that starts hidden (in a closed tab, for example) fits the view when it first shows.
      let fitPending = this.fit();
      const measureFrame = () => {
        this.frameSize.set({ width: frame.clientWidth, height: frame.clientHeight });
        if (fitPending && frame.clientWidth > 0) {
          fitPending = false;
          // Wait a frame so the nodes that just appeared are measured too.
          requestAnimationFrame(() => {
            if (this.nodes().length > 0) {
              this.fitView(false);
            }
          });
        }
      };
      this.measureNodes(this.nodeElements().map((ref) => ref.nativeElement as HTMLElement));
      if (fitPending && frame.clientWidth > 0) {
        fitPending = false;
        this.frameSize.set({ width: frame.clientWidth, height: frame.clientHeight });
        if (this.nodes().length > 0) {
          this.fitView(false);
        }
      } else {
        measureFrame();
      }
      this.listenForSpace();
      this.destroyRef.onDestroy(() => {
        clearTimeout(this.smoothTimer);
        cancelAnimationFrame(this.animation);
      });
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const frameObserver = new ResizeObserver(measureFrame);
      frameObserver.observe(frame);
      this.nodeObserver = new ResizeObserver((entries) => this.measureNodes(entries.map((entry) => entry.target as HTMLElement)));
      for (const ref of this.nodeElements()) {
        this.nodeObserver.observe(ref.nativeElement);
      }
      this.destroyRef.onDestroy(() => {
        frameObserver.disconnect();
        this.nodeObserver?.disconnect();
      });
    });
    effect(() => {
      const elements = this.nodeElements();
      untracked(() => {
        for (const ref of elements) {
          this.nodeObserver?.observe(ref.nativeElement);
        }
      });
    });
  }

  private nodeObserver: ResizeObserver | undefined;

  /** Space held down over the diagram turns a drag into moving the view; a short press still selects. */
  private listenForSpace(): void {
    const doc = this.frame().nativeElement.ownerDocument;
    const typing = (target: EventTarget | null) => target instanceof Element && !!target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
    const control = (target: EventTarget | null) => target instanceof Element && !!target.closest('button, a');
    const down = (event: KeyboardEvent) => {
      const frame = this.frame().nativeElement;
      // Over the canvas, Space moves the view even if a button has the focus; elsewhere the button keeps it,
      // and so does a control inside a node.
      if (event.key !== ' ' || typing(event.target) || within(event.target, '*') || (!this.hovering && (!frame.contains(doc.activeElement) || control(event.target)))) {
        return;
      }
      event.preventDefault();
      this.holdSpace();
    };
    const up = (event: KeyboardEvent) => {
      if (event.key !== ' ' || !this.spaceDown()) {
        return;
      }
      this.spaceDown.set(false);
      const toggle = this.pendingToggle;
      this.pendingToggle = null;
      if (toggle && !this.spacePanned) {
        this.select(toggle, true);
      }
    };
    doc.addEventListener('keydown', down);
    doc.addEventListener('keyup', up);
    this.destroyRef.onDestroy(() => {
      doc.removeEventListener('keydown', down);
      doc.removeEventListener('keyup', up);
    });
  }

  private holdSpace(): void {
    if (!this.spaceDown()) {
      this.spaceDown.set(true);
      this.spacePanned = false;
    }
  }

  private measureNodes(elements: readonly HTMLElement[]): void {
    const next = { ...this.sizes() };
    let changed = false;
    for (const element of elements) {
      const id = element.dataset['nodeId'];
      if (!id || element.offsetWidth === 0) {
        continue;
      }
      const size = { width: element.offsetWidth, height: element.offsetHeight };
      if (next[id]?.width !== size.width || next[id]?.height !== size.height) {
        next[id] = size;
        changed = true;
      }
    }
    if (changed) {
      this.sizes.set(next);
    }
  }

  protected readonly frameClasses = computed(() =>
    cn('relative w-full touch-none overflow-hidden rounded-xl border border-border bg-background select-none', this.class()),
  );
  protected readonly label = computed(() => this.ariaLabel() ?? this.texts().diagram);
  protected readonly caption = computed(() => cyrFormat(this.texts().data, this.label()));
  protected readonly transform = computed(() => {
    const { x, y, zoom } = this.viewport();
    return `translate(${x}px, ${y}px) scale(${zoom})`;
  });
  protected readonly zoomText = computed(() => `${Math.round(this.viewport().zoom * 100)}%`);
  protected readonly zoomLabel = computed(() => cyrFormat(this.texts().zoom, this.zoomText()));
  protected readonly hasSelection = computed(() => this.selectedNodes().length + this.selectedEdges().length > 0);
  protected readonly cursor = computed(() => {
    if (this.grabbing()) {
      return 'grabbing';
    }
    if (this.tool() === 'pan' || this.spaceDown()) {
      return 'grab';
    }
    return this.tool() === 'connect' && this.editable() ? 'crosshair' : null;
  });

  protected readonly grid = computed(() => {
    const { x, y, zoom } = this.viewport();
    const step = this.gridSize() * zoom;
    const kind = this.background();
    if (kind === 'none' || step < 6) {
      return { image: null, size: null, position: null };
    }
    const position = `${x}px ${y}px`;
    if (kind === 'lines') {
      const line = 'color-mix(in oklab, var(--color-border) 70%, transparent)';
      return {
        image: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
        size: `${step}px ${step}px, ${step}px ${step}px`,
        position: `${position}, ${position}`,
      };
    }
    return { image: 'radial-gradient(circle, var(--color-border) 1.2px, transparent 1.4px)', size: `${step}px ${step}px`, position: `${x - step / 2}px ${y - step / 2}px` };
  });

  private readonly nodeMap = computed(() => new Map(this.nodes().map((node) => [node.id, node])));

  /** Box of each node in diagram units: its own size, the measured one or a default. */
  private readonly boxes = computed(() => {
    const sizes = this.sizes();
    return new Map<string, Box>(
      this.nodes().map((node) => {
        const measured = sizes[node.id] ?? DEFAULT_SIZE;
        return [node.id, { x: node.x, y: node.y, width: node.width ?? measured.width, height: node.height ?? measured.height }];
      }),
    );
  });

  private readonly highlightSet = computed(() => {
    const ids = this.highlight();
    return ids ? new Set(ids) : null;
  });

  protected readonly nodeViews = computed<NodeView[]>(() => {
    const selected = new Set(this.selectedNodes());
    const highlight = this.highlightSet();
    const boxes = this.boxes();
    const linking = this.linking();
    const magnet = this.magnetNode();
    const connectMode = this.editable() && (linking !== null || this.reconnecting() !== null || this.tool() === 'connect');
    const templates = this.templates();
    const fallback = templates.find((item) => item.type() === '')?.template ?? this.defaultNode();
    const names = this.nodeMap();
    const lanes = this.lanes();
    const outgoing = new Map<string, string[]>();
    const incoming = new Map<string, string[]>();
    for (const edge of this.edges()) {
      const source = names.get(edge.source);
      const target = names.get(edge.target);
      if (source && target) {
        outgoing.set(source.id, [...(outgoing.get(source.id) ?? []), target.label]);
        incoming.set(target.id, [...(incoming.get(target.id) ?? []), source.label]);
      }
    }
    return this.nodes().map((node) => {
      const isSelected = selected.has(node.id);
      const highlighted = highlight ? highlight.has(node.id) : null;
      const connectable = this.editable() && node.connectable !== false;
      const ports: PortView[] = (node.ports ?? (connectable ? SIDES.map((side) => ({ id: side, side })) : [])).map((port: CyrDiagramPort) => {
        const offset = (port.offset ?? 0.5) * 100;
        const vertical = port.side === 'left' || port.side === 'right';
        return {
          id: port.id,
          left: vertical ? (port.side === 'left' ? 0 : 100) : offset,
          top: vertical ? offset : port.side === 'top' ? 0 : 100,
          shown: !!port.visible || (connectMode && connectable),
        };
      });
      // The name of the node is the text its template shows (WCAG 2.5.3, label in name); the
      // description adds what the drawing tells: its lane and its connections.
      const parts: string[] = [];
      const box = boxes.get(node.id)!;
      const lane = lanes.find((item) => box.y + box.height / 2 >= item.y && box.y + box.height / 2 < item.y + item.height);
      if (lane) {
        parts.push(cyrFormat(this.texts().inLane, lane.label));
      }
      if (outgoing.has(node.id)) {
        parts.push(cyrFormat(this.texts().outgoing, outgoing.get(node.id)!.join(', ')));
      }
      if (incoming.has(node.id)) {
        parts.push(cyrFormat(this.texts().incoming, incoming.get(node.id)!.join(', ')));
      }
      return {
        node,
        key: `n:${node.id}`,
        box: boxes.get(node.id)!,
        selected: isSelected,
        dimmed: highlighted === false,
        linking: linking?.source === node.id || magnet === node.id,
        description: parts.map((part) => (/[.!?…]$/.test(part) ? part : `${part}.`)).join(' '),
        template: (node.type ? templates.find((item) => item.type() === node.type)?.template : undefined) ?? fallback,
        context: { $implicit: node, selected: isSelected, highlighted },
        ports: connectable ? ports : ports.filter((port) => port.shown),
      };
    });
  });

  /** Where a connection leaves a node: its port, or the side that faces the other end. */
  private endOf(node: CyrDiagramNode, box: Box, portId: string | undefined, other: Box | Point): { point: Point; side: CyrDiagramSide } {
    // Without ports of its own, a node offers one in the middle of each side, named after it.
    const port = portId ? (node.ports ? node.ports.find((item) => item.id === portId) : SIDES.includes(portId as CyrDiagramSide) ? { side: portId as CyrDiagramSide } : undefined) : undefined;
    const side = port?.side ?? facingSide(box, other);
    return { point: anchor(box, side, port && 'offset' in port ? (port.offset ?? 0.5) : 0.5), side };
  }

  protected typeColor(type: CyrDiagramEdgeType): string {
    return cyrSafeColor(type.color) ?? 'var(--color-muted-foreground)';
  }

  /** Look of a connection: its own values, then its type's, then `edgeDefaults`. */
  protected styleOf(edge: CyrDiagramEdge): Required<Pick<CyrDiagramEdgeType, 'startMarker' | 'endMarker' | 'dashed' | 'animated'>> & {
    kind: CyrDiagramEdgeKind | null;
    color: string | undefined;
  } {
    const defaults = this.edgeDefaults();
    const type = edge.type ?? defaults.type;
    const preset = type ? this.edgeTypes().find((item) => item.id === type) : undefined;
    return {
      kind: edge.kind ?? preset?.kind ?? defaults.kind ?? null,
      startMarker: edge.startMarker ?? preset?.startMarker ?? defaults.startMarker ?? 'none',
      endMarker: edge.endMarker ?? preset?.endMarker ?? defaults.endMarker ?? 'arrow',
      color: cyrSafeColor(edge.color) ?? cyrSafeColor(preset?.color) ?? cyrSafeColor(defaults.color),
      dashed: edge.dashed ?? preset?.dashed ?? defaults.dashed ?? false,
      animated: edge.animated ?? preset?.animated ?? defaults.animated ?? false,
    };
  }

  /** Space between the end of a line and its node: the radius of a port that is always shown. */
  private portGap(node: CyrDiagramNode, portId: string | undefined): number {
    const port = portId ? node.ports?.find((item) => item.id === portId) : undefined;
    return port?.visible ? 7 : 0;
  }

  private readonly router = new EdgeRouter();

  protected readonly edgeViews = computed<EdgeView[]>(() => {
    const selected = new Set(this.selectedEdges());
    const highlight = this.highlightSet();
    const boxes = this.boxes();
    const nodes = this.nodeMap();
    const reconnecting = this.reconnecting()?.edge;
    // Routing around the nodes is skipped in very large diagrams, where it would cost too much.
    const avoid = this.route() && boxes.size <= 200;
    if (avoid) {
      this.router.begin(boxes);
    }
    // Connections between the same two nodes and ports, in either direction, run side by side.
    const pairOf = (edge: CyrDiagramEdge) => {
      const a = `${edge.source}|${edge.sourcePort ?? ''}`;
      const b = `${edge.target}|${edge.targetPort ?? ''}`;
      return a < b ? `${a}>${b}` : `${b}>${a}`;
    };
    const pairs = new Map<string, string[]>();
    for (const edge of this.edges()) {
      pairs.set(pairOf(edge), [...(pairs.get(pairOf(edge)) ?? []), edge.id]);
    }
    const views: EdgeView[] = [];
    for (const edge of this.edges()) {
      const source = nodes.get(edge.source);
      const target = nodes.get(edge.target);
      if (!source || !target) {
        continue;
      }
      const style = this.styleOf(edge);
      const sourceBox = boxes.get(source.id)!;
      const targetBox = boxes.get(target.id)!;
      const from = this.endOf(source, sourceBox, edge.sourcePort, targetBox);
      const to = this.endOf(target, targetBox, edge.targetPort, sourceBox);
      const n1 = NORMALS[from.side];
      const n2 = NORMALS[to.side];
      const push = (point: Point, normal: Point, by: number) => ({ x: point.x + normal.x * by, y: point.y + normal.y * by });
      const siblings = pairs.get(pairOf(edge))!;
      const spread = (siblings.indexOf(edge.id) - (siblings.length - 1) / 2) * 14;
      // The same side for both ends: across the line from the first node of the pair to the other.
      const forward = pairOf(edge).startsWith(`${edge.source}|${edge.sourcePort ?? ''}>`);
      const shift = (point: Point, normal: Point) => {
        if (spread === 0) {
          return point;
        }
        const a = center(forward ? sourceBox : targetBox);
        const b = center(forward ? targetBox : sourceBox);
        const across = { x: -(b.y - a.y), y: b.x - a.x };
        const tangent = { x: -normal.y, y: normal.x };
        const sign = Math.sign(across.x * tangent.x + across.y * tangent.y) || 1;
        return { x: point.x + tangent.x * sign * spread, y: point.y + tangent.y * sign * spread };
      };
      const start = push(shift(from.point, n1), n1, this.portGap(source, edge.sourcePort));
      const end = push(shift(to.point, n2), n2, this.portGap(target, edge.targetPort));
      const pathFrom = push(start, n1, markerInset(style.startMarker));
      const pathTo = push(end, n2, markerInset(style.endMarker));
      // Without a shape of its own, a connection whose ends line up is a straight line.
      const lined = n1.x === -n2.x && n1.y === -n2.y && (n1.x !== 0 ? Math.abs(pathFrom.y - pathTo.y) < 1 : Math.abs(pathFrom.x - pathTo.x) < 1);
      const kind: CyrDiagramEdgeKind = style.kind ?? (lined && !edge.controls ? 'straight' : 'bezier');
      const controls = kind === 'bezier' ? edge.controls : undefined;
      const elbow = kind === 'step' ? edge.elbow : undefined;
      const path = avoid
        ? this.router.route(edge.id, source.id, target.id, { kind, s: pathFrom, n1, t: pathTo, n2, controls, elbow })
        : edgePath(kind, pathFrom, n1, pathTo, n2, controls, elbow);
      const isSelected = selected.has(edge.id);
      const highlighted = highlight ? highlight.has(edge.id) : null;
      const route = cyrFormat(this.texts().edge, source.label, target.label);
      const base = style.color ?? 'var(--color-muted-foreground)';
      views.push({
        edge,
        key: `e:${edge.id}`,
        d: path.d,
        middle: path.middle,
        color: isSelected || highlighted ? 'var(--color-primary)' : base,
        dash: style.dashed || style.animated ? '6 6' : null,
        animated: style.animated,
        selected: isSelected,
        dimmed: highlighted === false || reconnecting === edge.id,
        start: markerShape(style.startMarker, start, n1),
        end: markerShape(style.endMarker, end, n2),
        aria: edge.label ? `${edge.label}: ${route}` : route,
        baseColor: base,
        from: start,
        to: end,
        fromNormal: n1,
        toNormal: n2,
        pathFrom,
        pathTo,
        c1: path.c1 ?? null,
        c2: path.c2 ?? null,
        elbow: path.detoured ? null : (path.elbow ?? null),
        kind,
      });
    }
    return views;
  });

  /**
   * Node that a dragged end of a connection snaps to: the one under the pointer or close to it,
   * with its nearest port, or else the side that faces `toward`.
   */
  private magnetAt(pointer: Point, exclude: string | null, toward: Box | Point): Magnet | null {
    const boxes = this.boxes();
    const radius = 36 / this.viewport().zoom;
    let best: { node: CyrDiagramNode; box: Box; distance: number } | null = null;
    for (const node of this.nodes()) {
      const box = boxes.get(node.id);
      if (!box || node.id === exclude || node.connectable === false) {
        continue;
      }
      const dx = Math.max(box.x - pointer.x, 0, pointer.x - box.x - box.width);
      const dy = Math.max(box.y - pointer.y, 0, pointer.y - box.y - box.height);
      const distance = Math.hypot(dx, dy);
      if (distance <= radius && (!best || distance < best.distance)) {
        best = { node, box, distance };
      }
    }
    if (!best) {
      return null;
    }
    const ports = best.node.ports ?? [];
    if (ports.length > 0) {
      const box = best.box;
      const nearest = ports
        .map((port) => ({ port, point: anchor(box, port.side, port.offset ?? 0.5) }))
        .reduce((a, b) => (Math.hypot(a.point.x - pointer.x, a.point.y - pointer.y) <= Math.hypot(b.point.x - pointer.x, b.point.y - pointer.y) ? a : b));
      return { node: best.node.id, port: nearest.port.id, point: nearest.point, side: nearest.port.side };
    }
    // Right on the middle of a side, the connection keeps that side; elsewhere it faces the other end.
    const box = best.box;
    const close = SIDES.map((side) => ({ side, point: anchor(box, side) })).find(
      (item) => Math.hypot(item.point.x - pointer.x, item.point.y - pointer.y) <= 14 / this.viewport().zoom,
    );
    if (close) {
      return { node: best.node.id, port: close.side, point: close.point, side: close.side };
    }
    const side = facingSide(box, toward);
    return { node: best.node.id, point: anchor(box, side), side };
  }

  /** Where the end being dragged would land, for the preview and the highlight of the target. */
  private readonly magnet = computed<Magnet | null>(() => {
    const moving = this.reconnecting();
    if (moving) {
      const edge = this.edges().find((item) => item.id === moving.edge);
      const fixed = edge ? (moving.end === 'target' ? edge.source : edge.target) : null;
      const box = fixed ? this.boxes().get(fixed) : undefined;
      return box ? this.magnetAt(moving.pointer, fixed, box) : null;
    }
    const linking = this.linking();
    const box = linking ? this.boxes().get(linking.source) : undefined;
    return linking?.pointer && box ? this.magnetAt(linking.pointer, linking.source, box) : null;
  });
  private readonly magnetNode = computed(() => this.magnet()?.node ?? null);

  /** Dashed line of the connection being made. */
  protected readonly preview = computed(() => {
    const moving = this.reconnecting();
    const magnet = this.magnet();
    if (moving) {
      const view = this.edgeViews().find((item) => item.edge.id === moving.edge);
      if (!view) {
        return null;
      }
      const fixed = moving.end === 'target' ? view.from : view.to;
      const normal = moving.end === 'target' ? view.fromNormal : view.toNormal;
      if (magnet) {
        return edgePath('bezier', fixed, normal, magnet.point, NORMALS[magnet.side]).d;
      }
      return edgePath('bezier', fixed, normal, moving.pointer, { x: -normal.x, y: -normal.y }).d;
    }
    const linking = this.linking();
    if (!linking) {
      return null;
    }
    const boxes = this.boxes();
    const source = this.nodeMap().get(linking.source);
    const sourceBox = boxes.get(linking.source);
    if (!source || !sourceBox) {
      return null;
    }
    if (magnet) {
      const from = this.endOf(source, sourceBox, linking.sourcePort, boxes.get(magnet.node) ?? magnet.point);
      return edgePath('bezier', from.point, NORMALS[from.side], magnet.point, NORMALS[magnet.side]).d;
    }
    const focused = this.focusKey();
    const targetId = linking.pointer === null && focused?.startsWith('n:') ? focused.slice(2) : null;
    const targetBox = targetId && targetId !== linking.source ? boxes.get(targetId) : undefined;
    const end: Box | Point | undefined = linking.pointer ?? targetBox;
    if (!end) {
      return null;
    }
    const from = this.endOf(source, sourceBox, linking.sourcePort, end);
    if (linking.pointer === null && targetBox) {
      const toSide = facingSide(targetBox, sourceBox);
      return edgePath('bezier', from.point, NORMALS[from.side], anchor(targetBox, toSide), NORMALS[toSide]).d;
    }
    const toPoint = end as Point;
    const n2 = { x: -NORMALS[from.side].x, y: -NORMALS[from.side].y };
    return edgePath('bezier', from.point, NORMALS[from.side], toPoint, n2).d;
  });

  /** Rows of the connections table for screen readers. */
  protected readonly table = computed(() => {
    const nodes = this.nodeMap();
    return this.edges()
      .filter((edge) => nodes.has(edge.source) && nodes.has(edge.target))
      .map((edge) => [nodes.get(edge.source)!.label, nodes.get(edge.target)!.label, edge.label ?? '']);
  });

  /** Bands of the lanes, as wide as the nodes plus their header. */
  protected readonly laneViews = computed(() => {
    const lanes = this.lanes();
    if (lanes.length === 0) {
      return [];
    }
    const boxes = [...this.boxes().values()];
    const left = boxes.length ? Math.min(...boxes.map((box) => box.x)) - 128 - 32 : 0;
    const right = boxes.length ? Math.max(...boxes.map((box) => box.x + box.width)) + 48 : 800;
    const top = Math.min(...lanes.map((lane) => lane.y));
    return lanes.map((lane) => ({ id: lane.id, label: lane.label, x: left, y: lane.y, width: right - left, height: lane.height, first: lane.y === top }));
  });

  /** Handles at both ends of the only selected connection, to move them to another node. */
  protected readonly endHandles = computed(() => {
    const ids = this.selectedEdges();
    if (!this.editable() || ids.length !== 1 || this.reconnecting() || this.editing()) {
      return [];
    }
    const view = this.edgeViews().find((item) => item.edge.id === ids[0]);
    if (!view || view.edge.deletable === false) {
      return [];
    }
    return [
      { edge: view.edge.id, end: 'source', x: view.from.x, y: view.from.y },
      { edge: view.edge.id, end: 'target', x: view.to.x, y: view.to.y },
    ];
  });

  /** State of the toolbar of the connections: the look of the first selected one. */
  protected readonly edgeBar = computed(() => {
    if (!this.editable() || !this.edgeToolbar()) {
      return null;
    }
    const ids = this.selectedEdges();
    const view = this.edgeViews().find((item) => ids.includes(item.edge.id));
    if (!view) {
      return { active: false, kind: null, dashed: false, animated: false, direction: null, type: null, shaped: false };
    }
    const style = this.styleOf(view.edge);
    return {
      active: true,
      kind: view.kind,
      dashed: style.dashed && !style.animated,
      animated: style.animated,
      direction: this.endOptions().find((option) => option.start === style.startMarker && option.end === style.endMarker)?.id ?? null,
      type: view.edge.type ?? this.edgeDefaults().type ?? null,
      shaped: ids.some((id) => {
        const edge = this.edges().find((item) => item.id === id);
        return !!edge && (edge.controls !== undefined || edge.elbow !== undefined);
      }),
    };
  });

  /**
   * Ends the toolbar offers: arrows for flows (to the target, to the source, both ways or none), or
   * the cardinality of a relation with the `erd` notation.
   */
  protected readonly endOptions = computed(() => (this.notation() === 'erd' ? CARDINALITIES : DIRECTIONS));

  /** Handle on the middle segment of the only selected right-angle connection, to move it. */
  protected readonly elbowHandle = computed(() => {
    const ids = this.selectedEdges();
    if (!this.editable() || ids.length !== 1 || this.reconnecting() || this.editing()) {
      return null;
    }
    const view = this.edgeViews().find((item) => item.edge.id === ids[0]);
    return view?.elbow ? { edge: view.edge.id, x: view.elbow.point.x, y: view.elbow.point.y, axis: view.elbow.axis } : null;
  });

  /** Handles that bend the only selected connection, when it is a curve. */
  protected readonly curveHandles = computed(() => {
    const ids = this.selectedEdges();
    if (!this.editable() || ids.length !== 1 || this.reconnecting() || this.editing()) {
      return [];
    }
    const view = this.edgeViews().find((item) => item.edge.id === ids[0]);
    if (!view?.c1 || !view.c2) {
      return [];
    }
    return [
      { edge: view.edge.id, end: 'source', x: view.c1.x, y: view.c1.y, from: view.pathFrom },
      { edge: view.edge.id, end: 'target', x: view.c2.x, y: view.c2.y, from: view.pathTo },
    ];
  });

  /** Handles on the sides and corners of the only selected node, to resize it. */
  protected readonly resizeHandles = computed(() => {
    const ids = this.selectedNodes();
    if (!this.editable() || !this.resizable() || ids.length !== 1 || this.linking()) {
      return [];
    }
    const node = this.nodeMap().get(ids[0]);
    const box = this.boxes().get(ids[0]);
    if (!node || !box || node.resizable === false) {
      return [];
    }
    const cursors: Record<ResizeHandle, string> = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' };
    return HANDLES.map((handle) => ({
      handle,
      node: node.id,
      x: box.x + (handle.includes('w') ? 0 : handle.includes('e') ? box.width : box.width / 2),
      y: box.y + (handle.includes('n') ? 0 : handle.includes('s') ? box.height : box.height / 2),
      cursor: cursors[handle],
      corner: handle.length === 2,
    }));
  });

  /**
   * Everything the minimap draws: the nodes and the part of the diagram in view. The minimap
   * keeps one size; its scale follows the extent of the nodes, between a closest scale (a few
   * nodes look small instead of filling it) and a farthest one (past it, the minimap shows the
   * part of the diagram around the view). Moving the view moves only its rectangle.
   */
  protected readonly minimapView = computed(() => {
    if (!this.minimap()) {
      return null;
    }
    const boxes = [...this.boxes().values()];
    const { width, height } = this.frameSize();
    const { x, y, zoom } = this.viewport();
    if (boxes.length === 0 || width === 0) {
      return null;
    }
    const view = { x: -x / zoom, y: -y / zoom, width: width / zoom, height: height / zoom };
    const content = [...boxes, ...this.laneViews()];
    const pad = 40;
    const minX = Math.min(...content.map((box) => box.x)) - pad;
    const minY = Math.min(...content.map((box) => box.y)) - pad;
    const maxX = Math.max(...content.map((box) => box.x + box.width)) + pad;
    const maxY = Math.max(...content.map((box) => box.y + box.height)) + pad;
    const scale = Math.min(MINIMAP.closest, Math.max(MINIMAP.farthest, Math.min(MINIMAP.width / (maxX - minX), MINIMAP.height / (maxY - minY))));
    const spanX = MINIMAP.width / scale;
    const spanY = MINIMAP.height / scale;
    // The content fits: center it. It does not: show the part around the center of the view.
    const place = (min: number, max: number, span: number, middle: number) =>
      max - min <= span ? (min + max - span) / 2 : Math.min(max - span, Math.max(min, middle - span / 2));
    const bounds = this.minimapHold() ?? {
      x: place(minX, maxX, spanX, view.x + view.width / 2),
      y: place(minY, maxY, spanY, view.y + view.height / 2),
      width: spanX,
      height: spanY,
    };
    return {
      width: MINIMAP.width,
      height: MINIMAP.height,
      bounds,
      viewBox: `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`,
      radius: 3 / scale,
      nodes: boxes,
      view,
    };
  });

  /** The only item of the canvas in the tab order. */
  protected readonly tabStop = computed(() => {
    const key = this.focusKey();
    const items = this.items();
    return key && items.some((item) => item.key === key) ? key : (items[0]?.key ?? null);
  });

  /** Nodes and connections with the point the arrow keys measure from. */
  private readonly items = computed(() => [
    ...this.nodeViews().map((view) => ({ key: view.key, point: center(view.box) })),
    ...this.edgeViews().map((view) => ({ key: view.key, point: view.middle })),
  ]);

  // ——— View ———

  zoomTo(zoom: number, around?: Point, smooth = true): void {
    const { width, height } = this.frameSize();
    const point = around ?? { x: width / 2, y: height / 2 };
    const current = this.viewport();
    const next = Math.min(this.maxZoom(), Math.max(this.minZoom(), zoom));
    const ratio = next / current.zoom;
    this.setViewport({ x: point.x - (point.x - current.x) * ratio, y: point.y - (point.y - current.y) * ratio, zoom: next }, smooth);
  }

  zoomIn(): void {
    this.zoomTo(this.viewport().zoom * 1.25);
  }

  zoomOut(): void {
    this.zoomTo(this.viewport().zoom / 1.25);
  }

  /** Fits every node in the view, at most at 100 %. */
  fitView(smooth = true): void {
    const boxes: Box[] = [...this.boxes().values(), ...this.laneViews()];
    const { width, height } = this.frameSize();
    if (boxes.length === 0 || width === 0 || height === 0) {
      return;
    }
    const minX = Math.min(...boxes.map((box) => box.x));
    const minY = Math.min(...boxes.map((box) => box.y));
    const maxX = Math.max(...boxes.map((box) => box.x + box.width));
    const maxY = Math.max(...boxes.map((box) => box.y + box.height));
    const padding = 40;
    const bottom = this.controls() ? 56 : 0;
    const zoom = Math.max(
      this.minZoom(),
      Math.min(1, this.maxZoom(), (width - padding * 2) / (maxX - minX || 1), (height - padding * 2 - bottom) / (maxY - minY || 1)),
    );
    this.setViewport(
      {
        x: Math.round((width - (maxX - minX) * zoom) / 2 - minX * zoom),
        y: Math.round((height - bottom - (maxY - minY) * zoom) / 2 - minY * zoom),
        zoom,
      },
      smooth,
    );
  }

  private setViewport(viewport: CyrDiagramViewport, smooth: boolean): void {
    clearTimeout(this.smoothTimer);
    this.smooth.set(smooth);
    if (smooth) {
      this.smoothTimer = setTimeout(() => this.smooth.set(false), 320);
    }
    this.viewport.set(viewport);
  }

  /** Moves the view so that a box of the diagram is inside it. */
  private reveal(box: Box): void {
    const { x, y, zoom } = this.viewport();
    const { width, height } = this.frameSize();
    if (width === 0) {
      return;
    }
    const margin = 24;
    const left = box.x * zoom + x;
    const top = box.y * zoom + y;
    const right = left + box.width * zoom;
    const bottom = top + box.height * zoom;
    const dx = left < margin ? margin - left : right > width - margin ? Math.max(margin - left, width - margin - right) : 0;
    const dy = top < margin ? margin - top : bottom > height - margin ? Math.max(margin - top, height - margin - bottom) : 0;
    if (dx !== 0 || dy !== 0) {
      this.setViewport({ x: x + dx, y: y + dy, zoom }, true);
    }
  }

  /** Centers the view on the point of the diagram under the pointer in the minimap. */
  private moveFromMinimap(event: PointerEvent): void {
    const map = this.minimapView();
    const element = this.frame().nativeElement.querySelector('[data-minimap]');
    if (!map || !element) {
      return;
    }
    this.minimapHold.set(map.bounds);
    const rect = element.getBoundingClientRect();
    const scale = Math.min(rect.width / map.bounds.width, rect.height / map.bounds.height);
    const offsetX = (rect.width - map.bounds.width * scale) / 2;
    const offsetY = (rect.height - map.bounds.height * scale) / 2;
    const world = {
      x: map.bounds.x + (event.clientX - rect.left - offsetX) / scale,
      y: map.bounds.y + (event.clientY - rect.top - offsetY) / scale,
    };
    const { width, height } = this.frameSize();
    const zoom = this.viewport().zoom;
    this.viewport.set({ x: width / 2 - world.x * zoom, y: height / 2 - world.y * zoom, zoom });
  }

  // ——— Layout and export ———

  /**
   * Places the nodes in layers that follow the connections (`cyrDiagramLayout`), animates the
   * change, fits the view and records it for undo.
   */
  arrange(options: CyrDiagramLayoutOptions = {}): void {
    if (!this.editable() || this.nodes().length === 0) {
      return;
    }
    const sizes: Record<string, { width: number; height: number }> = {};
    for (const [id, box] of this.boxes()) {
      sizes[id] = { width: box.width, height: box.height };
    }
    const before: Snapshot = { nodes: this.settled(), edges: this.edges() };
    const placed = cyrDiagramLayout(before.nodes, before.edges, { sizes, ...options });
    // Arranged again before the nodes arrive, or already in place: there is nothing new to undo.
    if (placed.some((node, i) => node.x !== before.nodes[i].x || node.y !== before.nodes[i].y)) {
      this.record(before);
      this.animateNodes(placed);
    } else if (!this.arriving) {
      this.fitView();
    }
    this.announce(this.texts().arranged);
  }

  /** Where the nodes of a running animation end, by id. */
  private arriving: ReadonlyMap<string, Point> | null = null;

  /** Moves the nodes to new positions in a short animation, unless the user prefers less motion, and fits the view. */
  private animateNodes(target: readonly CyrDiagramNode[]): void {
    cancelAnimationFrame(this.animation);
    const ends = new Map<string, Point>(target.map((node) => [node.id, { x: node.x, y: node.y }]));
    const from = new Map<string, Point>(this.nodes().map((node) => [node.id, { x: node.x, y: node.y }]));
    this.arriving = ends;
    if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.settle();
      this.fitView();
      return;
    }
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 400);
      const eased = 1 - (1 - t) ** 3;
      if (t === 1) {
        this.settle();
        this.fitView();
        return;
      }
      // Only the positions change: the nodes themselves may have been edited or deleted meanwhile.
      this.nodes.update((nodes) =>
        nodes.map((node) => {
          const old = from.get(node.id);
          const end = ends.get(node.id);
          return old && end ? { ...node, x: old.x + (end.x - old.x) * eased, y: old.y + (end.y - old.y) * eased } : node;
        }),
      );
      this.animation = requestAnimationFrame(step);
    };
    this.animation = requestAnimationFrame(step);
  }

  /** The nodes, with the ones an animation is moving already at their place. */
  private settled(): readonly CyrDiagramNode[] {
    const ends = this.arriving;
    return ends ? this.nodes().map((node) => ({ ...node, ...ends.get(node.id) })) : this.nodes();
  }

  /** Ends a running animation: its nodes jump to their place. */
  private settle(): void {
    if (this.arriving) {
      cancelAnimationFrame(this.animation);
      this.nodes.set(this.settled());
      this.arriving = null;
    }
  }

  /**
   * The diagram as a standalone SVG: lanes, connections with their labels and markers, and each
   * node as a box with its label and description. Node templates are not copied; colors and font
   * come from the current theme.
   */
  toSvg(): string {
    return this.drawing().svg;
  }

  /** Downloads the diagram as an SVG file (see `toSvg`). */
  exportSvg(fileName = 'diagram.svg'): void {
    this.download(new Blob([this.toSvg()], { type: 'image/svg+xml' }), fileName);
  }

  /** Downloads the diagram as a PNG image, `scale` times its size (see `toSvg`). */
  async exportPng(fileName = 'diagram.png', scale = 2): Promise<void> {
    const { svg, width, height } = this.drawing();
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }
    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob) {
      this.download(blob, fileName);
    }
  }

  private download(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private drawing(): { svg: string; width: number; height: number } {
    const style = getComputedStyle(this.frame().nativeElement);
    // Colors in sRGB, for viewers that do not read oklch: a pixel painted with the color says its value.
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const srgb = (value: string) => {
      if (!pixel || /^(#|rgb)/.test(value)) {
        return value;
      }
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = value;
      pixel.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
      return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 100) / 100})`;
    };
    const text = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    // A color comes from the data of the diagram: escaped, so it cannot close its attribute.
    const color = (value: string) => text(srgb(value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => style.getPropertyValue(name).trim() || '#888888')));
    const n = (value: number) => Math.round(value * 100) / 100;
    const boxes = [...this.boxes().values()];
    const lanes = this.laneViews();
    const all: Box[] = [...boxes, ...lanes];
    if (all.length === 0) {
      return { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>', width: 1, height: 1 };
    }
    const pad = 24;
    const minX = Math.min(...all.map((box) => box.x)) - pad;
    const minY = Math.min(...all.map((box) => box.y)) - pad;
    const width = Math.ceil(Math.max(...all.map((box) => box.x + box.width)) + pad - minX);
    const height = Math.ceil(Math.max(...all.map((box) => box.y + box.height)) + pad - minY);
    const background = color('var(--color-background)');
    const border = color('var(--color-border)');
    const foreground = color('var(--color-foreground)');
    const muted = color('var(--color-muted-foreground)');
    const parts = [`<rect x="${n(minX)}" y="${n(minY)}" width="${width}" height="${height}" fill="${background}"/>`];
    for (const lane of lanes) {
      parts.push(
        `<rect x="${n(lane.x)}" y="${n(lane.y)}" width="${n(lane.width)}" height="${n(lane.height)}" fill="none" stroke="${border}"/>`,
        `<rect x="${n(lane.x)}" y="${n(lane.y)}" width="128" height="${n(lane.height)}" fill="${color('var(--color-muted)')}" stroke="${border}"/>`,
        `<text x="${n(lane.x + 64)}" y="${n(lane.y + lane.height / 2 + 5)}" text-anchor="middle" font-size="14" font-weight="600" fill="${foreground}">${text(lane.label)}</text>`,
      );
    }
    for (const view of this.edgeViews()) {
      const stroke = color(view.baseColor);
      parts.push(`<path d="${view.d}" fill="none" stroke="${stroke}" stroke-width="1.75" stroke-linecap="round"${view.dash ? ` stroke-dasharray="${view.dash}"` : ''}/>`);
      for (const shape of [view.start, view.end]) {
        if (shape.stroke) {
          parts.push(`<path d="${shape.stroke}" fill="none" stroke="${stroke}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`);
        }
        if (shape.fill) {
          parts.push(`<path d="${shape.fill}" fill="${stroke}"/>`);
        }
        for (const circle of shape.circles) {
          parts.push(`<circle cx="${circle.cx}" cy="${circle.cy}" r="4" fill="${background}" stroke="${stroke}" stroke-width="1.75"/>`);
        }
      }
      if (view.edge.label) {
        const labelWidth = view.edge.label.length * 6.6 + 14;
        parts.push(
          `<rect x="${n(view.middle.x - labelWidth / 2)}" y="${n(view.middle.y - 10)}" width="${n(labelWidth)}" height="20" rx="6" fill="${background}" stroke="${border}"/>`,
          `<text x="${n(view.middle.x)}" y="${n(view.middle.y + 4)}" text-anchor="middle" font-size="12" font-weight="500" fill="${foreground}">${text(view.edge.label)}</text>`,
        );
      }
    }
    for (const view of this.nodeViews()) {
      const box = view.box;
      const fit = (value: string, size: number) => {
        const room = Math.max(1, Math.floor((box.width - 32) / (size * 0.56)));
        return value.length > room ? `${value.slice(0, Math.max(1, room - 1))}…` : value;
      };
      const description = view.node.description;
      parts.push(
        `<rect x="${n(box.x)}" y="${n(box.y)}" width="${n(box.width)}" height="${n(box.height)}" rx="12" fill="${color('var(--color-card)')}" stroke="${border}"/>`,
        `<text x="${n(box.x + 16)}" y="${n(description ? box.y + 28 : box.y + box.height / 2 + 5)}" font-size="14" font-weight="600" fill="${foreground}">${text(fit(view.node.label, 14))}</text>`,
      );
      if (description) {
        parts.push(`<text x="${n(box.x + 16)}" y="${n(box.y + 48)}" font-size="12" fill="${muted}">${text(fit(description, 12))}</text>`);
      }
    }
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${n(minX)} ${n(minY)} ${width} ${height}" ` +
      `font-family="${text(style.fontFamily || 'sans-serif')}">${parts.join('')}</svg>`;
    return { svg, width, height };
  }

  // ——— Changes ———

  /** The diagram before a change. A change starts from nodes at rest: a running animation ends here. */
  private snapshot(): Snapshot {
    this.settle();
    return { nodes: this.nodes(), edges: this.edges() };
  }

  private record(before: Snapshot): void {
    this.past.update((past) => [...past.slice(-99), before]);
    this.future.set([]);
  }

  /** Forgets the changes that undo and redo walk through. */
  clearHistory(): void {
    this.past.set([]);
    this.future.set([]);
  }

  undo(): void {
    const past = this.past();
    if (past.length === 0) {
      return;
    }
    const now = this.snapshot();
    this.future.update((future) => [...future, now]);
    this.past.set(past.slice(0, -1));
    this.restore(past[past.length - 1]);
    this.announce(this.texts().undone);
  }

  redo(): void {
    const future = this.future();
    if (future.length === 0) {
      return;
    }
    const now = this.snapshot();
    this.past.update((past) => [...past, now]);
    this.future.set(future.slice(0, -1));
    this.restore(future[future.length - 1]);
    this.announce(this.texts().redone);
  }

  private restore(state: Snapshot): void {
    this.nodes.set(state.nodes);
    this.edges.set(state.edges);
    const nodeIds = new Set(state.nodes.map((node) => node.id));
    const edgeIds = new Set(state.edges.map((edge) => edge.id));
    this.selectedNodes.update((ids) => ids.filter((id) => nodeIds.has(id)));
    this.selectedEdges.update((ids) => ids.filter((id) => edgeIds.has(id)));
  }

  /** Deletes the selected nodes, with their connections, and the selected connections. */
  deleteSelection(): void {
    if (!this.editable()) {
      return;
    }
    const nodeIds = new Set(this.selectedNodes().filter((id) => this.nodeMap().get(id)?.deletable !== false));
    const edgeIds = new Set(this.selectedEdges());
    const removedEdges = this.edges().filter(
      (edge) => (edgeIds.has(edge.id) && edge.deletable !== false) || nodeIds.has(edge.source) || nodeIds.has(edge.target),
    );
    if (nodeIds.size === 0 && removedEdges.length === 0) {
      return;
    }
    const gone = new Set(removedEdges.map((edge) => edge.id));
    this.record(this.snapshot());
    this.nodes.update((nodes) => nodes.filter((node) => !nodeIds.has(node.id)));
    this.edges.update((edges) => edges.filter((edge) => !gone.has(edge.id)));
    this.selectedNodes.set([]);
    this.selectedEdges.set([]);
    this.announce(cyrFormat(this.texts().deleted, String(nodeIds.size + removedEdges.length)));
    if (this.focusKey() && !this.items().some((item) => item.key === this.focusKey())) {
      this.focusKey.set(null);
      this.focusLater(() => this.tabStop());
    }
  }

  /** Copies the selected nodes and the connections between them, a little lower and to the right. */
  duplicateSelection(): void {
    if (!this.editable() || this.selectedNodes().length === 0) {
      return;
    }
    this.record(this.snapshot());
    const copies = this.copyNodes(new Set(this.selectedNodes()), this.gridSize() * 2);
    this.focusLater(() => `n:${copies[0].id}`);
  }

  /**
   * Adds copies of some nodes, moved by `offset`, with the connections between them, and selects
   * the copies. The caller records the change.
   */
  private copyNodes(chosen: ReadonlySet<string>, offset: number): CyrDiagramNode[] {
    const originals = this.nodes().filter((node) => chosen.has(node.id));
    if (originals.length === 0) {
      return [];
    }
    const taken = new Set([...this.nodes().map((node) => node.id), ...this.edges().map((edge) => edge.id)]);
    const fresh = (base: string) => {
      let id = base;
      for (let n = 2; taken.has(id); n++) {
        id = `${base}-${n}`;
      }
      taken.add(id);
      return id;
    };
    const ids = new Map(originals.map((node) => [node.id, fresh(`${node.id}-copy`)]));
    const copies = originals.map((node) => ({ ...node, id: ids.get(node.id)!, x: node.x + offset, y: node.y + offset }));
    const edgeCopies = this.edges()
      .filter((edge) => ids.has(edge.source) && ids.has(edge.target))
      .map((edge) => ({ ...edge, id: fresh(`${edge.id}-copy`), source: ids.get(edge.source)!, target: ids.get(edge.target)! }));
    this.nodes.update((nodes) => [...nodes, ...copies]);
    this.edges.update((edges) => [...edges, ...edgeCopies]);
    this.selectedNodes.set(copies.map((node) => node.id));
    this.selectedEdges.set([]);
    this.announce(cyrFormat(this.texts().duplicated, String(copies.length)));
    return copies;
  }

  /**
   * Fixes the sides where the connections of some nodes attach, so moving or resizing the nodes
   * does not make the connections jump to another side. Only ends without a port change.
   */
  private pinSides(ids: ReadonlySet<string>): void {
    const boxes = this.boxes();
    const nodes = this.nodeMap();
    let changed = false;
    const next = this.edges().map((edge) => {
      const source = nodes.get(edge.source);
      const target = nodes.get(edge.target);
      if (!source || !target || source === target || (!ids.has(source.id) && !ids.has(target.id))) {
        return edge;
      }
      const sourceBox = boxes.get(source.id)!;
      const targetBox = boxes.get(target.id)!;
      const sourcePort = edge.sourcePort ?? (source.ports ? undefined : this.endOf(source, sourceBox, undefined, targetBox).side);
      const targetPort = edge.targetPort ?? (target.ports ? undefined : this.endOf(target, targetBox, undefined, sourceBox).side);
      if (sourcePort === edge.sourcePort && targetPort === edge.targetPort) {
        return edge;
      }
      changed = true;
      return { ...edge, ...(sourcePort ? { sourcePort } : {}), ...(targetPort ? { targetPort } : {}) };
    });
    if (changed) {
      this.edges.set(next);
    }
  }

  /** Adds a connection if it is allowed; returns it, or null. */
  private join(connection: CyrDiagramConnection): CyrDiagramEdge | null {
    const nodes = this.nodeMap();
    const source = nodes.get(connection.source);
    const target = nodes.get(connection.target);
    const repeated = this.edges().some(
      (edge) =>
        edge.source === connection.source &&
        edge.target === connection.target &&
        (edge.sourcePort ?? '') === (connection.sourcePort ?? '') &&
        (edge.targetPort ?? '') === (connection.targetPort ?? ''),
    );
    const allowed = this.canConnect();
    if (
      !this.editable() ||
      !source ||
      !target ||
      source === target ||
      source.connectable === false ||
      target.connectable === false ||
      repeated ||
      (allowed && !allowed(connection))
    ) {
      if (source && target && source !== target) {
        this.announce(cyrFormat(this.texts().refused, source.label, target.label));
      }
      return null;
    }
    const taken = new Set(this.edges().map((edge) => edge.id));
    let id = `${source.id}-${target.id}`;
    for (let n = 2; taken.has(id); n++) {
      id = `${source.id}-${target.id}-${n}`;
    }
    const edge: CyrDiagramEdge = {
      ...this.edgeDefaults(),
      id,
      source: source.id,
      target: target.id,
      ...(connection.sourcePort ? { sourcePort: connection.sourcePort } : {}),
      ...(connection.targetPort ? { targetPort: connection.targetPort } : {}),
    };
    this.record(this.snapshot());
    this.edges.update((edges) => [...edges, edge]);
    this.connect.emit(edge);
    this.announce(cyrFormat(this.texts().connected, source.label, target.label));
    return edge;
  }

  /** Moves one end of a connection to another node, if the new connection is allowed. */
  private reconnect(edgeId: string, end: 'source' | 'target', nodeId: string, port: string | undefined): void {
    const edge = this.edges().find((item) => item.id === edgeId);
    const node = this.nodeMap().get(nodeId);
    if (!edge || !node) {
      return;
    }
    const connection: CyrDiagramConnection =
      end === 'source'
        ? { source: nodeId, target: edge.target, sourcePort: port, targetPort: edge.targetPort }
        : { source: edge.source, target: nodeId, sourcePort: edge.sourcePort, targetPort: port };
    if (connection.source === edge.source && connection.target === edge.target && connection.sourcePort === edge.sourcePort && connection.targetPort === edge.targetPort) {
      return;
    }
    const nodes = this.nodeMap();
    const source = nodes.get(connection.source)!;
    const target = nodes.get(connection.target)!;
    const repeated = this.edges().some(
      (item) =>
        item.id !== edge.id &&
        item.source === connection.source &&
        item.target === connection.target &&
        (item.sourcePort ?? '') === (connection.sourcePort ?? '') &&
        (item.targetPort ?? '') === (connection.targetPort ?? ''),
    );
    const allowed = this.canConnect();
    if (source === target || node.connectable === false || repeated || (allowed && !allowed(connection))) {
      this.announce(cyrFormat(this.texts().refused, source.label, target.label));
      return;
    }
    const updated: CyrDiagramEdge = { ...edge, source: connection.source, target: connection.target, sourcePort: connection.sourcePort, targetPort: connection.targetPort };
    this.record(this.snapshot());
    this.edges.update((edges) => edges.map((item) => (item.id === edge.id ? updated : item)));
    this.announce(cyrFormat(this.texts().connected, source.label, target.label));
  }

  private moveNodes(ids: ReadonlySet<string>, dx: number, dy: number): void {
    this.nodes.update((nodes) => nodes.map((node) => (ids.has(node.id) ? { ...node, x: node.x + dx, y: node.y + dy } : node)));
  }

  // ——— Selection and focus ———

  private select(key: string, additive: boolean): void {
    const id = key.slice(2);
    const isNode = key.startsWith('n:');
    const list = isNode ? this.selectedNodes : this.selectedEdges;
    if (additive) {
      list.update((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
      return;
    }
    this.selectedNodes.set(isNode ? [id] : []);
    this.selectedEdges.set(isNode ? [] : [id]);
  }

  private clearSelection(): void {
    this.selectedNodes.set([]);
    this.selectedEdges.set([]);
  }

  private focusItem(key: string | null, reveal = true): void {
    if (!key) {
      return;
    }
    this.focusKey.set(key);
    const element = this.frame().nativeElement.querySelector<HTMLElement>(`[data-key="${key.replace(/["\\]/g, '\\$&')}"]`);
    element?.focus({ preventScroll: true });
    if (!reveal) {
      return;
    }
    const view = key.startsWith('n:') ? this.nodeViews().find((item) => item.key === key)?.box : undefined;
    const middle = key.startsWith('e:') ? this.edgeViews().find((item) => item.key === key)?.middle : undefined;
    const box = view ?? (middle ? { x: middle.x - 12, y: middle.y - 12, width: 24, height: 24 } : undefined);
    if (box) {
      this.reveal(box);
    }
  }

  private focusLater(key: () => string | null): void {
    afterNextRender(() => this.focusItem(key()), { injector: this.injector });
  }

  private announce(text: string): void {
    this.announcement.set(this.announcement() === text ? `${text} ` : text);
  }

  /** Nearest item in the direction of an arrow key. */
  private nearest(from: string, dx: number, dy: number, nodesOnly: boolean): string | null {
    const items = this.items().filter((item) => !nodesOnly || item.key.startsWith('n:'));
    const origin = items.find((item) => item.key === from)?.point;
    if (!origin) {
      return items[0]?.key ?? null;
    }
    let best: { key: string; score: number } | null = null;
    for (const item of items) {
      const vx = item.point.x - origin.x;
      const vy = item.point.y - origin.y;
      const along = vx * dx + vy * dy;
      if (item.key === from || along <= 1) {
        continue;
      }
      const across = Math.abs(vx * dy - vy * dx);
      const score = along + across * 2;
      if (!best || score < best.score) {
        best = { key: item.key, score };
      }
    }
    return best?.key ?? null;
  }

  // ——— Pointer ———

  private local(event: MouseEvent): Point {
    const rect = this.frame().nativeElement.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private toDiagram(point: Point): Point {
    const { x, y, zoom } = this.viewport();
    return { x: (point.x - x) / zoom, y: (point.y - y) / zoom };
  }

  protected onPointerDown(event: PointerEvent): void {
    const target = event.target as Element;
    const field = within(target, FIELD);
    this.pressedControl = within(target, CONTROL) !== null;
    if (event.button > 2 || target.closest('[role="toolbar"], [data-editor]') || (event.button === 2 && field)) {
      return;
    }
    this.settle();
    const point = this.local(event);
    if (event.button === 2) {
      // Held down and dragged, the right button moves the view.
      if (!target.closest('[data-minimap]') && !this.gesture) {
        this.gesture = { kind: 'pan', x: point.x, y: point.y, origin: this.viewport(), moved: false, button: 2 };
      }
      return;
    }
    if (event.pointerType === 'touch') {
      this.touches.set(event.pointerId, point);
      if (this.touches.size === 2) {
        // What the first finger was doing ends here: its changes stay, and a line it was pulling is dropped.
        if (this.gesture) {
          this.commit(this.gesture);
        }
        const [a, b] = [...this.touches.values()];
        this.marquee.set(null);
        this.linking.set(null);
        this.reconnecting.set(null);
        this.guideLines.set([]);
        this.minimapHold.set(null);
        this.grabbing.set(false);
        this.gesture = { kind: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, origin: this.viewport() };
        return;
      }
    }
    if (target.closest('[data-minimap]')) {
      this.gesture = { kind: 'minimap' };
      this.moveFromMinimap(event);
      return;
    }
    const following = this.linking();
    if (following?.pointer && !this.gesture) {
      // A connection started with a click ends with the next one, on a node or next to it.
      const sourceBox = this.boxes().get(following.source);
      const hit = sourceBox ? this.magnetAt(this.toDiagram(point), following.source, sourceBox) : null;
      this.linking.set(null);
      if (hit) {
        this.join({ source: following.source, target: hit.node, sourcePort: following.sourcePort, targetPort: hit.port });
      } else {
        this.announce(this.texts().cancelled);
      }
      return;
    }
    if (this.spaceDown()) {
      this.spacePanned = true;
      this.gesture = { kind: 'pan', x: point.x, y: point.y, origin: this.viewport(), moved: false };
      return;
    }
    const curveElement = target.closest<HTMLElement>('[data-curve]');
    if (curveElement && this.editable()) {
      const view = this.edgeViews().find((item) => item.edge.id === curveElement.dataset['curve']);
      if (view?.c1 && view.c2) {
        const start = {
          source: { x: Math.round(view.c1.x - view.pathFrom.x), y: Math.round(view.c1.y - view.pathFrom.y) },
          target: { x: Math.round(view.c2.x - view.pathTo.x), y: Math.round(view.c2.y - view.pathTo.y) },
        };
        this.gesture = { kind: 'curve', x: point.x, y: point.y, edge: view.edge.id, end: curveElement.dataset['end'] as 'source' | 'target', start, before: this.snapshot(), moved: false };
      }
      return;
    }
    const elbowElement = target.closest<HTMLElement>('[data-elbow]');
    if (elbowElement && this.editable()) {
      this.gesture = { kind: 'elbow', x: point.x, y: point.y, edge: elbowElement.dataset['elbow']!, before: this.snapshot(), moved: false };
      return;
    }
    const resizeElement = target.closest<HTMLElement>('[data-resize]');
    if (resizeElement && this.editable()) {
      const id = resizeElement.dataset['resizeNode']!;
      const box = this.boxes().get(id);
      if (box) {
        this.gesture = { kind: 'resize', x: point.x, y: point.y, id, handle: resizeElement.dataset['resize'] as ResizeHandle, box, before: this.snapshot(), moved: false };
      }
      return;
    }
    const endElement = target.closest<HTMLElement>('[data-reconnect]');
    if (endElement && this.editable()) {
      this.reconnecting.set({ edge: endElement.dataset['reconnect']!, end: endElement.dataset['end'] as 'source' | 'target', pointer: this.toDiagram(point) });
      this.gesture = { kind: 'reconnect', x: point.x, y: point.y };
      return;
    }
    const nodeElement = target.closest<HTMLElement>('[data-node-id]');
    const portElement = target.closest<HTMLElement>('[data-port-id]');
    const edgeElement = target.closest<HTMLElement>('[data-edge-id]');
    const tool = event.button === 1 ? 'pan' : this.tool();
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    if (event.button === 1) {
      event.preventDefault();
    }

    if (tool === 'pan') {
      this.gesture = { kind: 'pan', x: point.x, y: point.y, origin: this.viewport(), moved: false };
      return;
    }
    if (nodeElement) {
      const id = nodeElement.dataset['nodeId']!;
      const node = this.nodeMap().get(id);
      // The node takes the focus by itself on mousedown, without the keyboard ring.
      this.focusKey.set(`n:${id}`);
      const linking = this.linking();
      if (linking && linking.source !== id) {
        this.join({ source: linking.source, target: id, sourcePort: linking.sourcePort, targetPort: portElement?.dataset['portId'] || undefined });
        this.linking.set(null);
        return;
      }
      if (event.defaultPrevented || (field && tool !== 'connect')) {
        // The press is for the content: writing, selecting a text or moving a value does not move the node.
        if (!additive && !this.selectedNodes().includes(id)) {
          this.select(`n:${id}`, false);
        }
        return;
      }
      if (this.editable() && node?.connectable !== false && (portElement || tool === 'connect')) {
        const port = portElement?.dataset['portId'] || undefined;
        this.linking.set({ source: id, sourcePort: port, pointer: this.toDiagram(point) });
        this.gesture = { kind: 'connect', x: point.x, y: point.y, moved: false };
        return;
      }
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && this.editable() && node?.draggable !== false) {
        // Ctrl: dragging makes copies; a click without moving still toggles the node in the selection.
        this.gesture = { kind: 'drag', x: point.x, y: point.y, origins: new Map(), group: { x: 0, y: 0, width: 0, height: 0 }, before: this.snapshot(), moved: false, copy: id };
        return;
      }
      if (!additive && !this.selectedNodes().includes(id)) {
        this.select(`n:${id}`, false);
      } else if (additive) {
        this.select(`n:${id}`, true);
      }
      if (this.editable() && !additive) {
        const moving = this.nodes().filter((item) => this.selectedNodes().includes(item.id) && item.draggable !== false);
        if (moving.length > 0) {
          const boxes = moving.map((item) => this.boxes().get(item.id)!);
          const left = Math.min(...boxes.map((box) => box.x));
          const top = Math.min(...boxes.map((box) => box.y));
          this.gesture = {
            kind: 'drag',
            x: point.x,
            y: point.y,
            origins: new Map(moving.map((item) => [item.id, { x: item.x, y: item.y }])),
            group: {
              x: left,
              y: top,
              width: Math.max(...boxes.map((box) => box.x + box.width)) - left,
              height: Math.max(...boxes.map((box) => box.y + box.height)) - top,
            },
            before: this.snapshot(),
            moved: false,
          };
        }
      }
      return;
    }
    if (edgeElement) {
      const id = edgeElement.dataset['edgeId']!;
      this.select(`e:${id}`, additive);
      this.focusItem(`e:${id}`, false);
      return;
    }
    this.linking.set(null);
    if (event.pointerType === 'touch') {
      // One finger on the empty canvas moves the view; two fingers zoom.
      this.gesture = { kind: 'pan', x: point.x, y: point.y, origin: this.viewport(), moved: false };
    } else if (tool === 'select') {
      this.gesture = { kind: 'marquee', x: point.x, y: point.y, base: additive ? this.selectedNodes() : [] };
    }
    if (!additive) {
      this.clearSelection();
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    if (event.pointerType === 'touch' && this.touches.has(event.pointerId)) {
      this.touches.set(event.pointerId, this.local(event));
    }
    const gesture = this.gesture;
    const here = this.local(event);
    const last = this.lastPointer;
    this.lastPointer = here;
    if (!gesture && this.spaceDown() && last) {
      // Space held: the view follows the pointer, with or without a button pressed.
      this.spacePanned = true;
      const { x, y, zoom } = this.viewport();
      this.viewport.set({ x: x + here.x - last.x, y: y + here.y - last.y, zoom });
      return;
    }
    if (!gesture) {
      if (this.linking()?.pointer) {
        // The connection follows the pointer until the next click.
        const pointer = this.toDiagram(this.local(event));
        this.linking.update((linking) => (linking ? { ...linking, pointer } : null));
      }
      return;
    }
    if (gesture.kind === 'pinch') {
      const [a, b] = [...this.touches.values()];
      if (!a || !b) {
        return;
      }
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const zoom = Math.min(this.maxZoom(), Math.max(this.minZoom(), (gesture.origin.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / gesture.distance));
      const world = { x: (gesture.middle.x - gesture.origin.x) / gesture.origin.zoom, y: (gesture.middle.y - gesture.origin.y) / gesture.origin.zoom };
      this.viewport.set({ x: middle.x - world.x * zoom, y: middle.y - world.y * zoom, zoom });
      return;
    }
    if (gesture.kind === 'minimap') {
      this.moveFromMinimap(event);
      return;
    }
    const point = this.local(event);
    const dx = point.x - gesture.x;
    const dy = point.y - gesture.y;
    if (gesture.kind === 'drag' && !gesture.moved && Math.hypot(dx, dy) < 3) {
      // Not a drag yet: a hand that shakes a little still clicks a button of the node.
      return;
    }
    // Captured on the first move, so that mousedown still focuses the node under the pointer.
    const frame = this.frame().nativeElement;
    if (frame.hasPointerCapture && !frame.hasPointerCapture(event.pointerId)) {
      try {
        frame.setPointerCapture(event.pointerId);
      } catch {
        // The pointer is gone (or synthetic): the gesture goes on without capture.
      }
    }
    switch (gesture.kind) {
      case 'pan':
        if (!gesture.moved && Math.hypot(dx, dy) < 3) {
          return;
        }
        gesture.moved = true;
        this.grabbing.set(true);
        this.viewport.set({ ...gesture.origin, x: gesture.origin.x + dx, y: gesture.origin.y + dy });
        return;
      case 'elbow': {
        const view = this.edgeViews().find((item) => item.edge.id === gesture.edge);
        if (!view?.elbow) {
          return;
        }
        gesture.moved = true;
        const pointer = this.toDiagram(point);
        const step = this.gridSize();
        const raw = pointer[view.elbow.axis];
        const value = Math.round((this.snap() ? Math.round(raw / step) * step : raw) - view.elbow.origin);
        this.edges.update((edges) => edges.map((edge) => (edge.id === gesture.edge ? { ...edge, elbow: value } : edge)));
        return;
      }
      case 'curve': {
        const view = this.edgeViews().find((item) => item.edge.id === gesture.edge);
        if (!view) {
          return;
        }
        gesture.moved = true;
        const pointer = this.toDiagram(point);
        const anchorPoint = gesture.end === 'source' ? view.pathFrom : view.pathTo;
        const current = view.edge.controls ?? gesture.start;
        const offset = { x: Math.round(pointer.x - anchorPoint.x), y: Math.round(pointer.y - anchorPoint.y) };
        const controls = gesture.end === 'source' ? { source: offset, target: current.target } : { source: current.source, target: offset };
        this.edges.update((edges) => edges.map((edge) => (edge.id === gesture.edge ? { ...edge, controls } : edge)));
        return;
      }
      case 'resize': {
        if (!gesture.moved && Math.hypot(dx, dy) < 2) {
          return;
        }
        if (!gesture.moved) {
          this.pinSides(new Set([gesture.id]));
        }
        gesture.moved = true;
        const zoom = this.viewport().zoom;
        const { box, handle } = gesture;
        const step = this.gridSize();
        const grid = (value: number) => (this.snap() ? Math.round(value / step) * step : Math.round(value));
        let left = box.x;
        let top = box.y;
        let right = box.x + box.width;
        let bottom = box.y + box.height;
        if (handle.includes('w')) {
          left = Math.min(right - MIN_SIZE.width, grid(box.x + dx / zoom));
        }
        if (handle.includes('e')) {
          right = Math.max(left + MIN_SIZE.width, grid(right + dx / zoom));
        }
        if (handle.includes('n')) {
          top = Math.min(bottom - MIN_SIZE.height, grid(box.y + dy / zoom));
        }
        if (handle.includes('s')) {
          bottom = Math.max(top + MIN_SIZE.height, grid(bottom + dy / zoom));
        }
        this.nodes.update((nodes) =>
          nodes.map((node) => (node.id === gesture.id ? { ...node, x: left, y: top, width: right - left, height: bottom - top } : node)),
        );
        return;
      }
      case 'drag': {
        if (!gesture.moved && Math.hypot(dx, dy) < 3) {
          return;
        }
        if (!gesture.moved) {
          if (gesture.copy) {
            const selected = this.selectedNodes();
            const chosen = new Set(selected.includes(gesture.copy) ? selected : [gesture.copy]);
            const copies = this.copyNodes(chosen, 0).filter((node) => node.draggable !== false);
            const boxes = copies.map((node) => this.boxes().get(node.id) ?? { x: node.x, y: node.y, ...DEFAULT_SIZE });
            const left = Math.min(...boxes.map((box) => box.x));
            const top = Math.min(...boxes.map((box) => box.y));
            gesture.origins = new Map(copies.map((node) => [node.id, { x: node.x, y: node.y }]));
            gesture.group = {
              x: left,
              y: top,
              width: Math.max(...boxes.map((box) => box.x + box.width)) - left,
              height: Math.max(...boxes.map((box) => box.y + box.height)) - top,
            };
          } else {
            this.pinSides(new Set(gesture.origins.keys()));
          }
        }
        gesture.moved = true;
        const zoom = this.viewport().zoom;
        const placed = this.place(gesture.group, gesture.group.x + dx / zoom, gesture.group.y + dy / zoom, gesture.origins, zoom);
        const moveX = placed.x - gesture.group.x;
        const moveY = placed.y - gesture.group.y;
        this.nodes.update((nodes) =>
          nodes.map((node) => {
            const origin = gesture.origins.get(node.id);
            return origin ? { ...node, x: Math.round(origin.x + moveX), y: Math.round(origin.y + moveY) } : node;
          }),
        );
        return;
      }
      case 'marquee': {
        const box = { x: Math.min(gesture.x, point.x), y: Math.min(gesture.y, point.y), width: Math.abs(dx), height: Math.abs(dy) };
        this.marquee.set(box);
        const a = this.toDiagram(box);
        const b = this.toDiagram({ x: box.x + box.width, y: box.y + box.height });
        const inside = [...this.boxes()].filter(([, item]) => item.x < b.x && item.x + item.width > a.x && item.y < b.y && item.y + item.height > a.y).map(([id]) => id);
        this.selectedNodes.set([...new Set([...gesture.base, ...inside])]);
        return;
      }
      case 'reconnect':
        this.reconnecting.update((state) => (state ? { ...state, pointer: this.toDiagram(point) } : null));
        return;
      case 'connect':
        gesture.moved = gesture.moved || Math.hypot(dx, dy) >= 3;
        this.linking.update((linking) => (linking ? { ...linking, pointer: this.toDiagram(point) } : null));
        return;
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    this.touches.delete(event.pointerId);
    if (this.gesture?.kind === 'pinch') {
      if (this.touches.size < 2) {
        this.gesture = null;
      }
      return;
    }
    const gesture = this.gesture;
    this.gesture = null;
    this.guideLines.set([]);
    this.minimapHold.set(null);
    const frame = this.frame().nativeElement;
    if (frame.hasPointerCapture?.(event.pointerId)) {
      frame.releasePointerCapture(event.pointerId);
    }
    if (!gesture) {
      return;
    }
    this.grabbing.set(false);
    if (gesture.kind === 'drag' && gesture.copy && !gesture.moved) {
      this.select(`n:${gesture.copy}`, true);
    }
    this.commit(gesture);
    if (gesture.kind === 'drag' && gesture.moved && !this.pressedControl && within(frame.ownerDocument.activeElement, '*')) {
      // Safari gives the focus back to a field with a selected text when its node moves.
      this.focusItem(this.focusKey(), false);
    }
    if (gesture.kind === 'marquee') {
      this.marquee.set(null);
    }
    if (gesture.kind === 'reconnect') {
      const state = this.reconnecting();
      const hit = this.magnet();
      this.reconnecting.set(null);
      if (state && hit) {
        this.reconnect(state.edge, state.end, hit.node, hit.port);
      }
    }
    if (gesture.kind === 'connect') {
      const linking = this.linking();
      if (!linking) {
        return;
      }
      const hit = gesture.moved ? this.magnet() : null;
      if (hit) {
        this.linking.set(null);
        this.join({ source: linking.source, target: hit.node, sourcePort: linking.sourcePort, targetPort: hit.port });
      } else if (!gesture.moved) {
        // A click on the source leaves the connection open and following the pointer: the next click ends it.
        this.announce(cyrFormat(this.texts().connecting, this.nodeMap().get(linking.source)?.label ?? ''));
      } else {
        this.linking.set(null);
      }
    }
  }

  /** Records what a gesture changed, for undo. */
  private commit(gesture: Gesture): void {
    if (!('before' in gesture) || !gesture.moved) {
      return;
    }
    this.record(gesture.before);
    const node = gesture.kind === 'resize' ? this.nodeMap().get(gesture.id) : undefined;
    if (node) {
      this.announce(cyrFormat(this.texts().resized, node.label, String(node.width), String(node.height)));
    }
  }

  /**
   * Where a dragged group goes: lined up with the edges or centers of another node when it is close
   * (with a guide), otherwise on the grid with `snap`.
   */
  private place(group: Box, x: number, y: number, moving: ReadonlyMap<string, Point>, zoom: number): Point {
    const guides: Guide[] = [];
    const others = this.guides() ? [...this.boxes()].filter(([id]) => !moving.has(id)).map(([, box]) => box) : [];
    const threshold = 6 / zoom;
    const align = (start: number, size: number, axis: 'x' | 'y'): number | null => {
      let best: { shift: number; other: Box; line: number } | null = null;
      for (const other of others) {
        const from = axis === 'x' ? other.x : other.y;
        const extent = axis === 'x' ? other.width : other.height;
        for (const mine of [start, start + size / 2, start + size]) {
          for (const theirs of [from, from + extent / 2, from + extent]) {
            const shift = theirs - mine;
            if (Math.abs(shift) <= threshold && (!best || Math.abs(shift) < Math.abs(best.shift))) {
              best = { shift, other, line: theirs };
            }
          }
        }
      }
      if (!best) {
        return null;
      }
      const o = best.other;
      if (axis === 'x') {
        guides.push({ x1: best.line, y1: Math.min(o.y, y) - 12, x2: best.line, y2: Math.max(o.y + o.height, y + group.height) + 12 });
      } else {
        guides.push({ x1: Math.min(o.x, x) - 12, y1: best.line, x2: Math.max(o.x + o.width, x + group.width) + 12, y2: best.line });
      }
      return start + best.shift;
    };
    const step = this.gridSize();
    const grid = (value: number) => (this.snap() ? Math.round(value / step) * step : value);
    const alignedX = align(x, group.width, 'x');
    const alignedY = align(y, group.height, 'y');
    this.guideLines.set(guides);
    return { x: alignedX ?? grid(x), y: alignedY ?? grid(y) };
  }

  /**
   * The wheel zooms around the pointer; with Shift, or a sideways scroll, it moves the view.
   * Content of a node that can still scroll that way scrolls instead.
   */
  protected onWheel(event: WheelEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('[data-editor]') || this.scrollsInside(target, event)) {
      return;
    }
    event.preventDefault();
    // Lines and pages count as about 16 and 400 pixels.
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    const dx = event.deltaX * unit;
    const dy = event.deltaY * unit;
    const sideways = Math.abs(dx) > Math.abs(dy);
    if (event.shiftKey || sideways) {
      const { x, y, zoom } = this.viewport();
      const across = event.shiftKey && !sideways ? dy : dx;
      this.viewport.set({ x: x - across, y: event.shiftKey ? y : y - dy, zoom });
      return;
    }
    // Ctrl + wheel is also how touchpads report a pinch: its steps are small, so it zooms faster.
    const speed = event.ctrlKey || event.metaKey ? 0.01 : 0.0025;
    this.zoomTo(this.viewport().zoom * Math.exp(-dy * speed), this.local(event), false);
  }

  /** Whether an element of a node under the pointer can still scroll in the direction of the wheel. */
  private scrollsInside(target: HTMLElement, event: WheelEvent): boolean {
    const frame = this.frame().nativeElement;
    for (let element: HTMLElement | null = target; element && element !== frame; element = element.parentElement) {
      if (element.hasAttribute('data-node-id') || element.hasAttribute('data-minimap')) {
        return false;
      }
      const style = getComputedStyle(element);
      const vertical = /(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight;
      const horizontal = /(auto|scroll)/.test(style.overflowX) && element.scrollWidth > element.clientWidth;
      if (vertical && !event.shiftKey && event.deltaY !== 0) {
        const room = event.deltaY < 0 ? element.scrollTop : element.scrollHeight - element.clientHeight - element.scrollTop;
        if (room > 1) {
          return true;
        }
      }
      if (horizontal && (event.shiftKey || event.deltaX !== 0)) {
        const delta = event.deltaX || event.deltaY;
        const room = delta < 0 ? element.scrollLeft : element.scrollWidth - element.clientWidth - element.scrollLeft;
        if (room > 1) {
          return true;
        }
      }
    }
    return false;
  }

  // ——— Keyboard ———

  protected onKeydown(event: KeyboardEvent): void {
    if (within(event.target, '*')) {
      // A control inside a node: its keys are its own.
      return;
    }
    const key = this.tabStop();
    const command = event.ctrlKey || event.metaKey;
    const lower = event.key.toLowerCase();
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (command && lower === 'z') {
      handled();
      if (event.shiftKey) {
        this.redo();
      } else {
        this.undo();
      }
      return;
    }
    if (command && lower === 'y') {
      handled();
      this.redo();
      return;
    }
    if (command && lower === 'd') {
      handled();
      this.duplicateSelection();
      return;
    }
    if (command && lower === 'a') {
      handled();
      this.selectedNodes.set(this.nodes().map((node) => node.id));
      return;
    }
    if (event.key === 'F2' && key) {
      handled();
      this.startRename(key);
      return;
    }
    const arrows: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    const linking = this.linking();
    if (event.key in arrows && key) {
      handled();
      const [dx, dy] = arrows[event.key];
      if (event.shiftKey && command && this.editable() && !linking && key.startsWith('n:')) {
        this.resizeBy(key.slice(2), dx, dy);
        return;
      }
      if (event.shiftKey && this.editable() && !linking && key.startsWith('n:')) {
        this.nudge(key.slice(2), dx, dy);
        return;
      }
      const next = this.nearest(key, dx, dy, linking !== null);
      if (next) {
        if (!command && !linking) {
          this.select(next, false);
        }
        this.focusItem(next);
      }
      return;
    }
    switch (event.key) {
      case 'Home':
      case 'End': {
        handled();
        const items = this.items();
        const next = items[event.key === 'Home' ? 0 : items.length - 1]?.key ?? null;
        if (next && !linking) {
          this.select(next, false);
        }
        this.focusItem(next);
        return;
      }
      case 'Enter':
        if (!key) {
          return;
        }
        handled();
        if (linking) {
          if (key.startsWith('n:')) {
            this.join({ source: linking.source, target: key.slice(2), sourcePort: linking.sourcePort });
          }
          this.linking.set(null);
          return;
        }
        if (key.startsWith('n:')) {
          const node = this.nodeMap().get(key.slice(2));
          if (node) {
            this.nodeActivate.emit(node);
          }
        } else {
          const edge = this.edges().find((item) => item.id === key.slice(2));
          if (edge) {
            this.edgeActivate.emit(edge);
          }
        }
        return;
      case ' ':
        // The item is selected when the key goes up, unless the view was moved while it was held.
        handled();
        if (!event.repeat) {
          this.holdSpace();
          this.pendingToggle = key;
        }
        return;
      case 'Delete':
      case 'Backspace':
        handled();
        this.deleteSelection();
        return;
      case 'Escape':
        if (!linking && !this.reconnecting() && this.selectedNodes().length + this.selectedEdges().length === 0) {
          // Nothing to cancel: the key is left to what holds the diagram, such as a dialog.
          return;
        }
        handled();
        if (linking) {
          this.linking.set(null);
          this.announce(this.texts().cancelled);
        } else if (this.reconnecting()) {
          this.reconnecting.set(null);
          this.gesture = null;
          this.announce(this.texts().cancelled);
        } else {
          this.clearSelection();
        }
        return;
      case '+':
      case '=':
        handled();
        this.zoomIn();
        return;
      case '-':
        handled();
        this.zoomOut();
        return;
      case '0':
        handled();
        this.fitView();
        return;
    }
    if (lower === 'c' && !command && key?.startsWith('n:') && this.editable()) {
      const node = this.nodeMap().get(key.slice(2));
      if (node && node.connectable !== false) {
        handled();
        this.linking.set({ source: node.id, pointer: null });
        this.announce(cyrFormat(this.texts().connecting, node.label));
      }
    }
  }

  /** Makes a node one grid step wider (right), narrower (left), taller (down) or shorter (up). */
  private resizeBy(id: string, dx: number, dy: number): void {
    const node = this.nodeMap().get(id);
    const box = this.boxes().get(id);
    if (!node || !box || !this.resizable() || node.resizable === false) {
      return;
    }
    const step = this.gridSize();
    const width = Math.max(MIN_SIZE.width, box.width + dx * step);
    const height = Math.max(MIN_SIZE.height, box.height + dy * step);
    if (width === box.width && height === box.height) {
      return;
    }
    this.record(this.snapshot());
    this.pinSides(new Set([id]));
    this.nodes.update((nodes) => nodes.map((item) => (item.id === id ? { ...item, width, height } : item)));
    this.announce(cyrFormat(this.texts().resized, node.label, String(width), String(height)));
  }

  /** Moves a node, or the selection that holds it, one grid step. */
  private nudge(id: string, dx: number, dy: number): void {
    const selected = this.selectedNodes();
    const ids = new Set((selected.includes(id) ? selected : [id]).filter((item) => this.nodeMap().get(item)?.draggable !== false));
    if (ids.size === 0) {
      return;
    }
    const step = this.gridSize();
    this.record(this.snapshot());
    this.pinSides(ids);
    this.moveNodes(ids, dx * step, dy * step);
    const node = this.nodeMap().get(id)!;
    this.announce(cyrFormat(this.texts().moved, node.label, String(Math.round(node.x)), String(Math.round(node.y))));
    const box = this.boxes().get(id);
    if (box) {
      this.reveal(box);
    }
  }

  // ——— Names and looks ———

  /** The right button moves the view, so the browser's menu stays closed over the canvas. */
  protected onContextMenu(event: MouseEvent): void {
    if (this.editable() && !(event.target as Element).closest('[data-editor]') && !within(event.target, FIELD)) {
      event.preventDefault();
    }
  }

  /**
   * Safari gives no focus to a button or a box that is clicked, and the node around it takes it: the next
   * keys would act on the diagram, and Backspace would delete the node.
   */
  protected onNodeClick(event: MouseEvent): void {
    const control = within(event.target, CONTROL);
    if (control instanceof HTMLElement && control.ownerDocument.activeElement === event.currentTarget) {
      control.focus({ preventScroll: true });
    }
  }

  /** Double click on a node; on one of its controls it is something else, such as choosing a word. */
  protected onNodeDoubleClick(event: MouseEvent, node: CyrDiagramNode): void {
    if (!within(event.target, CONTROL)) {
      this.nodeActivate.emit(node);
    }
  }

  /** Double click on a connection: its name in a field, or `edgeActivate` when the diagram is read-only. */
  protected onDoubleClick(event: MouseEvent): void {
    const id = (event.target as Element).closest<HTMLElement>('[data-edge-id]')?.dataset['edgeId'];
    const edge = id ? this.edges().find((item) => item.id === id) : undefined;
    if (!edge) {
      return;
    }
    if (this.editable()) {
      this.select(`e:${edge.id}`, false);
      this.startRename(`e:${edge.id}`);
    } else {
      this.edgeActivate.emit(edge);
    }
  }

  /** Gives the selected connections one of the `edgeTypes`: the type brings its whole look, so their own values give way. */
  protected setEdgeType(type: string): void {
    this.updateSelectedEdges({ type, kind: undefined, color: undefined, dashed: undefined, animated: undefined, startMarker: undefined, endMarker: undefined });
  }

  /** Changes every selected connection as one step of the history. */
  protected updateSelectedEdges(patch: Partial<CyrDiagramEdge>): void {
    const ids = new Set(this.selectedEdges());
    if (!this.editable() || ids.size === 0) {
      return;
    }
    const clean = (edge: CyrDiagramEdge) => {
      const next = { ...edge, ...patch } as Record<string, unknown>;
      for (const name of Object.keys(next)) {
        if (next[name] === undefined) {
          delete next[name];
        }
      }
      return next as unknown as CyrDiagramEdge;
    };
    this.record(this.snapshot());
    this.edges.update((edges) => edges.map((edge) => (ids.has(edge.id) ? clean(edge) : edge)));
    this.announce(this.texts().updated);
  }

  protected renameSelectedEdge(): void {
    const id = this.selectedEdges()[0];
    if (id) {
      this.startRename(`e:${id}`);
    }
  }

  /** Changes a connection and records it for undo; undefined values remove the field. */
  protected updateEdge(id: string, patch: Partial<CyrDiagramEdge>): void {
    const edge = this.edges().find((item) => item.id === id);
    if (!edge || !this.editable()) {
      return;
    }
    const next = { ...edge, ...patch } as Record<string, unknown>;
    for (const name of Object.keys(next)) {
      if (next[name] === undefined) {
        delete next[name];
      }
    }
    this.record(this.snapshot());
    this.edges.update((edges) => edges.map((item) => (item.id === id ? (next as unknown as CyrDiagramEdge) : item)));
    this.announce(this.texts().updated);
  }

  /** Opens a field over a node or a connection to change its name. */
  startRename(key: string): void {
    if (!this.editable()) {
      return;
    }
    const id = key.slice(2);
    if (key.startsWith('n:')) {
      const node = this.nodeMap().get(id);
      const box = this.boxes().get(id);
      if (!node || !box) {
        return;
      }
      this.editing.set({ key, value: node.label, x: box.x + 8, y: box.y + 8, width: Math.max(120, box.width - 16), centered: false });
      this.editValue = node.label;
    } else {
      const view = this.edgeViews().find((item) => item.edge.id === id);
      if (!view) {
        return;
      }
      const value = view.edge.label ?? '';
      this.editing.set({ key, value, x: view.middle.x, y: view.middle.y, width: Math.max(140, value.length * 8 + 32), centered: true });
      this.editValue = value;
    }
    afterNextRender(
      () => {
        const input = this.editor()?.nativeElement;
        input?.focus({ preventScroll: true });
        input?.select();
      },
      { injector: this.injector },
    );
  }

  protected onEditorKeydown(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      this.commitRename(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      const edit = this.editing();
      this.editing.set(null);
      this.focusItem(edit?.key ?? null, false);
    }
  }

  /** Saves the name being edited; `refocus` returns the focus to its node or connection. */
  protected commitRename(refocus: boolean): void {
    const edit = this.editing();
    if (!edit) {
      return;
    }
    this.editing.set(null);
    const value = this.editValue.trim();
    const id = edit.key.slice(2);
    if (value !== edit.value.trim()) {
      if (edit.key.startsWith('n:')) {
        if (value) {
          this.record(this.snapshot());
          this.nodes.update((nodes) => nodes.map((node) => (node.id === id ? { ...node, label: value } : node)));
          this.announce(cyrFormat(this.texts().renamed, value));
        }
      } else {
        this.updateEdge(id, { label: value || undefined });
      }
    }
    if (refocus) {
      this.focusLater(() => edit.key);
    }
  }

  protected onToolbarKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    const buttons = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) {
      return;
    }
    event.preventDefault();
    buttons[(index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length].focus();
  }
}
