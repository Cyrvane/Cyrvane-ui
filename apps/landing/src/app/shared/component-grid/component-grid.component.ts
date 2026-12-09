import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import type { ComponentSummary } from '../../docs/catalog/types';
import { ComponentThumbComponent } from '../component-thumb/component-thumb.component';

/** Grid of component cards, each with a schematic drawing; a frame glides after the pointer or focus. */
@Component({
  selector: 'app-component-grid',
  imports: [RouterLink, TranslocoPipe, ComponentThumbComponent],
  template: `
    <ul class="grid" (pointerleave)="hover.set(null)" (focusout)="hover.set(null)">
      @if (hover(); as box) {
        <li
          class="glide"
          aria-hidden="true"
          [style.transform]="'translate(' + box.x + 'px, ' + box.y + 'px)'"
          [style.width.px]="box.w"
          [style.height.px]="box.h"
        ></li>
      }
      @for (item of items(); track item.slug) {
        <li (pointerenter)="track($event)" (focusin)="track($event)">
          <a class="card" [routerLink]="['/components', item.slug]">
            <app-component-thumb [slug]="item.slug" />
            <span class="card__body">
              <span class="card__name">{{ item.name }}</span>
              <span class="card__text">{{ item.descriptionKey | transloco }}</span>
            </span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
      margin: 0;
      padding: 0 1px 1px 0;
      list-style: none;
    }

    /* Each cell draws its own border and overlaps its neighbours, so an incomplete last row leaves page background. */
    .grid > li {
      margin: 0 -1px -1px 0;
      border: 1px solid var(--site-line);
    }

    .card {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      height: 100%;
      padding: 0.75rem 0.75rem 1.1rem;
      text-decoration: none;
      background: var(--site-card);
      transition: background-color 0.2s;
    }

    .grid > li {
      position: relative;
      transition: border-color 0.2s;
    }

    .grid {
      position: relative;
    }

    /* Frame that glides from card to card after the pointer or focus. */
    .grid > .glide {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 2;
      margin: 0;
      border: 1px solid color-mix(in oklab, var(--site-ink) 55%, transparent);
      pointer-events: none;
      animation: glide-in 0.2s ease-out;
      transition:
        transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
        width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
        height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    @keyframes glide-in {
      from {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .grid > .glide {
        transition: none;
      }
    }

    .card:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }

    .card__body {
      display: grid;
      gap: 0.3rem;
      padding: 0 0.25rem;
    }

    .card__name {
      font-family: var(--font-title);
      font-size: 1.02rem;
      font-weight: 500;
      letter-spacing: -0.02em;
      color: var(--site-ink);
    }

    .card__text {
      display: -webkit-box;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      font-size: 0.86rem;
      line-height: 1.5;
      color: var(--site-muted);
    }
  `,
})
export class ComponentGridComponent {
  readonly items = input.required<readonly ComponentSummary[]>();

  /** Box of the card under the pointer or focus, relative to the grid; null hides the frame. */
  protected readonly hover = signal<{ x: number; y: number; w: number; h: number } | null>(null);

  protected track(event: Event): void {
    const cell = event.currentTarget as HTMLElement;
    this.hover.set({ x: cell.offsetLeft, y: cell.offsetTop, w: cell.offsetWidth, h: cell.offsetHeight });
  }
}
