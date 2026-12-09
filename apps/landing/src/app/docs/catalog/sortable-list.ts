import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'sortable-list',
  name: 'Sortable List',
  category: 'data',
  descriptionKey: 'components.sortable-list.description',
  importStatement: `import { CyrSortableListComponent, type CyrSortableMoveEvent } from '@cyrvane/ui';`,
  selector: 'cyr-sortable-list',
  usageHtml: `<cyr-sortable-list [(items)]="tasks" ariaLabel="Tasks" />`,
  api: [
    { name: 'items', type: `readonly T[]`, defaultValue: `—`, descriptionKey: 'components.sortable-list.api.items' },
    { name: 'orientation', type: `'vertical' | 'horizontal'`, defaultValue: `'vertical'`, descriptionKey: 'components.sortable-list.api.orientation' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sortable-list.api.disabled' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.sortable-list.api.ariaLabel' },
    { name: 'itemLabel', type: `(item: T) => string`, defaultValue: `String(item)`, descriptionKey: 'components.sortable-list.api.itemLabel' },
    { name: 'trackBy', type: `(item: T) => unknown`, defaultValue: `item => item`, descriptionKey: 'components.sortable-list.api.trackBy' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.sortable-list.api.class' },
    { name: 'itemClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.sortable-list.api.itemClass' },
  ],
  templates: [
    { name: 'item', type: `TemplateRef<CyrSortableItemContext<T>>`, descriptionKey: 'components.sortable-list.templates.item' },
  ],
  emitters: [
    { name: 'moved', parameters: 'CyrSortableMoveEvent<T>', descriptionKey: 'components.sortable-list.emitters.moved' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.sortable-list.examples.basic.title',
      descriptionKey: 'components.sortable-list.examples.basic.description',
      usageHtml: `<cyr-sortable-list class="max-w-xs" ariaLabel="Morning routine" [(items)]="steps" />
<p class="m-0 mt-3 text-sm text-muted-foreground">Order: {{ steps().join(', ') }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSortableListComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-sortable-list-basic-example',
  imports: [CyrSortableListComponent],
  templateUrl: './sortable-list-basic-example.html',
})
export class SortableListBasicExample {
  readonly steps = signal(['Stretch', 'Shower', 'Breakfast', 'Read the news', 'Walk the dog']);
}
`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.sortable-list.examples.template.title',
      descriptionKey: 'components.sortable-list.examples.template.description',
      usageHtml: `<cyr-sortable-list class="max-w-sm" ariaLabel="Sprint backlog" [(items)]="tasks" [itemLabel]="label" (moved)="last.set($event.item.title + ' moved to ' + ($event.to + 1))">
  <ng-template #item let-task>
    <div class="flex items-center gap-3">
      <span cyrSortableHandle class="cursor-grab text-muted-foreground" aria-hidden="true">⋮⋮</span>
      <span class="flex-1 text-sm">{{ task.title }}</span>
      <span class="rounded bg-muted px-1.5 text-xs">{{ task.points }} pts</span>
    </div>
  </ng-template>
</cyr-sortable-list>
<p class="m-0 mt-3 text-sm text-muted-foreground">{{ last() }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSortableListComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-sortable-list-template-example',
  imports: [CyrSortableListComponent],
  templateUrl: './sortable-list-template-example.html',
})
export class SortableListTemplateExample {
  readonly tasks = signal([
    { title: 'Login page', points: 3 },
    { title: 'Export to CSV', points: 5 },
    { title: 'Fix date filter', points: 2 },
  ]);
  readonly last = signal('');
  readonly label = (task: { title: string }) => task.title;
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.sortable-list.accessibility.screenReader',
    keyboard: [
      { key: 'Space', descriptionKey: 'components.sortable-list.accessibility.space' },
      { key: 'ArrowUp', descriptionKey: 'components.sortable-list.accessibility.arrowup' },
      { key: 'ArrowDown', descriptionKey: 'components.sortable-list.accessibility.arrowdown' },
      { key: 'Escape', descriptionKey: 'components.sortable-list.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
