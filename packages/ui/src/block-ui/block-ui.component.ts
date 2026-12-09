import { Component, Directive, TemplateRef, booleanAttribute, computed, contentChild, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

/** Content of the mask: `<ng-template cyrBlockUiMask>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrBlockUiMask]' })
export class CyrBlockUiMaskDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/**
 * Blocks a region while a task runs: the content becomes inert (no pointer, focus or
 * screen reader access) and a mask covers it.
 */
@Component({
  selector: 'cyr-block-ui',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div [attr.inert]="blocked() ? '' : null" [attr.aria-busy]="blocked()">
      <ng-content />
    </div>
    @if (blocked()) {
      <div [class]="maskClasses()" animate.enter="cyr-block-ui-enter">
        @if (maskTemplate(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl.template" />
        } @else if (icon(); as name) {
          <span class="flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm">
            <cyr-builtin-icon [icon]="name" sizeClass="size-5" aria-hidden="true" />
          </span>
        }
      </div>
    }
  `,
  host: { class: 'relative block', '[class.overflow-hidden]': 'blocked()' },
})
export class CyrBlockUiComponent {
  readonly blocked = input(false, { transform: booleanAttribute });
  readonly maskClass = input<string | undefined>(undefined);
  /** Icon in the middle of the mask when there is no cyrBlockUiMask template; null hides it. */
  readonly icon = input<string | null>('lock');

  protected readonly maskTemplate = contentChild(CyrBlockUiMaskDirective);

  protected readonly maskClasses = computed(() =>
    cn('absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-background/70 backdrop-blur-[1px]', this.maskClass()),
  );
}
