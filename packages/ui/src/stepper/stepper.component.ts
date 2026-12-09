import { NgTemplateOutlet } from '@angular/common';
import { Component, TemplateRef, booleanAttribute, computed, contentChild, inject, input, model } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export interface CyrStep {
  label: string;
  description?: string;
  /** Built-in icon shown in the marker instead of the number. */
  icon?: string;
  disabled?: boolean;
}

export type CyrStepperOrientation = 'horizontal' | 'vertical';

export interface CyrStepPanelContext {
  /** Index of the active step. */
  $implicit: number;
  step: CyrStep;
  first: boolean;
  last: boolean;
  next: () => void;
  prev: () => void;
}

let stepperSequence = 0;

/** Shows the progress through a sequence of steps and the content of the active one. */
@Component({
  selector: 'cyr-stepper',
  exportAs: 'cyrStepper',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: { class: 'block cyr-chrome' },
  template: `
    <nav [attr.aria-label]="ariaLabel() ?? texts().common.steps">
      <ol [class]="listClass()">
        @for (step of steps(); track $index; let index = $index; let last = $last) {
          <li [class]="itemClass(last)">
              <button
                type="button"
                [id]="stepId(index)"
                [attr.aria-current]="index === activeIndex() ? 'step' : null"
                [disabled]="!reachable(index)"
                [class]="buttonClass()"
                (click)="go(index)"
              >
                <span [class]="markerClass(index)" aria-hidden="true">
                  @if (index < activeIndex()) {
                    <cyr-builtin-icon icon="check" sizeClass="size-3.5" />
                  } @else if (step.icon) {
                    <cyr-builtin-icon [icon]="step.icon" sizeClass="size-3.5" />
                  } @else {
                    {{ index + 1 }}
                  }
                </span>
                <span class="flex min-w-0 flex-col text-start">
                  <span [class]="labelClass(index)">{{ step.label }}</span>
                  @if (step.description) {
                    <span class="text-xs leading-tight text-muted-foreground">{{ step.description }}</span>
                  }
                </span>
                @if (index < activeIndex()) {
                  <span class="sr-only">({{ texts().common.completed }})</span>
                }
              </button>
            @if (!last) {
              <span aria-hidden="true" [class]="connectorClass(index)"></span>
            }
            @if (vertical() && index === activeIndex() && panelTemplate()) {
              <div class="min-w-0 ps-9 pt-ui-2" role="region" [attr.aria-labelledby]="stepId(index)">
                <ng-container *ngTemplateOutlet="panelTemplate()!; context: panelContext()" />
              </div>
            }
          </li>
        }
      </ol>
    </nav>
    @if (!vertical() && panelTemplate(); as tpl) {
      <div class="pt-ui-4" role="region" [attr.aria-labelledby]="stepId(activeIndex())">
        <ng-container *ngTemplateOutlet="tpl; context: panelContext()" />
      </div>
    }
  `,
})
export class CyrStepperComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly steps = input.required<readonly CyrStep[]>();
  /** Index of the active step. Supports two-way binding. */
  readonly activeIndex = model(0);
  readonly orientation = input<CyrStepperOrientation>('horizontal');
  /** Allows going only to the completed steps and the next one. */
  readonly linear = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly panelTemplate = contentChild<TemplateRef<CyrStepPanelContext>>('panel');
  private readonly id = `cyr-stepper-${++stepperSequence}`;

  protected readonly vertical = computed(() => this.orientation() === 'vertical');

  protected readonly panelContext = computed<CyrStepPanelContext>(() => {
    const index = this.activeIndex();
    const steps = this.steps();
    return {
      $implicit: index,
      step: steps[index],
      first: index === 0,
      last: index === steps.length - 1,
      next: () => this.next(),
      prev: () => this.prev(),
    };
  });

  protected readonly listClass = computed(() =>
    this.vertical() ? 'flex flex-col' : 'flex items-start gap-ui-2 overflow-x-auto pb-1',
  );

  protected stepId(index: number): string {
    return `${this.id}-step-${index}`;
  }

  protected itemClass(last: boolean): string {
    return this.vertical() ? cn('relative flex flex-col', !last && 'pb-ui-4') : cn('flex min-w-0 items-center gap-ui-2', !last && 'flex-1');
  }

  protected buttonClass(): string {
    return cn(
      'group inline-flex shrink-0 cursor-pointer select-none items-center gap-ui-2 rounded-md p-0.5 font-theme text-ui tracking-ui outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed',
      this.vertical() && 'self-start',
    );
  }

  protected markerClass(index: number): string {
    const active = this.activeIndex();
    return cn(
      'inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
      index === active && 'border-primary bg-primary text-primary-foreground',
      index < active && 'border-primary bg-primary/15 text-primary',
      index > active && 'border-border bg-background text-muted-foreground group-enabled:group-hover:border-foreground/40',
      this.steps()[index]?.disabled && 'opacity-50',
    );
  }

  protected labelClass(index: number): string {
    return cn('whitespace-nowrap text-sm font-medium leading-tight', index > this.activeIndex() && 'text-muted-foreground', this.steps()[index]?.disabled && 'opacity-50');
  }

  protected connectorClass(index: number): string {
    const done = index < this.activeIndex();
    return cn(
      'rounded-full transition-colors',
      this.vertical() ? 'absolute start-4 top-9 bottom-1 w-0.5 -translate-x-1/2 rtl:translate-x-1/2' : 'h-px min-w-6 flex-1',
      done ? 'bg-primary' : 'bg-muted-foreground/30',
    );
  }

  protected reachable(index: number): boolean {
    if (this.steps()[index]?.disabled) {
      return false;
    }
    return !this.linear() || index <= this.activeIndex() + 1;
  }

  protected go(index: number): void {
    if (this.reachable(index)) {
      this.activeIndex.set(index);
    }
  }

  /** Goes to the next step that is not disabled. */
  next(): void {
    const steps = this.steps();
    for (let index = this.activeIndex() + 1; index < steps.length; index++) {
      if (!steps[index].disabled) {
        this.activeIndex.set(index);
        return;
      }
    }
  }

  /** Goes to the previous step that is not disabled. */
  prev(): void {
    const steps = this.steps();
    for (let index = this.activeIndex() - 1; index >= 0; index--) {
      if (!steps[index].disabled) {
        this.activeIndex.set(index);
        return;
      }
    }
  }
}
