import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, type TemplateRef, input } from '@angular/core';
import { CyrBuiltinIconComponent } from './builtin-icon.component';

/**
 * Decorative icon inside a field (`icon` and `iconPos` properties and `#icon` template).
 * It is internal: each field positions it and reserves space for the text.
 */
@Component({
  selector: 'cyr-field-icon',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'pointer-events-none inline-flex shrink-0 items-center justify-center text-muted-foreground',
    'aria-hidden': 'true',
  },
  template: `
    @if (template(); as tpl) {
      <ng-container *ngTemplateOutlet="tpl" />
    } @else {
      <cyr-builtin-icon [icon]="icon()" />
    }
  `,
})
export class CyrFieldIconComponent {
  readonly icon = input<string | undefined>(undefined);
  readonly template = input<TemplateRef<void> | undefined>(undefined);
}
