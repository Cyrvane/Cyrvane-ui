import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Injector,
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import {
  cyrFieldDisabledStateClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputVariantClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import {
  type CyrPortal,
  cyrAttachPortal,
  cyrFloatInModal,
  cyrListenOverlay,
  cyrNextLayer,
  cyrOverlayContains,
  cyrPlaceOverlay,
} from '../overlay/overlay';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import {
  isLabelFloated,
  resolveFieldLabelClass,
  resolveFieldLabelControlHeight,
  resolveFieldLabelShellClass,
  resolveFieldLabelSize,
  resolveFieldLabelTriggerExtras,
  resolveVisiblePlaceholder,
} from '../utils/field-label';
import {
  type InputSize,
  type InputVariant,
  type LabelType,
  type MotionOptions,
  type CyrAppendToTarget,
} from '../utils/models';
import {
  type DatePickerButtonBarTemplateContext,
  type DatePickerDataType,
  type DatePickerDateMeta,
  type DatePickerDateTemplateContext,
  type DatePickerDecadeTemplateContext,
  type DatePickerDisabledDateTemplateContext,
  type DatePickerHourFormat,
  type DatePickerIconDisplay,
  type DatePickerInputIconTemplateContext,
  type DatePickerMonthChangeEvent,
  type DatePickerResponsiveOptions,
  type DatePickerSelectionMode,
  type DatePickerView,
  type DatePickerYearChangeEvent,
} from './datepicker.models';

interface CalendarCell {
  date: Date;
  iso: string;
  day: number;
  inMonth: boolean;
  today: boolean;
  selected: boolean;
  inRange: boolean;
  selectable: boolean;
  ariaLabel: string;
  meta: DatePickerDateMeta;
}

interface CalendarWeek {
  weekNumber: number;
  cells: CalendarCell[];
}

interface CalendarMonthView {
  iso: string;
  title: string;
  weeks: CalendarWeek[];
}

interface MonthCell {
  index: number;
  year: number;
  label: string;
  selected: boolean;
  disabled: boolean;
}

interface YearCell {
  year: number;
  selected: boolean;
  disabled: boolean;
}

interface WeekdayHeader {
  short: string;
  long: string;
}

type TimePart = 'hour' | 'minute' | 'second';

let datepickerSequence = 0;

/** What a value is made of. `undefined` when it is empty. */
function dataTypeOf(value: unknown): DatePickerDataType | undefined {
  const first: unknown = Array.isArray(value) ? value.find((item) => item !== null && item !== undefined && item !== '') : value;
  if (first instanceof Date) {
    return 'date';
  }
  return typeof first === 'string' && first.length > 0 ? 'string' : undefined;
}

type MaskToken = 'dd' | 'mm' | 'yy' | 'yyyy';

interface MaskSegment {
  token: MaskToken;
  separator: string;
}

/** Text of the field with the mask: what each segment has, and the segment and digit where the caret is. */
interface MaskState {
  parts: string[];
  index: number;
  offset: number;
}

@Component({
  selector: 'cyr-datepicker',
  exportAs: 'cyrDatepicker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: {
    class: 'block cyr-chrome',
    '[class.w-full]': 'resolvedFluid()',
  },
  template: `
    <div #root [class]="shellClass()">
      @if (label().length > 0) {
        <label [id]="labelId" [class]="computedLabelClass()" [attr.for]="resolvedId()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</label>
      }

      <div #anchor class="flex w-full items-stretch">
        <div [class]="fieldClasses()" (click)="focus()">
          <input
            #inputEl
            [id]="resolvedId()"
            [attr.name]="resolvedName()"
            type="text"
            role="combobox"
            autocomplete="off"
            aria-autocomplete="none"
            aria-haspopup="dialog"
            [attr.aria-expanded]="isExpanded()"
            [attr.aria-controls]="ariaControlsAttr()"
            [attr.aria-label]="ariaLabel()"
            [attr.aria-labelledby]="resolvedAriaLabelledBy()"
            [attr.aria-describedby]="resolvedAriaDescribedBy()"
            [attr.aria-invalid]="ariaInvalidAttr()"
            [attr.aria-required]="ariaRequiredAttr()"
            [attr.placeholder]="visiblePlaceholder()"
            [attr.tabindex]="tabindexAttr()"
            [attr.size]="inputSizeAttr()"
            [attr.minlength]="minlengthAttr()"
            [attr.maxlength]="maxlengthAttr()"
            [attr.pattern]="patternAttr()"
            [attr.step]="stepAttr()"
            [attr.autofocus]="autofocusAttr()"
            [disabled]="isDisabled()"
            [readOnly]="readonlyInput()"
            [required]="isRequired()"
            [value]="inputText()"
            [class]="inputClasses()"
            (input)="handleInput($event)"
            (keydown)="onInputKeydown($event)"
            (focus)="handleFocus($event)"
            (blur)="handleBlur($event)"
          />

          @if (shouldShowClear() || showInputIcon()) {
            <div class="absolute top-1/2 end-2 flex -translate-y-1/2 items-center gap-ui-1">
              @if (shouldShowClear()) {
                <button
                  type="button"
                  tabindex="-1"
                  class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                  [attr.aria-label]="texts().common.clear"
                  (click)="clearValue($event)"
                >
                  @if (clearIconTemplate(); as clearTpl) {
                    <ng-container *ngTemplateOutlet="clearTpl" />
                  } @else {
                    <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
                  }
                </button>
              }
              @if (showInputIcon()) {
                <button
                  type="button"
                  class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                  [attr.aria-label]="resolvedIconAriaLabel()"
                  [disabled]="isDisabled()"
                  (click)="openFromIcon($event)"
                >
                  <ng-container *ngTemplateOutlet="iconMarkup" />
                </button>
              }
            </div>
          }
        </div>

        @if (showTriggerButton()) {
          <button
            type="button"
            class="-ms-px inline-flex shrink-0 cursor-pointer items-center justify-center rounded-e-md border border-input bg-muted shadow-field px-ui-3 text-foreground hover:bg-accent focus-visible:z-10 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50"
            [attr.aria-label]="resolvedIconAriaLabel()"
            [attr.aria-expanded]="isExpanded()"
            [attr.aria-controls]="ariaControlsAttr()"
            [disabled]="isDisabled()"
            (click)="openFromIcon($event)"
          >
            <ng-container *ngTemplateOutlet="iconMarkup" />
          </button>
        }
      </div>

      @if (inline() || (open() && !portalMode())) {
        <div #inlineHost [class]="inlinePanelHostClass()" [style.z-index]="inline() ? null : computedZIndex()">
          <ng-container *ngTemplateOutlet="calendarPanel" />
        </div>
      }

      <span class="sr-only" aria-live="polite">{{ liveMessage() }}</span>
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }

    <ng-template #iconMarkup>
      @if (inputIconTemplate(); as inputIconTpl) {
        <ng-container *ngTemplateOutlet="inputIconTpl; context: inputIconContext()" />
      } @else if (triggerIconTemplate(); as triggerTpl) {
        <ng-container *ngTemplateOutlet="triggerTpl" />
      } @else {
        <cyr-builtin-icon [icon]="icon()" fallback="calendar" />
      }
    </ng-template>

    <ng-template #calendarPanel>
      <div
        #panel
        data-calendar-panel
        [id]="panelId"
        tabindex="-1"
        [attr.role]="panelRole()"
        [attr.aria-modal]="panelModalAttr()"
        [attr.aria-label]="chooseDateLabel()"
        [attr.aria-disabled]="isDisabled() || null"
        [attr.data-motion-disabled]="isMotionDisabled()"
        [class]="panelClasses()"
        [style.z-index]="computedZIndex()"
        [style.--ui-datepicker-month]="monthWidth()"
        [style.--ui-datepicker-duration]="motionDuration()"
        [style.--ui-datepicker-easing]="motionEasing()"
        (keydown)="onPanelKeydown($event)"
        (focusout)="handlePanelBlur($event)"
      >
        @if (headerTemplate(); as headerTpl) {
          <ng-container *ngTemplateOutlet="headerTpl" />
        } @else if (!timeOnly()) {
          <div class="mb-ui-3 flex items-center justify-between gap-ui-2">
            <button
              type="button"
              class="inline-flex size-ui-control-sm shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-accent"
              [attr.aria-label]="previousAriaLabel()"
              [disabled]="isDisabled()"
              (click)="shiftHeader($event, -1)"
            >
              @if (previousIconTemplate(); as prevTpl) {
                <ng-container *ngTemplateOutlet="prevTpl" />
              } @else {
                <cyr-builtin-icon [icon]="previousIcon()" fallback="chevron-left" />
              }
            </button>
            <button
              type="button"
              class="min-w-0 flex-1 cursor-pointer truncate rounded-md px-ui-2 py-ui-1 text-center font-ui first-letter:uppercase hover:bg-accent"
              [attr.aria-label]="headerLabel() + ', ' + headerActionLabel()"
              [disabled]="isDisabled()"
              (click)="drillHeader($event)"
            >
              {{ headerLabel() }}
            </button>
            <button
              type="button"
              class="inline-flex size-ui-control-sm shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-accent"
              [attr.aria-label]="nextAriaLabel()"
              [disabled]="isDisabled()"
              (click)="shiftHeader($event, 1)"
            >
              @if (nextIconTemplate(); as nextTpl) {
                <ng-container *ngTemplateOutlet="nextTpl" />
              } @else {
                <cyr-builtin-icon [icon]="nextIcon()" fallback="chevron-right" />
              }
            </button>
          </div>
        }

        @if (!timeOnly() && currentView() === 'date') {
          <div data-calendar-days class="flex flex-wrap justify-center gap-ui-4">
            @for (month of monthViews(); track month.iso) {
              <div [class]="monthClass()">
                @if (effectiveMonthCount() > 1) {
                  <div class="mb-ui-2 text-center text-ui font-ui first-letter:uppercase">{{ month.title }}</div>
                }
                <div data-date-grid role="grid" [attr.aria-label]="month.title">
                  <div [class]="gridClass()" role="row">
                    @if (showWeek()) {
                      <span class="text-center text-ui-xs text-muted-foreground" aria-hidden="true"></span>
                    }
                    @for (weekday of weekdayHeaders(); track weekday.long) {
                      <span role="columnheader" class="text-center text-ui-xs text-muted-foreground">
                        <abbr class="no-underline" [attr.title]="weekday.long">{{ weekday.short }}</abbr>
                      </span>
                    }
                  </div>
                  @for (week of month.weeks; track $index) {
                    <div [class]="gridClass()" role="row">
                      @if (showWeek()) {
                        <span role="rowheader" class="flex items-center justify-center text-ui-xs text-muted-foreground">
                          {{ week.weekNumber }}
                        </span>
                      }
                      @for (cell of week.cells; track cell.iso) {
                        @if (!cell.inMonth && !showOtherMonths()) {
                          <span class="h-ui-control-sm"></span>
                        } @else {
                          <button
                            type="button"
                            role="gridcell"
                            [attr.data-date]="cell.iso"
                            [attr.aria-label]="cell.ariaLabel"
                            [attr.aria-selected]="cell.selected"
                            [attr.aria-disabled]="disabledAttr(cell)"
                            [disabled]="isDisabled()"
                            [class]="dayClass(cell)"
                            (click)="selectDate(cell.date, $event)"
                          >
                            @if (!cell.selectable && disabledDateTemplate(); as disabledTpl) {
                              <ng-container *ngTemplateOutlet="disabledTpl; context: disabledDateContext(cell)" />
                            } @else if (dateTemplate(); as dateTpl) {
                              <ng-container *ngTemplateOutlet="dateTpl; context: dateContext(cell)" />
                            } @else {
                              {{ cell.day }}
                            }
                          </button>
                        }
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }

        @if (!timeOnly() && currentView() === 'month') {
          <div
            data-month-grid
            class="grid max-w-full auto-rows-fr grid-cols-3 gap-ui-2"
            role="grid"
            [attr.aria-label]="texts().datepicker.months"
            [style.width.px]="lockedSize()?.width"
            [style.height.px]="lockedSize()?.height"
          >
            @for (monthCell of monthCells(); track monthCell.index) {
              <button
                type="button"
                role="gridcell"
                [attr.data-month]="monthCell.year + '-' + monthCell.index"
                [attr.aria-selected]="monthCell.selected"
                [attr.aria-disabled]="monthCell.disabled"
                [disabled]="isDisabled()"
                [class]="choiceClass(monthCell.selected, monthCell.disabled)"
                (click)="selectMonth(monthCell.index, monthCell.year, $event)"
              >
                {{ monthCell.label }}
              </button>
            }
          </div>
        }

        @if (!timeOnly() && currentView() === 'year') {
          @if (decadeTemplate(); as decadeTpl) {
            <ng-container *ngTemplateOutlet="decadeTpl; context: decadeContext()" />
          } @else {
            <div
              data-year-grid
              class="grid max-w-full auto-rows-fr grid-cols-3 gap-ui-2"
              role="grid"
              [attr.aria-label]="headerLabel()"
              [style.width.px]="lockedSize()?.width"
              [style.height.px]="lockedSize()?.height"
            >
              @for (yearCell of yearCells(); track yearCell.year) {
                <button
                  type="button"
                  role="gridcell"
                  [attr.data-year]="yearCell.year"
                  [attr.aria-selected]="yearCell.selected"
                  [attr.aria-disabled]="yearCell.disabled"
                  [disabled]="isDisabled()"
                  [class]="choiceClass(yearCell.selected, yearCell.disabled)"
                  (click)="selectYear(yearCell.year, $event)"
                >
                  {{ yearCell.year }}
                </button>
              }
            </div>
          }
        }

        @if (showTime() || timeOnly()) {
          <div class="flex items-center justify-center gap-ui-2" [class.mt-ui-3]="!timeOnly()">
            <div class="flex flex-col items-center gap-ui-1">
              <button type="button" class="rounded-md px-ui-2 py-ui-1 hover:bg-accent" [attr.aria-label]="texts().datepicker.nextHour" [disabled]="isDisabled()" (click)="adjustTime('hour', 1, $event)">
                @if (incrementIconTemplate(); as incTpl) {
                  <ng-container *ngTemplateOutlet="incTpl" />
                } @else {
                  <cyr-builtin-icon [icon]="incrementIcon()" fallback="chevron-up" />
                }
              </button>
              <span class="min-w-8 text-center font-ui">{{ displayHour() }}</span>
              <button type="button" class="rounded-md px-ui-2 py-ui-1 hover:bg-accent" [attr.aria-label]="texts().datepicker.previousHour" [disabled]="isDisabled()" (click)="adjustTime('hour', -1, $event)">
                @if (decrementIconTemplate(); as decTpl) {
                  <ng-container *ngTemplateOutlet="decTpl" />
                } @else {
                  <cyr-builtin-icon [icon]="decrementIcon()" fallback="chevron-down" />
                }
              </button>
            </div>
            <span aria-hidden="true">{{ timeSeparator() }}</span>
            <div class="flex flex-col items-center gap-ui-1">
              <button type="button" class="rounded-md px-ui-2 py-ui-1 hover:bg-accent" [attr.aria-label]="texts().datepicker.nextMinute" [disabled]="isDisabled()" (click)="adjustTime('minute', 1, $event)">
                @if (incrementIconTemplate(); as incTplMin) {
                  <ng-container *ngTemplateOutlet="incTplMin" />
                } @else {
                  <cyr-builtin-icon [icon]="incrementIcon()" fallback="chevron-up" />
                }
              </button>
              <span class="min-w-8 text-center font-ui">{{ displayMinute() }}</span>
              <button type="button" class="rounded-md px-ui-2 py-ui-1 hover:bg-accent" [attr.aria-label]="texts().datepicker.previousMinute" [disabled]="isDisabled()" (click)="adjustTime('minute', -1, $event)">
                @if (decrementIconTemplate(); as decTplMin) {
                  <ng-container *ngTemplateOutlet="decTplMin" />
                } @else {
                  <cyr-builtin-icon [icon]="decrementIcon()" fallback="chevron-down" />
                }
              </button>
            </div>
            @if (showSeconds()) {
              <span aria-hidden="true">{{ timeSeparator() }}</span>
              <div class="flex flex-col items-center gap-ui-1">
                <button type="button" class="rounded-md px-ui-2 py-ui-1 hover:bg-accent" [attr.aria-label]="texts().datepicker.nextSecond" [disabled]="isDisabled()" (click)="adjustTime('second', 1, $event)">
                  @if (incrementIconTemplate(); as incTplSec) {
                    <ng-container *ngTemplateOutlet="incTplSec" />
                  } @else {
                    <cyr-builtin-icon [icon]="incrementIcon()" fallback="chevron-up" />
                  }
                </button>
                <span class="min-w-8 text-center font-ui">{{ displaySecond() }}</span>
                <button type="button" class="rounded-md px-ui-2 py-ui-1 hover:bg-accent" [attr.aria-label]="texts().datepicker.previousSecond" [disabled]="isDisabled()" (click)="adjustTime('second', -1, $event)">
                  @if (decrementIconTemplate(); as decTplSec) {
                    <ng-container *ngTemplateOutlet="decTplSec" />
                  } @else {
                    <cyr-builtin-icon [icon]="decrementIcon()" fallback="chevron-down" />
                  }
                </button>
              </div>
            }
            @if (hourFormat() === '12') {
              <button type="button" class="rounded-md px-ui-2 py-ui-1 font-ui hover:bg-accent" [attr.aria-label]="meridiemLabel()" [disabled]="isDisabled()" (click)="toggleMeridiem($event)">
                {{ meridiemLabel() }}
              </button>
            }
          </div>
        }

        @if (showButtonBar()) {
          @if (buttonBarTemplate(); as barTpl) {
            <div class="mt-ui-3 border-t border-border pt-ui-3">
              <ng-container *ngTemplateOutlet="barTpl; context: buttonBarContext()" />
            </div>
          } @else {
            <div class="mt-ui-3 flex justify-between gap-ui-2 border-t border-border pt-ui-3">
              <button type="button" class="rounded-md px-ui-2 py-ui-1 text-ui hover:bg-accent" [disabled]="isDisabled()" (click)="selectToday($event)">{{ texts().datepicker.today }}</button>
              <button type="button" class="rounded-md px-ui-2 py-ui-1 text-ui hover:bg-accent" [disabled]="isDisabled()" (click)="clearValue($event)">{{ texts().common.clear }}</button>
            </div>
          }
        }

        @if (footerTemplate(); as footerTpl) {
          <div class="mt-ui-3">
            <ng-container *ngTemplateOutlet="footerTpl" />
          </div>
        }
      </div>
    </ng-template>
  `,
  styles: `
    @keyframes cyr-datepicker-enter {
      from {
        opacity: 0;
        scale: 0.98;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    .cyr-datepicker-panel:not([data-motion-disabled='true']) {
      animation: cyr-datepicker-enter var(--ui-datepicker-duration, 120ms)
        var(--ui-datepicker-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-datepicker-panel {
        animation: none;
      }
    }
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrDatepickerComponent),
      multi: true,
    },
  ],
})
export class CyrDatepickerComponent<TValue = string>
  implements ControlValueAccessor, AfterViewInit
{
  readonly value = model<TValue>('' as TValue);
  readonly label = input('');
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly inputSize = input<number | null | undefined>(undefined);
  readonly pattern = input<string | readonly RegExp[] | null | undefined>(undefined);
  readonly min = input<Date | Date[] | null | undefined>(undefined);
  readonly max = input<Date | Date[] | null | undefined>(undefined);
  readonly step = input<number | null | undefined>(undefined);
  readonly minlength = input<number | null | undefined>(undefined);
  readonly maxlength = input<number | null | undefined>(undefined);
  readonly iconDisplay = input<DatePickerIconDisplay>('button');
  readonly inputId = input<string | undefined>(undefined);
  readonly placeholder = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly iconAriaLabel = input<string | undefined>(undefined);
  readonly dateFormat = input('dd/mm/yyyy');
  readonly multipleSeparator = input(', ');
  readonly rangeSeparator = input(' - ');
  readonly inline = input(false, { transform: booleanAttribute });
  readonly showOtherMonths = input(true, { transform: booleanAttribute });
  readonly selectOtherMonths = input(true, { transform: booleanAttribute });
  readonly showIcon = input(false, { transform: booleanAttribute });
  readonly icon = input<string | undefined>(undefined);
  readonly clearIcon = input<string | undefined>(undefined);
  readonly previousIcon = input<string | undefined>(undefined);
  readonly nextIcon = input<string | undefined>(undefined);
  readonly incrementIcon = input<string | undefined>(undefined);
  readonly decrementIcon = input<string | undefined>(undefined);
  readonly readonlyInput = input(false, { transform: booleanAttribute });
  readonly shortYearCutoff = input<number | string | undefined>(undefined);
  readonly hourFormat = input<DatePickerHourFormat>('24');
  readonly timeOnly = input(false, { transform: booleanAttribute });
  readonly stepHour = input(1, { transform: numberAttribute });
  readonly stepMinute = input(1, { transform: numberAttribute });
  readonly stepSecond = input(1, { transform: numberAttribute });
  readonly showSeconds = input(false, { transform: booleanAttribute });
  readonly showOnFocus = input(true, { transform: booleanAttribute });
  readonly showWeek = input(false, { transform: booleanAttribute });
  readonly startWeekFromFirstDayOfYear = input(false, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  /**
   * Whether the value is made of dates or is text written with `dateFormat`. Without it the value stays as it is:
   * text while it is text (also an empty one), and dates when it starts as `null`, `undefined` or `[]`.
   */
  readonly dataType = input<DatePickerDataType | undefined>(undefined);
  readonly selectionMode = input<DatePickerSelectionMode>('single');
  readonly maxDateCount = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => {
      if (typeof value === 'number') {
        return value;
      }
      if (typeof value === 'string' && value.length > 0) {
        return Number(value);
      }
      return undefined;
    },
  });
  readonly showButtonBar = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly keepInvalid = input(false, { transform: booleanAttribute });
  readonly hideOnDateTimeSelect = input(true, { transform: booleanAttribute });
  readonly touchUI = input(false, { transform: booleanAttribute });
  readonly timeSeparator = input(':');
  readonly focusTrap = input(true, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => {
      if (typeof value === 'number') {
        return value;
      }
      if (typeof value === 'string' && value.length > 0) {
        return Number(value);
      }
      return undefined;
    },
  });
  readonly minDate = input<Date | null | undefined>(undefined);
  readonly maxDate = input<Date | null | undefined>(undefined);
  readonly disabledDates = input<Date[] | undefined>(undefined);
  readonly disabledDays = input<number[] | undefined>(undefined);
  readonly showTime = input(false, { transform: booleanAttribute });
  readonly responsiveOptions = input<DatePickerResponsiveOptions[] | undefined>(undefined);
  readonly numberOfMonths = input(1, { transform: numberAttribute });
  readonly firstDayOfWeek = input(1, { transform: numberAttribute });
  readonly view = input<DatePickerView>('date');
  readonly defaultDate = input<Date | null | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly motionOptions = input<MotionOptions | undefined>(undefined);

  readonly onFocus = output<Event>();
  readonly onBlur = output<Event>();
  readonly onClose = output<HTMLElement>();
  readonly onSelect = output<Date>();
  readonly onClear = output<TValue>();
  readonly onInput = output<string>();
  readonly onTodayClick = output<Date>();
  readonly onClearClick = output<TValue>();
  readonly onMonthChange = output<DatePickerMonthChangeEvent>();
  readonly onYearChange = output<DatePickerYearChangeEvent>();
  readonly onClickOutside = output<Event>();
  readonly onShow = output<HTMLElement>();

  readonly dateTemplate = contentChild<TemplateRef<DatePickerDateTemplateContext>>('date');
  readonly headerTemplate = contentChild<TemplateRef<void>>('header');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly disabledDateTemplate =
    contentChild<TemplateRef<DatePickerDisabledDateTemplateContext>>('disableddate');
  readonly decadeTemplate = contentChild<TemplateRef<DatePickerDecadeTemplateContext>>('decade');
  readonly previousIconTemplate = contentChild<TemplateRef<void>>('previousicon');
  readonly nextIconTemplate = contentChild<TemplateRef<void>>('nexticon');
  readonly triggerIconTemplate = contentChild<TemplateRef<void>>('triggericon');
  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');
  readonly decrementIconTemplate = contentChild<TemplateRef<void>>('decrementicon');
  readonly incrementIconTemplate = contentChild<TemplateRef<void>>('incrementicon');
  readonly inputIconTemplate =
    contentChild<TemplateRef<DatePickerInputIconTemplateContext>>('inputicon');
  readonly buttonBarTemplate =
    contentChild<TemplateRef<DatePickerButtonBarTemplateContext>>('buttonbar');

  private readonly rootElement = viewChild<ElementRef<HTMLElement>>('root');
  private readonly anchorElement = viewChild<ElementRef<HTMLElement>>('anchor');
  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly panelElement = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly inlineHost = viewChild<ElementRef<HTMLElement>>('inlineHost');
  private readonly calendarTemplate = viewChild<TemplateRef<void>>('calendarPanel');

  private readonly viewContainer = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(CyrI18n);
  protected readonly texts = this.i18n.texts;

  private readonly instanceId = ++datepickerSequence;
  readonly panelId = `cyr-datepicker-panel-${this.instanceId}`;
  readonly labelId = `cyr-datepicker-label-${this.instanceId}`;
  readonly helpTextId = `cyr-datepicker-help-${this.instanceId}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  private readonly generatedId = `cyr-datepicker-${this.instanceId}`;

  readonly open = signal(false);
  readonly currentView = signal<DatePickerView>(this.view());
  /** Size of the day calendar: the month and year views keep it so the panel does not jump. */
  readonly lockedSize = signal<{ width: number; height: number } | null>(null);
  readonly visibleMonth = signal(this.startOfMonth(this.initialVisibleDate()));
  readonly decadeStart = signal(this.initialDecade());
  readonly focusedDate = signal<Date | null>(null);
  readonly liveMessage = signal('');
  private readonly focused = signal(false);
  private readonly draftText = signal('');
  /** The draft has something typed that the value may not have yet. */
  private typed = false;
  /** Whether the last value with something was dates or text: an emptied field goes on with the same. */
  private lastDataType: DatePickerDataType | undefined;
  private readonly formDisabled = signal(false);
  private readonly layerIndex = signal(0);
  private readonly viewportWidth = signal(0);

  private portal: CyrPortal<void> | undefined;
  private stopListening: (() => void) | undefined;
  private announcedOpen = false;
  private pendingShowFocus = false;
  private pendingFocus: ReturnType<typeof setTimeout> | undefined;

  private cvaChange: (value: TValue) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  private readonly onViewport = (): void => {
    this.viewportWidth.set(window.innerWidth);
    if (this.open() && this.portalMode()) {
      this.positionPortal();
    }
  };

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly resolvedFluid = computed(() => {
    const value = this.fluid();
    if (value !== undefined) {
      return value;
    }
    return false;
  });
  readonly portalMode = computed(() => {
    const target = this.appendTo();
    if (target === 'self' || target === undefined || target === null) {
      return false;
    }
    return true;
  });
  readonly isExpanded = computed(() => this.inline() || this.open());
  readonly effectiveMonthCount = computed(() => this.resolveMonthCount());
  readonly selectionList = computed(() => this.selectionDates());
  readonly formattedValue = computed(() => this.formatSelection(this.selectionList()));
  readonly inputText = computed(() => {
    if (this.focused()) {
      return this.draftText();
    }
    return this.formattedValue();
  });
  readonly hasValue = computed(() => {
    if (this.selectionList().length > 0) {
      return true;
    }
    const current: unknown = this.value();
    if (this.keepInvalid() && typeof current === 'string' && current.length > 0) {
      return true;
    }
    return false;
  });
  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));
  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused() || this.open(), this.hasValue()),
  );
  readonly visiblePlaceholder = computed(() =>
    resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder() ?? this.defaultPlaceholder()),
  );
  readonly shellClass = computed(() =>
    resolveFieldLabelShellClass({
      labelType: this.labelType(),
      size: this.labelSize(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
    }),
  );
  readonly computedLabelClass = computed(() =>
    resolveFieldLabelClass({
      labelType: this.labelType(),
      floated: this.floated(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
      hasIconLeft: false,
    }),
  );
  readonly shouldShowClear = computed(
    () => this.showClear() && !this.isDisabled() && !this.readonlyInput() && this.hasValue(),
  );
  readonly showInputIcon = computed(() => this.showIcon() && this.iconDisplay() === 'input');
  readonly showTriggerButton = computed(() => this.showIcon() && this.iconDisplay() === 'button');
  readonly chooseDateLabel = computed(() => {
    const formatted = this.formattedValue();
    if (formatted.length > 0) {
      return cyrFormat(this.texts().datepicker.chooseWithValue, formatted);
    }
    return this.texts().datepicker.choose;
  });
  readonly weekdayHeaders = computed(() => this.buildWeekdayHeaders());
  readonly monthViews = computed(() => this.buildMonthViews());
  readonly monthCells = computed(() => this.buildMonthCells());
  readonly yearCells = computed(() => this.buildYearCells());
  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedId;
  });
  readonly resolvedName = computed<string | null>(() => {
    const raw = this.name();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
  });
  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const explicit = this.ariaLabelledBy();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    if (this.label().length > 0) {
      return this.labelId;
    }
    return null;
  });
  readonly resolvedIconAriaLabel = computed(() => {
    const custom = this.iconAriaLabel();
    if (custom !== undefined) {
      return custom;
    }
    return this.chooseDateLabel();
  });
  readonly ariaControlsAttr = computed<string | null>(() => {
    if (this.isExpanded()) {
      return this.panelId;
    }
    return null;
  });
  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    return joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
    );
  });

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });
  readonly ariaRequiredAttr = computed<boolean | null>(() => {
    if (this.isRequired()) {
      return true;
    }
    return null;
  });
  readonly tabindexAttr = computed<number | null>(() => {
    const value = this.tabindex();
    if (value !== undefined) {
      return value;
    }
    return null;
  });
  readonly inputSizeAttr = computed<number | null>(() => {
    const value = this.inputSize();
    if (value !== undefined && value !== null) {
      return value;
    }
    return null;
  });
  readonly minlengthAttr = computed<number | null>(() => {
    const value = this.minlength();
    if (value !== undefined && value !== null) {
      return value;
    }
    return null;
  });
  readonly maxlengthAttr = computed<number | null>(() => {
    const value = this.maxlength();
    if (value !== undefined && value !== null) {
      return value;
    }
    return null;
  });
  readonly patternAttr = computed<string | null>(() => {
    const value = this.pattern();
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
    return null;
  });
  readonly stepAttr = computed<number | null>(() => {
    const value = this.step();
    if (value !== undefined && value !== null) {
      return value;
    }
    return null;
  });
  readonly autofocusAttr = computed<string | null>(() => {
    if (this.autofocus()) {
      return '';
    }
    return null;
  });
  readonly fieldClasses = computed(() => {
    const variantKey = this.resolvedVariant();
    const sizeKey = this.labelSize();
    const labelType = this.labelType();
    const isInset = labelType === 'inset';
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    let disabledClass = '';
    if (this.isDisabled()) {
      disabledClass = cyrFieldDisabledStateClass;
    }
    const triggerExtras = resolveFieldLabelTriggerExtras(labelType, sizeKey);
    return cn(
      'relative flex min-w-0 flex-1 cursor-text items-center rounded-md text-foreground',
      isInset
        ? 'border-0 bg-transparent shadow-none'
        : 'border focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25',
      isInset ? '' : cyrInputVariantClass[variantKey],
      labelType === 'in' ? '' : resolveFieldLabelControlHeight(sizeKey),
      invalidClass,
      disabledClass,
      triggerExtras,
      // With a calendar button, field and button form a single control.
      this.showTriggerButton() ? 'rounded-e-none focus-within:z-10' : '',
    );
  });
  readonly inputClasses = computed(() => {
    const labelType = this.labelType();
    let padding = 'px-ui-3';
    if (this.shouldShowClear() && this.showInputIcon()) {
      padding = 'pr-16 pl-ui-3';
    } else if (this.shouldShowClear() || this.showInputIcon()) {
      padding = 'pr-10 pl-ui-3';
    }
    let inPad = '';
    if (labelType === 'in') {
      inPad = 'pt-6';
    }
    return cn(
      'h-full w-full cursor-text bg-transparent text-ui text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
      padding,
      inPad,
    );
  });
  readonly computedZIndex = computed<number | null>(() => {
    if (!this.autoZIndex()) {
      if (this.baseZIndex() > 0) {
        return this.baseZIndex();
      }
      return null;
    }
    return this.baseZIndex() + this.layerIndex();
  });
  readonly isMotionDisabled = computed(() => {
    const motion = this.motionOptions();
    if (motion === undefined) {
      return false;
    }
    return motion.disabled === true;
  });
  readonly motionDuration = computed<string | null>(() => {
    const motion = this.motionOptions();
    if (motion === undefined || motion.duration === undefined) {
      return null;
    }
    return motion.duration;
  });
  readonly motionEasing = computed<string | null>(() => {
    const motion = this.motionOptions();
    if (motion === undefined || motion.easing === undefined) {
      return null;
    }
    return motion.easing;
  });

  readonly inputIconContext = computed<DatePickerInputIconTemplateContext>(() => ({
    clickCallback: (event: Event) => {
      this.openFromIcon(event);
    },
  }));
  readonly buttonBarContext = computed<DatePickerButtonBarTemplateContext>(() => ({
    todayCallback: (event: Event) => {
      this.selectToday(event);
    },
    clearCallback: (event: Event) => {
      this.clearValue(event);
    },
  }));

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.viewportWidth.set(window.innerWidth);
      window.addEventListener('resize', this.onViewport);
    }

    effect(() => {
      this.currentView.set(this.view());
    });

    effect(() => {
      this.lastDataType = dataTypeOf(this.value()) ?? this.lastDataType;
    });

    // Inside a modal dialog the calendar hanging below the field would stretch the dialog: it
    // floats over it. Placed again when it opens and when its view (days, months, years) changes.
    effect(() => {
      const host = this.inlineHost();
      this.currentView();
      this.visibleMonth();
      if (host !== undefined && !this.inline()) {
        afterNextRender(() => this.floatInline(), { injector: this.injector });
      }
    });

    effect(() => {
      const opened = this.open();
      const inlineMode = this.inline();
      const portal = this.portalMode();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      if (!opened || inlineMode) {
        this.announcedOpen = false;
        this.unbindOutside();
        this.unmountPortal();
        return;
      }
      this.bindOutside();
      if (portal) {
        this.mountPortal();
      } else {
        this.unmountPortal();
      }
      if (this.announcedOpen) {
        return;
      }
      this.announcedOpen = true;
      const focusGrid = this.pendingShowFocus;
      this.pendingShowFocus = false;
      setTimeout(() => {
        const panel = this.activePanel();
        if (panel !== undefined) {
          this.onShow.emit(panel);
        }
        if (!focusGrid) {
          return;
        }
        const focusTarget = this.focusedDate();
        if (focusTarget !== null) {
          this.focusCell(focusTarget);
        }
      }, 0);
    });

    this.destroyRef.onDestroy(() => {
      if (isPlatformBrowser(this.platformId)) {
        window.removeEventListener('resize', this.onViewport);
      }
      if (this.pendingFocus !== undefined) {
        clearTimeout(this.pendingFocus);
      }
      this.unbindOutside();
      this.unmountPortal();
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autofocus()) {
      this.focus();
    }
  }

  focus(): void {
    const inputRef = this.inputElement();
    if (inputRef === undefined) {
      return;
    }
    inputRef.nativeElement.focus();
  }

  handleFocus(event: FocusEvent): void {
    this.focused.set(true);
    this.draftText.set(this.formattedValue());
    this.typed = false;
    this.onFocus.emit(event);
    if (this.showOnFocus() && !this.inline() && !this.isDisabled() && !this.restoringFocus) {
      this.openPanel(false);
    }
  }

  handleBlur(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && cyrOverlayContains([this.activePanel()], next)) {
      // The calendar goes on from the typed date.
      this.commitDraft(event);
      return;
    }
    this.leaveField(event);
  }

  /** The focus leaves the calendar: for another element, or for none when the press lands on the page. */
  handlePanelBlur(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node) {
      if (next !== this.inputElement()?.nativeElement && !cyrOverlayContains([this.activePanel()], next)) {
        this.leaveField(event);
      }
      return;
    }
    const from = event.target;
    if (!(from instanceof HTMLElement)) {
      return;
    }
    setTimeout(() => {
      if (this.isFocusWithin()) {
        return;
      }
      const active = this.activeElement();
      if (!from.isConnected) {
        // The view changed and the cell with the focus is gone: the calendar keeps the keyboard.
        if (this.isExpanded() && (active === null || active === this.document.body)) {
          this.activePanel()?.focus({ preventScroll: true });
        }
      } else if (this.inline()) {
        // A floating calendar closes with the press outside, and the field is left then.
        this.leaveField(event);
      }
    }, 0);
  }

  /** The focus is in the input or in the calendar. */
  private isFocusWithin(): boolean {
    const input = this.inputElement()?.nativeElement;
    const active = this.activeElement();
    return active !== null && (active === input || cyrOverlayContains([this.activePanel()], active));
  }

  /** The element with the focus, also when the field is inside a shadow root. */
  private activeElement(): Element | null {
    const root = this.hostRef.nativeElement.getRootNode();
    return root instanceof ShadowRoot ? root.activeElement : this.document.activeElement;
  }

  /** The focus is no longer in the field nor in its calendar. */
  private leaveField(event: Event): void {
    const text = this.draftText();
    if (!this.commitDraft(event)) {
      if (this.keepInvalid() && this.resolvedDataType() === 'string') {
        const invalidValue = text as unknown as TValue;
        this.value.set(invalidValue);
        this.cvaChange(invalidValue);
      } else {
        this.draftText.set(this.formattedValue());
      }
      this.typed = false;
    }
    const wasFocused = this.focused();
    this.focused.set(false);
    this.cvaTouched();
    if (wasFocused) {
      this.onBlur.emit(event);
    }
  }

  /**
   * Takes what is typed as it is, also without the parts of the time that typing waits for.
   * False when the text is not a date that can be picked.
   */
  private commitDraft(event: Event): boolean {
    if (!this.typed) {
      return true;
    }
    const dates = this.parseAllowedText(this.draftText());
    if (dates === null) {
      return false;
    }
    if (this.formatSelection(dates) !== this.formattedValue()) {
      this.applySelection(dates, event, false);
    }
    this.draftText.set(this.formattedValue());
    this.typed = false;
    return true;
  }

  handleInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-datepicker esperaba un HTMLInputElement.');
    }
    const segments = this.maskSegments();
    if (segments !== null) {
      const edited = this.editMasked(target.value, target.selectionStart ?? target.value.length, event, segments);
      target.value = edited.text;
      if (this.activeElement() === target) {
        target.setSelectionRange(edited.caret, edited.caret);
      }
    }
    this.draftText.set(target.value);
    this.typed = true;
    this.onInput.emit(target.value);
    const parsed = this.parseAllowedText(target.value);
    // Key by key, the time is taken when it has all its parts: at "14:3" or "02:30" there is more to come.
    const typing = event instanceof InputEvent && /^(insertText|insertCompositionText|delete)/.test(event.inputType);
    if (parsed === null || (typing && !this.hasWholeTime(target.value))) {
      return;
    }
    // The text stays as it is typed: it is written with its format on leaving the field.
    this.commitSelection(parsed);
  }

  onInputKeydown(event: KeyboardEvent): void {
    // With a mask only digits are accepted, and separators to end a segment: the component types the others.
    const segments = this.maskSegments();
    if (
      segments !== null &&
      event.key.length === 1 &&
      !/\d/.test(event.key) &&
      !this.isMaskSeparator(event.key, segments) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      return;
    }
    if (event.key === 'ArrowDown' && !this.open() && !this.inline() && !this.isDisabled()) {
      event.preventDefault();
      this.openPanel(true);
      return;
    }
    if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.closePanel(false);
      return;
    }
    // Enter sends the form without leaving the field.
    if (event.key === 'Enter') {
      this.commitDraft(event);
    }
  }

  openFromIcon(event: Event): void {
    event.preventDefault();
    if (this.isDisabled()) {
      return;
    }
    if (this.open()) {
      this.closePanel(true);
      return;
    }
    this.openPanel(true);
  }

  selectDate(date: Date, event: Event): void {
    if (this.isDisabled() || !this.isDaySelectable(date, true)) {
      return;
    }
    this.pick(date, event);
  }

  /** Adds a date to the selection. A month or a year is its first day, which may not be selectable by itself. */
  private pick(date: Date, event: Event): void {
    const chosen = this.mergeTime(date);
    const mode = this.selectionMode();
    if (mode === 'multiple') {
      this.toggleMultiple(chosen, event);
      return;
    }
    if (mode === 'range') {
      this.selectRange(chosen, event);
      return;
    }
    this.applySelection([chosen], event, true);
  }

  selectMonth(monthIndex: number, year: number, event: Event): void {
    event.preventDefault();
    const next = new Date(year, monthIndex, 1);
    if (this.isDisabled() || !this.isMonthSelectable(next)) {
      return;
    }
    this.visibleMonth.set(next);
    this.onMonthChange.emit({ month: monthIndex, year });
    if (this.view() === 'month') {
      this.pick(next, event);
      return;
    }
    this.currentView.set('date');
  }

  selectYear(year: number, event: Event): void {
    event.preventDefault();
    if (this.isDisabled() || !this.isYearSelectable(year)) {
      return;
    }
    const current = this.visibleMonth();
    const next = new Date(year, current.getMonth(), 1);
    this.visibleMonth.set(next);
    this.decadeStart.set(year - (year % 10));
    this.onYearChange.emit({ month: next.getMonth(), year });
    if (this.view() === 'year') {
      this.pick(new Date(year, 0, 1), event);
      return;
    }
    this.currentView.set('month');
  }

  selectToday(event: Event): void {
    event.preventDefault();
    if (this.isDisabled()) {
      return;
    }
    const today = new Date();
    this.visibleMonth.set(this.startOfMonth(today));
    this.currentView.set('date');
    this.onTodayClick.emit(today);
    if (this.isDaySelectable(today, true)) {
      this.selectDate(today, event);
    }
  }

  clearValue(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled()) {
      return;
    }
    const empty = this.emptyValue();
    this.value.set(empty);
    this.cvaChange(empty);
    this.draftText.set('');
    this.typed = false;
    this.focusedDate.set(null);
    this.liveMessage.set('');
    this.onClear.emit(empty);
    this.onClearClick.emit(empty);
  }

  shiftHeader(event: Event, direction: number): void {
    event.preventDefault();
    const viewName = this.currentView();
    if (viewName === 'year') {
      this.shiftDecade(direction * 10);
      return;
    }
    if (viewName === 'month') {
      this.shiftYear(direction);
      return;
    }
    this.shiftMonth(direction);
  }

  drillHeader(event: Event): void {
    event.preventDefault();
    const viewName = this.currentView();
    if (viewName === 'date') {
      const panel = event.target instanceof Element ? event.target.closest('[data-calendar-panel]') : null;
      const days = panel?.querySelector<HTMLElement>('[data-calendar-days]');
      this.lockedSize.set(days ? { width: days.offsetWidth, height: days.offsetHeight } : null);
      this.currentView.set('month');
      return;
    }
    if (viewName === 'month') {
      const year = this.visibleMonth().getFullYear();
      this.decadeStart.set(year - (year % 10));
      this.currentView.set('year');
    }
  }

  adjustTime(part: TimePart, direction: number, event: Event): void {
    this.changeTime(event, (date) => this.shiftDateTime(date, part, direction));
  }

  toggleMeridiem(event: Event): void {
    this.changeTime(event, (date) => {
      const copy = new Date(date.getTime());
      copy.setHours((copy.getHours() + 12) % 24);
      return copy;
    });
  }

  private changeTime(event: Event, change: (date: Date) => Date): void {
    event.preventDefault();
    const next = this.timeBaseDates().map(change);
    if (this.isDisabled() || next.length === 0) {
      return;
    }
    // The time goes round within its day: in a range of one day, the end does not pass before the start.
    const [start, end] = next;
    if (this.selectionMode() === 'range' && end !== undefined && end.getTime() < start.getTime()) {
      return;
    }
    this.applySelection(next, event, false);
  }

  onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !this.inline()) {
      event.preventDefault();
      event.stopPropagation();
      this.closePanel(true);
      return;
    }
    if (event.key === 'Tab' && this.focusTrap() && !this.inline()) {
      this.trapTab(event);
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    if (target.closest('[data-date-grid]') !== null) {
      this.onDateGridKeydown(event);
      return;
    }
    if (target.closest('[data-month-grid]') !== null) {
      this.onMonthGridKeydown(event);
      return;
    }
    if (target.closest('[data-year-grid]') !== null) {
      this.onYearGridKeydown(event);
    }
  }

  headerLabel(): string {
    const viewName = this.currentView();
    if (viewName === 'year') {
      return `${this.decadeStart()} - ${this.decadeStart() + 11}`;
    }
    if (viewName === 'month') {
      return String(this.visibleMonth().getFullYear());
    }
    if (this.effectiveMonthCount() > 1) {
      const start = this.visibleMonth();
      const end = new Date(start.getFullYear(), start.getMonth() + this.effectiveMonthCount() - 1, 1);
      return `${this.monthTitle(start)} – ${this.monthTitle(end)}`;
    }
    return this.monthTitle(this.visibleMonth());
  }

  headerActionLabel(): string {
    if (this.currentView() === 'date') {
      return this.texts().datepicker.chooseMonth;
    }
    if (this.currentView() === 'month') {
      return this.texts().datepicker.chooseYear;
    }
    return this.texts().datepicker.years;
  }

  previousAriaLabel(): string {
    if (this.currentView() === 'year') {
      return this.texts().datepicker.previousDecade;
    }
    if (this.currentView() === 'month') {
      return this.texts().datepicker.previousYear;
    }
    return this.texts().datepicker.previousMonth;
  }

  nextAriaLabel(): string {
    if (this.currentView() === 'year') {
      return this.texts().datepicker.nextDecade;
    }
    if (this.currentView() === 'month') {
      return this.texts().datepicker.nextYear;
    }
    return this.texts().datepicker.nextMonth;
  }

  /** Time only, month only or year only: the panel takes the field's width. */
  matchFieldWidth(): boolean {
    return this.timeOnly() || this.view() !== 'date';
  }

  panelRole(): string {
    if (this.inline()) {
      return 'group';
    }
    return 'dialog';
  }

  panelModalAttr(): boolean | null {
    if (this.inline()) {
      return null;
    }
    return true;
  }

  inlinePanelHostClass(): string {
    if (this.inline()) {
      return 'mt-ui-2';
    }
    return cn('absolute top-full left-0 z-50 mt-ui-1', this.matchFieldWidth() ? 'w-full' : 'w-max');
  }

  /**
   * The months fill the panel, which can be wider than them: inline it takes the width of its container, like the
   * field. From three on they keep their width, so one alone in the last row is not wider than the rest.
   */
  monthClass(): string {
    return cn('w-(--ui-datepicker-month) max-w-full', this.effectiveMonthCount() <= 2 ? 'grow' : '');
  }

  gridClass(): string {
    if (this.showWeek()) {
      return 'grid grid-cols-[calc(var(--spacing)*6)_repeat(7,minmax(0,1fr))] gap-ui-1';
    }
    return 'grid grid-cols-7 gap-ui-1';
  }

  /** Width of a month: seven days a little wider than tall, with their gaps, so they keep their shape in every theme. */
  monthWidth(): string {
    const days = 'var(--ui-control-sm) * 7.25 + var(--ui-space-1) * 6';
    return this.showWeek() ? `calc(${days} + var(--spacing) * 6 + var(--ui-space-1))` : `calc(${days})`;
  }

  panelClasses(): string {
    let motionClass = 'cyr-datepicker-panel';
    if (this.isMotionDisabled()) {
      motionClass = 'cyr-datepicker-panel';
    }
    let touchClass = '';
    if (this.touchUI()) {
      touchClass = 'min-w-80 text-base';
    }
    let enterClass = '';
    const motion = this.motionOptions();
    if (motion !== undefined && motion.enterClass !== undefined) {
      enterClass = motion.enterClass;
    }
    return cn(
      'rounded-md border border-border bg-popover p-ui-3 text-ui text-popover-foreground shadow-md outline-none',
      motionClass,
      touchClass,
      this.matchFieldWidth() ? 'w-full' : '',
      this.inline() ? '' : 'max-w-[calc(100vw-2rem)]',
      this.isDisabled() ? 'opacity-50 [&_button:disabled]:pointer-events-none' : '',
      enterClass,
    );
  }

  dayClass(cell: CalendarCell): string {
    let state = 'text-foreground hover:bg-accent';
    if (!cell.inMonth) {
      state = 'text-muted-foreground hover:bg-accent';
    }
    if (cell.inRange) {
      state = 'bg-primary/15 text-foreground';
    }
    if (cell.selected) {
      state = 'bg-primary text-primary-foreground hover:bg-primary';
    }
    if (!cell.selectable) {
      state = 'cursor-not-allowed text-muted-foreground opacity-40 hover:bg-transparent';
    }
    let todayRing = '';
    if (cell.today && !cell.selected) {
      todayRing = 'ring-1 ring-inset ring-primary';
    }
    let sizeClass = 'h-ui-control-sm';
    if (this.touchUI()) {
      sizeClass = 'h-10';
    }
    return cn(
      'flex cursor-pointer items-center justify-center rounded-md text-ui',
      sizeClass,
      state,
      todayRing,
    );
  }

  choiceClass(selected: boolean, disabled: boolean): string {
    let state = 'hover:bg-accent';
    if (selected) {
      state = 'bg-primary text-primary-foreground hover:bg-primary';
    }
    if (disabled) {
      state = 'cursor-not-allowed opacity-40 hover:bg-transparent';
    }
    return cn('rounded-md px-ui-2 py-ui-2 text-ui capitalize', state);
  }

  disabledAttr(cell: CalendarCell): boolean | null {
    if (!cell.selectable) {
      return true;
    }
    return null;
  }

  dateContext(cell: CalendarCell): DatePickerDateTemplateContext {
    return { $implicit: cell.meta };
  }

  disabledDateContext(cell: CalendarCell): DatePickerDisabledDateTemplateContext {
    return { $implicit: cell.meta };
  }

  decadeContext(): DatePickerDecadeTemplateContext {
    return { $implicit: this.yearCells().map((cell) => cell.year) };
  }

  displayHour(): string {
    const date = this.timeBaseDates()[0];
    if (date === undefined) {
      return this.pad2(0);
    }
    let hours = date.getHours();
    if (this.hourFormat() === '12') {
      hours = hours % 12;
      if (hours === 0) {
        hours = 12;
      }
    }
    return this.pad2(hours);
  }

  displayMinute(): string {
    const date = this.timeBaseDates()[0];
    if (date === undefined) {
      return this.pad2(0);
    }
    return this.pad2(date.getMinutes());
  }

  displaySecond(): string {
    const date = this.timeBaseDates()[0];
    if (date === undefined) {
      return this.pad2(0);
    }
    return this.pad2(date.getSeconds());
  }

  meridiemLabel(): string {
    const date = this.timeBaseDates()[0];
    if (date !== undefined && date.getHours() >= 12) {
      return 'PM';
    }
    return 'AM';
  }

  writeValue(value: TValue | null | undefined): void {
    this.lastDataType = dataTypeOf(value) ?? dataTypeOf(this.value()) ?? this.lastDataType ?? (value === '' ? 'string' : undefined);
    // A form control without a value, or a model not set yet, writes undefined.
    if (value === null || value === undefined) {
      this.value.set(this.emptyValue(null));
    } else {
      this.value.set(value);
    }
    const dates = this.selectionDates();
    const first = dates[0];
    if (first !== undefined) {
      this.visibleMonth.set(this.startOfMonth(first));
      this.focusedDate.set(first);
      this.decadeStart.set(first.getFullYear() - (first.getFullYear() % 10));
    }
    this.draftText.set(this.formatSelection(dates));
    this.typed = false;
  }

  registerOnChange(fn: (value: TValue) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
    if (isDisabled) {
      this.closePanel(false);
      // A field that turns off loses the focus without a blur.
      this.focused.set(false);
    }
  }

  private openPanel(moveFocusToGrid: boolean): void {
    if (this.inline() || this.isDisabled()) {
      return;
    }
    const selected = this.selectionDates()[0];
    if (selected !== undefined) {
      this.visibleMonth.set(this.startOfMonth(selected));
      this.focusedDate.set(selected);
    } else {
      const initial = this.initialVisibleDate();
      this.focusedDate.set(initial);
      this.visibleMonth.set(this.startOfMonth(initial));
    }
    if (this.open()) {
      if (moveFocusToGrid) {
        const focusTarget = this.focusedDate();
        if (focusTarget !== null) {
          this.focusCell(focusTarget);
        }
      }
      return;
    }
    this.layerIndex.set(cyrNextLayer());
    this.pendingShowFocus = moveFocusToGrid;
    this.currentView.set(this.view());
    this.open.set(true);
  }

  /** True while closePanel puts the focus back on the field. */
  private restoringFocus = false;

  private closePanel(restoreFocus: boolean): void {
    if (!this.open()) {
      return;
    }
    const panel = this.activePanel();
    this.open.set(false);
    if (panel !== undefined) {
      this.onClose.emit(panel);
    }
    if (restoreFocus) {
      // Focus goes back to the field without opening the panel again (showOnFocus): closing
      // with Escape or after picking a date would otherwise reopen it at once.
      this.restoringFocus = true;
      try {
        this.focus();
      } finally {
        this.restoringFocus = false;
      }
    }
  }

  private toggleMultiple(date: Date, event: Event): void {
    const current = this.selectionDates();
    const existing = current.findIndex((item) => this.isSameDay(item, date));
    if (existing >= 0) {
      this.applySelection(
        current.filter((_, index) => index !== existing),
        event,
        false,
      );
      return;
    }
    const maxCount = this.maxDateCount();
    if (maxCount !== undefined && current.length >= maxCount) {
      return;
    }
    this.applySelection([...current, date], event, false);
  }

  private selectRange(date: Date, event: Event): void {
    const current = this.selectionDates();
    const start = current[0];
    if (start === undefined || current.length >= 2) {
      this.applySelection([date], event, false);
      return;
    }
    if (date.getTime() < start.getTime()) {
      this.applySelection([date, start], event, true);
      return;
    }
    this.applySelection([start, date], event, true);
  }

  private applySelection(dates: Date[], event: Event, close: boolean): void {
    this.commitSelection(dates);
    this.draftText.set(this.formatSelection(dates));
    this.typed = false;
    if (close && this.hideOnDateTimeSelect() && !this.inline() && !this.showTime() && !this.timeOnly()) {
      this.closePanel(true);
    }
    void event;
  }

  /** Gives the dates to the value and moves the calendar to them. The text of the field is not touched. */
  private commitSelection(dates: Date[]): void {
    const serialized = dates.length === 0 ? this.emptyValue() : this.serialize(dates);
    this.value.set(serialized);
    this.cvaChange(serialized);
    const anchor = dates[dates.length - 1];
    if (anchor !== undefined) {
      this.focusedDate.set(anchor);
      this.liveMessage.set(this.formatSelection(dates));
      this.onSelect.emit(anchor);
      if (this.currentView() === 'date' && !this.isSameMonth(anchor, this.visibleMonth())) {
        this.visibleMonth.set(this.startOfMonth(anchor));
      }
    }
  }

  private shiftMonth(amount: number): void {
    const current = this.visibleMonth();
    const next = new Date(current.getFullYear(), current.getMonth() + amount, 1);
    this.visibleMonth.set(next);
    this.onMonthChange.emit({ month: next.getMonth(), year: next.getFullYear() });
    if (next.getFullYear() !== current.getFullYear()) {
      this.onYearChange.emit({ month: next.getMonth(), year: next.getFullYear() });
    }
  }

  private shiftYear(amount: number): void {
    const current = this.visibleMonth();
    const next = new Date(current.getFullYear() + amount, current.getMonth(), 1);
    this.visibleMonth.set(next);
    this.onYearChange.emit({ month: next.getMonth(), year: next.getFullYear() });
  }

  private shiftDecade(amount: number): void {
    const next = this.decadeStart() + amount;
    this.decadeStart.set(next);
    this.onYearChange.emit({ year: next });
  }

  private onDateGridKeydown(event: KeyboardEvent): void {
    const current = this.focusedOrSelected();
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.focusDate(this.addDays(current, -1));
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.focusDate(this.addDays(current, 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.focusDate(this.addDays(current, -7));
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.focusDate(this.addDays(current, 7));
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      this.focusDate(this.startOfWeek(current));
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      this.focusDate(this.endOfWeek(current));
      return;
    }
    if (event.key === 'PageUp') {
      event.preventDefault();
      if (event.shiftKey) {
        this.focusDate(this.addMonths(current, -12));
        return;
      }
      this.focusDate(this.addMonths(current, -1));
      return;
    }
    if (event.key === 'PageDown') {
      event.preventDefault();
      if (event.shiftKey) {
        this.focusDate(this.addMonths(current, 12));
        return;
      }
      this.focusDate(this.addMonths(current, 1));
    }
  }

  private onMonthGridKeydown(event: KeyboardEvent): void {
    const current = this.visibleMonth();
    const index = current.getMonth();
    const year = current.getFullYear();
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.focusMonth(index - 1, year);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.focusMonth(index + 1, year);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.focusMonth(index - 3, year);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.focusMonth(index + 3, year);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      this.focusMonth(0, year);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      this.focusMonth(11, year);
      return;
    }
    if (event.key === 'PageUp') {
      event.preventDefault();
      this.focusMonth(index, year - 1);
      return;
    }
    if (event.key === 'PageDown') {
      event.preventDefault();
      this.focusMonth(index, year + 1);
    }
  }

  private onYearGridKeydown(event: KeyboardEvent): void {
    const years = this.yearCells();
    let index = years.findIndex((cell) => cell.year === this.visibleMonth().getFullYear());
    if (index < 0) {
      index = 0;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.moveYearFocus(index - 1);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.moveYearFocus(index + 1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.moveYearFocus(index - 3);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.moveYearFocus(index + 3);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      this.moveYearFocus(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      this.moveYearFocus(years.length - 1);
      return;
    }
    if (event.key === 'PageUp') {
      event.preventDefault();
      this.shiftDecade(-10);
      return;
    }
    if (event.key === 'PageDown') {
      event.preventDefault();
      this.shiftDecade(10);
    }
  }

  private focusDate(date: Date): void {
    this.focusedDate.set(date);
    if (!this.isSameMonth(date, this.visibleMonth())) {
      this.visibleMonth.set(this.startOfMonth(date));
      this.onMonthChange.emit({ month: date.getMonth(), year: date.getFullYear() });
    }
    this.scheduleFocusSelector(`[data-date="${this.toIso(date)}"]`);
  }

  private focusMonth(index: number, year: number): void {
    let nextIndex = index;
    let nextYear = year;
    while (nextIndex < 0) {
      nextIndex += 12;
      nextYear -= 1;
    }
    while (nextIndex > 11) {
      nextIndex -= 12;
      nextYear += 1;
    }
    this.visibleMonth.set(new Date(nextYear, nextIndex, 1));
    this.onMonthChange.emit({ month: nextIndex, year: nextYear });
    this.scheduleFocusSelector(`[data-month="${nextYear}-${nextIndex}"]`);
  }

  private moveYearFocus(index: number): void {
    const start = this.decadeStart();
    if (index < 0) {
      const year = start - 1;
      this.decadeStart.set(start - 10);
      this.visibleMonth.set(new Date(year, this.visibleMonth().getMonth(), 1));
      this.scheduleFocusSelector(`[data-year="${year}"]`);
      return;
    }
    if (index > 11) {
      const year = start + 12;
      this.decadeStart.set(start + 10);
      this.visibleMonth.set(new Date(year, this.visibleMonth().getMonth(), 1));
      this.scheduleFocusSelector(`[data-year="${year}"]`);
      return;
    }
    const year = start + index;
    this.visibleMonth.set(new Date(year, this.visibleMonth().getMonth(), 1));
    this.scheduleFocusSelector(`[data-year="${year}"]`);
  }

  private focusCell(date: Date): void {
    this.scheduleFocusSelector(`[data-date="${this.toIso(date)}"]`);
  }

  private scheduleFocusSelector(selector: string): void {
    if (this.pendingFocus !== undefined) {
      clearTimeout(this.pendingFocus);
    }
    this.pendingFocus = setTimeout(() => {
      this.pendingFocus = undefined;
      const panel = this.activePanel();
      if (panel === undefined) {
        return;
      }
      const element = panel.querySelector<HTMLElement>(selector);
      if (element !== null) {
        element.focus();
      }
    }, 0);
  }

  private trapTab(event: KeyboardEvent): void {
    const panel = this.activePanel();
    if (panel === undefined) {
      return;
    }
    const nodes = panel.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    const focusables = Array.from(nodes).filter((node) => node.getClientRects().length > 0);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const active = this.document.activeElement;
    const index = focusables.findIndex((item) => item === active);
    if (event.shiftKey) {
      if (index <= 0) {
        event.preventDefault();
        const last = focusables[focusables.length - 1];
        if (last !== undefined) {
          last.focus();
        }
      }
      return;
    }
    if (index === -1 || index === focusables.length - 1) {
      event.preventDefault();
      const first = focusables[0];
      if (first !== undefined) {
        first.focus();
      }
    }
  }

  /** Presses outside close the calendar; scrolls and resizes move it with the field. */
  private bindOutside(): void {
    if (this.stopListening !== undefined || !isPlatformBrowser(this.platformId)) {
      return;
    }
    this.stopListening = cyrListenOverlay(this.document, {
      inside: () => [this.rootElement()?.nativeElement, this.activePanel()],
      outside: (event) => {
        this.onClickOutside.emit(event);
        // With the focus in the calendar, no blur of the input tells that the field was left.
        const input = this.inputElement()?.nativeElement;
        const typing = input !== undefined && this.activeElement() === input;
        this.closePanel(false);
        if (!typing) {
          this.leaveField(event);
        }
      },
      viewportChange: () => {
        this.positionPortal();
        this.floatInline();
      },
    });
  }

  /** The calendar below the field, floating when the field is in a modal dialog. */
  private floatInline(): void {
    const host = this.inlineHost()?.nativeElement;
    const anchor = this.anchorElement()?.nativeElement;
    if (host === undefined || anchor === undefined || this.inline() || this.portalMode()) {
      return;
    }
    cyrFloatInModal(host, anchor, this.matchFieldWidth() ? { matchWidth: 'equal' } : {});
  }

  private unbindOutside(): void {
    this.stopListening?.();
    this.stopListening = undefined;
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.portal !== undefined) {
      this.positionPortal();
      return;
    }
    const template = this.calendarTemplate();
    if (template === undefined) {
      return;
    }
    this.portal = cyrAttachPortal(this.viewContainer, template, this.resolveContainer());
    this.positionPortal();
  }

  private unmountPortal(): void {
    this.portal?.detach(false);
    this.portal = undefined;
  }

  /** The calendar is fixed to the viewport, below the field or above it when it does not fit. */
  private positionPortal(): void {
    const panel = this.portal?.element;
    const anchor = this.anchorElement();
    if (panel === undefined || anchor === undefined) {
      return;
    }
    panel.style.position = 'fixed';
    cyrPlaceOverlay(panel, anchor.nativeElement);
  }

  private resolveContainer(): HTMLElement {
    const target = this.appendTo();
    if (target instanceof HTMLElement) {
      return target;
    }
    if (target !== null && target !== undefined && typeof target === 'object' && 'nativeElement' in target) {
      return target.nativeElement;
    }
    return this.document.body;
  }

  private activePanel(): HTMLElement | undefined {
    if (this.portal?.element !== undefined) {
      return this.portal.element;
    }
    const panel = this.panelElement();
    if (panel === undefined) {
      return undefined;
    }
    return panel.nativeElement;
  }

  private selectionDates(): Date[] {
    const current: unknown = this.value();
    if (current === null || current === undefined || current === '') {
      return [];
    }
    if (current instanceof Date) {
      return [new Date(current.getTime())];
    }
    if (Array.isArray(current)) {
      const dates: Date[] = [];
      for (const item of current) {
        if (item instanceof Date) {
          dates.push(new Date(item.getTime()));
        } else if (typeof item === 'string') {
          const parsed = this.parseSingle(item);
          if (parsed !== null) {
            dates.push(parsed);
          }
        }
      }
      return dates;
    }
    if (typeof current === 'string') {
      const parsed = this.parseSelectionText(current);
      if (parsed === null) {
        return [];
      }
      return parsed;
    }
    return [];
  }

  private serialize(dates: Date[]): TValue {
    if (this.resolvedDataType() === 'date') {
      if (this.selectionMode() === 'single') {
        const first = dates[0];
        if (first === undefined) {
          return null as unknown as TValue;
        }
        return first as unknown as TValue;
      }
      return dates as unknown as TValue;
    }
    return this.formatSelection(dates) as unknown as TValue;
  }

  private emptyValue(current: unknown = this.value()): TValue {
    if (this.resolvedDataType(current) === 'string') {
      return '' as unknown as TValue;
    }
    return (this.selectionMode() === 'single' ? null : []) as unknown as TValue;
  }

  private resolvedDataType(current: unknown = this.value()): DatePickerDataType {
    return this.dataType() ?? dataTypeOf(current) ?? this.lastDataType ?? (current === '' ? 'string' : 'date');
  }

  /**
   * What the text of the field says, when it can be picked: a typed date before minDate, after
   * maxDate or on a disabled day is not a value, the same as in the calendar.
   */
  private parseAllowedText(text: string): Date[] | null {
    const dates = this.parseSelectionText(text);
    if (dates === null || this.timeOnly()) {
      return dates;
    }
    const allowed = (date: Date) => {
      if (this.view() === 'year') {
        return this.isYearSelectable(date.getFullYear());
      }
      return this.view() === 'month' ? this.isMonthSelectable(this.startOfMonth(date)) : this.isDaySelectable(date, true);
    };
    const mode = this.selectionMode();
    const most = mode === 'range' ? 2 : mode === 'multiple' ? (this.maxDateCount() ?? dates.length) : 1;
    if (dates.length > most || !dates.every(allowed)) {
      return null;
    }
    // A range typed backwards starts at its first date, as in the calendar.
    return mode === 'range' ? dates.sort((a, b) => a.getTime() - b.getTime()) : dates;
  }

  private parseSelectionText(text: string): Date[] | null {
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return [];
    }
    if (this.timeOnly()) {
      const timeDate = this.parseTimeOnto(new Date(), trimmed);
      if (timeDate === null) {
        return null;
      }
      return [timeDate];
    }
    if (this.selectionMode() === 'single') {
      const parsed = this.parseSingle(trimmed);
      if (parsed === null) {
        return null;
      }
      return [parsed];
    }
    let separator = this.multipleSeparator();
    if (this.selectionMode() === 'range') {
      separator = this.rangeSeparator();
    }
    const parts = trimmed.split(separator);
    const dates: Date[] = [];
    for (const part of parts) {
      const parsed = this.parseSingle(part.trim());
      if (parsed === null) {
        return null;
      }
      dates.push(parsed);
    }
    return dates;
  }

  private parseSingle(text: string): Date | null {
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return null;
    }
    if (this.timeOnly()) {
      return this.parseTimeOnto(new Date(), trimmed);
    }
    const split = this.splitDateAndTime(trimmed);
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(split.datePart);
    let date: Date | null = null;
    if (iso !== null) {
      date = this.dateFromParts(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    } else {
      date = this.parseWithFormat(split.datePart, this.dateFormat());
    }
    if (date === null) {
      return null;
    }
    if (split.timePart !== undefined) {
      return this.parseTimeOnto(date, split.timePart);
    }
    date.setHours(0, 0, 0, 0);
    return date;
  }

  /** With a custom format it shows the format in uppercase; with the default format, the translated text. */
  private readonly defaultPlaceholder = computed(() => {
    const sep = this.timeSeparator();
    let time = `HH${sep}MM`;
    if (this.showSeconds()) {
      time += `${sep}SS`;
    }
    if (this.hourFormat() === '12') {
      time += ' AM';
    }
    if (this.timeOnly()) {
      return time;
    }
    const date = this.dateFormat() === 'dd/mm/yyyy' ? this.texts().datepicker.placeholder : this.dateFormat().toUpperCase();
    return this.showTime() ? `${date} ${time}` : date;
  });
  /**
   * Segments of the typing mask: only for a single date (without time) whose format
   * uses fixed-width tokens (dd, mm, yy, yyyy) separated by one character.
   */
  readonly maskSegments = computed<readonly MaskSegment[] | null>(() => {
    if (this.selectionMode() !== 'single' || this.showTime() || this.timeOnly()) {
      return null;
    }
    const match = /^(dd|mm|yyyy|yy)(\D)(dd|mm|yyyy|yy)\2(dd|mm|yyyy|yy)$/.exec(this.dateFormat());
    if (match === null) {
      return null;
    }
    const tokens = [match[1], match[3], match[4]] as MaskToken[];
    if (new Set(tokens.map((token) => token[0])).size !== 3) {
      return null;
    }
    return tokens.map((token, index) => ({ token, separator: index < 2 ? match[2] : '' }));
  });

  /**
   * The text of the field after an edit, segment by segment: what is typed, deleted or pasted changes the
   * segments it touches, and the others stay as they are. It also says where the caret goes.
   */
  private editMasked(
    raw: string,
    caret: number,
    event: Event,
    segments: readonly MaskSegment[],
  ): { text: string; caret: number } {
    const separator = segments[0].separator;
    const previous = this.draftText();
    const type = event instanceof InputEvent ? event.inputType : '';
    // What is after the caret did not change; before it, the text is the same up to where the edit starts.
    const tail = raw.slice(caret);
    const known = this.fitsMask(previous, segments) && previous.endsWith(tail);
    const tailStart = known ? previous.length - tail.length : 0;
    let start = 0;
    if (known) {
      while (start < Math.min(caret, tailStart) && previous[start] === raw[start]) {
        start += 1;
      }
      // A digit typed over the same one is still typed.
      if (event instanceof InputEvent && type === 'insertText' && event.data !== null) {
        start = Math.max(0, Math.min(start, caret - event.data.length));
      }
    }
    const inserted = known ? raw.slice(start, caret) : raw;
    const head = previous.slice(0, start).split(separator);
    const state: MaskState = {
      parts: segments.map((_, index) => head[index] ?? ''),
      index: head.length - 1,
      offset: head[head.length - 1].length,
    };
    const tailIndex = previous.slice(0, tailStart).split(separator).length - 1;
    if (known && tail.length > 0) {
      tail.split(separator).forEach((part, index) => {
        state.parts[tailIndex + index] = tailIndex + index === state.index ? state.parts[state.index] + part : part;
      });
    }
    if (inserted.length === 0) {
      // Over a separator nothing is deleted: Delete goes past it and Backspace stays before it.
      if (type === 'deleteContentForward' && previous.slice(start, tailStart) === separator) {
        state.index = tailIndex;
        state.offset = 0;
      }
      return this.maskedText(state, separator, true);
    }
    if (inserted.length > 1) {
      const pasted = this.pastedDate(raw) ?? this.pastedDate(inserted);
      if (pasted !== null) {
        const text = this.formatDateOnly(pasted);
        return { text, caret: text.length };
      }
      if (known && !this.fitsPaste(inserted, state.index, segments)) {
        return { text: previous, caret: start };
      }
    }
    // With something after the caret, the day and the month can be out of step until both are changed.
    const strict = !known || tail.length === 0;
    for (const char of inserted) {
      if (!this.typeMasked(state, char, segments, strict) && known && inserted.length > 1) {
        return { text: previous, caret: start };
      }
    }
    return this.maskedText(state, separator, false);
  }

  private maskedText(state: MaskState, separator: string, deleting: boolean): { text: string; caret: number } {
    let last = state.parts.length - 1;
    while (last >= 0 && state.parts[last].length === 0) {
      last -= 1;
    }
    // A finished segment brings its separator, unless it was just deleted.
    const text = state.parts.slice(0, (deleting ? last : Math.max(last, state.index)) + 1).join(separator);
    const before = state.parts.slice(0, state.index).map((part) => part + separator).join('');
    return { text, caret: Math.min(text.length, before.length + state.offset) };
  }

  /** Whether a text has the shape of the mask, finished or not. */
  private fitsMask(text: string, segments: readonly MaskSegment[]): boolean {
    const parts = text.split(segments[0].separator);
    return (
      parts.length <= segments.length &&
      parts.every((part, index) => /^\d*$/.test(part) && part.length <= segments[index].token.length)
    );
  }

  /** A whole date pasted at once: with the format of the field, or with the year first. */
  private pastedDate(text: string): Date | null {
    const trimmed = text.trim();
    const yearFirst = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(trimmed);
    if (yearFirst !== null) {
      return this.dateFromParts(Number(yearFirst[1]), Number(yearFirst[3]), Number(yearFirst[4]));
    }
    const digits = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
    if (digits !== null) {
      return this.dateFromParts(Number(digits[1]), Number(digits[2]), Number(digits[3]));
    }
    return this.parseSingle(trimmed);
  }

  /** Whether a pasted piece can go in the segments as it is: other formats would be mixed up. */
  private fitsPaste(text: string, index: number, segments: readonly MaskSegment[]): boolean {
    const groups = text.match(/\d+/g) ?? [];
    if (groups.length === 0 || /\p{L}/u.test(text)) {
      return false;
    }
    return groups.length === 1 || groups.every((group, offset) => group.length <= (segments[index + offset]?.token.length ?? 0));
  }

  private isMaskSeparator(char: string, segments: readonly MaskSegment[]): boolean {
    return char === segments[0].separator || /[\s./-]/.test(char);
  }

  /** Puts a character where the caret is. False when it does not fit there, so it is left out. */
  private typeMasked(state: MaskState, char: string, segments: readonly MaskSegment[], strict: boolean): boolean {
    const last = segments.length - 1;
    const advance = () => {
      if (state.offset === segments[state.index].token.length && state.index < last) {
        state.index += 1;
        state.offset = 0;
      }
    };
    if (!/\d/.test(char)) {
      if (!this.isMaskSeparator(char, segments)) {
        return false;
      }
      // A separator ends the segment: a single digit gets its zero.
      const part = state.parts[state.index];
      if (/^[1-9]$/.test(part) && state.offset === 1 && segments[state.index].token !== 'yyyy') {
        state.parts[state.index] = `0${part}`;
        state.offset = 2;
      }
      advance();
      return true;
    }
    advance();
    const { token } = segments[state.index];
    const part = state.parts[state.index];
    if (state.offset === token.length) {
      return false;
    }
    const full = part.length === token.length;
    // At its start a full segment is written again; inside it, digit by digit.
    const candidates =
      state.offset === 0
        ? [full ? char : char + part, char]
        : [part.slice(0, state.offset) + char + part.slice(state.offset + (full ? 1 : 0))];
    const done = strict ? state.parts.slice(0, state.index) : [];
    for (const candidate of candidates) {
      const accepted = this.acceptSegment(token, candidate, done, segments);
      if (accepted !== null) {
        state.parts[state.index] = accepted;
        state.offset = accepted.length > candidate.length ? accepted.length : state.offset + 1;
        advance();
        return true;
      }
    }
    return false;
  }

  /** Validates a partial segment; returns the accepted text (with a leading zero if needed) or null to discard the digit. */
  private acceptSegment(token: MaskToken, value: string, done: readonly string[], segments: readonly MaskSegment[]): string | null {
    if (token === 'yyyy' || token === 'yy') {
      if (value.length < token.length) {
        return value;
      }
      // When the year is complete, February 29 is only valid in a leap year.
      const dayIndex = segments.findIndex((segment) => segment.token === 'dd');
      const monthIndex = segments.findIndex((segment) => segment.token === 'mm');
      const day = done[dayIndex];
      const month = done[monthIndex];
      const year = token === 'yy' ? this.expandYear(Number(value)) : Number(value);
      if (day?.length === 2 && month?.length === 2 && Number(day) > this.daysIn(Number(month), year)) {
        return null;
      }
      return value;
    }
    const max = token === 'mm' ? 12 : this.maxDayFor(done, segments);
    if (value.length === 1) {
      // If no two-digit number starts with this digit, it is padded with a zero and validated as complete.
      if (Number(value) * 10 <= max) {
        return value;
      }
      value = `0${value}`;
    }
    const numeric = Number(value);
    if (numeric < 1 || numeric > max) {
      return null;
    }
    if (token === 'mm') {
      // A month that leaves the already typed day out of range is not accepted either.
      const dayIndex = segments.findIndex((segment) => segment.token === 'dd');
      const day = done[dayIndex];
      if (day !== undefined && day.length === 2 && Number(day) > this.daysIn(numeric, this.yearFrom(done, segments))) {
        return null;
      }
    }
    return value;
  }

  private maxDayFor(done: readonly string[], segments: readonly MaskSegment[]): number {
    const monthIndex = segments.findIndex((segment) => segment.token === 'mm');
    const month = done[monthIndex];
    if (month === undefined || month.length < 2) {
      return 31;
    }
    return this.daysIn(Number(month), this.yearFrom(done, segments));
  }

  private yearFrom(done: readonly string[], segments: readonly MaskSegment[]): number | null {
    const index = segments.findIndex((segment) => segment.token === 'yyyy' || segment.token === 'yy');
    const year = done[index];
    const segment = segments[index];
    if (year === undefined || segment === undefined || year.length < segment.token.length) {
      return null;
    }
    return segment.token === 'yy' ? this.expandYear(Number(year)) : Number(year);
  }

  /** Days in the month; without a known year, February allows 29. */
  private daysIn(month: number, year: number | null): number {
    return new Date(year ?? 2000, month, 0).getDate();
  }

  private parseWithFormat(text: string, format: string): Date | null {
    const tokens = ['yyyy', 'yy', 'mm', 'dd', 'm', 'd'];
    let source = '';
    const order: string[] = [];
    let index = 0;
    while (index < format.length) {
      let matched = false;
      for (const token of tokens) {
        if (format.startsWith(token, index)) {
          order.push(token);
          if (token === 'yyyy') {
            source += '(\\d{4})';
          } else if (token === 'yy' || token === 'mm' || token === 'dd') {
            source += '(\\d{2})';
          } else {
            source += '(\\d{1,2})';
          }
          index += token.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        const char = format[index];
        if (char !== undefined) {
          source += char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
        index += 1;
      }
    }
    const match = new RegExp(`^${source}$`, 'i').exec(text);
    if (match === null) {
      return null;
    }
    let year = 0;
    let month = 1;
    let day = 1;
    for (let tokenIndex = 0; tokenIndex < order.length; tokenIndex += 1) {
      const token = order[tokenIndex];
      const raw = match[tokenIndex + 1];
      if (token === undefined || raw === undefined) {
        return null;
      }
      const numeric = Number(raw);
      if (token === 'yyyy') {
        year = numeric;
      }
      if (token === 'yy') {
        year = this.expandYear(numeric);
      }
      if (token === 'mm' || token === 'm') {
        month = numeric;
      }
      if (token === 'dd' || token === 'd') {
        day = numeric;
      }
    }
    return this.dateFromParts(year, month, day);
  }

  /** How a time is written: with the separator of the field or with a colon. */
  private readonly timePatterns = computed(() => {
    const separator = `(?::|${this.timeSeparator().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`;
    const time = `(\\d{1,2})${separator}(\\d{2})(?:${separator}(\\d{2}))?\\s*(am|pm)?`;
    const seconds = this.showSeconds() ? `${separator}\\d{2}` : '';
    const meridiem = this.hourFormat() === '12' ? '\\s*[ap]m' : '(?:\\s*[ap]m)?';
    return {
      only: new RegExp(`^${time}$`, 'i'),
      // Only the time at the end is matched, so the date before it is never backtracked over.
      trailing: new RegExp(`\\s${time}$`, 'i'),
      /** With all the parts the field shows. */
      whole: new RegExp(`(?:^|\\s)\\d{1,2}${separator}\\d{2}${seconds}${meridiem}$`, 'i'),
    };
  });

  /** Whether the dates of the text have all the parts of their time, in a field with time. */
  private hasWholeTime(text: string): boolean {
    const trimmed = text.trim();
    if (trimmed.length === 0 || !(this.showTime() || this.timeOnly())) {
      return true;
    }
    let parts = [trimmed];
    if (!this.timeOnly() && this.selectionMode() !== 'single') {
      parts = trimmed.split(this.selectionMode() === 'range' ? this.rangeSeparator() : this.multipleSeparator());
    }
    return parts.every((part) => this.timePatterns().whole.test(part.trim()));
  }

  private splitDateAndTime(text: string): { datePart: string; timePart: string | undefined } {
    const trimmed = text.trim();
    const match = this.timePatterns().trailing.exec(trimmed);
    if (match === null) {
      return { datePart: trimmed, timePart: undefined };
    }
    return { datePart: trimmed.slice(0, match.index).trim(), timePart: match[0].trim() };
  }

  private parseTimeOnto(date: Date, text: string): Date | null {
    const match = this.timePatterns().only.exec(text.trim());
    if (match === null) {
      return null;
    }
    const hourText = match[1];
    const minuteText = match[2];
    if (hourText === undefined || minuteText === undefined) {
      return null;
    }
    let hours = Number(hourText);
    const minutes = Number(minuteText);
    let seconds = 0;
    if (match[3] !== undefined) {
      seconds = Number(match[3]);
    }
    const meridiem = match[4];
    if (meridiem !== undefined) {
      if (meridiem.toLowerCase() === 'pm' && hours < 12) {
        hours += 12;
      }
      if (meridiem.toLowerCase() === 'am' && hours === 12) {
        hours = 0;
      }
    }
    if (hours > 23 || minutes > 59 || seconds > 59) {
      return null;
    }
    const copy = new Date(date.getTime());
    copy.setHours(hours, minutes, seconds, 0);
    return copy;
  }

  private formatSelection(dates: readonly Date[]): string {
    if (dates.length === 0) {
      const current: unknown = this.value();
      if (this.keepInvalid() && typeof current === 'string') {
        return current;
      }
      return '';
    }
    let separator = this.multipleSeparator();
    if (this.selectionMode() === 'range') {
      separator = this.rangeSeparator();
    }
    if (this.selectionMode() === 'single') {
      const first = dates[0];
      if (first === undefined) {
        return '';
      }
      return this.formatDate(first);
    }
    return dates.map((date) => this.formatDate(date)).join(separator);
  }

  private formatDate(date: Date): string {
    if (this.timeOnly()) {
      return this.formatTime(date);
    }
    let text = this.formatDateOnly(date);
    if (this.showTime()) {
      text = `${text} ${this.formatTime(date)}`;
    }
    return text;
  }

  private formatDateOnly(date: Date): string {
    const year = String(date.getFullYear());
    const month = String(date.getMonth() + 1);
    const day = String(date.getDate());
    return this.dateFormat()
      .replace(/yyyy/g, year.padStart(4, '0'))
      // yy is the year with two digits, the same that is read back.
      .replace(/yy/g, year.slice(-2).padStart(2, '0'))
      .replace(/mm/g, this.pad2(date.getMonth() + 1))
      .replace(/m/g, month)
      .replace(/dd/g, this.pad2(date.getDate()))
      .replace(/d/g, day);
  }

  private formatTime(date: Date): string {
    const separator = this.timeSeparator();
    let hours = date.getHours();
    let suffix = '';
    if (this.hourFormat() === '12') {
      if (hours >= 12) {
        suffix = ' PM';
      } else {
        suffix = ' AM';
      }
      hours = hours % 12;
      if (hours === 0) {
        hours = 12;
      }
    }
    let text = `${this.pad2(hours)}${separator}${this.pad2(date.getMinutes())}`;
    if (this.showSeconds()) {
      text = `${text}${separator}${this.pad2(date.getSeconds())}`;
    }
    return `${text}${suffix}`;
  }

  private buildMonthViews(): CalendarMonthView[] {
    const start = this.visibleMonth();
    const count = this.effectiveMonthCount();
    const views: CalendarMonthView[] = [];
    for (let index = 0; index < count; index += 1) {
      const monthDate = new Date(start.getFullYear(), start.getMonth() + index, 1);
      views.push(this.buildMonth(monthDate));
    }
    return views;
  }

  private buildMonth(monthDate: Date): CalendarMonthView {
    const first = this.normalizeWeekday(this.firstDayOfWeek());
    const leading = (monthDate.getDay() - first + 7) % 7;
    const cursor = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1 - leading);
    const weeks: CalendarWeek[] = [];
    for (let weekIndex = 0; weekIndex < 6; weekIndex += 1) {
      const cells: CalendarCell[] = [];
      const weekDate = this.addDays(cursor, weekIndex * 7);
      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        cells.push(this.buildCell(this.addDays(cursor, weekIndex * 7 + dayIndex), monthDate));
      }
      weeks.push({ weekNumber: this.weekNumber(weekDate), cells });
    }
    return { iso: this.toIso(monthDate), title: this.monthTitle(monthDate), weeks };
  }

  private buildCell(date: Date, monthDate: Date): CalendarCell {
    const inMonth = this.isSameMonth(date, monthDate);
    const selectable = this.isDaySelectable(date, inMonth);
    const selected = this.selectionDates().some((item) => this.isSameDay(item, date));
    return {
      date,
      iso: this.toIso(date),
      day: date.getDate(),
      inMonth,
      today: this.isSameDay(date, new Date()),
      selected,
      inRange: this.isInRange(date),
      selectable,
      ariaLabel: new Intl.DateTimeFormat(this.i18n.locale(), {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(date),
      meta: {
        day: date.getDate(),
        month: date.getMonth(),
        year: date.getFullYear(),
        today: this.isSameDay(date, new Date()),
        selectable,
        otherMonth: !inMonth,
      },
    };
  }

  private buildMonthCells(): MonthCell[] {
    const year = this.visibleMonth().getFullYear();
    const cells: MonthCell[] = [];
    for (let index = 0; index < 12; index += 1) {
      const probe = new Date(year, index, 1);
      cells.push({
        index,
        year,
        label: new Intl.DateTimeFormat(this.i18n.locale(), { month: 'short' }).format(probe),
        selected: this.selectionDates().some(
          (date) => date.getFullYear() === year && date.getMonth() === index,
        ),
        disabled: !this.isMonthSelectable(probe),
      });
    }
    return cells;
  }

  private buildYearCells(): YearCell[] {
    const start = this.decadeStart();
    const cells: YearCell[] = [];
    for (let index = 0; index < 12; index += 1) {
      const year = start + index;
      cells.push({
        year,
        selected: this.selectionDates().some((date) => date.getFullYear() === year),
        disabled: !this.isYearSelectable(year),
      });
    }
    return cells;
  }

  private buildWeekdayHeaders(): WeekdayHeader[] {
    const sunday = new Date(2020, 0, 5);
    const first = this.normalizeWeekday(this.firstDayOfWeek());
    const headers: WeekdayHeader[] = [];
    for (let index = 0; index < 7; index += 1) {
      const date = this.addDays(sunday, first + index);
      headers.push({
        short: new Intl.DateTimeFormat(this.i18n.locale(), { weekday: 'narrow' }).format(date),
        long: new Intl.DateTimeFormat(this.i18n.locale(), { weekday: 'long' }).format(date),
      });
    }
    return headers;
  }

  private isDaySelectable(date: Date, inMonth: boolean): boolean {
    if (!inMonth && !this.selectOtherMonths()) {
      return false;
    }
    const min = this.resolvedMinDate();
    if (min !== null && this.startOfDay(date).getTime() < this.startOfDay(min).getTime()) {
      return false;
    }
    const max = this.resolvedMaxDate();
    if (max !== null && this.startOfDay(date).getTime() > this.startOfDay(max).getTime()) {
      return false;
    }
    const blockedDates = this.disabledDates();
    if (blockedDates !== undefined) {
      for (const blocked of blockedDates) {
        if (this.isSameDay(blocked, date)) {
          return false;
        }
      }
    }
    const blockedDays = this.disabledDays();
    if (blockedDays !== undefined && blockedDays.includes(date.getDay())) {
      return false;
    }
    return true;
  }

  /** A month can be picked when some of its days can. */
  private isMonthSelectable(monthStart: Date): boolean {
    const year = monthStart.getFullYear();
    const month = monthStart.getMonth();
    const min = this.resolvedMinDate();
    if (min !== null && new Date(year, month + 1, 0).getTime() < this.startOfDay(min).getTime()) {
      return false;
    }
    const max = this.resolvedMaxDate();
    if (max !== null && monthStart.getTime() > this.startOfDay(max).getTime()) {
      return false;
    }
    const days = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: days }, (_, index) => index + 1).some((day) => this.isDaySelectable(new Date(year, month, day), true));
  }

  private isYearSelectable(year: number): boolean {
    const min = this.resolvedMinDate();
    const max = this.resolvedMaxDate();
    if ((min !== null && year < min.getFullYear()) || (max !== null && year > max.getFullYear())) {
      return false;
    }
    return Array.from({ length: 12 }, (_, month) => month).some((month) => this.isMonthSelectable(new Date(year, month, 1)));
  }

  private isInRange(date: Date): boolean {
    if (this.selectionMode() !== 'range') {
      return false;
    }
    const dates = this.selectionDates();
    const start = dates[0];
    const end = dates[1];
    if (start === undefined || end === undefined) {
      return false;
    }
    const time = this.startOfDay(date).getTime();
    return time > this.startOfDay(start).getTime() && time < this.startOfDay(end).getTime();
  }

  private resolvedMinDate(): Date | null {
    const explicit = this.minDate();
    if (explicit !== undefined && explicit !== null) {
      return explicit;
    }
    return this.firstBound(this.min());
  }

  private resolvedMaxDate(): Date | null {
    const explicit = this.maxDate();
    if (explicit !== undefined && explicit !== null) {
      return explicit;
    }
    return this.lastBound(this.max());
  }

  private firstBound(value: Date | Date[] | null | undefined): Date | null {
    if (value instanceof Date) {
      return value;
    }
    if (Array.isArray(value)) {
      const first = value[0];
      if (first instanceof Date) {
        return first;
      }
    }
    return null;
  }

  private lastBound(value: Date | Date[] | null | undefined): Date | null {
    if (value instanceof Date) {
      return value;
    }
    if (Array.isArray(value) && value.length > 0) {
      const last = value[value.length - 1];
      if (last instanceof Date) {
        return last;
      }
    }
    return null;
  }

  private resolveMonthCount(): number {
    const base = this.numberOfMonths();
    const options = this.responsiveOptions();
    const width = this.viewportWidth();
    if (options === undefined || width <= 0) {
      return this.positiveCount(base);
    }
    let best = Number.POSITIVE_INFINITY;
    let result = base;
    for (const option of options) {
      const breakpoint = Number.parseInt(option.breakpoint, 10);
      if (!Number.isNaN(breakpoint) && width <= breakpoint && breakpoint < best) {
        best = breakpoint;
        result = option.numMonths;
      }
    }
    return this.positiveCount(result);
  }

  private positiveCount(value: number): number {
    if (!Number.isFinite(value) || value < 1) {
      return 1;
    }
    return Math.floor(value);
  }

  private timeBaseDates(): Date[] {
    const dates = this.selectionDates();
    if (dates.length > 0) {
      return dates;
    }
    const closest = this.closestSelectable(this.initialVisibleDate());
    return closest === null ? [] : [closest];
  }

  /** The same date, or the closest one that can be picked, with its time: an empty field starts from it. */
  private closestSelectable(date: Date): Date | null {
    if (this.timeOnly()) {
      return date;
    }
    const min = this.resolvedMinDate();
    const max = this.resolvedMaxDate();
    let day = date;
    if (min !== null && this.startOfDay(day).getTime() < this.startOfDay(min).getTime()) {
      day = min;
    } else if (max !== null && this.startOfDay(day).getTime() > this.startOfDay(max).getTime()) {
      day = max;
    }
    for (let distance = 0; distance <= 366; distance += 1) {
      const found = [this.addDays(day, distance), this.addDays(day, -distance)].find((item) => this.isDaySelectable(item, true));
      if (found !== undefined) {
        const copy = new Date(date.getTime());
        copy.setFullYear(found.getFullYear(), found.getMonth(), found.getDate());
        return copy;
      }
    }
    return null;
  }

  /** Changes the time and not the day: after 23:59 comes 00:00 of the same day. */
  private shiftDateTime(date: Date, part: TimePart, direction: number): Date {
    let step = this.positiveStep(this.stepSecond());
    if (part === 'hour') {
      step = this.positiveStep(this.stepHour()) * 3600;
    } else if (part === 'minute') {
      step = this.positiveStep(this.stepMinute()) * 60;
    }
    const day = 86400;
    const current = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
    const next = (((current + direction * step) % day) + day) % day;
    const copy = new Date(date.getTime());
    copy.setHours(Math.floor(next / 3600), Math.floor((next % 3600) / 60), next % 60);
    return copy;
  }

  private positiveStep(value: number): number {
    if (!Number.isFinite(value) || value <= 0) {
      return 1;
    }
    return value;
  }

  private mergeTime(date: Date): Date {
    const copy = new Date(date.getTime());
    if (!this.showTime() && !this.timeOnly()) {
      copy.setHours(0, 0, 0, 0);
      return copy;
    }
    const existing = this.selectionDates()[0];
    if (existing !== undefined) {
      copy.setHours(existing.getHours(), existing.getMinutes(), existing.getSeconds(), 0);
      return copy;
    }
    const now = new Date();
    copy.setHours(now.getHours(), now.getMinutes(), 0, 0);
    return copy;
  }

  private focusedOrSelected(): Date {
    const focused = this.focusedDate();
    if (focused !== null) {
      return focused;
    }
    const selected = this.selectionDates()[0];
    if (selected !== undefined) {
      return selected;
    }
    return this.initialVisibleDate();
  }

  private initialVisibleDate(): Date {
    const selected = this.selectionDates()[0];
    if (selected !== undefined) {
      return selected;
    }
    const fallback = this.defaultDate();
    if (fallback !== undefined && fallback !== null) {
      return fallback;
    }
    return new Date();
  }

  private initialDecade(): number {
    const year = this.initialVisibleDate().getFullYear();
    return year - (year % 10);
  }

  private expandYear(year: number): number {
    const cutoffRaw = this.shortYearCutoff();
    let cutoff = 50;
    if (typeof cutoffRaw === 'number' && Number.isFinite(cutoffRaw)) {
      cutoff = cutoffRaw;
    }
    if (typeof cutoffRaw === 'string') {
      const parsed = Number(cutoffRaw);
      if (!Number.isNaN(parsed)) {
        cutoff = parsed;
      }
    }
    if (year <= cutoff) {
      return 2000 + year;
    }
    return 1900 + year;
  }

  private dateFromParts(year: number, month: number, day: number): Date | null {
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
      return null;
    }
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return null;
    }
    return date;
  }

  private monthTitle(date: Date): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { month: 'long', year: 'numeric' }).format(date);
  }

  private weekNumber(date: Date): number {
    if (this.startWeekFromFirstDayOfYear()) {
      const start = new Date(date.getFullYear(), 0, 1);
      const diff = Math.floor(
        (this.startOfDay(date).getTime() - this.startOfDay(start).getTime()) / 86400000,
      );
      return Math.floor(diff / 7) + 1;
    }
    const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    let dayNum = utc.getUTCDay();
    if (dayNum === 0) {
      dayNum = 7;
    }
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }

  private startOfWeek(date: Date): Date {
    const first = this.normalizeWeekday(this.firstDayOfWeek());
    const offset = (date.getDay() - first + 7) % 7;
    return this.addDays(date, -offset);
  }

  private endOfWeek(date: Date): Date {
    return this.addDays(this.startOfWeek(date), 6);
  }

  private addDays(date: Date, amount: number): Date {
    const next = new Date(date.getTime());
    next.setDate(next.getDate() + amount);
    return next;
  }

  private addMonths(date: Date, amount: number): Date {
    // The 31st plus a month is the last day of the next month, not a day of the one after.
    const lastDay = new Date(date.getFullYear(), date.getMonth() + amount + 1, 0).getDate();
    return new Date(date.getFullYear(), date.getMonth() + amount, Math.min(date.getDate(), lastDay));
  }

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private isSameDay(left: Date, right: Date): boolean {
    return (
      left.getFullYear() === right.getFullYear() &&
      left.getMonth() === right.getMonth() &&
      left.getDate() === right.getDate()
    );
  }

  private isSameMonth(left: Date, right: Date): boolean {
    return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth();
  }

  private toIso(date: Date): string {
    return `${date.getFullYear()}-${this.pad2(date.getMonth() + 1)}-${this.pad2(date.getDate())}`;
  }

  private pad2(value: number): string {
    return String(value).padStart(2, '0');
  }

  private normalizeWeekday(value: number): number {
    if (!Number.isFinite(value)) {
      return 1;
    }
    const normalized = Math.floor(value) % 7;
    if (normalized < 0) {
      return normalized + 7;
    }
    return normalized;
  }

  private resolvedVariant(): InputVariant {
    const value = this.variant();
    if (value !== undefined) {
      return value;
    }
    return 'outlined';
  }
}
