import { NgTemplateOutlet } from '@angular/common';
import { Component, TemplateRef, computed, contentChild, inject, input, output } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrI18n } from '../utils/i18n';

export interface CyrBreadcrumbItem {
  label?: string;
  /** Link of the item. The last item is the current page and is not a link. */
  href?: string;
  icon?: string;
  target?: string;
  /** Accessible name, needed when the item only has an icon. */
  ariaLabel?: string;
  disabled?: boolean;
}

export interface CyrBreadcrumbItemContext {
  $implicit: CyrBreadcrumbItem;
  current: boolean;
}

export interface CyrBreadcrumbClickEvent {
  event: MouseEvent;
  item: CyrBreadcrumbItem;
}

/** Shows where the current page sits in the hierarchy of the site. */
@Component({
  selector: 'cyr-breadcrumb',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <nav [attr.aria-label]="ariaLabel() ?? texts().common.breadcrumb">
      <ol class="flex flex-wrap items-center gap-ui-2 font-theme text-ui tracking-ui">
        @for (item of allItems(); track $index; let last = $last) {
          <li class="flex items-center gap-ui-2">
            @if (itemTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item, current: last }" />
            } @else if (last || !item.href || item.disabled) {
              <span
                [class]="last ? 'inline-flex items-center gap-ui-1.5 font-medium text-foreground' : 'inline-flex items-center gap-ui-1.5 text-muted-foreground'"
                [attr.aria-current]="last ? 'page' : null"
                [attr.aria-label]="item.ariaLabel ?? null"
              >
                <ng-container *ngTemplateOutlet="content; context: { $implicit: item }" />
              </span>
            } @else {
              <a
                class="inline-flex items-center gap-ui-1.5 rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                [href]="item.href"
                [attr.target]="item.target ?? null"
                [attr.aria-label]="item.ariaLabel ?? null"
                (click)="itemClick.emit({ event: $event, item })"
              >
                <ng-container *ngTemplateOutlet="content; context: { $implicit: item }" />
              </a>
            }
            @if (!last) {
              <span class="inline-flex text-muted-foreground" aria-hidden="true">
                @if (separatorTemplate(); as sep) {
                  <ng-container *ngTemplateOutlet="sep" />
                } @else {
                  <cyr-builtin-icon icon="chevron-right" sizeClass="size-3.5" />
                }
              </span>
            }
          </li>
        }
      </ol>
    </nav>

    <ng-template #content let-item>
      @if (item.icon) {
        <cyr-builtin-icon [icon]="item.icon" sizeClass="size-4" aria-hidden="true" />
      }
      @if (item.label) {
        <span>{{ item.label }}</span>
      }
    </ng-template>
  `,
  host: { class: 'block cyr-chrome' },
})
export class CyrBreadcrumbComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly items = input<readonly CyrBreadcrumbItem[]>([]);
  /** First item, usually the home page. */
  readonly home = input<CyrBreadcrumbItem | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly itemClick = output<CyrBreadcrumbClickEvent>();

  protected readonly itemTemplate = contentChild<TemplateRef<CyrBreadcrumbItemContext>>('item');
  protected readonly separatorTemplate = contentChild<TemplateRef<void>>('separator');
  protected readonly allItems = computed(() => {
    const home = this.home();
    return home ? [home, ...this.items()] : this.items();
  });
}
