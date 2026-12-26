import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideRotateCcw } from '@lucide/angular';
import { CyrButtonComponent } from '@cyrvane/ui';
import type { ThemeNumber } from './theme-model';
import { ThemeEditorStore } from './theme-store';

/** Brings back everything a tab of the panel sets. Disabled while nothing in it has changed. */
@Component({
  selector: 'app-theme-section-reset',
  imports: [TranslocoPipe, LucideRotateCcw, CyrButtonComponent],
  template: `
    <cyr-button
      size="sm"
      variant="outline"
      [disabled]="!modified()"
      (pressed)="store.resetPart(numbers(), parts())"
    >
      <svg lucideRotateCcw size="13" aria-hidden="true"></svg>
      {{ 'theme.resetSection' | transloco }}
    </cyr-button>
  `,
})
export class ThemeSectionResetComponent {
  readonly numbers = input.required<readonly ThemeNumber[]>();
  readonly parts = input<readonly ('font' | 'mono' | 'style' | 'shadowColor')[]>([]);

  protected readonly store = inject(ThemeEditorStore);
  protected readonly modified = computed(() => {
    const theme = this.store.theme();
    const base = this.store.base();
    return (
      this.numbers().some((id) => theme.numbers[id] !== base.numbers[id]) ||
      this.parts().some((part) => theme[part] !== base[part])
    );
  });
}
