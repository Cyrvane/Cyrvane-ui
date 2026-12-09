import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'hotkeys',
  name: 'Hotkeys',
  category: 'utility',
  descriptionKey: 'components.hotkeys.description',
  importStatement: `import { CyrHotkeyDirective, CyrHotkeys, cyrHotkeyLabel } from '@cyrvane/ui';`,
  selector: '[cyrHotkey], CyrHotkeys',
  usageHtml: `<cyr-button label="New note" cyrHotkey="alt+n" (hotkey)="create()" />`,
  api: [
    { name: 'cyrHotkey', type: `string`, defaultValue: `—`, descriptionKey: 'components.hotkeys.api.cyrHotkey' },
    { name: 'hotkeyDescription', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.hotkeys.api.hotkeyDescription' },
    { name: 'hotkeyAllowInInputs', type: `boolean | undefined`, defaultValue: `undefined`, descriptionKey: 'components.hotkeys.api.hotkeyAllowInInputs' },
    { name: 'hotkeyDisabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.hotkeys.api.hotkeyDisabled' },
  ],
  emitters: [
    { name: 'hotkey', parameters: 'KeyboardEvent', descriptionKey: 'components.hotkeys.emitters.hotkey' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.hotkeys.examples.basic.title',
      descriptionKey: 'components.hotkeys.examples.basic.description',
      usageHtml: `<div class="flex flex-wrap items-center gap-3">
  <cyr-button label="New note" outlined cyrHotkey="alt+n" hotkeyDescription="Create a note" (hotkey)="notes.set(notes() + 1)" (click)="notes.set(notes() + 1)" />
  <cyr-kbd [keys]="keys" />
  <span class="text-sm text-muted-foreground" role="status">Notes: {{ notes() }}</span>
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrHotkeyDirective, CyrButtonComponent, CyrKbdComponent, cyrHotkeyLabel } from '@cyrvane/ui';

@Component({
  selector: 'app-hotkeys-basic-example',
  imports: [CyrHotkeyDirective, CyrButtonComponent, CyrKbdComponent],
  templateUrl: './hotkeys-basic-example.html',
})
export class HotkeysBasicExample {
  readonly keys = cyrHotkeyLabel('alt+n');
  readonly notes = signal(0);
}
`,
      keyboard: [],
    },
    {
      id: 'toggle',
      titleKey: 'components.hotkeys.examples.toggle.title',
      descriptionKey: 'components.hotkeys.examples.toggle.description',
      usageHtml: `<label class="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" [checked]="paused()" (change)="paused.set(!paused())" /> Pause the shortcut</label>
<div class="flex flex-wrap items-center gap-3">
  <cyr-button label="Next" outlined cyrHotkey="alt+arrowright" [hotkeyDisabled]="paused()" (hotkey)="page.set(page() + 1)" (click)="page.set(page() + 1)" />
  <cyr-kbd [keys]="keys" />
  <span class="text-sm text-muted-foreground" role="status">Page {{ page() }}</span>
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrHotkeyDirective, CyrButtonComponent, CyrKbdComponent, cyrHotkeyLabel } from '@cyrvane/ui';

@Component({
  selector: 'app-hotkeys-toggle-example',
  imports: [CyrHotkeyDirective, CyrButtonComponent, CyrKbdComponent],
  templateUrl: './hotkeys-toggle-example.html',
})
export class HotkeysToggleExample {
  readonly keys = cyrHotkeyLabel('alt+right');
  readonly paused = signal(false);
  readonly page = signal(1);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.hotkeys.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
