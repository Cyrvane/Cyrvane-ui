import { NgOptimizedImage } from '@angular/common';
import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import type { ComponentSummary } from '../../docs/catalog/types';

/**
 * Grid of component cards, each with a picture of the component's preview; a frame glides after the
 * pointer or focus. The pictures come from scripts/component-previews.mjs, one per color scheme.
 */
@Component({
  selector: 'app-component-grid',
  imports: [NgOptimizedImage, RouterLink, TranslocoPipe],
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
      @for (item of items(); track item.slug; let index = $index) {
        @let priority = index < priorityCount();
        <li (pointerenter)="track($event)" (focusin)="track($event)">
          <a class="card" [routerLink]="['/components', item.slug]">
            <!-- The name says what it is, so the picture is decorative. -->
            <span class="card__thumb">
              <img class="card__image card__image--light" [ngSrc]="preview(item.slug, 'light')" width="960" height="600" [priority]="priority" alt="" />
              <img class="card__image card__image--dark" [ngSrc]="preview(item.slug, 'dark')" width="960" height="600" [priority]="priority" alt="" />
            </span>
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
      /* As many columns as fit, five at most. */
      grid-template-columns: repeat(auto-fill, minmax(max(15rem, 20%), 1fr));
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

    /* As the areas of the home: the card under the pointer darkens a little. */
    .card:hover {
      background: color-mix(in oklab, var(--site-card) 70%, var(--site-paper));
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

    /* The picture fills the frame: it is the preview alone, taken at 16:10. */
    .card__thumb {
      display: block;
      overflow: hidden;
      aspect-ratio: 16 / 10;
      border: 1px solid var(--site-line);
      border-radius: 3px;
      background: var(--site-card);
    }

    .card__image {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* The picture of the scheme in use. */
    .card__image--dark,
    :host-context(.dark) .card__image--light {
      display: none;
    }

    :host-context(.dark) .card__image--dark {
      display: block;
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
  /** How many of the first pictures load first, for the cards in view when the page opens. */
  readonly priorityCount = input(0);

  protected preview(slug: string, scheme: 'light' | 'dark'): string {
    return `/images/components/${slug}-${scheme}.jpg`;
  }

  /** Box of the card under the pointer or focus, relative to the grid; null hides the frame. */
  protected readonly hover = signal<{ x: number; y: number; w: number; h: number } | null>(null);

  protected track(event: Event): void {
    const cell = event.currentTarget as HTMLElement;
    this.hover.set({ x: cell.offsetLeft, y: cell.offsetTop, w: cell.offsetWidth, h: cell.offsetHeight });
  }
}
