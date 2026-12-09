import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { cn } from '../utils/cn';
import { type DividerAlign, type DividerLayout, type DividerType } from './divider.models';

const LINE_STYLE: Record<DividerType, string> = {
  solid: 'border-solid',
  dashed: 'border-dashed',
  dotted: 'border-dotted',
};

/**
 * Visual separator, horizontal or vertical. Projected content (a text, an icon or a button)
 * is shown over the line, placed with `align`.
 */
@Component({
  selector: 'cyr-divider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClass()',
  },
  // The separator is the first line, not the host: a separator hides its children from assistive
  // technology, and the content (a text or a button) must stay readable and usable.
  template: `
    <span role="separator" [attr.aria-orientation]="layout()" [class]="beforeClass()"></span>
    <span [class]="contentClass()"><ng-content /></span>
    <span aria-hidden="true" [class]="afterClass()"></span>
  `,
})
export class CyrDividerComponent {
  readonly layout = input<DividerLayout>('horizontal');
  readonly type = input<DividerType>('solid');
  /** Position of the content: left, center or right when horizontal; top, center or bottom when vertical. */
  readonly align = input<DividerAlign | undefined>(undefined);

  private readonly vertical = computed(() => this.layout() === 'vertical');

  /** Where the content sits along the line: at the start, in the middle or at the end. */
  private readonly position = computed<'start' | 'center' | 'end'>(() => {
    const align = this.align();
    if (align === 'left' || align === 'top') {
      return 'start';
    }
    if (align === 'right' || align === 'bottom') {
      return 'end';
    }
    if (align === 'center') {
      return 'center';
    }
    return this.vertical() ? 'center' : 'start';
  });

  readonly hostClass = computed(() =>
    cn(
      'cyr-chrome flex items-center text-ui text-muted-foreground',
      this.vertical() ? 'mx-ui-4 min-h-ui-6 flex-col self-stretch' : 'my-ui-4 w-full',
    ),
  );

  private line(grow: boolean): string {
    const axis = this.vertical() ? 'border-l' : 'border-t';
    let size = this.vertical() ? 'h-ui-4' : 'w-ui-4';
    if (grow) {
      size = 'flex-1';
    }
    return cn('block shrink-0 border-border', axis, LINE_STYLE[this.type()], size);
  }

  readonly beforeClass = computed(() => this.line(this.position() !== 'start'));
  readonly afterClass = computed(() => this.line(this.position() !== 'end'));

  readonly contentClass = computed(() =>
    cn('empty:hidden', this.vertical() ? 'py-ui-2' : 'px-ui-2'),
  );
}
