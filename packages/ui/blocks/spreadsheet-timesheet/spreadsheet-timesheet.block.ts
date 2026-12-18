import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight, LucideLockOpen, LucideSend } from '@lucide/angular';
import {
  CyrTagComponent,
  CyrButtonComponent,
  CyrSpreadsheetComponent,
  CyrStatCardComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrSpreadsheetCell,
  type CyrSpreadsheetCellStyle,
  type CyrSpreadsheetData,
} from '@ui';

const KEY = 'spreadsheet-timesheet';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const COLUMNS = ['D', 'E', 'F', 'G', 'H', 'I', 'J'];
const FIRST = 2;

/** Who works on what. The hours of each week come from a seed, so every week looks real but different. */
const ENTRIES: readonly [string, string, boolean][] = [
  ['Ana Ortiz', 'Mobile app', true],
  ['Ana Ortiz', 'Code review', false],
  ['Ben Carter', 'Checkout redesign', true],
  ['Ben Carter', 'Support rotation', false],
  ['Chloe Park', 'Mobile app', true],
  ['Chloe Park', 'Data migration', true],
  ['Diego Silva', 'Data migration', true],
  ['Diego Silva', 'Hiring interviews', false],
  ['Emma Novak', 'Checkout redesign', true],
];

const hours: CyrSpreadsheetCellStyle = { format: 'number', decimals: 1 };
const head: CyrSpreadsheetCellStyle = { bold: true, borders: { bottom: true } };
const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** Monday of the week that holds a date. */
function monday(date: Date): Date {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
}

