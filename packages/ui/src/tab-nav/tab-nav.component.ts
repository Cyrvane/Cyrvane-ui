import { Component, Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import { cn } from '../utils/cn';

export type CyrTabNavVariant = 'underline' | 'pills';

/**
 * Bar of links that looks like tabs, for pages with their own address. Each link is an
 * `<a cyrTabNavLink>`; it works with any router, for example with `routerLinkActive`:
 * `<a cyrTabNavLink routerLink="/a" routerLinkActive #a="routerLinkActive" [active]="a.isActive">`.
 */
@Component({
  selector: 'cyr-tab-nav',
  template: `
    <nav [attr.aria-label]="ariaLabel()">
      <div [class]="listClasses()"><ng-content /></div>
    </nav>
  `,
  host: { class: 'block font-theme cyr-chrome' },
})
export class CyrTabNavComponent {
  /** Name of the navigation, such as "Project sections". */
  readonly ariaLabel = input.required<string>();
  readonly variant = input<CyrTabNavVariant>('underline');
  /** Stretches the links to fill the bar. */
  readonly fluid = input(false, { transform: booleanAttribute });

  protected readonly listClasses = computed(() =>
    cn(
      'flex overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      this.variant() === 'underline' ? 'gap-ui-1 border-b border-border' : 'gap-ui-1 rounded-lg bg-muted p-1',
      this.fluid() && '[&>*]:flex-1',
    ),
  );
}

/** Link of a `cyr-tab-nav`. `active` marks the current page with `aria-current="page"`. */
@Directive({
  selector: 'a[cyrTabNavLink]',
  host: {
    '[class]': 'classes()',
    '[attr.aria-current]': "active() ? 'page' : null",
    '[attr.aria-disabled]': 'disabled() || null',
    '[attr.tabindex]': 'disabled() ? -1 : null',
    '(click)': 'onClick($event)',
  },
})
export class CyrTabNavLinkDirective {
  private readonly nav = inject(CyrTabNavComponent);
  readonly active = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() => {
    const active = this.active();
    const underline = this.nav.variant() === 'underline';
    return cn(
      'inline-flex shrink-0 items-center justify-center gap-ui-2 whitespace-nowrap text-ui font-medium no-underline outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
      underline ? '-mb-px border-b-2 px-ui-3 py-ui-2' : 'rounded-md px-ui-3 py-1.5',
      underline && (active ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'),
      !underline && (active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'),
      this.disabled() && 'pointer-events-none opacity-50',
    );
  });

  protected onClick(event: MouseEvent): void {
    if (this.disabled()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
}
