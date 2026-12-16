/* eslint-disable @typescript-eslint/no-explicit-any -- template contexts default to any so `let-event` fields can be read without a type guard. */
import { Component, Directive, TemplateRef, computed, contentChild, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { cn } from '../utils/cn';

export type CyrTimelineAlign = 'start' | 'end' | 'alternate';
export type CyrTimelineLayout = 'vertical' | 'horizontal';

export interface CyrTimelineContext<T> {
  $implicit: T;
  event: T;
  index: number;
}

/** Main content of each event: `<ng-template cyrTimelineContent let-event>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTimelineContent]' })
export class CyrTimelineContentDirective<T = any> {
  readonly template = inject<TemplateRef<CyrTimelineContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_d: CyrTimelineContentDirective<T>, context: unknown): context is CyrTimelineContext<T> {
    return true;
  }
}

/** Content on the other side of the line, such as the date: `<ng-template cyrTimelineOpposite let-event>`. */
@Directive({ selector: 'ng-template[cyrTimelineOpposite]' })
export class CyrTimelineOppositeDirective<T = any> {
  readonly template = inject<TemplateRef<CyrTimelineContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_d: CyrTimelineOppositeDirective<T>, context: unknown): context is CyrTimelineContext<T> {
    return true;
  }
}

/** Custom marker instead of the dot: `<ng-template cyrTimelineMarker let-event>`. */
@Directive({ selector: 'ng-template[cyrTimelineMarker]' })
export class CyrTimelineMarkerDirective<T = any> {
  readonly template = inject<TemplateRef<CyrTimelineContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_d: CyrTimelineMarkerDirective<T>, context: unknown): context is CyrTimelineContext<T> {
    return true;
  }
}

/** Sequence of events along a line, as an ordered list. */
@Component({
  selector: 'cyr-timeline',
  imports: [NgTemplateOutlet],
  template: `
    <ol [class]="listClasses()" [attr.aria-label]="ariaLabel()">
      @for (event of events(); track $index; let i = $index; let last = $last) {
        <li [class]="itemClasses(i, last)" [attr.aria-current]="activeIndex() === i ? 'step' : null">
          @if (showOpposite()) {
            <div [class]="oppositeClasses(i, last)">
              @if (oppositeTemplate(); as tpl) {
                <ng-container *ngTemplateOutlet="tpl.template; context: { $implicit: event, event: event, index: i }" />
              }
            </div>
          }
          <div [class]="separatorClasses()" aria-hidden="true">
            @if (markerTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl.template; context: { $implicit: event, event: event, index: i }" />
            } @else {
              <span [class]="markerClasses(i)">
                @if (stateOf(i) === 'current') {
                  <span class="size-2 rounded-full bg-primary"></span>
                }
              </span>
            }
            @if (!last) {
              <span [class]="connectorClasses(i)"></span>
            }
          </div>
          <div [class]="contentClasses(i, last)">
            @if (contentTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl.template; context: { $implicit: event, event: event, index: i }" />
            }
          </div>
        </li>
      }
    </ol>
  `,
  host: { class: 'block font-theme text-ui text-foreground' },
})
export class CyrTimelineComponent<T = unknown> {
  readonly events = input<readonly T[]>([]);
  /** Side of the content: `start`, `end` or alternating. In horizontal layout, start is above. */
  readonly align = input<CyrTimelineAlign>('end');
  readonly layout = input<CyrTimelineLayout>('vertical');
  readonly ariaLabel = input<string | undefined>(undefined);
  /**
   * Index of the current event, to show progress: earlier events and their connectors are
   * completed, later ones are pending. Without it, every event looks the same.
   */
  readonly activeIndex = input<number | undefined>(undefined);
  readonly connectorStyle = input<'solid' | 'dashed'>('solid');

  protected readonly contentTemplate = contentChild(CyrTimelineContentDirective);
  protected readonly oppositeTemplate = contentChild(CyrTimelineOppositeDirective);
  protected readonly markerTemplate = contentChild(CyrTimelineMarkerDirective);

  /** The opposite column exists with its template, or to balance the alternate layout. */
  protected readonly showOpposite = computed(() => this.oppositeTemplate() != null || this.align() === 'alternate');

  private readonly vertical = computed(() => this.layout() === 'vertical');

  protected readonly listClasses = computed(() =>
    cn('m-0 flex list-none p-0', this.vertical() ? 'flex-col' : 'flex-row overflow-x-auto'),
  );

  /** Whether the content goes before the line for this event. */
  private contentFirst(index: number): boolean {
    const align = this.align();
    return align === 'start' || (align === 'alternate' && index % 2 === 1);
  }

  /*
   * The height and the padding of an event are the room before the next one, so the last event
   * keeps neither: the timeline ends with its last line of text.
   */
  protected itemClasses(index: number, last = false): string {
    const reverse = this.contentFirst(index);
    return this.vertical()
      ? cn('flex gap-ui-3', !last && 'min-h-16', reverse && 'flex-row-reverse')
      : cn('flex min-w-36 flex-1 flex-col gap-ui-2', reverse && 'flex-col-reverse');
  }

  protected oppositeClasses(index: number, last = false): string {
    const reverse = this.contentFirst(index);
    return this.vertical()
      ? cn('min-w-0 flex-1 basis-0 text-ui-sm text-muted-foreground', !last && 'pb-ui-4', reverse ? 'text-left' : 'text-right')
      : cn('min-h-6 text-ui-sm text-muted-foreground', !last && 'pe-ui-4');
  }

  protected contentClasses(index: number, last = false): string {
    const reverse = this.contentFirst(index);
    return this.vertical() ? cn('min-w-0 flex-1 basis-0', !last && 'pb-ui-4', reverse && 'text-right') : cn('min-h-6', !last && 'pe-ui-4');
  }

  protected readonly separatorClasses = computed(() =>
    this.vertical() ? 'flex flex-col items-center pt-0.5' : 'flex items-center',
  );

  /** State of an event relative to activeIndex. */
  protected stateOf(index: number): 'done' | 'current' | 'pending' | 'none' {
    const active = this.activeIndex();
    if (active == null) {
      return 'none';
    }
    return index < active ? 'done' : index === active ? 'current' : 'pending';
  }

  protected markerClasses(index: number): string {
    const state = this.stateOf(index);
    return cn(
      'size-3.5 shrink-0 rounded-full',
      // The current event is a dot inside a soft halo, drawn within the marker's box: a ring outside
      // it would be cut off by a container that clips its content, such as an accordion's panel.
      state === 'current' ? 'grid place-items-center bg-primary/20' : 'border-2',
      state === 'pending' && 'border-muted-foreground/50 bg-background',
      state === 'done' && 'border-primary bg-primary',
      state === 'none' && 'border-primary bg-background',
    );
  }

  protected connectorClasses(index: number): string {
    const done = this.stateOf(index) === 'done';
    const dashed = this.connectorStyle() === 'dashed';
    return cn(
      this.vertical() ? 'mt-1 w-0 flex-1 border-s-2' : 'ms-1 h-0 flex-1 border-t-2',
      dashed && 'border-dashed',
      done ? 'border-primary' : 'border-muted-foreground/30',
    );
  }
}
