import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  TemplateRef,
  booleanAttribute,
  contentChild,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrMenuComponent, type CyrMenuItemClickEvent, type CyrMenuItemContext } from '../menu/menu.component';
import { type CyrMenuItem } from '../utils/models';

/**
 * Menu that opens with a right click, the context menu key or Shift + F10 on the wrapped content,
 * or anywhere in the page when global is true.
 */
@Component({
  selector: 'cyr-context-menu',
  exportAs: 'cyrContextMenu',
  imports: [CyrMenuComponent, NgTemplateOutlet],
  host: { class: 'cyr-chrome block' },
  template: `
    <div (contextmenu)="onContextMenu($event)" (keydown)="onKeydown($event)">
      <ng-content />
    </div>
    <cyr-menu
      popup
      [items]="items()"
      [ariaLabel]="ariaLabel()"
      [menuClass]="menuClass()"
      (itemClick)="itemClick.emit($event)"
      (shown)="shown.emit()"
      (hidden)="hidden.emit()"
    >
      @if (itemTemplate(); as tpl) {
        <ng-template #item let-item>
          <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item }" />
        </ng-template>
      }
    </cyr-menu>
  `,
})
export class CyrContextMenuComponent {
  readonly items = input.required<readonly CyrMenuItem[]>();
  /** Opens on a right click anywhere in the page, not only on the wrapped content. */
  readonly global = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly menuClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrMenuItemClickEvent>();
  readonly shown = output<void>();
  readonly hidden = output<void>();

  protected readonly itemTemplate = contentChild<TemplateRef<CyrMenuItemContext>>('item');
  private readonly menu = viewChild.required(CyrMenuComponent);
  private readonly document = inject(DOCUMENT);

  constructor() {
    const listener = (event: MouseEvent) => this.onContextMenu(event);
    effect((onCleanup) => {
      if (!this.global()) {
        return;
      }
      this.document.addEventListener('contextmenu', listener);
      onCleanup(() => this.document.removeEventListener('contextmenu', listener));
    });
    inject(DestroyRef).onDestroy(() => this.document.removeEventListener('contextmenu', listener));
  }

  /** Opens the menu where the pointer of the event is. */
  show(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.menu().showAt(event.clientX, event.clientY);
  }

  hide(): void {
    this.menu().hide();
  }

  protected onContextMenu(event: MouseEvent): void {
    if (event.defaultPrevented && this.global()) {
      return;
    }
    this.show(event);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      event.preventDefault();
      const target = event.target instanceof HTMLElement ? event.target : null;
      const rect = target?.getBoundingClientRect();
      this.menu().showAt(rect ? rect.left + 8 : 0, rect ? rect.bottom : 0);
    }
  }
}
