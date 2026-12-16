import { Component, computed, inject, signal } from '@angular/core';
import { LucideCircleAlert, LucideCircleCheck, LucideDownload, LucideFileSpreadsheet } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrFileUploadComponent,
  CyrInputTextComponent,
  CyrProgressBarComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrSelectComponent,
  CyrStepperComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrStep,
  type FileSelectEvent,
} from '@ui';

interface Field {
  id: string;
  name: string;
  required: boolean;
  /** Header names that match this field without asking. */
  aliases: readonly string[];
  check?: (value: string) => string | null;
}

type Row = Record<string, string>;

const KEY = 'data-import';
const SKIP = '__skip';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COUNTRIES = ['US', 'CA', 'MX', 'GB', 'DE', 'ES', 'FR', 'AR', 'BR', 'JP'];

const FIELDS: Field[] = [
  { id: 'name', name: 'Full name', required: true, aliases: ['name', 'full name', 'contact'] },
  { id: 'email', name: 'Email', required: true, aliases: ['email', 'e-mail', 'mail'], check: (value) => (EMAIL.test(value) ? null : 'Not a valid email') },
  { id: 'company', name: 'Company', required: false, aliases: ['company', 'organization', 'account'] },
  { id: 'phone', name: 'Phone', required: false, aliases: ['phone', 'telephone', 'mobile'], check: (value) => (!value || value.replace(/\D/g, '').length >= 10 ? null : 'Needs 10 digits or more') },
  { id: 'country', name: 'Country code', required: false, aliases: ['country'], check: (value) => (!value || COUNTRIES.includes(value.toUpperCase()) ? null : (/^[A-Za-z]{2}$/.test(value) ? 'Not a country we sell in' : 'Use a 2-letter code, like US')) },
  { id: 'spend', name: 'Lifetime spend', required: false, aliases: ['spend', 'revenue', 'ltv'], check: (value) => (!value || /^\d+(\.\d{1,2})?$/.test(value.replace(/[$,]/g, '')) ? null : 'Not a number') },
];

const SAMPLE = `Name,E-mail,Organization,Phone,Country,Revenue,Notes
Ana Torres,ana@northwind.example,Northwind Traders,(503) 555-0100,US,12400,VIP
Ben Okoro,ben@bluebird,Bluebird Studio,(206) 555-0181,US,3200,
Chloé Martin,chloe@pine.example,Pine & Co.,+33 1 55 55 01 20,FR,980.50,
,dev@orbit.example,Orbit Labs,(512) 555-0199,US,45000,Lead from webinar
Eva Lindqvist,eva@summit.example,Summit Dental,555-0144,SE,1500,
Farid Haddad,farid@atlas.example,Atlas Fitness,(702) 555-0123,US,"$2,300",
Grace Kim,grace@harbor.example,Harbor Logistics,(503) 555-0175,US,27800,
Hugo Silva,hugo@greenleaf.example,Greenleaf Market,(11) 5555-0190,BR,640,`;

/** Splits CSV text into rows, with quoted fields that may hold commas. */
const parse = (text: string): string[][] =>
  text
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const cells: string[] = [];
      let cell = '';
      let quoted = false;
      for (const char of line) {
        if (char === '"') quoted = !quoted;
        else if (char === ',' && !quoted) {
          cells.push(cell.trim());
          cell = '';
        } else cell += char;
      }
      cells.push(cell.trim());
      return cells;
    });

/**
 * Importing contacts from a CSV file in steps: upload a file or use the sample, columns matched to fields
 * by their name and changed by hand, required fields that must be matched, a review with the errors of
 * each row fixed in place or skipped, the progress of the import and a summary with the rows left out.
 */
