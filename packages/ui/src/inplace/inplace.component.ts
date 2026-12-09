import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  contentChild,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrTabbableElements } from '../focus-trap/focus-trap.directive';
import { CyrI18n } from '../utils/i18n';

/** What shows while inactive: `<ng-template cyrInplaceDisplay>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrInplaceDisplay]' })
export class CyrInplaceDisplayDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

export interface CyrInplaceContentContext {
  /** Closes the editor and returns the focus to the display. */
  $implicit: () => void;
  close: () => void;
}

/** What shows while active: `<ng-template cyrInplaceContent let-close>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrInplaceContent]' })
export class CyrInplaceContentDirective {
  readonly template = inject<TemplateRef<CyrInplaceContentContext>>(TemplateRef);

  static ngTemplateContextGuard(_directive: CyrInplaceContentDirective, context: unknown): context is CyrInplaceContentContext {
    return true;
  }
}

/** Shows a value that turns into an editor or richer content when clicked. */
@Component({
  selector: 'cyr-inplace',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    @if (active()) {
      <div #content tabindex="-1" class="inline-flex items-center gap-ui-2 rounded-md focus-visible:outline-none" (keydown.escape)="onEscape($event)">
        @if (contentTemplate(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl.template; context: { $implicit: closeFn, close: closeFn }" />
        }
        @if (closable()) {
          <button
            type="button"
            class="inline-flex size-8 shrink-0 cursor-pointer select-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            [attr.aria-label]="texts().common.close"
            (click)="close()"
          >
            <cyr-builtin-icon icon="times" sizeClass="size-4" aria-hidden="true" />
          </button>
        }
      </div>
    } @else {
      <button
        #display
        type="button"
        class="inline-flex cursor-pointer items-center gap-ui-2 rounded-md px-ui-2 py-ui-1 text-left text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        [disabled]="disabled()"
        (click)="open()"
      >
        @if (displayTemplate(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl.template" />
        }
        <!-- Read after the visible content, so the name still starts with what is on screen. -->
        @if (ariaLabel(); as label) {
          <span class="sr-only">{{ label }}</span>
        }
      </button>
    }
  `,
  host: { class: 'inline-block font-theme text-ui' },
})
export class CyrInplaceComponent {
  /** Whether the content is shown. */
  readonly active = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Adds a close button next to the content. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Hidden text read after the display content, to say what the button does ("Edit project name"). */
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly displayTemplate = contentChild(CyrInplaceDisplayDirective);
  protected readonly contentTemplate = contentChild(CyrInplaceContentDirective);
  private readonly content = viewChild<ElementRef<HTMLElement>>('content');
  private readonly display = viewChild<ElementRef<HTMLButtonElement>>('display');
  private readonly injector = inject(Injector);

  protected readonly closeFn = (): void => this.close();

  /** Shows the content and focuses its first tabbable element. */
  open(): void {
    if (this.disabled() || this.active()) {
      return;
    }
    this.active.set(true);
    afterNextRender(
      () => {
        const host = this.content()?.nativeElement;
        if (host != null) {
          // Without a tabbable element the container gets the focus, so it does not fall to the page.
          (cyrTabbableElements(host)[0] ?? host).focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** Shows the display again and returns the focus to it. */
  close(): void {
    if (!this.active()) {
      return;
    }
    this.active.set(false);
    afterNextRender(() => this.display()?.nativeElement.focus(), { injector: this.injector });
  }

  protected onEscape(event: Event): void {
    event.stopPropagation();
    this.close();
  }
}
