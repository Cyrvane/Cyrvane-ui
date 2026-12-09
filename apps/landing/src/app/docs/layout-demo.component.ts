// Live examples of the layout pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrButtonComponent,
  CyrCardComponent,
  CyrClickOutsideDirective,
  CyrCollapsibleComponent,
  CyrCollapsibleContentComponent,
  CyrCollapsibleTriggerDirective,
  CyrFieldsetComponent,
  CyrPanelComponent,
} from '@cyrvane/ui';

@Component({
  selector: 'app-card-basic-demo',
  imports: [CyrCardComponent],
  template: `
    <cyr-card class="max-w-sm" header="Weekly report" subheader="Updated today">
      Sales grew in every region, led by the north with a 12% rise.
    </cyr-card>
  `,
})
export class CardBasicDemo {}

@Component({
  selector: 'app-card-slots-demo',
  imports: [CyrCardComponent, CyrButtonComponent],
  template: `
    <cyr-card class="max-w-sm" header="Mountain cabin" subheader="Two nights, four guests">
      <div cyrCardMedia class="h-32 bg-gradient-to-br from-emerald-700 to-sky-800" role="img" aria-label="Green valley under a blue sky"></div>
      <cyr-button cyrCardActions label="Save" size="small" outlined />
      A wooden cabin by the lake, with a fireplace and a view of the valley.
      <div cyrCardFooter class="flex justify-end gap-2">
        <cyr-button label="Book" size="small" />
      </div>
    </cyr-card>
  `,
})
export class CardSlotsDemo {}

@Component({
  selector: 'app-card-variants-demo',
  imports: [CyrCardComponent],
  template: `
    <div class="grid gap-3 sm:grid-cols-3">
      <cyr-card header="Outline">Border only.</cyr-card>
      <cyr-card header="Elevated" variant="elevated">Border and shadow.</cyr-card>
      <cyr-card header="Filled" variant="filled">Filled background.</cyr-card>
    </div>
  `,
})
export class CardVariantsDemo {}

@Component({
  selector: 'app-card-demo',
  imports: [CardBasicDemo, CardSlotsDemo, CardVariantsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('slots') {
        <app-card-slots-demo />
      }
      @case ('variants') {
        <app-card-variants-demo />
      }
      @default {
        <app-card-basic-demo />
      }
    }
  `,
})
export class CardDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-panel-basic-demo',
  imports: [CyrPanelComponent],
  template: `
    <cyr-panel header="Shipping">
      Orders placed before noon leave the warehouse the same day.
    </cyr-panel>
  `,
})
export class PanelBasicDemo {}

@Component({
  selector: 'app-panel-toggleable-demo',
  imports: [CyrPanelComponent],
  template: `
    <cyr-panel header="Advanced options" toggleable [(collapsed)]="collapsed">
      Cache size, retry count and the timeout of each request.
    </cyr-panel>
    <p class="mt-2 text-sm text-muted-foreground">Collapsed: {{ collapsed() }}</p>
  `,
})
export class PanelToggleableDemo {
  readonly collapsed = signal(true);
}

@Component({
  selector: 'app-panel-actions-demo',
  imports: [CyrPanelComponent, CyrButtonComponent],
  template: `
    <cyr-panel header="Team members">
      <cyr-button cyrPanelActions label="Invite" size="small" outlined />
      Five people can edit this project.
      <div cyrPanelFooter class="text-sm text-muted-foreground">Last change two hours ago.</div>
    </cyr-panel>
  `,
})
export class PanelActionsDemo {}

@Component({
  selector: 'app-panel-demo',
  imports: [PanelBasicDemo, PanelToggleableDemo, PanelActionsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('toggleable') {
        <app-panel-toggleable-demo />
      }
      @case ('actions') {
        <app-panel-actions-demo />
      }
      @default {
        <app-panel-basic-demo />
      }
    }
  `,
})
export class PanelDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-fieldset-basic-demo',
  imports: [CyrFieldsetComponent],
  template: `
    <cyr-fieldset class="max-w-sm" legend="Contact">
      <label class="flex flex-col gap-1 text-sm">Name<input class="h-9 rounded-md border border-border bg-background px-3" /></label>
      <label class="flex flex-col gap-1 text-sm">Email<input type="email" class="h-9 rounded-md border border-border bg-background px-3" /></label>
    </cyr-fieldset>
  `,
})
export class FieldsetBasicDemo {}