@Component({
  selector: 'app-data-import-block',
  imports: [
    LucideCircleAlert,
    LucideCircleCheck,
    LucideDownload,
    LucideFileSpreadsheet,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrFileUploadComponent,
    CyrInputTextComponent,
    CyrProgressBarComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrSelectComponent,
    CyrStepperComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <h2 class="text-2xl font-semibold tracking-tight">Import contacts</h2>
      <p class="mt-1 text-sm text-muted-foreground">From a CSV file exported from a spreadsheet or another tool.</p>

      <cyr-stepper class="mt-6 block" [steps]="steps()" [activeIndex]="stepIndex()" (activeIndexChange)="goTo($event)" />

      @switch (stepIndex()) {
        @case (0) {
          <section class="mt-6 grid gap-4" aria-label="Upload">
            <div class="grid justify-items-center gap-3 rounded-xl border-2 border-dashed border-border p-10 text-center">
              <svg lucideFileSpreadsheet size="32" class="text-muted-foreground" aria-hidden="true" />
              <p class="font-medium">Choose a CSV file</p>
              <p class="text-sm text-muted-foreground">Up to 10,000 rows and 5 MB. The first row must be the column names.</p>
              <div class="flex flex-wrap justify-center gap-2">
                <cyr-file-upload mode="basic" accept=".csv,text/csv" chooseLabel="Choose file" [showFileLabel]="false" [auto]="true" [customUpload]="true" [maxFileSize]="5000000" (onSelect)="load($event)" />
                <cyr-button variant="outline" (pressed)="useSample()">Use a sample file</cyr-button>
              </div>
              @if (loadError()) {
                <p class="text-sm text-destructive" role="alert">{{ loadError() }}</p>
              }
            </div>
            <p class="flex items-center gap-2 text-sm text-muted-foreground"><svg lucideDownload size="14" aria-hidden="true" />Not sure about the format? The sample has every column we read.</p>
          </section>
        }
        @case (1) {
          <section class="mt-6 grid gap-4" aria-labelledby="map-title">
            <div>
              <h3 id="map-title" class="font-semibold">Match the columns of {{ fileName() }}</h3>
              <p class="mt-1 text-sm text-muted-foreground">We matched {{ autoMatched() }} of {{ headers().length }} by their name. Columns you skip are not imported.</p>
            </div>
            <ul class="divide-y divide-border rounded-lg border border-border">
              @for (header of headers(); track header; let i = $index) {
                <li class="grid grid-cols-[minmax(0,1fr)] items-center gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14rem]">
                  <div class="min-w-0">
                    <p class="font-medium">{{ header }}</p>
                    <p class="truncate text-xs text-muted-foreground">{{ examples(i) }}</p>
                  </div>
                  <p class="hidden text-sm text-muted-foreground sm:block" aria-hidden="true">→</p>
                  <cyr-select [ariaLabel]="'Field for the column ' + header" optionLabel="name" optionValue="id" [options]="fieldOptions" [value]="mapping()[i]" (valueChange)="setMapping(i, $event)" />
                </li>
              }
            </ul>
            @if (unmatched().length) {
              <p class="flex items-center gap-2 text-sm text-destructive" role="alert"><svg lucideCircleAlert size="16" aria-hidden="true" />Match a column to {{ unmatched().join(' and ') }}. They are required.</p>
            }
            @if (duplicated().length) {
              <p class="flex items-center gap-2 text-sm text-destructive" role="alert"><svg lucideCircleAlert size="16" aria-hidden="true" />{{ duplicated().join(', ') }} {{ duplicated().length === 1 ? 'is' : 'are' }} matched twice.</p>
            }
            <cyr-radio-group label="When an email is already in your contacts" [(value)]="duplicates">
              <cyr-radio-button option="update"><span><span class="font-medium">Update the contact</span><span class="block text-sm text-muted-foreground">Fill in empty fields and replace the rest with the file.</span></span></cyr-radio-button>
              <cyr-radio-button option="skip"><span><span class="font-medium">Skip the row</span><span class="block text-sm text-muted-foreground">Keep the contact as it is.</span></span></cyr-radio-button>
              <cyr-radio-button option="create"><span><span class="font-medium">Create another contact</span><span class="block text-sm text-muted-foreground">You may end up with duplicates to merge later.</span></span></cyr-radio-button>
            </cyr-radio-group>
            <div class="flex justify-between gap-2">
              <cyr-button variant="ghost" (pressed)="stepIndex.set(0)">Back</cyr-button>
              <cyr-button [disabled]="!!unmatched().length || !!duplicated().length" (pressed)="stepIndex.set(2)">Review {{ rows().length }} rows</cyr-button>
            </div>
          </section>
        }
        @case (2) {
          <section class="mt-6 grid gap-4" aria-labelledby="review-title">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 id="review-title" class="font-semibold">Review</h3>
                <p class="mt-1 text-sm" aria-live="polite">
                  <span class="text-green-700 dark:text-green-400">{{ rows().length - badRows().length }} ready</span> ·
                  <span [class.text-destructive]="badRows().length">{{ badRows().length }} with errors</span>
                </p>
              </div>
              <cyr-checkbox label="Only rows with errors" [(value)]="onlyErrors" />
            </div>
            <div class="min-w-0 overflow-x-auto rounded-lg border border-border">
              <table class="w-full min-w-[48rem] text-sm">
                <caption class="sr-only">Rows to import</caption>
                <thead>
                  <tr class="border-b border-border bg-muted/50 text-left">
                    <th scope="col" class="w-12 px-3 py-2 font-medium">Row</th>
                    @for (field of mappedFields(); track field.id) {
                      <th scope="col" class="px-3 py-2 font-medium">{{ field.name }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (entry of reviewRows(); track entry.index) {
                    <tr class="border-b border-border last:border-b-0" [style.box-shadow]="entry.errors ? 'inset 3px 0 0 var(--color-destructive)' : null">
                      <th scope="row" class="px-3 py-2 text-left font-normal text-muted-foreground">{{ entry.index + 2 }}</th>
                      @for (field of mappedFields(); track field.id) {
                        @let error = errorOf(entry.row, field);
                        <td class="px-3 py-1.5 align-top">
                          @if (error || edited(entry.index, field.id)) {
                            <cyr-input-text size="sm" [ariaLabel]="field.name + ' in row ' + (entry.index + 2)" [invalid]="!!error" [invalidText]="error ?? ''" [value]="entry.row[field.id]" (valueChange)="fix(entry.index, field.id, $event)" />
                          } @else {
                            <span class="block py-1">{{ entry.row[field.id] || '—' }}</span>
                          }
                        </td>
                      }
                    </tr>
                  } @empty {
                    <tr><td [attr.colspan]="mappedFields().length + 1" class="px-3 py-6 text-center text-muted-foreground">No errors left. Every row is ready.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <cyr-button variant="ghost" (pressed)="stepIndex.set(1)">Back</cyr-button>
              <div class="flex flex-wrap gap-2">
                @if (badRows().length) {
                  <cyr-button variant="outline" (pressed)="startImport(true)">Skip {{ badRows().length }} and import {{ rows().length - badRows().length }}</cyr-button>
                }
                <cyr-button [disabled]="!!badRows().length" (pressed)="startImport(false)">Import {{ rows().length }} contacts</cyr-button>
              </div>
            </div>
          </section>
        }
        @default {
          <section class="mt-6 grid justify-items-center gap-4 rounded-xl border border-border p-10 text-center" aria-live="polite">
            @if (progress() < 100) {
              <p class="font-medium">Importing {{ importing() }} contacts</p>
              <cyr-progress-bar class="w-full max-w-md" ariaLabel="Import progress" [value]="progress()" />
              <p class="text-sm text-muted-foreground">You can leave this page. We email you when it is done.</p>
            } @else {
              <svg lucideCircleCheck size="44" class="text-green-600 dark:text-green-400" aria-hidden="true" />
              <p class="text-lg font-semibold">{{ importing() }} contacts imported</p>
              <p class="text-sm text-muted-foreground">
                {{ duplicateText() }}
                @if (skipped()) { {{ skipped() }} rows with errors were left out. }
              </p>
              <div class="flex flex-wrap justify-center gap-2">
                @if (skipped()) {
                  <cyr-button variant="outline" (pressed)="notify('Download started', 'skipped-rows.csv')"><svg lucideDownload size="16" aria-hidden="true" />Download skipped rows</cyr-button>
                }
                <cyr-button (pressed)="reset()">Import another file</cyr-button>
              </div>
            }
          </section>
        }
      }
    </div>

    <cyr-toast [key]="key" />
  `,
})
export class DataImportBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly key = KEY;
  private readonly stepList: CyrStep[] = [
    { label: 'Upload', description: 'A CSV file' },
    { label: 'Match columns', description: 'To contact fields' },
    { label: 'Review', description: 'Fix or skip errors' },
    { label: 'Import', description: 'Done' },
  ];
  /** Only the steps already done can be opened again, and none once the import started. */
  protected readonly steps = computed<CyrStep[]>(() => this.stepList.map((step, index) => ({ ...step, disabled: index > this.stepIndex() || (this.stepIndex() === 3 && index < 3) })));
  protected readonly fieldOptions = [...FIELDS.map((field) => ({ id: field.id, name: field.name + (field.required ? ' (required)' : '') })), { id: SKIP, name: 'Do not import' }];

  protected readonly stepIndex = signal(0);
  protected readonly fileName = signal('');
  protected readonly loadError = signal('');
  protected readonly headers = signal<string[]>([]);
  private readonly table = signal<string[][]>([]);
  protected readonly mapping = signal<string[]>([]);
  protected readonly autoMatched = signal(0);
  private readonly fixes = signal<Record<string, string>>({});
  protected readonly onlyErrors = signal(false);
  protected readonly progress = signal(0);
  protected readonly importing = signal(0);
  protected readonly skipped = signal(0);
  protected readonly updatedCount = signal(0);
  protected readonly duplicates = signal('update');
  protected readonly duplicateText = computed(() => {
    const count = this.updatedCount();
    if (this.duplicates() === 'skip') return `${count} were already in your contacts and were skipped; the rest are new.`;
    if (this.duplicates() === 'create') return `${count} share an email with a contact you had; review them in Contacts, Duplicates.`;
    return `${count} matched an existing email and were updated; the rest are new.`;
  });

  protected readonly unmatched = computed(() => FIELDS.filter((field) => field.required && !this.mapping().includes(field.id)).map((field) => field.name));
  protected readonly duplicated = computed(() =>
    FIELDS.filter((field) => this.mapping().filter((id) => id === field.id).length > 1).map((field) => field.name),
  );
  protected readonly mappedFields = computed(() => FIELDS.filter((field) => this.mapping().includes(field.id)));

  protected readonly rows = computed<Row[]>(() =>
    this.table().map((cells, index) => {
      const row: Row = {};
      this.mapping().forEach((id, column) => {
        if (id !== SKIP) row[id] = this.fixes()[`${index}:${id}`] ?? cells[column] ?? '';
      });
      return row;
    }),
  );

  protected readonly badRows = computed(() => this.rows().map((row, index) => ({ row, index })).filter(({ row }) => this.mappedFields().some((field) => this.errorOf(row, field))));
  protected readonly reviewRows = computed(() =>
    this.rows()
      .map((row, index) => ({ row, index, errors: this.mappedFields().some((field) => this.errorOf(row, field)) }))
      .filter((entry) => !this.onlyErrors() || entry.errors || this.mappedFields().some((field) => this.edited(entry.index, field.id))),
  );

  protected errorOf(row: Row, field: Field): string | null {
    const value = (row[field.id] ?? '').trim();
    if (field.required && !value) return 'Required';
    return value && field.check ? field.check(value) : null;
  }

  /** A cell the user is fixing keeps its field, so it does not turn into text while typing. */
  protected edited(index: number, field: string): boolean {
    return `${index}:${field}` in this.fixes();
  }

  protected examples(column: number): string {
    return this.table()
      .slice(0, 3)
      .map((cells) => cells[column])
      .filter(Boolean)
      .join(', ') || 'Empty in the first rows';
  }

  protected load(event: FileSelectEvent): void {
    const file = event.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      this.loadError.set('That is not a CSV file. Export it as CSV from your spreadsheet first.');
      return;
    }
    void file.text().then((text) => this.read(file.name, text));
  }

  protected useSample(): void {
    this.read('contacts-sample.csv', SAMPLE);
  }

  protected setMapping(column: number, id: string): void {
    this.mapping.update((list) => list.map((value, index) => (index === column ? id : value)));
  }

  protected fix(index: number, field: string, value: string): void {
    this.fixes.update((fixes) => ({ ...fixes, [`${index}:${field}`]: value }));
  }

  protected goTo(index: number): void {
    if (index < this.stepIndex() && this.stepIndex() < 3) {
      this.stepIndex.set(index);
    }
  }

  protected startImport(skip: boolean): void {
    const bad = this.badRows().length;
    this.skipped.set(skip ? bad : 0);
    this.importing.set(this.rows().length - (skip ? bad : 0));
    this.updatedCount.set(2);
    this.progress.set(0);
    this.stepIndex.set(3);
    const timer = setInterval(() => {
      this.progress.update((value) => Math.min(100, value + 20));
      if (this.progress() >= 100) clearInterval(timer);
    }, 350);
  }

  protected reset(): void {
    this.stepIndex.set(0);
    this.headers.set([]);
    this.table.set([]);
    this.fixes.set({});
    this.loadError.set('');
  }

  protected notify(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 3000 });
  }

  private read(name: string, text: string): void {
    const [head, ...body] = parse(text);
    if (!head || !body.length) {
      this.loadError.set('The file has no rows under the column names.');
      return;
    }
    this.loadError.set('');
    this.fileName.set(name);
    this.headers.set(head);
    this.table.set(body);
    this.fixes.set({});
    const used = new Set<string>();
    const mapping = head.map((header) => {
      const match = FIELDS.find((field) => !used.has(field.id) && field.aliases.includes(header.toLowerCase().trim()));
      if (match) used.add(match.id);
      return match?.id ?? SKIP;
    });
    this.mapping.set(mapping);
    this.autoMatched.set(used.size);
    this.stepIndex.set(1);
  }
}
