import { NgTemplateOutlet } from '@angular/common';
import { Component, booleanAttribute, TemplateRef, computed, contentChild, input, numberAttribute } from '@angular/core';
import { cn } from '../utils/cn';

export interface CyrDescriptionItem {
  term: string;
  description: string;
  /** Columns the item takes in the grid layout. */
  span?: number;
}

export interface CyrDescriptionItemContext {
  $implicit: CyrDescriptionItem;
  index: number;
}

export type CyrDescriptionListLayout = 'stacked' | 'horizontal' | 'grid';

/**
 * Pairs of terms and values, such as the details of an order, in a native `dl`. A
 * `#description` template renders the value of each item.
 */
@Component({
  selector: 'cyr-description-list',
  imports: [NgTemplateOutlet],
  template: `
    <dl [class]="listClasses()" [style.grid-template-columns]="columnsStyle()">
      @for (item of items(); track item.term; let index = $index) {
        <div [class]="itemClasses()" [style.grid-column]="layout() === 'grid' && item.span ? 'span ' + item.span : null">
          <dt class="text-ui-sm font-medium text-muted-foreground">{{ item.term }}</dt>
          <dd class="m-0 min-w-0 break-words text-ui text-foreground">
            @if (descriptionTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item, index }" />
            } @else {
              {{ item.description }}
            }
          </dd>
        </div>
      }
    </dl>
  `,
  host: { class: 'block font-theme cyr-chrome' },
})
export class CyrDescriptionListComponent {
  readonly items = input.required<readonly CyrDescriptionItem[]>();
  readonly layout = input<CyrDescriptionListLayout>('stacked');
  /** Columns of the grid layout. */
  readonly columns = input(2, { transform: numberAttribute });
  /** Lines between the items. */
  readonly divided = input(true, { transform: booleanAttribute });
  readonly class = input('');

  protected readonly descriptionTemplate = contentChild<TemplateRef<CyrDescriptionItemContext>>('description');

  protected readonly columnsStyle = computed(() =>
    this.layout() === 'grid' ? `repeat(${Math.max(1, this.columns())}, minmax(0, 1fr))` : null,
  );
  protected readonly listClasses = computed(() =>
    cn(
      'm-0',
      this.layout() === 'grid' ? 'grid gap-x-ui-6 gap-y-ui-4' : 'flex flex-col',
      this.divided() && this.layout() !== 'grid' && 'divide-y divide-border',
      this.class(),
    ),
  );
  protected readonly itemClasses = computed(() =>
    cn(
      this.layout() === 'horizontal' ? 'grid gap-ui-1 py-ui-3 sm:grid-cols-3 sm:gap-ui-4 [&>dd]:sm:col-span-2' : 'flex flex-col gap-ui-1',
      this.layout() === 'stacked' && 'py-ui-3',
    ),
  );
}
