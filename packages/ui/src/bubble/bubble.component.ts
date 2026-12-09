import { Component, computed, contentChild, inject, input } from '@angular/core';
import { cn } from '../utils/cn';

export type CyrBubbleVariant = 'default' | 'secondary' | 'muted' | 'tinted' | 'outline' | 'ghost' | 'destructive';
export type CyrBubbleAlign = 'start' | 'end';

const VARIANT: Record<CyrBubbleVariant, string> = {
  default: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  muted: 'bg-muted text-foreground',
  tinted: 'bg-primary/12 text-foreground',
  outline: 'border border-border bg-background text-foreground',
  ghost: 'w-full max-w-none bg-transparent px-0 text-foreground',
  destructive: 'bg-destructive/10 text-red-800 dark:text-red-300 border border-destructive/30',
};

/** Stacks consecutive bubbles of the same author, joining their corners. */
@Component({
  selector: 'cyr-bubble-group',
  template: `<ng-content />`,
  host: { class: 'flex flex-col gap-0.5', '[class.items-end]': "align() === 'end'", '[class.items-start]': "align() === 'start'" },
})
export class CyrBubbleGroupComponent {
  readonly align = input<CyrBubbleAlign>('start');
}

/** Reactions on the edge of a bubble, such as emoji counters. */
@Component({
  selector: 'cyr-bubble-reactions',
  template: `<ng-content />`,
  host: {
    class: 'absolute z-10 flex items-center gap-0.5 rounded-full border border-border bg-background px-1 py-0.5 text-ui-xs text-foreground shadow-sm',
    '[class.-bottom-3]': "side() === 'bottom'",
    '[class.-top-3]': "side() === 'top'",
    '[class.end-2]': "align() === 'end'",
    '[class.start-2]': "align() === 'start'",
    '[attr.role]': "ariaLabel() ? 'group' : null",
    '[attr.aria-label]': 'ariaLabel() ?? null',
  },
})
export class CyrBubbleReactionsComponent {
  /** Summary for screen readers, such as "2 reactions: party". */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly side = input<'top' | 'bottom'>('bottom');
  readonly align = input<CyrBubbleAlign>('end');
}

/** Framed content of a conversation: a message, a quoted reply or a suggestion. */
@Component({
  selector: 'cyr-bubble',
  template: `
    <div [class]="classes()">
      <ng-content />
    </div>
    <ng-content select="cyr-bubble-reactions" />
  `,
  host: {
    class: 'relative flex max-w-[80%] font-theme text-ui',
    '[class.self-end]': "resolvedAlign() === 'end'",
    '[class.self-start]': "resolvedAlign() === 'start'",
    '[class.max-w-none]': "variant() === 'ghost'",
    '[class.w-full]': "variant() === 'ghost'",
    '[class.mb-3]': "reactions()?.side() === 'bottom'",
    '[class.mt-3]': "reactions()?.side() === 'top'",
  },
})
export class CyrBubbleComponent {
  readonly variant = input<CyrBubbleVariant>('default');
  /** Side of the conversation; inside a group it follows the group. */
  readonly align = input<CyrBubbleAlign | undefined>(undefined);
  protected readonly reactions = contentChild(CyrBubbleReactionsComponent);

  private readonly group = inject(CyrBubbleGroupComponent, { optional: true });
  protected readonly resolvedAlign = computed(() => this.align() ?? this.group?.align() ?? 'start');

  protected readonly classes = computed(() =>
    cn(
      'min-w-0 break-words rounded-2xl px-ui-3 py-ui-2 leading-relaxed',
      this.resolvedAlign() === 'end' ? 'rounded-ee-md' : 'rounded-es-md',
      VARIANT[this.variant()],
    ),
  );
}
