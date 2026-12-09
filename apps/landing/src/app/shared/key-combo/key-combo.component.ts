import { Component, computed, input } from '@angular/core';
import { CyrKbdComponent } from '@cyrvane/ui';

/**
 * Shows a key description from the docs, such as "Shift + ArrowDown / ArrowUp", as keyboard keys:
 * " / " separates alternatives and " + " joins the keys of a combination.
 */
@Component({
  selector: 'app-key-combo',
  imports: [CyrKbdComponent],
  template: `
    @for (keys of alternatives(); track $index; let last = $last) {
      <cyr-kbd [keys]="keys" size="sm" />
      @if (!last) {
        <span class="key-combo__or">/</span>
      }
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.3rem;
    }

    .key-combo__or {
      color: var(--site-muted);
      font-size: 0.8rem;
    }
  `,
})
export class KeyComboComponent {
  readonly value = input.required<string>();

  protected readonly alternatives = computed(() =>
    this.value()
      .split(' / ')
      .map((alternative) => alternative.split(' + ').map((key) => key.trim())),
  );
}
