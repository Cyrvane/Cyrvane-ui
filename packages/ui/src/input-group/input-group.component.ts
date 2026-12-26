import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

/** Addon of a cyr-input-group: text, icon, checkbox, radio or button next to the field. */
@Component({
  selector: '[cyrInputGroupAddon]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'cyr-input-group-addon inline-flex shrink-0 items-center justify-center gap-ui-2 rounded-md border border-input bg-muted shadow-field px-ui-3 text-ui text-muted-foreground',
  },
  template: `<ng-content />`,
})
export class CyrInputGroupAddonComponent {}

/**
 * Groups a field with addons, buttons or other fields in a single row.
 * The corners and borders of touching elements are joined, so each
 * control keeps its own focus and invalid state.
 */
@Component({
  selector: 'cyr-input-group',
  exportAs: 'cyrInputGroup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'cyr-input-group cyr-chrome flex w-full items-stretch',
    '[attr.role]': 'role()',
    '[attr.aria-label]': 'ariaLabel() ?? null',
    '[attr.aria-labelledby]': 'ariaLabelledBy() ?? null',
  },
  template: `<ng-content />`,
  styles: `
    .cyr-input-group > * {
      min-width: 0;
    }

    .cyr-input-group > :not(.cyr-input-group-addon, cyr-button, cyr-split-button, button) {
      flex: 1 1 0%;
    }

    /* Neighboring borders overlap so the line between elements is 1px. */
    .cyr-input-group > * + * {
      margin-inline-start: -1px;
    }

    .cyr-input-group > :has([aria-invalid='true']) {
      position: relative;
      z-index: 1;
    }

    .cyr-input-group > :focus-within {
      position: relative;
      z-index: 2;
    }

    .cyr-input-group > cyr-button > button,
    .cyr-input-group > cyr-split-button button {
      height: 100%;
    }

    /*
     * Corners: only the first element keeps the left ones and only the last one the right ones.
     * Inside each field the bordered surfaces are adjusted, without touching floating panels
     * (bg-popover) or the addons' content (checkbox, radio).
     */
    .cyr-input-group > :not(:first-child),
    .cyr-input-group > :not(:first-child) > button,
    .cyr-input-group
      > :not(:first-child, .cyr-input-group-addon)
      :is([class~='border'], [class*='rounded-l-'], cyr-button button):not(.bg-popover, .bg-popover *) {
      border-start-start-radius: 0;
      border-end-start-radius: 0;
    }

    .cyr-input-group > :not(:last-child),
    .cyr-input-group > :not(:last-child) > button,
    .cyr-input-group
      > :not(:last-child, .cyr-input-group-addon)
      :is([class~='border'], [class*='rounded-r-'], cyr-button button):not(.bg-popover, .bg-popover *) {
      border-start-end-radius: 0;
      border-end-end-radius: 0;
    }
  `,
})
export class CyrInputGroupComponent {
  /** Name of the group; when set, the group is exposed with role="group". */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);

  readonly role = computed<'group' | null>(() => {
    if (this.ariaLabel() !== undefined || this.ariaLabelledBy() !== undefined) {
      return 'group';
    }
    return null;
  });
}