function seeded(seed: number): () => number {
  let state = seed % 2147483647 || 1;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

function week(start: Date): CyrSpreadsheetData {
  const random = seeded(Math.round(start.getTime() / 86_400_000));
  const last = FIRST + ENTRIES.length - 1;
  const total = last + 1;
  const cells: Record<string, CyrSpreadsheetCell> = {
    A1: { value: 'Person', style: head, readonly: true },
    B1: { value: 'Project', style: head, readonly: true },
    C1: { value: 'Billable', style: head, readonly: true },
    K1: { value: 'Total', style: { ...head, align: 'right' }, readonly: true },
    [`A${total}`]: { value: 'Total', style: { bold: true, borders: { top: true } }, readonly: true },
  };
  DAYS.forEach((day, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    cells[`${COLUMNS[i]}1`] = { value: `${day} ${date.getDate()}`, style: { ...head, align: 'right' }, readonly: true };
    cells[`${COLUMNS[i]}${total}`] = { formula: `=SUM(${COLUMNS[i]}${FIRST}:${COLUMNS[i]}${last})`, style: { ...hours, bold: true, borders: { top: true } }, readonly: true };
  });
  ENTRIES.forEach(([person, project, billable], i) => {
    const row = FIRST + i;
    const share = i % 2 === 0 ? 0.62 : 0.3;
    cells[`A${row}`] = { value: person, readonly: true };
    cells[`B${row}`] = { value: project };
    cells[`C${row}`] = { value: billable ? 'Yes' : 'No', validation: { type: 'list', options: ['Yes', 'No'] } };
    COLUMNS.forEach((column, d) => {
      const weekend = d >= 5;
      const base = weekend ? (random() > 0.85 ? 2 : 0) : 8 * share + (random() - 0.4) * 3;
      const value = Math.max(0, Math.round(base * 2) / 2);
      cells[`${column}${row}`] = {
        ...(value ? { value } : {}),
        style: hours,
        validation: { type: 'number', min: 0, max: 24, message: 'Enter the hours of the day, from 0 to 24.' },
      };
    });
    cells[`K${row}`] = { formula: `=SUM(D${row}:J${row})`, style: { ...hours, bold: true }, readonly: true };
  });
  cells[`K${total}`] = { formula: `=SUM(K${FIRST}:K${last})`, style: { ...hours, bold: true, borders: { top: true } }, readonly: true };
  return {
    sheets: [
      {
        id: 'week',
        name: `Week of ${dayFormat.format(start)}`,
        frozenRows: 1,
        frozenColumns: 2,
        columnWidths: { A: 130, B: 160, C: 80, D: 72, E: 72, F: 72, G: 72, H: 72, I: 72, J: 72, K: 80 },
        filterRange: `A1:C${last}`,
        cells,
        conditionalFormats: [
          { range: `D${FIRST}:J${last}`, rule: { type: 'greater', value: 10, style: { background: 'rgb(239 68 68 / 0.16)' } } },
          { range: `I${FIRST}:J${last}`, rule: { type: 'greater', value: 0, style: { background: 'rgb(245 158 11 / 0.18)' } } },
        ],
      },
    ],
  };
}

/**
 * A weekly timesheet: hours per person, project and day, with a billable flag from a list, hours checked from 0 to
 * 24, and totals by row and by day. Long days and weekend work are tinted, people over 40 hours are listed, and
 * the week can be submitted, which locks it, or reopened. The arrows move between weeks.
 */
@Component({
  selector: 'app-spreadsheet-timesheet-block',
  imports: [
    LucideChevronLeft,
    LucideChevronRight,
    LucideLockOpen,
    LucideSend,
    CyrTagComponent,
    CyrButtonComponent,
    CyrSpreadsheetComponent,
    CyrStatCardComponent,
    CyrToastComponent,
  ],
  host: { class: 'flex h-[46rem] flex-col gap-4 overflow-y-auto bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <h2 class="text-xl font-semibold">Timesheet</h2>
          @if (submitted()) {
            <cyr-tag severity="success" label="Submitted" />
          } @else {
            <cyr-tag severity="secondary" label="Draft" />
          }
        </div>
        <p class="mt-1 text-sm text-muted-foreground">Hours by person and project. Weekend hours are tinted; days over 10 hours are red.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-1">
          <cyr-button variant="ghost" size="icon" ariaLabel="Previous week" (pressed)="move(-1)"><svg lucideChevronLeft size="16" /></cyr-button>
          <span class="min-w-40 text-center text-sm font-medium tabular-nums" aria-live="polite">{{ range() }}</span>
          <cyr-button variant="ghost" size="icon" ariaLabel="Next week" (pressed)="move(1)"><svg lucideChevronRight size="16" /></cyr-button>
        </div>
        @if (submitted()) {
          <cyr-button variant="outline" (pressed)="reopen()"><svg lucideLockOpen size="16" /> Reopen</cyr-button>
        } @else {
          <cyr-button (pressed)="submit()"><svg lucideSend size="16" /> Submit week</cyr-button>
        }
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <cyr-stat-card label="Hours" [value]="number(stats().total)" />
      <cyr-stat-card label="Billable" [value]="stats().billableShare + '%'" />
      <cyr-stat-card label="Weekend hours" [value]="number(stats().weekend)" />
      <cyr-stat-card label="Over 40 hours" [value]="stats().over.length + (stats().over.length === 1 ? ' person' : ' people')" />
    </div>

    @if (stats().over.length) {
      <p class="-mt-1 text-sm text-muted-foreground">
        Over 40 hours: <span class="font-medium text-foreground">{{ stats().over.join(', ') }}</span>
      </p>
    }

    <cyr-spreadsheet
      #sheet
      class="min-h-[22rem] flex-1"
      height="100%"
      ariaLabel="Timesheet"
      fileName="timesheet"
      [readonly]="submitted()"
      [showSheetTabs]="false"
      [data]="data()"
      (dataChange)="saved.set($event)"
    />
    <cyr-toast [key]="key" />
  `,
})
export class SpreadsheetTimesheetBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly sheet = viewChild.required<CyrSpreadsheetComponent>('sheet');
  protected readonly key = KEY;
  private readonly start = signal(monday(new Date()));
  /** Each week keeps its edits and whether it was submitted while moving between weeks. */
  private readonly weeks = new Map<number, { data: CyrSpreadsheetData; submitted: boolean }>();
  protected readonly data = computed(() => this.entry(this.start()).data);
  protected readonly saved = signal<CyrSpreadsheetData | null>(null);
  protected readonly submitted = signal(false);

  protected readonly range = computed(() => {
    const end = new Date(this.start());
    end.setDate(end.getDate() + 6);
    return `${dayFormat.format(this.start())} – ${dayFormat.format(end)}`;
  });

  protected readonly stats = computed(() => {
    const data = this.saved() ?? this.data();
    const cells = data.sheets[0].cells;
    const value = (address: string) => {
      const v = cells[address]?.value;
      return typeof v === 'number' ? v : 0;
    };
    let total = 0;
    let billable = 0;
    let weekend = 0;
    const people = new Map<string, number>();
    ENTRIES.forEach((_, i) => {
      const row = FIRST + i;
      const sum = COLUMNS.reduce((acc, column) => acc + value(`${column}${row}`), 0);
      total += sum;
      weekend += value(`I${row}`) + value(`J${row}`);
      if (cells[`C${row}`]?.value === 'Yes') billable += sum;
      const person = String(cells[`A${row}`]?.value ?? '');
      people.set(person, (people.get(person) ?? 0) + sum);
    });
    return {
      total,
      weekend,
      billableShare: total ? Math.round((billable / total) * 100) : 0,
      over: [...people].filter(([, hours]) => hours > 40).map(([person]) => person),
    };
  });

  private entry(start: Date): { data: CyrSpreadsheetData; submitted: boolean } {
    const key = start.getTime();
    let entry = this.weeks.get(key);
    if (!entry) {
      entry = { data: week(start), submitted: false };
      this.weeks.set(key, entry);
    }
    return entry;
  }

  protected number(value: number): string {
    return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }

  protected move(step: number): void {
    const current = this.entry(this.start());
    current.data = this.sheet().getData();
    current.submitted = this.submitted();
    const next = new Date(this.start());
    next.setDate(next.getDate() + step * 7);
    this.saved.set(null);
    this.start.set(next);
    this.submitted.set(this.entry(next).submitted);
  }

  protected submit(): void {
    const over = this.stats().over;
    this.submitted.set(true);
    this.toasts.show({
      key: KEY,
      title: 'Week submitted',
      description: over.length ? `${this.number(this.stats().total)} hours. Over 40 hours: ${over.join(', ')}.` : `${this.number(this.stats().total)} hours, ready for approval.`,
      severity: 'success',
      life: 4000,
    });
  }

  protected reopen(): void {
    this.submitted.set(false);
    this.toasts.show({ key: KEY, title: 'Week reopened', description: 'The hours can be edited again.', severity: 'info', life: 3000 });
  }
}