@Component({
  selector: 'app-fieldset-toggleable-demo',
  imports: [CyrFieldsetComponent],
  template: `
    <cyr-fieldset class="max-w-sm" legend="Billing address" toggleable [collapsed]="true">
      <label class="flex flex-col gap-1 text-sm">Street<input class="h-9 rounded-md border border-border bg-background px-3" /></label>
      <label class="flex flex-col gap-1 text-sm">City<input class="h-9 rounded-md border border-border bg-background px-3" /></label>
    </cyr-fieldset>
  `,
})
export class FieldsetToggleableDemo {}

@Component({
  selector: 'app-fieldset-disabled-demo',
  imports: [CyrFieldsetComponent],
  template: `
    <cyr-fieldset class="max-w-sm" legend="Plan" disabled>
      <label class="flex items-center gap-2 text-sm"><input type="radio" name="plan" checked /> Monthly</label>
      <label class="flex items-center gap-2 text-sm"><input type="radio" name="plan" /> Yearly</label>
    </cyr-fieldset>
  `,
})
export class FieldsetDisabledDemo {}

@Component({
  selector: 'app-fieldset-demo',
  imports: [FieldsetBasicDemo, FieldsetToggleableDemo, FieldsetDisabledDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('toggleable') {
        <app-fieldset-toggleable-demo />
      }
      @case ('disabled') {
        <app-fieldset-disabled-demo />
      }
      @default {
        <app-fieldset-basic-demo />
      }
    }
  `,
})
export class FieldsetDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-collapsible-basic-demo',
  imports: [CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective],
  template: `
    <cyr-collapsible class="max-w-sm">
      <button cyrCollapsibleTrigger type="button" class="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
        Release notes
        <span aria-hidden="true">+</span>
      </button>
      <cyr-collapsible-content>
        <ul class="m-0 mt-2 list-disc ps-5 text-sm text-muted-foreground">
          <li>Faster search</li>
          <li>New export to CSV</li>
        </ul>
      </cyr-collapsible-content>
    </cyr-collapsible>
  `,
})
export class CollapsibleBasicDemo {}

@Component({
  selector: 'app-collapsible-controlled-demo',
  imports: [CyrCollapsibleComponent, CyrCollapsibleContentComponent, CyrCollapsibleTriggerDirective],
  template: `
    <label class="mb-2 flex items-center gap-2 text-sm"><input type="checkbox" [checked]="open()" (change)="open.set(!open())" /> Show filters</label>
    <cyr-collapsible [(open)]="open">
      <button cyrCollapsibleTrigger type="button" class="rounded-md border border-border px-3 py-1.5 text-sm">Filters</button>
      <cyr-collapsible-content>
        <p class="m-0 mt-2 text-sm text-muted-foreground">Price, size and color.</p>
      </cyr-collapsible-content>
    </cyr-collapsible>
  `,
})
export class CollapsibleControlledDemo {
  readonly open = signal(false);
}

@Component({
  selector: 'app-collapsible-demo',
  imports: [CollapsibleBasicDemo, CollapsibleControlledDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('controlled') {
        <app-collapsible-controlled-demo />
      }
      @default {
        <app-collapsible-basic-demo />
      }
    }
  `,
})
export class CollapsibleDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-click-outside-basic-demo',
  imports: [CyrClickOutsideDirective],
  template: `
    <div class="relative inline-block">
      <button #toggle type="button" class="rounded-md border border-border px-3 py-1.5 text-sm" [attr.aria-expanded]="open()" aria-controls="click-outside-panel" (click)="open.set(!open())">
        Notifications
      </button>
      @if (open()) {
        <div
          id="click-outside-panel"
          class="absolute start-0 top-full z-10 mt-2 w-56 rounded-md border border-border bg-popover p-3 text-sm shadow-md"
          [clickOutsideIgnore]="[toggle]"
          (cyrClickOutside)="open.set(false)"
          (keydown.escape)="open.set(false); toggle.focus()"
        >
          You have no new notifications.
        </div>
      }
    </div>
  `,
})
export class ClickOutsideBasicDemo {
  readonly open = signal(false);
}

@Component({
  selector: 'app-click-outside-counter-demo',
  imports: [CyrClickOutsideDirective],
  template: `
    <div class="rounded-md border border-dashed border-border p-4 text-sm" (cyrClickOutside)="outside.set(outside() + 1)">
      Press outside this box. Presses outside: {{ outside() }}
    </div>
  `,
})
export class ClickOutsideCounterDemo {
  readonly outside = signal(0);
}

@Component({
  selector: 'app-click-outside-demo',
  imports: [ClickOutsideBasicDemo, ClickOutsideCounterDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('counter') {
        <app-click-outside-counter-demo />
      }
      @default {
        <app-click-outside-basic-demo />
      }
    }
  `,
})
export class ClickOutsideDemoComponent {
  readonly example = input('preview');
}
