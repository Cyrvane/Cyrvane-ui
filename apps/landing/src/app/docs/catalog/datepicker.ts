import type { ComponentDoc } from './types';
import { datepickerApi, datepickerEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'datepicker',
  name: 'Datepicker',
  category: 'form',
  descriptionKey: 'components.datepicker.description',
  importStatement: `import { CyrDatepickerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-datepicker',
  usageHtml: `<cyr-datepicker [(value)]="date" label="Date" />`,
  api: datepickerApi,
  emitters: datepickerEmitters,
  templates: [
    { name: 'date', type: 'TemplateRef<DatePickerDateTemplateContext>', descriptionKey: 'components.datepicker.templates.date' },
    { name: 'disableddate', type: 'TemplateRef<DatePickerDisabledDateTemplateContext>', descriptionKey: 'components.datepicker.templates.disableddate' },
    { name: 'decade', type: 'TemplateRef<DatePickerDecadeTemplateContext>', descriptionKey: 'components.datepicker.templates.decade' },
    { name: 'header', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.header' },
    { name: 'footer', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.footer' },
    { name: 'buttonbar', type: 'TemplateRef<DatePickerButtonBarTemplateContext>', descriptionKey: 'components.datepicker.templates.buttonbar' },
    { name: 'inputicon', type: 'TemplateRef<DatePickerInputIconTemplateContext>', descriptionKey: 'components.datepicker.templates.inputicon' },
    { name: 'triggericon', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.triggericon' },
    { name: 'clearicon', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.clearicon' },
    { name: 'previousicon', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.previousicon' },
    { name: 'nexticon', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.nexticon' },
    { name: 'incrementicon', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.incrementicon' },
    { name: 'decrementicon', type: 'TemplateRef<void>', descriptionKey: 'components.datepicker.templates.decrementicon' },
  ],
  interfaces: [
    {
      name: 'DatePickerDateMeta',
      descriptionKey: 'components.datepicker.interfaces.dateMeta.description',
      props: [
        { name: 'day', type: 'number', descriptionKey: 'components.datepicker.interfaces.dateMeta.day' },
        { name: 'month', type: 'number', descriptionKey: 'components.datepicker.interfaces.dateMeta.month' },
        { name: 'year', type: 'number', descriptionKey: 'components.datepicker.interfaces.dateMeta.year' },
        { name: 'today', type: 'boolean', descriptionKey: 'components.datepicker.interfaces.dateMeta.today' },
        { name: 'selectable', type: 'boolean', descriptionKey: 'components.datepicker.interfaces.dateMeta.selectable' },
        { name: 'otherMonth', type: 'boolean', descriptionKey: 'components.datepicker.interfaces.dateMeta.otherMonth' },
      ],
    },
    {
      name: 'DatePickerMonthChangeEvent',
      descriptionKey: 'components.datepicker.interfaces.monthChange.description',
      props: [
        { name: 'month', type: 'number', descriptionKey: 'components.datepicker.interfaces.monthChange.month' },
        { name: 'year', type: 'number', descriptionKey: 'components.datepicker.interfaces.monthChange.year' },
      ],
    },
    {
      name: 'DatePickerYearChangeEvent',
      descriptionKey: 'components.datepicker.interfaces.yearChange.description',
      props: [
        { name: 'month', type: 'number | undefined', descriptionKey: 'components.datepicker.interfaces.yearChange.month' },
        { name: 'year', type: 'number', descriptionKey: 'components.datepicker.interfaces.yearChange.year' },
      ],
    },
    {
      name: 'DatePickerResponsiveOptions',
      descriptionKey: 'components.datepicker.interfaces.responsive.description',
      props: [
        { name: 'breakpoint', type: 'string', descriptionKey: 'components.datepicker.interfaces.responsive.breakpoint' },
        { name: 'numMonths', type: 'number', descriptionKey: 'components.datepicker.interfaces.responsive.numMonths' },
      ],
    },
    {
      name: 'DatePickerButtonBarTemplateContext',
      descriptionKey: 'components.datepicker.interfaces.buttonBar.description',
      props: [
        { name: 'todayCallback', type: '(event: Event) => void', descriptionKey: 'components.datepicker.interfaces.buttonBar.todayCallback' },
        { name: 'clearCallback', type: '(event: Event) => void', descriptionKey: 'components.datepicker.interfaces.buttonBar.clearCallback' },
      ],
    },
    {
      name: 'DatePickerInputIconTemplateContext',
      descriptionKey: 'components.datepicker.interfaces.inputIcon.description',
      props: [
        { name: 'clickCallback', type: '(event: Event) => void', descriptionKey: 'components.datepicker.interfaces.inputIcon.clickCallback' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-datepicker [(value)]="date" label="Date" />`,
      usageTs: `readonly date = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'format',
      titleKey: 'components.datepicker.examples.format.title',
      descriptionKey: 'components.datepicker.examples.format.description',
      usageHtml: `<cyr-datepicker [(value)]="formattedDate" label="Date" dateFormat="yyyy-mm-dd" />`,
      usageTs: `readonly formattedDate = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'icon',
      titleKey: 'components.datepicker.examples.icon.title',
      descriptionKey: 'components.datepicker.examples.icon.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-datepicker [(value)]="iconDate" label="Button" showIcon />
  <cyr-datepicker [(value)]="inputIconDate" label="Default icon" showIcon iconDisplay="input" />
  <cyr-datepicker [(value)]="customIconDate" label="Custom icon" showIcon iconDisplay="input" timeOnly>
    <ng-template #inputicon>
      <cyr-builtin-icon fallback="clock" />
    </ng-template>
  </cyr-datepicker>
</div>`,
      usageTs: `readonly iconDate = signal<Date | null>(null);
readonly inputIconDate = signal<Date | null>(null);
readonly customIconDate = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'minMax',
      titleKey: 'components.datepicker.examples.minMax.title',
      descriptionKey: 'components.datepicker.examples.minMax.description',
      usageHtml: `<cyr-datepicker [(value)]="rangeLimitedDate" label="Date" [minDate]="minDate" [maxDate]="maxDate" [readonlyInput]="true" />`,
      usageTs: `readonly rangeLimitedDate = signal<Date | null>(null);
readonly minDate = new Date(2026, 0, 10);
readonly maxDate = new Date(2026, 1, 20);`,
      keyboard: [],
    },
    {
      id: 'disabledDates',
      titleKey: 'components.datepicker.examples.disabledDates.title',
      descriptionKey: 'components.datepicker.examples.disabledDates.description',
      usageHtml: `<cyr-datepicker [(value)]="workDate" label="Working day" [disabledDays]="[0, 6]" [disabledDates]="holidays" />`,
      usageTs: `readonly workDate = signal<Date | null>(null);
readonly holidays = [new Date(2026, 11, 25), new Date(2026, 11, 31)];`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.datepicker.examples.multiple.title',
      descriptionKey: 'components.datepicker.examples.multiple.description',
      usageHtml: `<cyr-datepicker [(value)]="dates" label="Dates" selectionMode="multiple" [readonlyInput]="true" />`,
      usageTs: `readonly dates = signal<Date[]>([]);`,
      keyboard: [],
    },
    {
      id: 'range',
      titleKey: 'components.datepicker.examples.range.title',
      descriptionKey: 'components.datepicker.examples.range.description',
      usageHtml: `<cyr-datepicker [(value)]="rangeDates" label="Range" selectionMode="range" [readonlyInput]="true" />`,
      usageTs: `readonly rangeDates = signal<Date[]>([]);`,
      keyboard: [],
    },
    {
      id: 'buttonBar',
      titleKey: 'components.datepicker.examples.buttonBar.title',
      descriptionKey: 'components.datepicker.examples.buttonBar.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-datepicker [(value)]="barDate" label="Basic" showButtonBar />
  <cyr-datepicker [(value)]="customBarDates" label="Customized" selectionMode="range" showButtonBar [readonlyInput]="true">
    <ng-template #buttonbar let-todayCallback="todayCallback" let-clearCallback="clearCallback">
      <div class="flex items-center justify-between gap-2">
        <div class="flex gap-2">
          <cyr-button size="small" [severity]="tripMode() === 'exact' ? 'primary' : 'secondary'" (pressed)="setTripMode('exact')">Exact</cyr-button>
          <cyr-button size="small" [severity]="tripMode() === 'flexible' ? 'primary' : 'secondary'" (pressed)="setTripMode('flexible')">Flexible</cyr-button>
        </div>
        <div class="flex gap-2">
          <cyr-button size="small" outlined (pressed)="todayCallback($event)">Today</cyr-button>
          <cyr-button size="small" text severity="danger" ariaLabel="Clear" (pressed)="clearCallback($event)">
            <cyr-builtin-icon fallback="times" />
          </cyr-button>
        </div>
      </div>
    </ng-template>
  </cyr-datepicker>
</div>`,
      usageTs: `readonly barDate = signal<Date | null>(null);
readonly customBarDates = signal<Date[]>([]);
readonly tripMode = signal<'exact' | 'flexible'>('exact');

setTripMode(mode: 'exact' | 'flexible'): void {
  this.tripMode.set(mode);
}`,
      keyboard: [],
    },
    {
      id: 'time',
      titleKey: 'components.datepicker.examples.time.title',
      descriptionKey: 'components.datepicker.examples.time.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-datepicker [(value)]="dateTime12" label="12h format" showTime hourFormat="12" />
  <cyr-datepicker [(value)]="dateTime" label="24h format" showTime />
  <cyr-datepicker [(value)]="time" label="Time only" timeOnly />
</div>`,
      usageTs: `readonly dateTime12 = signal<Date | null>(null);
readonly dateTime = signal<Date | null>(null);
readonly time = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'monthPicker',
      titleKey: 'components.datepicker.examples.monthPicker.title',
      descriptionKey: 'components.datepicker.examples.monthPicker.description',
      usageHtml: `<cyr-datepicker [(value)]="month" label="Month" view="month" dateFormat="mm/yyyy" [readonlyInput]="true" />`,
      usageTs: `readonly month = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'yearPicker',
      titleKey: 'components.datepicker.examples.yearPicker.title',
      descriptionKey: 'components.datepicker.examples.yearPicker.description',
      usageHtml: `<cyr-datepicker [(value)]="year" label="Year" view="year" dateFormat="yyyy" [readonlyInput]="true" />`,
      usageTs: `readonly year = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'multipleMonths',
      titleKey: 'components.datepicker.examples.multipleMonths.title',
      descriptionKey: 'components.datepicker.examples.multipleMonths.description',
      usageHtml: `<cyr-datepicker [(value)]="tripDates" label="Trip" selectionMode="range" [numberOfMonths]="2" [readonlyInput]="true" />`,
      usageTs: `readonly tripDates = signal<Date[]>([]);`,
      keyboard: [],
    },
    {
      id: 'weekNumbers',
      titleKey: 'components.datepicker.examples.weekNumbers.title',
      descriptionKey: 'components.datepicker.examples.weekNumbers.description',
      usageHtml: `<cyr-datepicker [(value)]="weekDate" label="Date" showWeek [firstDayOfWeek]="1" />`,
      usageTs: `readonly weekDate = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'modelType',
      titleKey: 'components.datepicker.examples.modelType.title',
      descriptionKey: 'components.datepicker.examples.modelType.description',
      usageHtml: `<cyr-datepicker [(value)]="isoDate" label="Date" dataType="string" dateFormat="yyyy-mm-dd" />
<p class="mt-2 text-sm">Value: {{ isoDate() || 'empty' }}</p>`,
      usageTs: `readonly isoDate = signal('');`,
      keyboard: [],
    },
    {
      id: 'dateTemplate',
      titleKey: 'components.datepicker.examples.dateTemplate.title',
      descriptionKey: 'components.datepicker.examples.dateTemplate.description',
      usageHtml: `<cyr-datepicker [(value)]="templateDate" label="Date">
  <ng-template #date let-date>
    <span [class.font-bold]="date.day > 10 && date.day < 15" [class.underline]="date.day > 10 && date.day < 15">
      {{ date.day }}
    </span>
  </ng-template>
</cyr-datepicker>`,
      usageTs: `readonly templateDate = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'inline',
      titleKey: 'components.datepicker.examples.inline.title',
      descriptionKey: 'components.datepicker.examples.inline.description',
      usageHtml: `<cyr-datepicker [(value)]="inlineDate" inline ariaLabel="Date" />`,
      usageTs: `readonly inlineDate = signal<Date | null>(null);`,
      keyboard: [],
    },
    {
      id: 'clearIcon',
      titleKey: 'components.datepicker.examples.clearIcon.title',
      descriptionKey: 'components.datepicker.examples.clearIcon.description',
      usageHtml: `<cyr-datepicker [(value)]="clearableDate" label="Date" showClear />`,
      usageTs: `readonly clearableDate = signal<Date | null>(new Date(2026, 11, 3));`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-datepicker size="small" placeholder="Small" />
<cyr-datepicker placeholder="Normal" />
<cyr-datepicker size="large" placeholder="Large" />`,
      keyboard: [],
    },
    {
      id: 'filled',
      titleKey: 'components.shared.examples.filled.title',
      descriptionKey: 'components.shared.examples.filled.description',
      usageHtml: `<cyr-datepicker variant="filled" label="Date" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-datepicker invalid invalidText="Enter a valid date." label="Date" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-datepicker disabled label="Date" />`,
      keyboard: [],
    },
    {
      id: 'labels',
      titleKey: 'components.shared.examples.labels.title',
      descriptionKey: 'components.shared.examples.labels.description',
      usageHtml: `<cyr-datepicker label="Static" labelType="static" />
<cyr-datepicker label="Over" labelType="over" />
<cyr-datepicker label="In" labelType="in" />
<cyr-datepicker label="On" labelType="on" />
<cyr-datepicker label="Inset" labelType="inset" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-datepicker label="Date" helpText="Use the DD/MM/YYYY format." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.datepicker.accessibility.screenReader',
    snippet: `<cyr-datepicker label="Date" />

<span id="dp-label">Date of birth</span>
<cyr-datepicker ariaLabelledBy="dp-label" />

<cyr-datepicker ariaLabel="Date" />`,
    keyboardTitleKey: 'components.datepicker.accessibility.inputTitle',
    keyboard: [
      { key: 'down arrow', descriptionKey: 'components.datepicker.accessibility.inputDown' },
      { key: 'escape', descriptionKey: 'components.datepicker.accessibility.inputEscape' },
    ],
    buttonKeyboardTitleKey: 'components.datepicker.accessibility.popupTitle',
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.datepicker.accessibility.popupTab' },
      { key: 'shift + tab', descriptionKey: 'components.datepicker.accessibility.popupShiftTab' },
      { key: 'escape', descriptionKey: 'components.datepicker.accessibility.popupEscape' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.datepicker.accessibility.headerTitle',
        keys: [
        { key: 'enter', descriptionKey: 'components.datepicker.accessibility.headerEnter' },
        { key: 'space', descriptionKey: 'components.datepicker.accessibility.headerSpace' },
        ],
      },
      {
        titleKey: 'components.datepicker.accessibility.gridTitle',
        keys: [
        { key: 'enter', descriptionKey: 'components.datepicker.accessibility.gridEnter' },
        { key: 'space', descriptionKey: 'components.datepicker.accessibility.gridSpace' },
        { key: 'arrow keys', descriptionKey: 'components.datepicker.accessibility.gridArrows' },
        { key: 'home / end', descriptionKey: 'components.datepicker.accessibility.gridHomeEnd' },
        { key: 'page up / page down', descriptionKey: 'components.datepicker.accessibility.gridPage' },
        { key: 'shift + page up / page down', descriptionKey: 'components.datepicker.accessibility.gridShiftPage' },
        ],
      },
      {
        titleKey: 'components.datepicker.accessibility.footerTitle',
        keys: [
        { key: 'enter', descriptionKey: 'components.datepicker.accessibility.footerEnter' },
        { key: 'space', descriptionKey: 'components.datepicker.accessibility.footerSpace' },
        ],
      },
    ],
  },
};
