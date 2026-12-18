import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AiDemoComponent } from './ai-demo.component';
import { OverlayDemoComponent } from './overlay-demo.component';
import { MapDemoComponent } from './map-demo.component';
import { CalendarDemoComponent } from './calendar-demo.component';
import {
  DiagramDemoComponent,
} from './diagram-demo.component';
import { SpreadsheetDemoComponent } from './spreadsheet-demo.component';
import {
  HeatmapChartDemoComponent,
  TreemapChartDemoComponent,
  CandlestickChartDemoComponent,
  ChartSyncDemoComponent,
} from './charts3-demo.component';
import {
  Scatter3dChartDemoComponent,
  Bar3dChartDemoComponent,
  SurfaceChartDemoComponent,
  FunctionPlotDemoComponent,
} from './charts-3d-demo.component';
import {
  PieChartDemoComponent,
  GaugeChartDemoComponent,
  RadarChartDemoComponent,
  PolarChartDemoComponent,
} from './charts2-demo.component';
import {
  LineChartDemoComponent,
  RangeAreaChartDemoComponent,
  BarChartDemoComponent,
  WaterfallChartDemoComponent,
  ScatterChartDemoComponent,
  ComboChartDemoComponent,
} from './charts-demo.component';
import {
  RippleDemoComponent,
} from './ripple-demo.component';
import {
  Viewer3dDemoComponent,
} from './viewer-3d-demo.component';
import {
  VirtualScrollerDemoComponent,
} from './virtual-scroller-demo.component';
import {
  MentionDemoComponent,
} from './mention-demo.component';
import {
  HotkeysDemoComponent,
  TableOfContentsDemoComponent,
  TabNavDemoComponent,
  KanbanDemoComponent,
  SortableListDemoComponent,
  ImageDemoComponent,
  VideoDemoComponent,
  NotificationCenterDemoComponent,
  MegaMenuCustomDemo,
} from './medium-demo.component';
import {
  AlertDemoComponent,
  CountdownDemoComponent,
  CountingNumberDemoComponent,
  QrCodeDemoComponent,
  InfiniteScrollDemoComponent,
  ObserversDemoComponent,
  PipesDemoComponent,
} from './utilities-demo.component';
import {
  ScrollAreaDemoComponent,
  AspectRatioDemoComponent,
  EmptyStateDemoComponent,
  DescriptionListDemoComponent,
  StatCardDemoComponent,
} from './data-display-demo.component';
import {
  CardDemoComponent,
  PanelDemoComponent,
  FieldsetDemoComponent,
  CollapsibleDemoComponent,
  ClickOutsideDemoComponent,
} from './layout-demo.component';
import { SamplePdfEngine } from './demo-pdf-engine';
import { FormField, email, form, required } from '@angular/forms/signals';
import {
  type AutoCompleteCompleteEvent,
  ConfirmationService,
  type CyrCarouselBreakpoints,
  type CyrCarouselItem,
  type TextEditorToolbar,
  CyrToastService,
  type CyrToastSeverity,
  type CyrOrganizationChartNode,
  type CyrTreeTableCellEditEvent,
  type CyrTreeTableNode,
  type CyrTreeTableRowEditEvent,
  type CyrGalleryImage,
  type CyrChatMessage,
  type CyrChatUser,
  type CyrMeterItem,
  type CyrDialogPosition,
  type CyrMenuItem,
  type CyrSidebarCollapsible,
  type CyrSidebarSide,
  type CyrSidebarVariant,
  type CyrMenuItemClickEvent,
  type CyrTreeNode,
  type CyrTreeNodeDropEvent,
  type CyrStep,
  type CyrOption,
  type CyrTagSeverity,
  type CyrAccordionValue,
  type CyrTableColumn,
  type CyrTableSort,
  type CyrTableFilters,
  type CyrTableCellEditEvent,
  type CyrTableRowEditEvent,
  type CyrTableHeaderGroup,
  type CyrTooltipOptions,
  type CyrTreeSelectNode,
} from '@cyrvane/ui';
import { CyrAccordionComponent, CyrAccordionItemComponent } from '@cyrvane/ui/accordion/public-api';
import { CyrAttachmentComponent, CyrAttachmentGroupComponent } from '@cyrvane/ui/attachment/public-api';
import { CyrAutoFocusDirective } from '@cyrvane/ui/auto-focus/public-api';
import { CyrAutocompleteComponent } from '@cyrvane/ui/autocomplete/public-api';
import { CyrAvatarComponent, CyrAvatarGroupComponent } from '@cyrvane/ui/avatar/public-api';
import { CyrBadgeComponent, CyrOverlayBadgeComponent } from '@cyrvane/ui/badge/public-api';
import { CyrBlockUiComponent, CyrBlockUiMaskDirective } from '@cyrvane/ui/block-ui/public-api';
import { CyrBreadcrumbComponent } from '@cyrvane/ui/breadcrumb/public-api';
import { CyrBubbleComponent, CyrBubbleGroupComponent, CyrBubbleReactionsComponent } from '@cyrvane/ui/bubble/public-api';
import { CyrButtonComponent } from '@cyrvane/ui/button/public-api';
import { CyrCarouselComponent } from '@cyrvane/ui/carousel/public-api';
import { CyrCascadeSelectComponent } from '@cyrvane/ui/cascade-select/public-api';
import { CyrChatComponent } from '@cyrvane/ui/chat/public-api';
import { CyrCheckboxComponent, CyrCheckboxGroupComponent } from '@cyrvane/ui/checkbox/public-api';
import { CyrChipComponent } from '@cyrvane/ui/chip/public-api';
import { CyrCodeBlockComponent } from '@cyrvane/ui/code-block/public-api';
import { CyrCommandMenuComponent, CyrCommandMenuItemDirective } from '@cyrvane/ui/command-menu/public-api';
import { CyrCompareComponent } from '@cyrvane/ui/compare/public-api';
import { CyrConfirmDialogComponent } from '@cyrvane/ui/confirm-dialog/public-api';
import { CyrConfirmPopupComponent } from '@cyrvane/ui/confirm-popup/public-api';
import { CyrContextMenuComponent } from '@cyrvane/ui/context-menu/public-api';
import { CyrCopyComponent } from '@cyrvane/ui/copy/public-api';
import { CyrCountryFlagDirective } from '@cyrvane/ui/country-flag/public-api';
import { CyrDatepickerComponent } from '@cyrvane/ui/datepicker/public-api';
import { CyrDialogComponent } from '@cyrvane/ui/dialog/public-api';
import { CyrDividerComponent } from '@cyrvane/ui/divider/public-api';
import { CyrLinkDirective, CyrTextDirective } from '@cyrvane/ui/text/public-api';
import { CyrDockComponent } from '@cyrvane/ui/dock/public-api';
import { CyrDrawerComponent, CyrDrawerFooterDirective, CyrDrawerHeaderDirective } from '@cyrvane/ui/drawer/public-api';
import { CyrFileUploadComponent } from '@cyrvane/ui/file-upload/public-api';
import { CyrFocusTrapDirective } from '@cyrvane/ui/focus-trap/public-api';
import { CyrGalleryComponent } from '@cyrvane/ui/gallery/public-api';
import { CyrBuiltinIconComponent } from '@cyrvane/ui/icon/public-api';
import { CyrImageEditorComponent } from '@cyrvane/ui/image-editor/public-api';
import { CyrInplaceComponent, CyrInplaceContentDirective, CyrInplaceDisplayDirective } from '@cyrvane/ui/inplace/public-api';
import { CyrInputColorComponent } from '@cyrvane/ui/input-color/public-api';
import { CyrInputGroupAddonComponent, CyrInputGroupComponent } from '@cyrvane/ui/input-group/public-api';
import { CyrInputMaskDirective } from '@cyrvane/ui/input-mask/public-api';
import { CyrInputNumberComponent } from '@cyrvane/ui/input-number/public-api';
import { CyrInputOtpComponent } from '@cyrvane/ui/input-otp/public-api';
import { CyrInputPasswordComponent } from '@cyrvane/ui/input-password/public-api';
import { CyrInputTagsComponent } from '@cyrvane/ui/input-tags/public-api';
import { CyrInputTextComponent } from '@cyrvane/ui/input-text/public-api';
import { CyrKbdComponent } from '@cyrvane/ui/kbd/public-api';
import { CyrKeyFilterDirective } from '@cyrvane/ui/key-filter/public-api';
import { CyrKnobComponent } from '@cyrvane/ui/knob/public-api';
import { CyrLabelComponent } from '@cyrvane/ui/label/public-api';
import { CyrListboxComponent } from '@cyrvane/ui/listbox/public-api';
import { CyrMarkerComponent } from '@cyrvane/ui/marker/public-api';
import { CyrMegaMenuComponent } from '@cyrvane/ui/mega-menu/public-api';
import { CyrMenuComponent } from '@cyrvane/ui/menu/public-api';
import { CyrMenubarComponent } from '@cyrvane/ui/menubar/public-api';
import { CyrMessageComponent } from '@cyrvane/ui/message/public-api';
import { CyrMeterGroupComponent } from '@cyrvane/ui/meter-group/public-api';
import { CyrMultiSelectComponent } from '@cyrvane/ui/multi-select/public-api';
import { CyrOrderListComponent, CyrOrderListItemDirective } from '@cyrvane/ui/order-list/public-api';
import { CyrOrganizationChartComponent, CyrOrganizationChartNodeDirective } from '@cyrvane/ui/organization-chart/public-api';
import { CyrPaginatorComponent } from '@cyrvane/ui/paginator/public-api';
import { CyrPdfViewerComponent } from '@cyrvane/ui/pdf-viewer/public-api';
import { CyrPickListComponent } from '@cyrvane/ui/pick-list/public-api';
import { CyrPopoverComponent } from '@cyrvane/ui/popover/public-api';
import { CyrProgressBarComponent } from '@cyrvane/ui/progress-bar/public-api';
import { CyrProgressSpinnerComponent } from '@cyrvane/ui/progress-spinner/public-api';
import { CyrRadioButtonComponent, CyrRadioGroupComponent } from '@cyrvane/ui/radio-button/public-api';
import { CyrRatingComponent } from '@cyrvane/ui/rating/public-api';
import { CyrResizableComponent, CyrResizableHandleComponent, CyrResizablePanelComponent } from '@cyrvane/ui/resizable/public-api';
import { CyrScrollTopComponent } from '@cyrvane/ui/scroll-top/public-api';
import { CyrSelectComponent } from '@cyrvane/ui/select/public-api';
import { CyrSelectButtonComponent } from '@cyrvane/ui/select-button/public-api';
import { CyrSidebarComponent, CyrSidebarContentComponent, CyrSidebarFooterComponent, CyrSidebarGroupComponent, CyrSidebarHeaderComponent, CyrSidebarLayoutComponent, CyrSidebarNavComponent, CyrSidebarTriggerComponent } from '@cyrvane/ui/sidebar/public-api';
import { CyrSignaturePadComponent } from '@cyrvane/ui/signature-pad/public-api';
import { CyrSkeletonComponent } from '@cyrvane/ui/skeleton/public-api';
import { CyrSliderComponent } from '@cyrvane/ui/slider/public-api';
import { CyrSpeedDialButtonDirective, CyrSpeedDialComponent, CyrSpeedDialItemDirective } from '@cyrvane/ui/speed-dial/public-api';
import { CyrSplitButtonComponent } from '@cyrvane/ui/split-button/public-api';
import { CyrStepperComponent } from '@cyrvane/ui/stepper/public-api';
import { CyrTableCellDirective, CyrTableComponent, CyrTableEmptyDirective, CyrTableExpansionDirective } from '@cyrvane/ui/table/public-api';
import { CyrTabComponent, CyrTabsComponent } from '@cyrvane/ui/tabs/public-api';
import { CyrTagComponent } from '@cyrvane/ui/tag/public-api';
import { CyrTerminalComponent } from '@cyrvane/ui/terminal/public-api';
import { CyrTextEditorComponent } from '@cyrvane/ui/text-editor/public-api';
import { CyrTextareaComponent } from '@cyrvane/ui/textarea/public-api';
import { CyrTieredMenuComponent, CyrTieredMenuItemDirective } from '@cyrvane/ui/tiered-menu/public-api';
import { CyrTimelineComponent, CyrTimelineContentDirective, CyrTimelineMarkerDirective, CyrTimelineOppositeDirective } from '@cyrvane/ui/timeline/public-api';
import { CyrToastComponent } from '@cyrvane/ui/toast/public-api';
import { CyrToggleButtonComponent } from '@cyrvane/ui/toggle-button/public-api';
import { CyrToggleSwitchComponent } from '@cyrvane/ui/toggle-switch/public-api';
import { CyrToolbarComponent } from '@cyrvane/ui/toolbar/public-api';
import { CyrTooltipDirective } from '@cyrvane/ui/tooltip/public-api';
import { CyrTreeComponent } from '@cyrvane/ui/tree/public-api';
import { CyrTreeSelectComponent } from '@cyrvane/ui/tree-select/public-api';
import { CyrTreeTableCellDirective, CyrTreeTableComponent, CyrTreeTableEmptyDirective } from '@cyrvane/ui/tree-table/public-api';

interface DemoMember {
  value: string;
  label: string;
  role: string;
  initials: string;
}

/** Gradient image for the carousel examples, so they work without network access. */
function slideImage(from: string, to: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='960' height='540' viewBox='0 0 960 540'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs><rect width='960' height='540' fill='url(#g)'/><circle cx='760' cy='120' r='170' fill='white' fill-opacity='0.14'/><circle cx='170' cy='470' r='230' fill='black' fill-opacity='0.14'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

interface DemoPerson {
  id: number;
  name: string;
  role: string;
  city: string;
  age: number;
  status: 'Activo' | 'Pausado';
}

const DEMO_PEOPLE: readonly DemoPerson[] = [
  ['Ana', 'Design', 'Córdoba', 31],
  ['Leo', 'Engineering', 'Rosario', 27],
  ['Sofía', 'Product', 'Mendoza', 35],
  ['Mateo', 'Engineering', 'Buenos Aires', 42],
  ['Valentina', 'Marketing', 'La Plata', 29],
  ['Tomás', 'Support', 'Salta', 24],
  ['Camila', 'Engineering', 'Neuquén', 33],
  ['Bruno', 'Design', 'Mar del Plata', 38],
  ['Martina', 'Sales', 'Tucumán', 26],
  ['Joaquín', 'Engineering', 'Córdoba', 30],
  ['Lucía', 'Product', 'Rosario', 45],
  ['Nicolás', 'Support', 'Santa Fe', 22],
  ['Julieta', 'Marketing', 'Bariloche', 36],
  ['Franco', 'Sales', 'Mendoza', 28],
  ['Paula', 'Engineering', 'Buenos Aires', 39],
  ['Ignacio', 'Design', 'Posadas', 34],
  ['Agustina', 'Support', 'Córdoba', 25],
  ['Santiago', 'Engineering', 'Rosario', 41],
  ['Florencia', 'Product', 'La Plata', 32],
  ['Gonzalo', 'Sales', 'Ushuaia', 37],
  ['Micaela', 'Marketing', 'Paraná', 23],
  ['Facundo', 'Engineering', 'San Juan', 44],
  ['Carla', 'Design', 'Córdoba', 30],
].map(([name, role, city, age], index): DemoPerson => ({
  id: index + 1,
  name: name as string,
  role: role as string,
  city: city as string,
  age: age as number,
  status: index % 4 === 2 ? 'Pausado' : 'Activo',
}));

interface ConfirmPositionCell {
  position: CyrDialogPosition;
  arrow: boolean;
  rotate: number;
}

interface CascadeDemoOption {
  label: string;
  value: string;
  items?: readonly CascadeDemoOption[];
}

@Component({
  selector: 'app-component-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AiDemoComponent,
    OverlayDemoComponent,
    CalendarDemoComponent, MapDemoComponent,
    DiagramDemoComponent,
    SpreadsheetDemoComponent,
    HeatmapChartDemoComponent,
    TreemapChartDemoComponent,
    CandlestickChartDemoComponent,
    ChartSyncDemoComponent,
    Scatter3dChartDemoComponent,
    Bar3dChartDemoComponent,
    SurfaceChartDemoComponent,
    FunctionPlotDemoComponent,
    PieChartDemoComponent,
    GaugeChartDemoComponent,
    RadarChartDemoComponent,
    PolarChartDemoComponent,
    LineChartDemoComponent,
    RangeAreaChartDemoComponent,
    BarChartDemoComponent,
    WaterfallChartDemoComponent,
    ScatterChartDemoComponent,
    ComboChartDemoComponent,
    RippleDemoComponent,
    Viewer3dDemoComponent,
    MegaMenuCustomDemo,
    VirtualScrollerDemoComponent,
    MentionDemoComponent,
    HotkeysDemoComponent,
    TableOfContentsDemoComponent,
    TabNavDemoComponent,
    KanbanDemoComponent,
    SortableListDemoComponent,
    ImageDemoComponent,
    VideoDemoComponent,
    NotificationCenterDemoComponent,
      AlertDemoComponent,
    CountdownDemoComponent,
    CountingNumberDemoComponent,
    QrCodeDemoComponent,
    InfiniteScrollDemoComponent,
    ObserversDemoComponent,
    PipesDemoComponent,
    ScrollAreaDemoComponent,
    AspectRatioDemoComponent,
    EmptyStateDemoComponent,
    DescriptionListDemoComponent,
    StatCardDemoComponent,
    CardDemoComponent,
    PanelDemoComponent,
    FieldsetDemoComponent,
    CollapsibleDemoComponent,
    ClickOutsideDemoComponent,
    ReactiveFormsModule,
    FormField,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrAutocompleteComponent,
    CyrAvatarComponent,
    CyrAvatarGroupComponent,
    CyrBadgeComponent,
    CyrOverlayBadgeComponent,
    CyrBreadcrumbComponent,
    CyrBuiltinIconComponent,
    CyrButtonComponent,
    CyrCountryFlagDirective,
    CyrCarouselComponent,
    CyrCascadeSelectComponent,
    CyrCheckboxComponent,
    CyrCheckboxGroupComponent,
    CyrChipComponent,
    CyrConfirmDialogComponent,
    CyrConfirmPopupComponent,
    CyrContextMenuComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrDividerComponent,
    CyrLinkDirective,
    CyrTextDirective,
    CyrFileUploadComponent,
    CyrInputColorComponent,
    CyrInputGroupAddonComponent,
    CyrInputGroupComponent,
    CyrInputMaskDirective,
    CyrInputNumberComponent,
    CyrInputOtpComponent,
    CyrInputPasswordComponent,
    CyrInputTagsComponent,
    CyrInputTextComponent,
    CyrKeyFilterDirective,
    CyrKnobComponent,
    CyrLabelComponent,
    CyrListboxComponent,
    CyrMenuComponent,
    CyrMessageComponent,
    CyrMultiSelectComponent,
    CyrPaginatorComponent,
    CyrPickListComponent,
    CyrPopoverComponent,
    CyrProgressBarComponent,
    CyrProgressSpinnerComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrRatingComponent,
    CyrSignaturePadComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrSkeletonComponent,
    CyrSliderComponent,
    CyrSplitButtonComponent,
    CyrStepperComponent,
    CyrTabComponent,
    CyrTableCellDirective,
  CyrTableExpansionDirective,
    CyrTableComponent,
    CyrTableEmptyDirective,
    CyrTabsComponent,
    CyrTagComponent,
    CyrScrollTopComponent,
    CyrTextareaComponent,
    CyrTextEditorComponent,
    CyrToastComponent,
    CyrToggleButtonComponent,
    CyrToggleSwitchComponent,
    CyrToolbarComponent,
    CyrTooltipDirective,
    CyrTreeComponent,
    CyrFocusTrapDirective,
    CyrAutoFocusDirective,
    CyrKbdComponent,
    CyrOrderListComponent,
    CyrOrderListItemDirective,
    CyrOrganizationChartComponent,
    CyrOrganizationChartNodeDirective,
    CyrTreeTableComponent,
    CyrTreeTableCellDirective,
    CyrTreeTableEmptyDirective,
    CyrGalleryComponent,
    CyrCompareComponent,
    CyrTerminalComponent,
    CyrChatComponent,
    CyrImageEditorComponent,
    CyrTieredMenuComponent,
    CyrTieredMenuItemDirective,
    CyrMenubarComponent,
    CyrMegaMenuComponent,
    CyrDockComponent,
    CyrCommandMenuComponent,
    CyrCommandMenuItemDirective,
    CyrDrawerComponent,
    CyrDrawerFooterDirective,
    CyrDrawerHeaderDirective,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarFooterComponent,
    CyrSidebarGroupComponent,
    CyrSidebarHeaderComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarTriggerComponent,
    CyrCopyComponent,
    CyrCodeBlockComponent,
    CyrMarkerComponent,
    CyrBubbleComponent,
    CyrBubbleGroupComponent,
    CyrBubbleReactionsComponent,
    CyrAttachmentComponent,
    CyrAttachmentGroupComponent,
    CyrResizableComponent,
    CyrResizablePanelComponent,
    CyrResizableHandleComponent,
    CyrSpeedDialButtonDirective,
    CyrSpeedDialComponent,
    CyrSpeedDialItemDirective,
    CyrInplaceComponent,
    CyrInplaceDisplayDirective,
    CyrInplaceContentDirective,
    CyrMeterGroupComponent,
    CyrBlockUiComponent,
    CyrBlockUiMaskDirective,
    CyrTimelineComponent,
    CyrTimelineContentDirective,
    CyrTimelineOppositeDirective,
    CyrTimelineMarkerDirective,
    CyrPdfViewerComponent,
    CyrTreeSelectComponent,
  ],
  template: `
    <div class="demo">
      @switch (slug()) {
        @case ('accordion') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('multiple') {
                <div class="w-full max-w-xl">
                  <cyr-accordion [(value)]="faqMultiple" multiple>
                    <cyr-accordion-item value="shipping" header="How long does shipping take?">
                      <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="returns" header="Can I return a product?">
                      <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="payment" header="Which payment methods do you accept?">
                      <p>Credit and debit cards, bank transfer and digital wallets.</p>
                    </cyr-accordion-item>
                  </cyr-accordion>
                </div>
              }
              @case ('bordered') {
                <div class="w-full max-w-xl">
                  <cyr-accordion [(value)]="faq" variant="bordered">
                    <cyr-accordion-item value="shipping" header="How long does shipping take?">
                      <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="returns" header="Can I return a product?">
                      <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="payment" header="Which payment methods do you accept?">
                      <p>Credit and debit cards, bank transfer and digital wallets.</p>
                    </cyr-accordion-item>
                  </cyr-accordion>
                </div>
              }
              @case ('disabled') {
                <div class="w-full max-w-xl">
                  <cyr-accordion [(value)]="faq">
                    <cyr-accordion-item value="shipping" header="How long does shipping take?">
                      <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="returns" header="Can I return a product?">
                      <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="payment" header="Which payment methods do you accept?" disabled>
                      <p>Credit and debit cards, bank transfer and digital wallets.</p>
                    </cyr-accordion-item>
                  </cyr-accordion>
                </div>
              }
              @case ('template') {
                <div class="w-full max-w-xl">
                  <cyr-accordion [(value)]="faq">
                    <cyr-accordion-item value="shipping">
                      <ng-template #header let-expanded>
                        <cyr-builtin-icon icon="map-pin" sizeClass="size-4" />
                        Shipping
                        <cyr-tag [label]="expanded ? 'Open' : '3 days'" severity="secondary" rounded />
                      </ng-template>
                      <p>Orders arrive in 3 to 5 business days.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="returns">
                      <ng-template #header>
                        <cyr-builtin-icon icon="refresh" sizeClass="size-4" />
                        Returns
                      </ng-template>
                      <p>Returns are free within 30 days.</p>
                    </cyr-accordion-item>
                  </cyr-accordion>
                </div>
              }
              @default {
                <div class="w-full max-w-xl">
                  <cyr-accordion [(value)]="faq">
                    <cyr-accordion-item value="shipping" header="How long does shipping take?">
                      <p>Orders arrive in 3 to 5 business days. Express shipping takes 1 to 2 days.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="returns" header="Can I return a product?">
                      <p>Yes, within 30 days of delivery, as long as it is unused and in its box.</p>
                    </cyr-accordion-item>
                    <cyr-accordion-item value="payment" header="Which payment methods do you accept?">
                      <p>Credit and debit cards, bank transfer and digital wallets.</p>
                    </cyr-accordion-item>
                  </cyr-accordion>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('autocomplete') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icon') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="countries" icon="search" label="Country" />
                  <cyr-autocomplete [options]="countries" icon="map-pin" iconPos="right" label="Destination" />
                  <cyr-autocomplete [options]="options" type="email" label="Email">
                    <ng-template #icon>
                      <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                      </svg>
                    </ng-template>
                  </cyr-autocomplete>
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-autocomplete size="small" [options]="options" placeholder="Small" />
                  <cyr-autocomplete [options]="options" placeholder="Normal" />
                  <cyr-autocomplete size="large" [options]="options" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-autocomplete
                  class="w-72"
                  variant="filled"
                  [options]="options"
                  placeholder="Search"
                />
              }
              @case ('invalid') {
                <cyr-autocomplete class="w-72" invalid invalidText="Select a suggestion." [options]="options" placeholder="Search" />
              }
              @case ('disabled') {
                <cyr-autocomplete class="w-72" disabled [options]="options" placeholder="Search" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-autocomplete
                    class="w-72"
                    label="Static"
                    labelType="static"
                    [options]="options"
                    placeholder="Search"
                  />
                  <cyr-autocomplete
                    class="w-72"
                    label="Over"
                    labelType="over"
                    [options]="options"
                    placeholder="Search"
                  />
                  <cyr-autocomplete
                    class="w-72"
                    label="In"
                    labelType="in"
                    [options]="options"
                    placeholder="Search"
                  />
                  <cyr-autocomplete
                    class="w-72"
                    label="On"
                    labelType="on"
                    [options]="options"
                    placeholder="Search"
                  />
                  <cyr-autocomplete
                    class="w-72"
                    label="Inset"
                    labelType="inset"
                    [options]="options"
                    placeholder="Search"
                  />
                </div>
              }
              @case ('helpText') {
                <cyr-autocomplete
                  class="w-72"
                  [options]="options"
                  label="Search"
                  helpText="Type to see suggestions."
                />
              }
              @case ('loading') {
                <div class="stack w-72">
                  <cyr-autocomplete
                    label="Search"
                    placeholder="Type a city"
                    [suggestions]="acResults()"
                    [loading]="acSearching()"
                    (completeMethod)="acSearch($event)"
                  />
                  <cyr-autocomplete label="Search" loading loadingText="Searching suggestions…" />
                </div>
              }
              @case ('dropdown') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="countries" dropdown placeholder="Select a country" />
                  <cyr-autocomplete [options]="countries" dropdown dropdownMode="current" placeholder="dropdownMode current" />
                </div>
              }
              @case ('template') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="countries" placeholder="Select a country">
                    <ng-template #item let-option>
                      <span class="flex items-center gap-2">
                        <span [cyrCountryFlag]="option.code"></span>
                        {{ option.label }}
                      </span>
                    </ng-template>
                    <ng-template #header>
                      <p class="px-1 font-medium">Available countries</p>
                    </ng-template>
                    <ng-template #footer>
                      <cyr-button severity="secondary" size="small" [fluid]="true" icon="plus" label="Add new" />
                    </ng-template>
                  </cyr-autocomplete>
                </div>
              }
              @case ('group') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="groupedCities" group placeholder="Search a city">
                    <ng-template #group let-group>
                      <span class="flex items-center gap-2">
                        <span [cyrCountryFlag]="group.code"></span>
                        {{ group.label }}
                      </span>
                    </ng-template>
                  </cyr-autocomplete>
                </div>
              }
              @case ('forceSelection') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="countries" forceSelection placeholder="Only countries from the list" />
                </div>
              }
              @case ('clearIcon') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="countries" showClear placeholder="Clear button" />
                  <cyr-autocomplete [options]="countries" showClear placeholder="Custom icon">
                    <ng-template #clearicon>
                      <cyr-builtin-icon fallback="trash" sizeClass="size-3.5" />
                    </ng-template>
                  </cyr-autocomplete>
                </div>
              }
              @case ('virtualScroll') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="items" virtualScroll [virtualScrollItemSize]="36" dropdown placeholder="10,000 items" />
                </div>
              }
              @case ('multiple') {
                <div class="stack w-72">
                  <cyr-autocomplete [options]="countries" multiple placeholder="Multiple countries" />
                </div>
              }
              @default {
                <cyr-autocomplete
                  class="w-72"
                  [(value)]="textValue"
                  [options]="options"
                  label="Search"
                />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('avatar') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icon') {
                <div class="row">
                  <cyr-avatar icon="user" ariaLabel="Guest" />
                  <cyr-avatar icon="user" ariaLabel="Guest" shape="square" />
                  <cyr-avatar icon="star" ariaLabel="Favorite" background="#fef3c7" color="#78350f" />
                </div>
              }
              @case ('image') {
                <div class="row">
                  <cyr-avatar src="images/avatar-lf.svg" alt="Lucía Ferreyra" />
                  <cyr-avatar src="images/avatar-tr.svg" alt="Tomás Rivero" shape="square" />
                  <cyr-avatar src="broken.png" alt="Carla Méndez" initials="CM" />
                </div>
              }
              @case ('size') {
                <div class="row">
                  <cyr-avatar initials="SM" size="sm" ariaLabel="Small" />
                  <cyr-avatar initials="MD" ariaLabel="Medium" />
                  <cyr-avatar initials="LG" size="lg" ariaLabel="Large" />
                  <cyr-avatar initials="XL" size="xl" ariaLabel="Extra large" />
                </div>
              }
              @case ('group') {
                <div class="row">
                  <cyr-avatar-group aria-label="Team members">
                    <cyr-avatar initials="LF" ariaLabel="Lucía Ferreyra" />
                    <cyr-avatar initials="TR" ariaLabel="Tomás Rivero" background="#dbeafe" color="#1e3a8a" />
                    <cyr-avatar initials="CM" ariaLabel="Carla Méndez" background="#dcfce7" color="#14532d" />
                    <cyr-avatar initials="+4" ariaLabel="4 more" />
                  </cyr-avatar-group>
                </div>
              }
              @case ('badge') {
                <div class="row">
                  <cyr-overlay-badge value="4">
                    <cyr-avatar initials="LF" size="lg" ariaLabel="Lucía Ferreyra, 4 messages" />
                  </cyr-overlay-badge>
                  <cyr-overlay-badge dot severity="success">
                    <cyr-avatar src="images/avatar-tr.svg" alt="Tomás Rivero, online" size="lg" />
                  </cyr-overlay-badge>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-avatar initials="LF" ariaLabel="Lucía Ferreyra" />
                  <cyr-avatar initials="TR" ariaLabel="Tomás Rivero" background="#dbeafe" color="#1e3a8a" />
                  <cyr-avatar initials="CM" ariaLabel="Carla Méndez" shape="square" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('badge') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('severity') {
                <div class="row">
                  <cyr-badge value="2" />
                  <cyr-badge value="6" severity="secondary" />
                  <cyr-badge value="8" severity="success" />
                  <cyr-badge value="4" severity="info" />
                  <cyr-badge value="9" severity="warn" />
                  <cyr-badge value="3" severity="danger" />
                  <cyr-badge value="5" severity="contrast" />
                </div>
              }
              @case ('size') {
                <div class="row">
                  <cyr-badge value="8" size="sm" />
                  <cyr-badge value="8" />
                  <cyr-badge value="8" size="lg" />
                  <cyr-badge value="8" size="xl" />
                </div>
              }
              @case ('dot') {
                <div class="row">
                  <cyr-badge dot />
                  <cyr-badge dot severity="success" />
                  <cyr-badge dot severity="danger" size="lg" />
                </div>
              }
              @case ('overlay') {
                <div class="row">
                  <cyr-overlay-badge value="4">
                    <cyr-button icon="calendar" variant="outline" ariaLabel="Events, 4 new" />
                  </cyr-overlay-badge>
                  <cyr-overlay-badge value="99+" severity="primary">
                    <cyr-avatar initials="LF" shape="circle" />
                  </cyr-overlay-badge>
                  <cyr-overlay-badge dot severity="success">
                    <cyr-avatar initials="TR" shape="circle" />
                  </cyr-overlay-badge>
                </div>
              }
              @case ('button') {
                <div class="row">
                  <cyr-button label="Emails" badge="2" />
                  <cyr-button label="Messages" badge="8" badgeSeverity="contrast" severity="secondary" />
                </div>
              }
              @default {
                <div class="row">
                  <cyr-badge value="2" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('breadcrumb') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icons') {
                <div class="flex flex-col gap-4">
                  <cyr-breadcrumb [items]="breadcrumbIcons" />
                </div>
              }
              @case ('separator') {
                <div class="flex flex-col gap-4">
                  <cyr-breadcrumb [home]="home" [items]="breadcrumbs">
                    <ng-template #separator>/</ng-template>
                  </cyr-breadcrumb>
                </div>
              }
              @case ('template') {
                <div class="flex flex-col gap-4">
                  <cyr-breadcrumb [home]="home" [items]="breadcrumbs">
                    <ng-template #item let-item let-current="current">
                      @if (current) {
                        <cyr-tag [label]="item.label" aria-current="page" />
                      } @else {
                        <a class="underline-offset-4 hover:underline" [href]="item.href" [attr.aria-label]="item.ariaLabel">{{ item.label ?? 'Home' }}</a>
                      }
                    </ng-template>
                  </cyr-breadcrumb>
                </div>
              }
              @default {
                <div class="flex flex-col gap-4">
                  <cyr-breadcrumb [home]="home" [items]="breadcrumbs" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('button') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('basic') {
                <cyr-button>Submit</cyr-button>
              }
              @case ('icons') {
                <div class="stack">
                  <div class="row">
                    <cyr-button icon="search" [iconOnly]="true" ariaLabel="Search" />
                    <cyr-button icon="user" label="User" />
                    <cyr-button icon="save" iconPos="right" label="Save" />
                  </div>
                  <div class="row">
                    <cyr-button icon="heart" iconPos="top" label="Like" />
                    <cyr-button icon="refresh" iconPos="bottom" label="Refresh" />
                  </div>
                </div>
              }
              @case ('loading') {
                <div class="row">
                  <cyr-button
                    icon="send"
                    label="Send"
                    [loading]="buttonLoading()"
                    (pressed)="loadButton()"
                  />
                  <cyr-button loading icon="refresh" [iconOnly]="true" ariaLabel="Loading" />
                </div>
              }
              @case ('severity') {
                <div class="row">
                  <cyr-button severity="primary">Primary</cyr-button>
                  <cyr-button severity="secondary">Secondary</cyr-button>
                  <cyr-button severity="success">Success</cyr-button>
                  <cyr-button severity="info">Info</cyr-button>
                  <cyr-button severity="warn">Warn</cyr-button>
                  <cyr-button severity="help">Help</cyr-button>
                  <cyr-button severity="danger">Danger</cyr-button>
                  <cyr-button severity="contrast">Contrast</cyr-button>
                </div>
              }
              @case ('rounded') {
                <div class="row">
                  <cyr-button rounded severity="primary">Primary</cyr-button>
                  <cyr-button rounded severity="secondary">Secondary</cyr-button>
                  <cyr-button rounded severity="success">Success</cyr-button>
                  <cyr-button rounded severity="info">Info</cyr-button>
                  <cyr-button rounded severity="warn">Warn</cyr-button>
                  <cyr-button rounded severity="help">Help</cyr-button>
                  <cyr-button rounded severity="danger">Danger</cyr-button>
                  <cyr-button rounded severity="contrast">Contrast</cyr-button>
                </div>
              }
              @case ('text') {
                <div class="row">
                  <cyr-button text severity="primary">Primary</cyr-button>
                  <cyr-button text severity="secondary">Secondary</cyr-button>
                  <cyr-button text severity="success">Success</cyr-button>
                  <cyr-button text severity="info">Info</cyr-button>
                  <cyr-button text severity="warn">Warn</cyr-button>
                  <cyr-button text severity="help">Help</cyr-button>
                  <cyr-button text severity="danger">Danger</cyr-button>
                  <cyr-button text severity="contrast">Contrast</cyr-button>
                </div>
              }
              @case ('outlined') {
                <div class="row">
                  <cyr-button outlined severity="primary">Primary</cyr-button>
                  <cyr-button outlined severity="secondary">Secondary</cyr-button>
                  <cyr-button outlined severity="success">Success</cyr-button>
                  <cyr-button outlined severity="info">Info</cyr-button>
                  <cyr-button outlined severity="warn">Warn</cyr-button>
                  <cyr-button outlined severity="help">Help</cyr-button>
                  <cyr-button outlined severity="danger">Danger</cyr-button>
                  <cyr-button outlined severity="contrast">Contrast</cyr-button>
                </div>
              }
              @case ('icon-only') {
                <div class="stack">
                  <div class="row">
                    <cyr-button icon="check" [iconOnly]="true" severity="primary" ariaLabel="Check" />
                    <cyr-button icon="star" [iconOnly]="true" severity="secondary" ariaLabel="Star" />
                    <cyr-button
                      icon="search"
                      [iconOnly]="true"
                      severity="success"
                      ariaLabel="Search"
                    />
                    <cyr-button icon="info" [iconOnly]="true" severity="info" ariaLabel="Info" />
                    <cyr-button icon="warning" [iconOnly]="true" severity="warn" ariaLabel="Warn" />
                    <cyr-button icon="question" [iconOnly]="true" severity="help" ariaLabel="Help" />
                    <cyr-button icon="times" [iconOnly]="true" severity="danger" ariaLabel="Close" />
                    <cyr-button icon="eye" [iconOnly]="true" severity="contrast" ariaLabel="View" />
                  </div>
                  <div class="row">
                    <cyr-button
                      icon="check"
                      [iconOnly]="true"
                      outlined
                      severity="primary"
                      ariaLabel="Check"
                    />
                    <cyr-button
                      icon="star"
                      [iconOnly]="true"
                      outlined
                      severity="secondary"
                      ariaLabel="Star"
                    />
                    <cyr-button
                      icon="search"
                      [iconOnly]="true"
                      outlined
                      severity="success"
                      ariaLabel="Search"
                    />
                    <cyr-button
                      icon="info"
                      [iconOnly]="true"
                      outlined
                      severity="info"
                      ariaLabel="Info"
                    />
                    <cyr-button
                      icon="warning"
                      [iconOnly]="true"
                      outlined
                      severity="warn"
                      ariaLabel="Warn"
                    />
                    <cyr-button
                      icon="question"
                      [iconOnly]="true"
                      outlined
                      severity="help"
                      ariaLabel="Help"
                    />
                    <cyr-button
                      icon="times"
                      [iconOnly]="true"
                      outlined
                      severity="danger"
                      ariaLabel="Close"
                    />
                    <cyr-button
                      icon="eye"
                      [iconOnly]="true"
                      outlined
                      severity="contrast"
                      ariaLabel="View"
                    />
                  </div>
                </div>
              }
              @case ('badge') {
                <div class="row">
                  <cyr-button label="Emails" badge="2" />
                  <cyr-button
                    label="Messages"
                    icon="star"
                    badge="8"
                    badgeSeverity="contrast"
                    severity="secondary"
                  />
                  <cyr-button
                    label="Messages"
                    icon="search"
                    badge="2"
                    badgeSeverity="danger"
                    outlined
                  />
                  <cyr-button
                    label="Notifications"
                    icon="info"
                    badge="4"
                    badgeSeverity="info"
                    severity="info"
                  />
                </div>
              }
              @case ('sizes') {
                <div class="row">
                  <cyr-button size="small" label="Small" />
                  <cyr-button label="Normal" />
                  <cyr-button size="large" label="Large" />
                </div>
              }
              @case ('disabled') {
                <div class="row">
                  <cyr-button disabled label="Submit" />
                  <cyr-button disabled outlined label="Submit" />
                  <cyr-button disabled text label="Submit" />
                </div>
              }
              @default {
                <div class="row">
                  <cyr-button>Primary</cyr-button>
                  <cyr-button variant="secondary">Secondary</cyr-button>
                  <cyr-button variant="outline">Outline</cyr-button>
                  <cyr-button variant="ghost">Ghost</cyr-button>
                  <cyr-button icon="check" label="Save" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('carousel') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('multiple') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="cards" [perView]="3" [perMove]="1" gap="1rem" ariaLabel="Colors">
                    <ng-template #item let-card let-index="index">
                      <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
                        {{ index + 1 }}
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('loop') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="cards" type="loop" [perView]="2" gap="1rem" ariaLabel="Colors">
                    <ng-template #item let-card let-index="index">
                      <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
                        {{ index + 1 }}
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('fade') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="slides" type="fade" rewind ariaLabel="Gallery" />
                </div>
              }
              @case ('autoplay') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="slides" type="loop" autoplay [interval]="4000" ariaLabel="Gallery" />
                </div>
              }
              @case ('centered') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="cards" type="loop" [perView]="1.6" centered gap="1rem" ariaLabel="Colors">
                    <ng-template #item let-card let-index="index">
                      <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
                        {{ index + 1 }}
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('padding') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="cards" [perView]="2" gap="1rem" [padding]="{ start: '0px', end: '4rem' }" ariaLabel="Colors">
                    <ng-template #item let-card let-index="index">
                      <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
                        {{ index + 1 }}
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('autoWidth') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="widths" perView="auto" gap="0.75rem" pagination="none" ariaLabel="Sizes">
                    <ng-template #item let-width>
                      <div class="grid h-28 place-items-center rounded-md bg-muted text-sm font-semibold" [style.width.px]="width">
                        {{ width }}px
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('responsive') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="cards" [perView]="1" gap="1rem" [breakpoints]="breakpoints" ariaLabel="Colors">
                    <ng-template #item let-card let-index="index">
                      <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
                        {{ index + 1 }}
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('pagination') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="slides" pagination="fraction" ariaLabel="Gallery" />
                  <cyr-carousel class="mt-6 block" [items]="slides" pagination="progress" ariaLabel="Gallery" />
                </div>
              }
              @case ('vertical') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="cards" direction="vertical" height="12rem" gap="1rem" wheel ariaLabel="Colors">
                    <ng-template #item let-card let-index="index">
                      <div class="grid h-full place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
                        {{ index + 1 }}
                      </div>
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('thumbnails') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel #main [items]="slides" type="fade" pagination="none" ariaLabel="Gallery" />
                  <cyr-carousel
                    class="mt-3 block"
                    [items]="slides"
                    [navFor]="main"
                    [perView]="4"
                    gap="0.5rem"
                    padding="3px"
                    pagination="none"
                    [arrows]="false"
                    ariaLabel="Thumbnails"
                  >
                    <ng-template #item let-slide>
                      <img class="block aspect-video w-full rounded-md object-cover" [src]="slide.src" alt="" draggable="false" />
                    </ng-template>
                  </cyr-carousel>
                </div>
              }
              @case ('template') {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="slides" [perView]="2" gap="1rem" ariaLabel="Destinations">
                    <ng-template #item let-slide let-active="active">
                      <article class="overflow-hidden rounded-md border border-border bg-card">
                        <img class="block aspect-video w-full object-cover" [src]="slide.src" [alt]="slide.alt" draggable="false" />
                        <div class="p-3">
                          <h3 class="text-sm font-semibold">{{ slide.title }}</h3>
                          <p class="text-xs text-muted-foreground">{{ active ? 'Current slide' : 'Gradient study' }}</p>
                        </div>
                      </article>
                    </ng-template>
                    <ng-template #previousicon><cyr-builtin-icon icon="chevron-left" /></ng-template>
                    <ng-template #nexticon><cyr-builtin-icon icon="chevron-right" /></ng-template>
                  </cyr-carousel>
                </div>
              }
              @default {
                <div class="w-full max-w-2xl">
                  <cyr-carousel [items]="slides" ariaLabel="Gallery" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('checkbox') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('group') {
                <cyr-checkbox-group [(value)]="checkboxToppings" label="Toppings" orientation="horizontal">
                  <cyr-checkbox inputValue="cheese" label="Cheese" />
                  <cyr-checkbox inputValue="mushroom" label="Mushroom" />
                  <cyr-checkbox inputValue="pepper" label="Pepper" />
                  <cyr-checkbox inputValue="onion" label="Onion" />
                </cyr-checkbox-group>
              }
              @case ('dynamic') {
                <cyr-checkbox-group [(value)]="checkboxCategories" label="Categories">
                  @for (category of categories; track category.key) {
                    <cyr-checkbox [inputValue]="category.key" [label]="category.name" />
                  }
                </cyr-checkbox-group>
              }
              @case ('group-required') {
                <cyr-checkbox-group [formControl]="contactControl" label="Contact me by" helpText="Choose at least one channel.">
                  <cyr-checkbox inputValue="email" label="Email" />
                  <cyr-checkbox inputValue="phone" label="Phone" />
                  <cyr-checkbox inputValue="sms" label="SMS" />
                </cyr-checkbox-group>
              }
              @case ('indeterminate') {
                <div class="flex flex-col gap-3">
                  <cyr-checkbox
                    label="All channels"
                    controlled
                    [value]="allChannels()"
                    [indeterminate]="someChannels()"
                    (onChange)="toggleAllChannels($event.checked)"
                  />
                  <div class="flex flex-col gap-3 pl-6">
                    @for (channel of channels; track channel) {
                      <cyr-checkbox [(value)]="selectedChannels" [binary]="false" [inputValue]="channel" [label]="channel" />
                    }
                  </div>
                </div>
              }
              @case ('controlled') {
                <fieldset class="flex flex-col gap-3">
                  <legend class="mb-3 text-sm font-medium">Pick up to two interests</legend>
                  @for (interest of interests; track interest) {
                    <cyr-checkbox
                      controlled
                      [binary]="false"
                      [value]="pickedInterests()"
                      [inputValue]="interest"
                      [label]="interest"
                      (onChange)="pickInterests($event.checked)"
                    />
                  }
                </fieldset>
              }
              @case ('size') {
                <div class="flex flex-wrap items-center gap-4">
                  <cyr-checkbox size="small" label="Small" />
                  <cyr-checkbox label="Normal" />
                  <cyr-checkbox size="large" label="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-checkbox variant="filled" label="Filled" />
              }
              @case ('invalid') {
                <cyr-checkbox invalid invalidText="You must accept the terms." label="I accept the terms" />
              }
              @case ('disabled') {
                <div class="flex flex-wrap gap-4">
                  <cyr-checkbox disabled label="Disabled" />
                  <cyr-checkbox disabled [value]="true" label="Disabled checked" />
                </div>
              }
              @case ('helpText') {
                <cyr-checkbox label="Subscribe" helpText="We send one email per month." />
              }
              @case ('template') {
                <cyr-checkbox [(value)]="favorite" label="Favorite">
                  <ng-template #icon let-checked="checked" let-class="class">
                    @if (checked) {
                      <cyr-builtin-icon fallback="star" filled [sizeClass]="class" />
                    }
                  </ng-template>
                </cyr-checkbox>
              }
              @default {
                <cyr-checkbox [(value)]="checked" label="Remember me" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('chip') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icon') {
                <div class="row">
                  <cyr-chip label="Favorites" icon="star" />
                  <cyr-chip label="Calendar" icon="calendar" />
                  <cyr-chip label="Location" icon="map-pin" removable />
                </div>
              }
              @case ('image') {
                <div class="row">
                  <cyr-chip label="Lucía Ferreyra" image="/images/avatar-lf.svg" />
                  <cyr-chip label="Tomás Rivero" image="/images/avatar-tr.svg" removable />
                </div>
              }
              @case ('removable') {
                <cyr-button
                  class="absolute end-3 top-3"
                  icon="refresh"
                  variant="ghost"
                  size="sm"
                  ariaLabel="Restore chips"
                  [disabled]="chipTags().length === 4"
                  (pressed)="resetTags()"
                />
                <div class="row">
                  @for (tag of chipTags(); track tag) {
                    <cyr-chip [label]="tag" removable (removed)="removeTag(tag)" />
                  }
                </div>
              }
              @case ('template') {
                <div class="row">
                  <cyr-chip removable>
                    <span class="font-semibold">3</span>
                    filters applied
                    <ng-template #removeicon>
                      <cyr-builtin-icon icon="trash" sizeClass="size-3.5" />
                    </ng-template>
                  </cyr-chip>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-chip label="Action" />
                  <cyr-chip label="Comedy" />
                  <cyr-chip label="Mystery" />
                  <cyr-chip label="Thriller" removable />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('confirm-dialog') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('basic') {
                <div class="row">
                  <cyr-button variant="outline" (pressed)="confirmSave($event, 'basicDialog')"
                    >Save</cyr-button
                  >
                  <cyr-button variant="destructive" (pressed)="confirmDelete($event, 'basicDialog')"
                    >Delete</cyr-button
                  >
                </div>
                <cyr-confirm-dialog key="basicDialog" />
              }
              @case ('position') {
                <div class="position-matrix">
                  @for (row of confirmPositionMatrix; track $index) {
                    @for (cell of row; track cell.position) {
                      <cyr-button
                        variant="outline"
                        buttonClass="w-full justify-center"
                        (pressed)="confirmAtPosition($event, cell.position)"
                      >
                        @if (cell.arrow) {
                          <svg
                            class="position-arrow"
                            viewBox="0 0 16 16"
                            aria-hidden="true"
                            [style.transform]="'rotate(' + cell.rotate + 'deg)'"
                          >
                            <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" />
                          </svg>
                        } @else {
                          <span class="position-dot" aria-hidden="true"></span>
                        }
                        {{ cell.position }}
                      </cyr-button>
                    }
                  }
                </div>
                <cyr-confirm-dialog key="positionDialog" [position]="confirmPosition()" />
              }
              @case ('template') {
                <cyr-button (pressed)="confirmTemplate($event)">Confirm</cyr-button>
                <cyr-confirm-dialog #cd key="templateDialog">
                  <ng-template #header>
                    <div class="flex items-center gap-ui-2">
                      <span
                        class="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground"
                      >
                        VK
                      </span>
                      <span class="font-semibold">Confirm action</span>
                    </div>
                  </ng-template>
                  <ng-template #icon>
                    <svg
                      class="size-6 text-primary"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </ng-template>
                  <ng-template #message let-message>
                    <p class="border-b border-border pb-ui-3">{{ message.message }}</p>
                  </ng-template>
                  <ng-template #footer>
                    <cyr-button variant="outline" (pressed)="cd.onReject()">Cancel</cyr-button>
                    <cyr-button (pressed)="cd.onAccept()">Save</cyr-button>
                  </ng-template>
                </cyr-confirm-dialog>
              }
              @case ('headless') {
                <cyr-button (pressed)="confirmHeadless($event)">Save</cyr-button>
                <cyr-confirm-dialog key="headlessDialog">
                  <ng-template #headless let-message let-onAccept="onAccept" let-onReject="onReject">
                    <div
                      class="mt-6 flex w-80 flex-col items-center rounded-xl border border-border bg-card p-ui-6 text-center text-card-foreground shadow-xl"
                    >
                      <div
                        class="-mt-12 flex size-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground shadow-md"
                      >
                        ?
                      </div>
                      <span class="mt-ui-4 text-xl font-bold">{{ message.header }}</span>
                      <p class="mt-ui-2 text-ui text-muted-foreground">{{ message.message }}</p>
                      <div class="mt-ui-6 flex w-full gap-ui-2">
                        <cyr-button buttonClass="w-full" (pressed)="onAccept()">Save</cyr-button>
                        <cyr-button variant="outline" buttonClass="w-full" (pressed)="onReject()"
                          >Cancel</cyr-button
                        >
                      </div>
                    </div>
                  </ng-template>
                </cyr-confirm-dialog>
              }
              @default {
                <cyr-button (pressed)="confirmPreview($event)">Show dialog</cyr-button>
                <cyr-confirm-dialog />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('confirm-popup') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('service') {
                <div class="row">
                  <cyr-confirm-popup key="removeMember" />
                  <cyr-button variant="outline" (pressed)="confirmRemove($event)">Remove member</cyr-button>
                </div>
              }
              @case ('template') {
                <div class="row">
                  <cyr-confirm-popup acceptLabel="Publish" rejectLabel="Not yet" defaultFocus="reject">
                    <ng-template #content>
                      <div class="flex w-64 flex-col gap-2 text-sm">
                        <p class="font-semibold">Publish the release notes?</p>
                        <p class="text-muted-foreground">Everyone in the workspace will get an email.</p>
                      </div>
                    </ng-template>
                    <cyr-button>Publish</cyr-button>
                  </cyr-confirm-popup>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-confirm-popup message="Archive this project?" acceptLabel="Archive" (confirmed)="notifyArchived()">
                    <cyr-button variant="outline">Archive</cyr-button>
                  </cyr-confirm-popup>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('context-menu') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('list') {
                <div class="flex w-full flex-col items-center gap-3">
                  <ul class="w-full max-w-md divide-y divide-border rounded-lg border border-border">
                    @for (file of contextFiles; track file) {
                      <li>
                        <cyr-context-menu [items]="menuActions" [ariaLabel]="file + ' actions'" (itemClick)="onFileAction(file, $event)">
                          <div tabindex="0" class="flex items-center gap-2 px-3 py-2 text-sm outline-none focus-visible:bg-accent">
                            <cyr-builtin-icon icon="file" sizeClass="size-4" />
                            {{ file }}
                          </div>
                        </cyr-context-menu>
                      </li>
                    }
                  </ul>
                  <p class="text-sm text-muted-foreground">Last action: {{ menuChoice() }}</p>
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-context-menu [items]="menuActions" ariaLabel="File actions" (itemClick)="onMenuClick($event)">
                    <div tabindex="0" class="flex h-40 w-full max-w-md flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span>Right-click here, or focus it and press Shift + F10.</span>
                      <span>Last action: {{ menuChoice() }}</span>
                    </div>
                  </cyr-context-menu>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('datepicker') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('format') {
                <cyr-datepicker class="w-72" [(value)]="formattedDate" label="Date" dateFormat="yyyy-mm-dd" />
              }
              @case ('icon') {
                <div class="flex flex-wrap gap-4">
                  <cyr-datepicker class="w-72" [(value)]="iconDate" label="Button" showIcon />
                  <cyr-datepicker class="w-72" [(value)]="inputIconDate" label="Default icon" showIcon iconDisplay="input" />
                  <cyr-datepicker class="w-72" [(value)]="customIconDate" label="Custom icon" showIcon iconDisplay="input" timeOnly>
                    <ng-template #inputicon>
                      <cyr-builtin-icon fallback="clock" />
                    </ng-template>
                  </cyr-datepicker>
                </div>
              }
              @case ('minMax') {
                <cyr-datepicker class="w-72" [(value)]="rangeLimitedDate" label="Date" [minDate]="minDate" [maxDate]="maxDate" [readonlyInput]="true" />
              }
              @case ('disabledDates') {
                <cyr-datepicker class="w-72" [(value)]="workDate" label="Working day" [disabledDays]="[0, 6]" [disabledDates]="holidays" />
              }
              @case ('multiple') {
                <cyr-datepicker class="w-72" [(value)]="dates" label="Dates" selectionMode="multiple" [readonlyInput]="true" />
              }
              @case ('range') {
                <cyr-datepicker class="w-72" [(value)]="rangeDates" label="Range" selectionMode="range" [readonlyInput]="true" />
              }
              @case ('buttonBar') {
                <div class="flex flex-wrap gap-4">
                  <cyr-datepicker class="w-72" [(value)]="barDate" label="Basic" showButtonBar />
                  <cyr-datepicker class="w-72" [(value)]="customBarDates" label="Customized" selectionMode="range" showButtonBar [readonlyInput]="true">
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
                </div>
              }
              @case ('time') {
                <div class="flex flex-wrap gap-4">
                  <cyr-datepicker class="w-72" [(value)]="dateTime12" label="12h format" showTime hourFormat="12" />
                  <cyr-datepicker class="w-72" [(value)]="dateTime" label="24h format" showTime />
                  <cyr-datepicker class="w-72" [(value)]="time" label="Time only" timeOnly />
                </div>
              }
              @case ('monthPicker') {
                <cyr-datepicker class="w-72" [(value)]="month" label="Month" view="month" dateFormat="mm/yyyy" [readonlyInput]="true" />
              }
              @case ('yearPicker') {
                <cyr-datepicker class="w-72" [(value)]="year" label="Year" view="year" dateFormat="yyyy" [readonlyInput]="true" />
              }
              @case ('multipleMonths') {
                <cyr-datepicker class="w-72" [(value)]="tripDates" label="Trip" selectionMode="range" [numberOfMonths]="2" [readonlyInput]="true" />
              }
              @case ('weekNumbers') {
                <cyr-datepicker class="w-72" [(value)]="weekDate" label="Date" showWeek [firstDayOfWeek]="1" />
              }
              @case ('modelType') {
                <cyr-datepicker class="w-72" [(value)]="isoDate" label="Date" dataType="string" dateFormat="yyyy-mm-dd" />
                <p class="mt-2 text-sm">Value: {{ isoDate() || 'empty' }}</p>
              }
              @case ('dateTemplate') {
                <cyr-datepicker class="w-72" [(value)]="templateDate" label="Date">
                  <ng-template #date let-date>
                    <span [class.font-bold]="date.day > 10 && date.day < 15" [class.underline]="date.day > 10 && date.day < 15">
                      {{ date.day }}
                    </span>
                  </ng-template>
                </cyr-datepicker>
              }
              @case ('inline') {
                <cyr-datepicker [(value)]="inlineDate" inline ariaLabel="Date" />
              }
              @case ('clearIcon') {
                <cyr-datepicker class="w-72" [(value)]="clearableDate" label="Date" showClear />
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-datepicker class="w-72" size="small" placeholder="Small" />
                  <cyr-datepicker class="w-72" placeholder="Normal" />
                  <cyr-datepicker class="w-72" size="large" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-datepicker class="w-72" variant="filled" label="Date" />
              }
              @case ('invalid') {
                <cyr-datepicker class="w-72" invalid invalidText="Enter a valid date." label="Date" />
              }
              @case ('disabled') {
                <cyr-datepicker class="w-72" disabled label="Date" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-datepicker class="w-72" label="Static" labelType="static" />
                  <cyr-datepicker class="w-72" label="Over" labelType="over" />
                  <cyr-datepicker class="w-72" label="In" labelType="in" />
                  <cyr-datepicker class="w-72" label="On" labelType="on" />
                  <cyr-datepicker class="w-72" label="Inset" labelType="inset" />
                </div>
              }
              @case ('helpText') {
                <cyr-datepicker class="w-72" label="Date" helpText="Use the DD/MM/YYYY format." />
              }
              @default {
                <cyr-datepicker class="w-72" [(value)]="date" label="Date" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('dialog') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('position') {
                <div class="row">
                  @for (place of dialogPlaces; track place) {
                    <cyr-button variant="outline" (pressed)="openDialogAt(place)">{{ place }}</cyr-button>
                  }
                  <cyr-dialog [(visible)]="dialogPlaceOpen" [position]="dialogPlace()" header="Filters" [draggable]="false">
                    <p class="text-sm text-muted-foreground">Narrow the list by status, owner and date.</p>
                  </cyr-dialog>
                </div>
              }
              @case ('maximizable') {
                <div class="row">
                  <cyr-button variant="outline" (pressed)="dialogMaxOpen.set(true)">Open report</cyr-button>
                  <cyr-dialog [(visible)]="dialogMaxOpen" header="Monthly report" maximizable draggable resizable>
                    <p class="text-sm text-muted-foreground">Drag the header to move it, the corner to resize it, or maximize it to use the whole screen.</p>
                  </cyr-dialog>
                </div>
              }
              @case ('nonmodal') {
                <div class="row">
                  <cyr-button variant="outline" (pressed)="dialogFreeOpen.set(true)">Open notes</cyr-button>
                  <cyr-dialog [(visible)]="dialogFreeOpen" header="Notes" [modal]="false" [blockScroll]="false" position="bottomright" draggable>
                    <p class="text-sm text-muted-foreground">The page stays usable while this window is open.</p>
                  </cyr-dialog>
                </div>
              }
              @case ('template') {
                <div class="row">
                  <cyr-button variant="outline" (pressed)="dialogTplOpen.set(true)">Open invitation</cyr-button>
                  <cyr-dialog [(visible)]="dialogTplOpen">
                    <ng-template #header>
                      <span class="flex items-center gap-2 font-semibold">
                        <cyr-avatar src="images/avatar-lf.svg" alt="" size="sm" />
                        Lara invited you
                      </span>
                    </ng-template>
                    <p class="text-sm text-muted-foreground">Join the Design team workspace.</p>
                    <ng-template #footer>
                      <cyr-button (pressed)="dialogTplOpen.set(false)">Join</cyr-button>
                    </ng-template>
                  </cyr-dialog>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-button (pressed)="dialogOpen.set(true)">Edit profile</cyr-button>
                  <cyr-dialog [(visible)]="dialogOpen" header="Edit profile">
                    <p class="mb-4 text-sm text-muted-foreground">Update the name shown to your team.</p>
                    <cyr-input-text label="Name" value="Lara Fuentes" fluid />
                    <ng-template #footer>
                      <cyr-button variant="outline" (pressed)="dialogOpen.set(false)">Cancel</cyr-button>
                      <cyr-button (pressed)="dialogOpen.set(false)">Save</cyr-button>
                    </ng-template>
                  </cyr-dialog>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('text') {
          @switch (example()) {
            @case ('variants') {
              <div class="grid gap-2 text-sm text-muted-foreground">
                <p cyrText linkVariant="default">Default: <a href="/installation">installation guide</a></p>
                <p cyrText linkVariant="underline">Underline: <a href="/installation">installation guide</a></p>
                <p cyrText linkVariant="primary">Primary: <a href="/installation">installation guide</a></p>
                <p cyrText linkVariant="secondary">Secondary: <a href="/installation">installation guide</a></p>
              </div>
            }
            @case ('link') {
              <div class="grid justify-items-start gap-3 text-sm">
                <a cyrLink variant="primary" href="/installation">Get started</a>
                <p cyrText linkVariant="primary" class="text-muted-foreground">
                  New here? <a href="/installation">Install the library</a> or
                  <a cyrLink variant="secondary" href="/components">browse the components</a>.
                </p>
              </div>
            }
            @default {
              <p cyrText class="text-sm text-muted-foreground">
                Read the <a href="/installation">installation guide</a> first, then add the
                <a href="/components/button">button</a> to a page.
              </p>
            }
          }
        }
        @case ('divider') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('type') {
                <div class="w-full max-w-2xl text-sm">
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider type="solid" />
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider type="dashed" />
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider type="dotted" />
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                </div>
              }
              @case ('vertical') {
                <div class="w-full max-w-2xl text-sm">
                  <div class="flex">
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <cyr-divider layout="vertical" />
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <cyr-divider layout="vertical" type="dashed" />
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  </div>
                </div>
              }
              @case ('content') {
                <div class="w-full max-w-2xl text-sm">
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider align="left">
                    <span class="font-semibold">Left</span>
                  </cyr-divider>
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider align="center" type="dotted">
                    <cyr-builtin-icon icon="star" />
                  </cyr-divider>
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider align="right">
                    <cyr-button label="Search" icon="search" size="small" outlined />
                  </cyr-divider>
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                </div>
              }
              @default {
                <div class="w-full max-w-2xl text-sm">
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  <cyr-divider />
                  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('file-upload') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('server') {
                <div class="w-full max-w-xl">
                  <cyr-file-upload label="Documents" name="documents" multiple accept=".pdf,.docx" customUpload (uploadHandler)="simulateUpload($event)" />
                </div>
              }
              @case ('basicMode') {
                <cyr-file-upload mode="basic" label="Avatar" accept="image/*" customUpload (uploadHandler)="simulateUpload($event)" />
              }
              @case ('auto') {
                <cyr-file-upload mode="basic" label="Avatar" accept="image/*" auto chooseLabel="Choose and upload" customUpload (uploadHandler)="simulateUpload($event)" />
              }
              @case ('validation') {
                <div class="w-full max-w-xl">
                  <cyr-file-upload label="Images" multiple accept="image/png,image/jpeg" [maxFileSize]="500000" [fileLimit]="3" helpText="PNG or JPG, up to 500 KB, 3 files at most." />
                </div>
              }
              @case ('template') {
                <div class="w-full max-w-xl">
                  <cyr-file-upload label="Attachments" multiple>
                    <ng-template #file let-file let-remove="remove">
                      <span class="flex-1 truncate">{{ file.name }}</span>
                      <cyr-button variant="ghost" size="sm" [ariaLabel]="'Remove ' + file.name" (pressed)="remove($event)">Remove</cyr-button>
                    </ng-template>
                    <ng-template #empty>
                      <p class="text-sm text-muted-foreground">No attachments yet. Drop files here or use Choose.</p>
                    </ng-template>
                  </cyr-file-upload>
                </div>
              }
              @case ('invalid') {
                <div class="w-full max-w-xl">
                  <cyr-file-upload invalid invalidText="Attach your resume." label="Resume" />
                </div>
              }
              @case ('disabled') {
                <div class="w-full max-w-xl">
                  <cyr-file-upload disabled label="Resume" />
                </div>
              }
              @case ('helpText') {
                <div class="w-full max-w-xl">
                  <cyr-file-upload label="Resume" accept=".pdf" helpText="PDF only." />
                </div>
              }
              @default {
                <div class="w-full max-w-xl">
                  <cyr-file-upload [(files)]="photos" label="Photos" multiple accept="image/*" [maxFileSize]="1000000" customUpload (uploadHandler)="simulateUpload($event)" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-number') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('numerals') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-number class="w-72" label="Whole number" [useGrouping]="false" />
                  <cyr-input-number class="w-72" label="No thousands separator" [useGrouping]="false" [minFractionDigits]="2" />
                  <cyr-input-number class="w-72" label="Two to five decimals" [minFractionDigits]="2" [maxFractionDigits]="5" />
                  <cyr-input-number class="w-72" label="From 0 to 100" [min]="0" [max]="100" />
                </div>
              }
              @case ('locale') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-number class="w-72" label="User locale" [minFractionDigits]="2" />
                  <cyr-input-number class="w-72" label="Argentina" locale="es-AR" [minFractionDigits]="2" />
                  <cyr-input-number class="w-72" label="United Kingdom" locale="en-GB" [minFractionDigits]="2" />
                  <cyr-input-number class="w-72" label="Switzerland" locale="de-CH" [minFractionDigits]="2" />
                </div>
              }
              @case ('currency') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-number class="w-72" label="Argentina" mode="currency" currency="ARS" locale="es-AR" />
                  <cyr-input-number class="w-72" label="Brazil" mode="currency" currency="BRL" locale="pt-BR" />
                  <cyr-input-number class="w-72" label="United Kingdom" mode="currency" currency="GBP" currencyDisplay="code" locale="en-GB" />
                  <cyr-input-number class="w-72" label="Mexico" mode="currency" currency="MXN" locale="es-MX" />
                </div>
              }
              @case ('prefixSuffix') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-number class="w-72" label="Distance" suffix=" km" />
                  <cyr-input-number class="w-72" label="Discount" suffix=" %" />
                  <cyr-input-number class="w-72" label="Weight" suffix=" kg" />
                  <cyr-input-number class="w-72" label="Oven" suffix=" °C" [min]="50" [max]="250" />
                </div>
              }
              @case ('buttons') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-number class="w-72" label="Stacked" showButtons mode="currency" currency="USD" />
                  <cyr-input-number class="w-72" label="Horizontal" showButtons buttonLayout="horizontal" [step]="0.25" mode="currency" currency="EUR" />
                </div>
              }
              @case ('vertical') {
                <cyr-input-number class="w-72" label="Vertical" showButtons buttonLayout="vertical" />
              }
              @case ('clearIcon') {
                <cyr-input-number class="w-72" [(value)]="clearNumber" label="Amount" showClear />
              }
              @case ('icon') {
                <div class="stack w-72">
                  <cyr-input-number icon="clock" label="Minutes" />
                  <cyr-input-number icon="star" iconPos="right" label="Points" />
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-input-number size="small" placeholder="Small" />
                  <cyr-input-number placeholder="Normal" />
                  <cyr-input-number size="large" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-input-number class="w-72" variant="filled" label="Quantity" />
              }
              @case ('invalid') {
                <cyr-input-number class="w-72" invalid invalidText="Enter a quantity." label="Quantity" />
              }
              @case ('disabled') {
                <cyr-input-number class="w-72" disabled label="Quantity" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-input-number class="w-72" label="Static" labelType="static" />
                  <cyr-input-number class="w-72" label="Over" labelType="over" />
                  <cyr-input-number class="w-72" label="In" labelType="in" />
                  <cyr-input-number class="w-72" label="On" labelType="on" />
                  <cyr-input-number class="w-72" label="Inset" labelType="inset" />
                </div>
              }
              @case ('helpText') {
                <cyr-input-number class="w-72" label="Quantity" helpText="Between 1 and 10." />
              }
              @default {
                <cyr-input-number class="w-72" [(value)]="quantity" label="Quantity" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-otp') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('mask') {
                <cyr-input-otp label="PIN" [length]="4" mask />
              }
              @case ('separator') {
                <div class="stack">
                  <cyr-input-otp label="Code" [separatorInterval]="3" />
                  <cyr-input-otp label="License key" [length]="8" [separatorInterval]="4" separator="/" />
                </div>
              }
              @case ('selection') {
                <div class="stack">
                  <cyr-input-otp [(value)]="selectionCode" label="Code" [separatorInterval]="3" />
                  <p class="text-sm">Value: {{ selectionCode() }}</p>
                </div>
              }
              @case ('integerOnly') {
                <cyr-input-otp label="Code" integerOnly />
              }
              @case ('length') {
                <cyr-input-otp label="Code" [length]="4" />
              }
              @case ('template') {
                <div class="stack">
                  <cyr-input-otp label="Code" [length]="4">
                    <ng-template #input let-value let-events="events" let-index="index" let-selected="selected">
                      <input
                        class="size-12 rounded-full border text-center text-lg"
                        [class.border-primary]="selected"
                        [value]="value"
                        [attr.aria-label]="'Character ' + (index + 1)"
                        maxlength="1"
                        (input)="events.input($event)"
                        (keydown)="events.keydown($event)"
                        (focus)="events.focus($event)"
                        (blur)="events.blur($event)"
                        (paste)="events.paste($event)"
                        (copy)="events.copy($event)"
                        (cut)="events.cut($event)"
                      />
                    </ng-template>
                  </cyr-input-otp>
                  <cyr-input-otp label="Code" [separatorInterval]="2">
                    <ng-template #separator>
                      <span class="size-1.5 rounded-full bg-current"></span>
                    </ng-template>
                  </cyr-input-otp>
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-input-otp size="small" />
                  <cyr-input-otp />
                  <cyr-input-otp size="large" />
                </div>
              }
              @case ('filled') {
                <cyr-input-otp variant="filled" label="Code" />
              }
              @case ('invalid') {
                <cyr-input-otp invalid invalidText="The code is incorrect." label="Code" />
              }
              @case ('disabled') {
                <cyr-input-otp disabled label="Code" />
              }
              @case ('helpText') {
                <cyr-input-otp label="Code" helpText="Enter the code we sent to your email." />
              }
              @default {
                <cyr-input-otp [(value)]="code" label="Code" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-password') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('meter') {
                <cyr-input-password autocomplete="new-password" class="w-72" [(value)]="newPassword" label="New password" feedback />
              }
              @case ('requirements') {
                <cyr-input-password autocomplete="new-password" class="w-72" [(value)]="signupPassword" label="Password" requirements />
              }
              @case ('customRequirements') {
                <cyr-input-password autocomplete="new-password"
                  class="w-72"
                  [(value)]="customPassword"
                  label="Password"
                  [requirements]="passwordRules"
                />
              }
              @case ('locale') {
                <cyr-input-password autocomplete="new-password"
                  label="Contraseña"
                  feedback
                  promptLabel="Elige una contraseña"
                  weakLabel="Débil"
                  mediumLabel="Media"
                  strongLabel="Fuerte"
                />
              }
              @case ('toggleMask') {
                <cyr-input-password autocomplete="new-password" class="w-72" label="Password" [toggleMask]="false" />
              }
              @case ('clearIcon') {
                <cyr-input-password autocomplete="new-password" class="w-72" [(value)]="clearPassword" label="Password" showClear />
              }
              @case ('template') {
                <cyr-input-password autocomplete="new-password" class="w-72" label="Password" feedback>
                  <ng-template #header>
                    <p class="mb-2 font-semibold">Pick a password</p>
                  </ng-template>
                  <ng-template #footer>
                    <ul class="mt-2 list-disc pl-5 text-sm">
                      <li>At least one lowercase</li>
                      <li>At least one uppercase</li>
                      <li>At least one numeric</li>
                      <li>Minimum 8 characters</li>
                    </ul>
                  </ng-template>
                </cyr-input-password>
              }
              @case ('icon') {
                <div class="stack w-72">
                  <cyr-input-password autocomplete="new-password" label="Password">
                    <ng-template #icon>
                      <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </ng-template>
                  </cyr-input-password>
                  <cyr-input-password autocomplete="new-password" icon="warning" iconPos="right" label="Old password" [toggleMask]="false" />
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-input-password autocomplete="new-password" size="small" placeholder="Small" />
                  <cyr-input-password autocomplete="new-password" placeholder="Normal" />
                  <cyr-input-password autocomplete="new-password" size="large" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-input-password autocomplete="new-password" class="w-72" variant="filled" label="Password" />
              }
              @case ('invalid') {
                <cyr-input-password autocomplete="new-password" class="w-72" invalid invalidText="The password is too short." label="Password" />
              }
              @case ('disabled') {
                <cyr-input-password autocomplete="new-password" class="w-72" disabled label="Password" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-input-password autocomplete="new-password" class="w-72" label="Static" labelType="static" />
                  <cyr-input-password autocomplete="new-password" class="w-72" label="Over" labelType="over" />
                  <cyr-input-password autocomplete="new-password" class="w-72" label="In" labelType="in" />
                  <cyr-input-password autocomplete="new-password" class="w-72" label="On" labelType="on" />
                  <cyr-input-password autocomplete="new-password" class="w-72" label="Inset" labelType="inset" />
                </div>
              }
              @case ('helpText') {
                <cyr-input-password autocomplete="new-password" class="w-72" label="Password" helpText="At least 8 characters." />
              }
              @default {
                <cyr-input-password autocomplete="new-password" class="w-72" [(value)]="password" label="Password" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-text') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('clear') {
                <cyr-input-text class="w-72" type="search" icon="search" label="Search" showClear [(value)]="searchText" />
              }
              @case ('search') {
                <div class="flex w-72 flex-col gap-3">
                  <cyr-input-text type="search" label="Search recipes" [debounce]="400" (onSearch)="searchRecipes($event)" />
                  <p class="text-sm text-muted-foreground" aria-live="polite">{{ recipeResults().length }} results · {{ recipeSearches() }} searches</p>
                  <ul class="flex flex-col gap-1 text-sm">
                    @for (recipe of recipeResults(); track recipe) {
                      <li>{{ recipe }}</li>
                    }
                  </ul>
                </div>
              }
              @case ('type') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-text class="w-72" [(value)]="email" type="email" label="Email" autocomplete="email" />
                  <cyr-input-text class="w-72" [(value)]="website" type="url" label="Website" placeholder="https://" />
                </div>
              }
              @case ('icon') {
                <div class="stack w-72">
                  <cyr-input-text icon="search" label="Search" />
                  <cyr-input-text icon="map-pin" iconPos="right" label="City" />
                  <cyr-input-text type="email" label="Email">
                    <ng-template #icon>
                      <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                      </svg>
                    </ng-template>
                  </cyr-input-text>
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-input-text size="small" placeholder="Small" />
                  <cyr-input-text placeholder="Normal" />
                  <cyr-input-text size="large" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-input-text class="w-72" variant="filled" label="Username" />
              }
              @case ('invalid') {
                <cyr-input-text class="w-72" invalid invalidText="This username is already taken." label="Username" />
              }
              @case ('disabled') {
                <cyr-input-text class="w-72" disabled label="Username" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-input-text class="w-72" label="Static" labelType="static" />
                  <cyr-input-text class="w-72" label="Over" labelType="over" />
                  <cyr-input-text class="w-72" label="In" labelType="in" />
                  <cyr-input-text class="w-72" label="On" labelType="on" />
                  <cyr-input-text class="w-72" label="Inset" labelType="inset" />
                </div>
              }
              @case ('helpText') {
                <cyr-input-text class="w-72" label="Username" helpText="Enter your username to reset your password." />
              }
              @case ('validation') {
                <div class="flex flex-col gap-4">
                  <cyr-input-text class="w-72" label="Username" [formControl]="username" />
                  <cyr-input-text class="w-72" label="Email" type="email" [formField]="account.email" />
                </div>
              }
              @default {
                <cyr-input-text class="w-72" [(value)]="name" label="Name" placeholder="Your name" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('focus-trap') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('toggle') {
                <div class="flex w-full flex-col items-center gap-3">
                  <div [cyrFocusTrap]="trapActive()" [focusTrapAutoFocus]="false" class="flex w-full max-w-sm flex-col gap-3 rounded-lg border p-4" [class.border-primary]="trapActive()" [class.border-border]="!trapActive()">
                    <cyr-input-text label="Search" fluid />
                    <cyr-button variant="outline" (pressed)="trapActive.set(!trapActive())">
                      {{ trapActive() ? 'Release focus' : 'Trap focus' }}
                    </cyr-button>
                  </div>
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-button variant="outline" (pressed)="addressOpen.set(true)">Edit address</cyr-button>
                  @if (addressOpen()) {
                    <form cyrFocusTrap class="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-border p-4" aria-label="Address" (keydown.escape)="addressOpen.set(false)">
                      <cyr-input-text label="Street" fluid />
                      <cyr-input-text label="City" fluid />
                      <div class="flex justify-end gap-2">
                        <cyr-button variant="outline" (pressed)="addressOpen.set(false)">Cancel</cyr-button>
                        <cyr-button (pressed)="addressOpen.set(false)">Save</cyr-button>
                      </div>
                    </form>
                  }
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('auto-focus') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('select') {
                <div class="flex w-full flex-col items-center gap-3">
                  @if (renaming()) {
                    <cyr-input-text label="File name" [(value)]="fileName" cyrAutoFocus autoFocusSelect (keydown.enter)="renaming.set(false)" (keydown.escape)="renaming.set(false)" />
                  } @else {
                    <div class="flex items-center gap-3">
                      <span class="text-sm">{{ fileName() }}</span>
                      <cyr-button size="sm" variant="outline" (pressed)="renaming.set(true)">Rename</cyr-button>
                    </div>
                  }
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <form class="flex w-full max-w-sm flex-col gap-3" aria-label="Sign in">
                    <cyr-input-text label="Email" type="email" cyrAutoFocus autoFocusPreventScroll fluid />
                    <cyr-input-password label="Password" fluid />
                    <cyr-button>Sign in</cyr-button>
                  </form>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('menu') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('groups') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-menu [items]="menuGroups" ariaLabel="Account" />
                </div>
              }
              @case ('popup') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-button variant="outline" (pressed)="actionsMenu.toggle($event)">Actions</cyr-button>
                  <cyr-menu #actionsMenu="cyrMenu" popup [items]="menuActions" ariaLabel="Actions" (itemClick)="onMenuClick($event)" />
                  <p class="text-sm text-muted-foreground">Last action: {{ menuChoice() }}</p>
                </div>
              }
              @case ('template') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-menu [items]="menuActions" ariaLabel="Actions">
                    <ng-template #item let-item>
                      <cyr-builtin-icon [icon]="item.icon ?? 'plus'" sizeClass="size-4" />
                      <span class="flex-1">{{ item.label }}</span>
                      <kbd class="text-xs text-muted-foreground">{{ shortcuts[item.label] }}</kbd>
                    </ng-template>
                  </cyr-menu>
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-menu [items]="menuActions" ariaLabel="Actions" (itemClick)="onMenuClick($event)" />
                  <p class="text-sm text-muted-foreground">Last action: {{ menuChoice() }}</p>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('message') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('severity') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message text="Primary message" severity="primary" />
                  <cyr-message text="Secondary message" severity="secondary" />
                  <cyr-message text="Success message" severity="success" />
                  <cyr-message text="Info message" severity="info" />
                  <cyr-message text="Warn message" severity="warn" />
                  <cyr-message text="Danger message" severity="danger" />
                  <cyr-message text="Contrast message" severity="contrast" />
                </div>
              }
              @case ('variant') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message text="Soft message" severity="success" />
                  <cyr-message text="Outlined message" severity="success" variant="outlined" />
                  <cyr-message text="Simple message" severity="success" variant="simple" />
                </div>
              }
              @case ('size') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message text="Small message" size="sm" />
                  <cyr-message text="Medium message" />
                  <cyr-message text="Large message" size="lg" />
                </div>
              }
              @case ('icon') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message text="Added to favorites" severity="primary" icon="star" />
                  <cyr-message text="No icon" severity="info" icon="" />
                </div>
              }
              @case ('closable') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message #note text="You can close this message." closable />
                  <cyr-button label="Show again" variant="outline" (pressed)="note.show()" />
                </div>
              }
              @case ('life') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message #saved text="Saved. This message closes after 3 seconds." severity="success" life="3000" />
                  <cyr-button label="Show again" variant="outline" (pressed)="saved.show()" />
                </div>
              }
              @case ('form') {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-input-text label="Email" placeholder="you@example.com" ariaDescribedBy="message-email-error" invalid />
                  <cyr-message id="message-email-error" text="Enter a valid email." severity="danger" variant="simple" size="sm" />
                </div>
              }
              @default {
                <div class="flex w-full max-w-lg flex-col gap-3">
                  <cyr-message text="Your changes will be saved automatically." />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('paginator') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('variants') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator [(page)]="page" [total]="120" />
                  <cyr-paginator [(page)]="page" [total]="120" variant="label" />
                  <cyr-paginator [(page)]="page" [total]="120" variant="text" />
                </div>
              }
              @case ('firstLast') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator [(page)]="page" [total]="120" showFirstLast />
                  <cyr-paginator [(page)]="page" [total]="120" variant="label" showFirstLast />
                  <cyr-paginator [(page)]="page" [total]="120" variant="text" showFirstLast />
                </div>
              }
              @case ('rowsPerPage') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator
                    [(page)]="page"
                    [(pageSize)]="paginatorPageSize"
                    [total]="120"
                    variant="text"
                    showFirstLast
                    [pageSizeOptions]="[10, 25, 50]"
                  />
                </div>
              }
              @case ('range') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator
                    [(page)]="page"
                    [(pageSize)]="paginatorPageSize"
                    [total]="120"
                 
                    align="between"
                    showRange
                    showRowsPerPageLabel
                    [pageSizeOptions]="[10, 25, 50]"
                  />
                </div>
              }
              @case ('sizes') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator [(page)]="page" [total]="120" size="sm" />
                  <cyr-paginator [(page)]="page" [total]="120" />
                  <cyr-paginator [(page)]="page" [total]="120" size="lg" />
                </div>
              }
              @case ('pageLinks') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator [(page)]="page" [total]="120" variant="text" [pageLinks]="3" />
                  <cyr-paginator [(page)]="page" [total]="120" showFirstLast [showPageLinks]="false" />
                </div>
              }
              @case ('texts') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator
                    [(page)]="page"
                    [total]="120"
                    variant="label"
                    showFirstLast
                    showRange
                    firstLabel="Start"
                    previousLabel="Back"
                    nextLabel="Forward"
                    lastLabel="End"
                    rangeTemplate="Page {page} of {pageCount} ({total} results)"
                    pageLabelTemplate="Results page {page}"
                  />
                </div>
              }
              @case ('template') {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator [(page)]="page" [total]="120" variant="text" align="between">
                    <ng-template #start let-state>
                      <cyr-button icon="refresh" variant="ghost" size="sm" ariaLabel="Reload" />
                    </ng-template>
                    <ng-template #end let-state>
                      <span class="text-sm text-muted-foreground">{{ state.first + 1 }} – {{ state.first + 10 }}</span>
                    </ng-template>
                  </cyr-paginator>
                </div>
              }
              @default {
                <div class="flex w-full flex-col gap-6">
                  <cyr-paginator [(page)]="page" [total]="120" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('pdf-viewer') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('engine') {
                <div class="w-full">
                  <cyr-pdf-viewer class="w-full" [engine]="pdfEngine" src="harbor-report" title="Harbor Lights annual report" height="32rem" />
                </div>
              }
              @case ('preview') {
                <cyr-attachment interactive popup="dialog" name="Quarterly report.pdf" description="PDF · Preview" (activate)="previewOpen.set(true)" />
                <cyr-dialog [(visible)]="previewOpen" header="Quarterly report.pdf" width="56rem" maximizable>
                  <div>
                    <cyr-pdf-viewer src="/files/quarterly-report.pdf" title="Quarterly report" height="70vh" [toolbar]="false" />
                  </div>
                </cyr-dialog>
              }
              @case ('page') {
                <div class="w-full">
                  <cyr-pdf-viewer class="w-full" native src="/files/quarterly-report.pdf" title="Quarterly report, highlights" height="28rem" [page]="2" [toolbar]="false" [downloadable]="false" />
                </div>
              }
              @case ('plain') {
                <div class="w-full">
                  <cyr-pdf-viewer class="w-full" native src="/files/quarterly-report.pdf" title="Quarterly report" height="28rem" [showHeader]="false" />
                </div>
              }
              @default {
                <div class="w-full">
                  <cyr-pdf-viewer class="w-full" src="/files/quarterly-report.pdf" title="Quarterly report" height="32rem" fileName="quarterly-report.pdf" [(thumbnails)]="pdfThumbs" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('pick-list') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('template') {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list [(source)]="pickMembers" [(target)]="pickTeam" sourceHeader="Available Members" targetHeader="Team Members">
                    <ng-template #item let-member>
                      <cyr-avatar [initials]="member.initials" shape="circle" />
                      <span class="flex flex-col">
                        <span class="font-medium">{{ member.label }}</span>
                        <span class="text-xs text-muted-foreground">{{ member.role }}</span>
                      </span>
                    </ng-template>
                  </cyr-pick-list>
                </div>
              }
              @case ('filter') {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list
                    [(source)]="pickProducts"
                    [(target)]="pickChosen"
                    optionLabel="name"
                    dataKey="id"
                    filter
                    filterBy="name"
                    sourceFilterPlaceholder="Search by name"
                    targetFilterPlaceholder="Search by name"
                    targetEmptyMessage="Drag products here"
                  />
                </div>
              }
              @case ('controls') {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list [(source)]="pickSource" [(target)]="pickTarget" [showReorderControls]="false" />
                  <cyr-pick-list [(source)]="pickSource" [(target)]="pickTarget" [showTransferControls]="false" />
                </div>
              }
              @case ('dragOnly') {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list
                    [(source)]="pickMembers"
                    [(target)]="pickTeam"
                    sourceHeader="Available Members"
                    targetHeader="Team Members"
                    [showReorderControls]="false"
                    [showTransferControls]="false"
                  >
                    <ng-template #item let-member>
                      <cyr-avatar [initials]="member.initials" shape="circle" />
                      <span class="flex flex-col">
                        <span class="font-medium">{{ member.label }}</span>
                        <span class="text-xs text-muted-foreground">{{ member.role }}</span>
                      </span>
                    </ng-template>
                  </cyr-pick-list>
                </div>
              }
              @case ('noDrag') {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list [(source)]="pickSource" [(target)]="pickTarget" [dragdrop]="false" />
                </div>
              }
              @case ('disabled') {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list [(source)]="pickSource" [(target)]="pickTarget" disabled />
                </div>
              }
              @default {
                <div class="flex w-full flex-col gap-8">
                  <cyr-pick-list [(source)]="pickSource" [(target)]="pickTarget" sourceHeader="Available" targetHeader="Selected" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('popover') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('close') {
                <div class="row">
                  <cyr-popover ariaLabel="Shortcuts" showCloseIcon>
                    <cyr-button cyrPopoverTrigger variant="outline">Shortcuts</cyr-button>
                    <div cyrPopoverContent class="w-56 pe-6 text-sm">
                      <p class="mb-1 font-semibold">Shortcuts</p>
                      <p class="text-muted-foreground">Press N to create a card and / to search.</p>
                    </div>
                  </cyr-popover>
                </div>
              }
              @case ('programmatic') {
                <div class="row">
                  <cyr-button variant="outline" (pressed)="teamPopover.toggle($event)">Team</cyr-button>
                  <cyr-popover #teamPopover="cyrPopover" ariaLabel="Team">
                    <ng-template #content let-close="closeCallback">
                      <ul class="w-56 text-sm">
                        @for (member of teamMembers; track member) {
                          <li>
                            <button type="button" class="w-full rounded-md px-2 py-1.5 text-start hover:bg-muted" (click)="close()">{{ member }}</button>
                          </li>
                        }
                      </ul>
                    </ng-template>
                  </cyr-popover>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-popover ariaLabel="Share">
                    <cyr-button cyrPopoverTrigger variant="outline">Share</cyr-button>
                    <div cyrPopoverContent class="w-64">
                      <p class="mb-2 text-sm font-semibold">Share this board</p>
                      <cyr-input-text value="cyrvane.dev/b/roadmap" ariaLabel="Link" readonly fluid />
                    </div>
                  </cyr-popover>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('progress-bar') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('dynamic') {
                <div class="flex w-full max-w-md flex-col gap-4">
                  <cyr-progress-bar [value]="progress()" ariaLabel="Processing" />
                  <cyr-button label="Restart" variant="outline" (pressed)="restart()" />
                </div>
              }
              @case ('template') {
                <div class="flex w-full max-w-md flex-col gap-4">
                  <cyr-progress-bar [value]="40" ariaLabel="Files" valueText="4 of 10 files">
                    <ng-template #value let-value>{{ value / 10 }}/10</ng-template>
                  </cyr-progress-bar>
                </div>
              }
              @case ('severity') {
                <div class="flex w-full max-w-md flex-col gap-4">
                  <cyr-progress-bar [value]="80" severity="success" ariaLabel="Storage" />
                  <cyr-progress-bar [value]="60" severity="warn" ariaLabel="Memory" />
                  <cyr-progress-bar [value]="92" severity="danger" ariaLabel="Disk" />
                </div>
              }
              @case ('size') {
                <div class="flex w-full max-w-md flex-col gap-4">
                  <cyr-progress-bar [value]="70" size="sm" ariaLabel="Small" />
                  <cyr-progress-bar [value]="70" size="md" ariaLabel="Medium" />
                  <cyr-progress-bar [value]="70" ariaLabel="Large" />
                </div>
              }
              @case ('indeterminate') {
                <div class="flex w-full max-w-md flex-col gap-4">
                  <cyr-progress-bar mode="indeterminate" size="sm" ariaLabel="Loading" />
                </div>
              }
              @default {
                <div class="flex w-full max-w-md flex-col gap-4">
                  <cyr-progress-bar [value]="50" ariaLabel="Upload" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('progress-spinner') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('size') {
                <div class="row">
                  <cyr-progress-spinner size="sm" />
                  <cyr-progress-spinner />
                  <cyr-progress-spinner size="lg" />
                  <cyr-progress-spinner size="xl" />
                </div>
              }
              @case ('custom') {
                <div class="row">
                  <cyr-progress-spinner size="lg" strokeWidth="8" fill="transparent" animationDuration="0.8s" label="Saving changes" />
                </div>
              }
              @default {
                <div class="row">
                  <cyr-progress-spinner />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('radio-button') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('horizontal') {
                <cyr-radio-group [(value)]="plan" label="Plan" orientation="horizontal">
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                  <cyr-radio-button option="team" label="Team" />
                </cyr-radio-group>
              }
              @case ('controlled') {
                <cyr-radio-group
                  controlled
                  [value]="billingPlan()"
                  label="Plan"
                  helpText="The free plan holds up to 3 projects, and this account has 5."
                  (onChange)="pickPlan($event.value)"
                >
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                  <cyr-radio-button option="team" label="Team" />
                </cyr-radio-group>
              }
              @case ('dynamic') {
                <cyr-radio-group [(value)]="selectedCategory" label="Category">
                  @for (category of categories; track category.key) {
                    <cyr-radio-button [option]="category.key" [label]="category.name" />
                  }
                </cyr-radio-group>
              }
              @case ('content') {
                <cyr-radio-group [(value)]="plan" label="Plan">
                  <cyr-radio-button option="free">
                    Free <span class="text-muted-foreground">· up to 3 projects</span>
                  </cyr-radio-button>
                  <cyr-radio-button option="pro">
                    Pro <span class="text-muted-foreground">· unlimited projects</span>
                  </cyr-radio-button>
                </cyr-radio-group>
              }
              @case ('size') {
                <div class="flex flex-wrap gap-8">
                  <cyr-radio-group size="small" label="Small">
                    <cyr-radio-button option="free" label="Free" />
                    <cyr-radio-button option="pro" label="Pro" />
                  </cyr-radio-group>
                  <cyr-radio-group label="Normal">
                    <cyr-radio-button option="free" label="Free" />
                    <cyr-radio-button option="pro" label="Pro" />
                  </cyr-radio-group>
                  <cyr-radio-group size="large" label="Large">
                    <cyr-radio-button option="free" label="Free" />
                    <cyr-radio-button option="pro" label="Pro" />
                  </cyr-radio-group>
                </div>
              }
              @case ('filled') {
                <cyr-radio-group variant="filled" label="Plan">
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                </cyr-radio-group>
              }
              @case ('invalid') {
                <cyr-radio-group invalid invalidText="Choose a plan." label="Plan">
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                </cyr-radio-group>
              }
              @case ('disabled') {
                <cyr-radio-group disabled label="Plan">
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                </cyr-radio-group>
              }
              @case ('helpText') {
                <cyr-radio-group label="Plan" helpText="You can change it later.">
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                </cyr-radio-group>
              }
              @default {
                <cyr-radio-group [(value)]="plan" label="Plan">
                  <cyr-radio-button option="free" label="Free" />
                  <cyr-radio-button option="pro" label="Pro" />
                  <cyr-radio-button option="team" label="Team" />
                </cyr-radio-group>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('scroll-top') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('custom') {
                <div class="w-full max-w-md">
                  <div class="h-72 overflow-y-auto rounded-lg border p-4" tabindex="0" aria-label="Terms of service">
                    <h3 class="mb-3 font-semibold">Terms of service</h3>
                    @for (paragraph of paragraphs; track $index) {
                      <p class="mb-4">{{ paragraph }}</p>
                    }
                    <cyr-scroll-top target="parent" threshold="40" icon="chevrons-up" behavior="auto" ariaLabel="Back to the top of the terms" />
                  </div>
                </div>
              }
              @case ('window') {
                <div class="flex w-full max-w-md flex-col items-center gap-3 text-center">
                  <cyr-builtin-icon icon="chevrons-down" sizeClass="size-6 text-muted-foreground motion-safe:animate-bounce" />
                  <p class="text-sm text-muted-foreground">
                    Scroll down this page: the button appears in the bottom corner of the screen after 400 pixels.
                  </p>
                </div>
              }
              @default {
                <div class="w-full max-w-md">
                  <div class="h-72 overflow-y-auto rounded-lg border p-4" tabindex="0" aria-label="Terms of service">
                    <h3 class="mb-3 font-semibold">Terms of service</h3>
                    @for (paragraph of paragraphs; track $index) {
                      <p class="mb-4">{{ paragraph }}</p>
                    }
                    <cyr-scroll-top target="parent" threshold="100" />
                  </div>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('select') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('checkmark') {
                <cyr-select class="w-72" [options]="options" label="City" checkmark />
              }
              @case ('editable') {
                <cyr-select class="w-72" [options]="options" label="City" editable />
              }
              @case ('group') {
                <cyr-select class="w-72" [options]="groupedCities" label="City" group />
              }
              @case ('template') {
                <cyr-select class="w-72" [(value)]="country" [options]="countries" optionValue="code" label="Country">
                  <ng-template #selecteditem let-option>
                    <span class="flex items-center gap-2">
                      <span [cyrCountryFlag]="option.code"></span>
                      {{ option.label }}
                    </span>
                  </ng-template>
                  <ng-template #item let-option>
                    <span class="flex items-center gap-2">
                      <span [cyrCountryFlag]="option.code"></span>
                      {{ option.label }}
                    </span>
                  </ng-template>
                  <ng-template #header>
                    <p class="px-3 pt-3 pb-1 text-base font-medium">Available countries</p>
                  </ng-template>
                  <ng-template #footer>
                    <div class="p-1">
                      <cyr-button severity="secondary" size="small" [fluid]="true" icon="plus" label="Add new" />
                    </div>
                  </ng-template>
                  <ng-template #dropdownicon>
                    <cyr-builtin-icon fallback="map" />
                  </ng-template>
                </cyr-select>
              }
              @case ('countryFlags') {
                <div class="stack w-72">
                  <cyr-select [options]="countries" countryFlags label="ISO-2" />
                  <cyr-select [options]="countriesIso3" countryFlags countryCodeField="iso3" countryCodeFormat="iso3" label="ISO-3" />
                  <div class="flex items-center gap-3">
                    <span cyrCountryFlag="ar"></span>
                    <img cyrCountryFlag="arg" flagAlt="Argentina" class="h-4 w-6" />
                  </div>
                </div>
              }
              @case ('filter') {
                <cyr-select class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Country" filter filterBy="label" showClear />
              }
              @case ('clearIcon') {
                <cyr-select class="w-72" [(value)]="clearableCity" [options]="options" label="City" showClear />
              }
              @case ('loading') {
                <div class="stack w-72">
                  <cyr-select [options]="options" label="City" loading />
                  <cyr-select [options]="options" label="City" loading loadingText="Loading cities…" />
                </div>
              }
              @case ('virtualScroll') {
                <cyr-select class="w-72" [options]="items" label="Item" virtualScroll [virtualScrollItemSize]="36" />
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-select size="small" [options]="options" placeholder="Small" />
                  <cyr-select [options]="options" placeholder="Normal" />
                  <cyr-select size="large" [options]="options" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-select class="w-72" variant="filled" [options]="options" label="City" />
              }
              @case ('invalid') {
                <cyr-select class="w-72" invalid invalidText="Select a city." [options]="options" label="City" />
              }
              @case ('disabled') {
                <cyr-select class="w-72" disabled [options]="options" label="City" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-select class="w-72" label="Static" labelType="static" [options]="options" />
                  <cyr-select class="w-72" label="Over" labelType="over" [options]="options" />
                  <cyr-select class="w-72" label="In" labelType="in" [options]="options" />
                  <cyr-select class="w-72" label="On" labelType="on" [options]="options" />
                  <cyr-select class="w-72" label="Inset" labelType="inset" [options]="options" />
                </div>
              }
              @case ('helpText') {
                <cyr-select class="w-72" [options]="options" label="City" helpText="Where you live." />
              }
              @default {
                <cyr-select class="w-72" [(value)]="city" [options]="options" label="City" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('select-button') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('multiple') {
                <cyr-select-button [(value)]="textStyles" [options]="styleOptions" ariaLabel="Text style" multiple />
              }
              @case ('template') {
                <cyr-select-button [options]="mapOptions" ariaLabel="Map layer">
                  <ng-template #item let-option>
                    <cyr-builtin-icon [fallback]="option.icon" />
                  </ng-template>
                </cyr-select-button>
              }
              @case ('unselectable') {
                <cyr-select-button [options]="viewOptions" ariaLabel="View" unselectable />
              }
              @case ('optionDisabled') {
                <cyr-select-button [options]="planOptions" optionDisabled="unavailable" ariaLabel="Plan" />
              }
              @case ('size') {
                <div class="stack items-start">
                  <cyr-select-button size="small" [options]="viewOptions" ariaLabel="Small" />
                  <cyr-select-button [options]="viewOptions" ariaLabel="Normal" />
                  <cyr-select-button size="large" [options]="viewOptions" ariaLabel="Large" />
                </div>
              }
              @case ('fluid') {
                <div class="w-80">
                  <cyr-select-button fluid [options]="viewOptions" ariaLabel="View" />
                </div>
              }
              @case ('invalid') {
                <cyr-select-button invalid invalidText="Choose a view." [options]="viewOptions" label="View" />
              }
              @case ('disabled') {
                <cyr-select-button disabled [options]="viewOptions" label="View" />
              }
              @case ('helpText') {
                <cyr-select-button [options]="viewOptions" label="View" helpText="Choose how results are shown." />
              }
              @default {
                <cyr-select-button [(value)]="view" [options]="viewOptions" ariaLabel="View" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('skeleton') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('card') {
                <div class="flex flex-wrap items-center gap-4">
                  <div class="flex w-72 flex-col gap-3 rounded-lg border p-4">
                    <div class="flex items-center gap-3">
                      <cyr-skeleton shape="circle" size="3rem" />
                      <div class="flex flex-1 flex-col gap-2">
                        <cyr-skeleton width="60%" />
                        <cyr-skeleton width="40%" height="0.75rem" />
                      </div>
                    </div>
                    <cyr-skeleton height="8rem" />
                    <div class="flex justify-between">
                      <cyr-skeleton width="4rem" height="2rem" />
                      <cyr-skeleton width="4rem" height="2rem" />
                    </div>
                  </div>
                </div>
              }
              @case ('list') {
                <div class="flex flex-wrap items-center gap-4">
                  <ul class="flex w-72 flex-col gap-4">
                    @for (row of [1, 2, 3]; track row) {
                      <li class="flex items-center gap-3">
                        <cyr-skeleton shape="circle" size="2.5rem" />
                        <div class="flex flex-1 flex-col gap-2">
                          <cyr-skeleton width="70%" />
                          <cyr-skeleton width="45%" height="0.75rem" />
                        </div>
                      </li>
                    }
                  </ul>
                </div>
              }
              @case ('animation') {
                <div class="flex flex-wrap items-center gap-4">
                  <cyr-skeleton width="10rem" />
                  <cyr-skeleton width="10rem" animation="pulse" />
                  <cyr-skeleton width="10rem" animation="none" />
                </div>
              }
              @default {
                <div class="flex flex-wrap items-center gap-4">
                  <cyr-skeleton width="10rem" />
                  <cyr-skeleton width="5rem" height="2rem" borderRadius="1rem" />
                  <cyr-skeleton size="3rem" />
                  <cyr-skeleton shape="circle" size="3rem" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('split-button') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icons') {
                <div class="row">
                  <cyr-split-button label="Save" icon="check" [items]="splitItems" />
                  <cyr-split-button label="Save" icon="check" iconPos="right" [items]="splitItems" />
                </div>
              }
              @case ('severity') {
                <div class="row">
                  <cyr-split-button label="Save" severity="primary" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="secondary" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="success" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="info" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="warn" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="help" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="danger" [items]="splitItems" />
                  <cyr-split-button label="Save" severity="contrast" [items]="splitItems" />
                </div>
              }
              @case ('disabled') {
                <div class="row">
                  <cyr-split-button label="Save" [items]="splitItems" disabled />
                  <cyr-split-button label="Save" [items]="splitItems" buttonDisabled />
                  <cyr-split-button label="Save" [items]="splitItems" menuButtonDisabled />
                </div>
              }
              @case ('rounded') {
                <div class="row">
                  <cyr-split-button rounded label="Save" severity="primary" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="secondary" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="success" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="info" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="warn" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="help" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="danger" [items]="splitItems" />
                  <cyr-split-button rounded label="Save" severity="contrast" [items]="splitItems" />
                </div>
              }
              @case ('text') {
                <div class="row">
                  <cyr-split-button text label="Save" severity="primary" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="secondary" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="success" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="info" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="warn" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="help" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="danger" [items]="splitItems" />
                  <cyr-split-button text label="Save" severity="contrast" [items]="splitItems" />
                </div>
              }
              @case ('outlined') {
                <div class="row">
                  <cyr-split-button outlined label="Save" severity="primary" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="secondary" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="success" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="info" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="warn" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="help" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="danger" [items]="splitItems" />
                  <cyr-split-button outlined label="Save" severity="contrast" [items]="splitItems" />
                </div>
              }
              @case ('sizes') {
                <div class="row items-center">
                  <cyr-split-button label="Save" size="small" [items]="splitItems" />
                  <cyr-split-button label="Save" [items]="splitItems" />
                  <cyr-split-button label="Save" size="large" [items]="splitItems" />
                </div>
              }
              @case ('template') {
                <cyr-split-button severity="secondary" outlined [items]="splitItems">
                  <ng-template #content>
                    <cyr-builtin-icon icon="compass" />
                    <span class="font-semibold">Explore</span>
                  </ng-template>
                  <ng-template #dropdownicon>
                    <cyr-builtin-icon icon="plus" />
                  </ng-template>
                </cyr-split-button>
              }
              @default {
                <cyr-split-button label="Save" [items]="splitItems" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('stepper') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('vertical') {
                <div class="w-full max-w-2xl">
                  <cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardVertical" orientation="vertical">
                    <ng-template #panel let-index let-step="step" let-first="first" let-last="last" let-next="next" let-prev="prev">
                      <p class="mb-4 text-sm text-muted-foreground">{{ wizardText[index] }}</p>
                      <div class="flex gap-2">
                        <cyr-button variant="outline" [disabled]="first" (pressed)="prev()">Back</cyr-button>
                        <cyr-button [disabled]="last" (pressed)="next()">Continue</cyr-button>
                      </div>
                    </ng-template>
                  </cyr-stepper>
                </div>
              }
              @case ('linear') {
                <div class="w-full max-w-2xl">
                  <cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardLinear" linear>
                    <ng-template #panel let-index let-step="step" let-first="first" let-last="last" let-next="next" let-prev="prev">
                      <p class="mb-4 text-sm text-muted-foreground">{{ wizardText[index] }}</p>
                      <div class="flex gap-2">
                        <cyr-button variant="outline" [disabled]="first" (pressed)="prev()">Back</cyr-button>
                        <cyr-button [disabled]="last" (pressed)="next()">Continue</cyr-button>
                      </div>
                    </ng-template>
                  </cyr-stepper>
                </div>
              }
              @case ('icons') {
                <div class="w-full max-w-2xl">
                  <cyr-stepper [steps]="orderSteps" [(activeIndex)]="orderIndex" />
                </div>
              }
              @default {
                <div class="w-full max-w-2xl">
                  <cyr-stepper [steps]="wizardSteps" [(activeIndex)]="wizardIndex">
                    <ng-template #panel let-index let-step="step" let-first="first" let-last="last" let-next="next" let-prev="prev">
                      <p class="mb-4 text-sm text-muted-foreground">{{ wizardText[index] }}</p>
                      <div class="flex gap-2">
                        <cyr-button variant="outline" [disabled]="first" (pressed)="prev()">Back</cyr-button>
                        <cyr-button [disabled]="last" (pressed)="next()">Continue</cyr-button>
                      </div>
                    </ng-template>
                  </cyr-stepper>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('table') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <div class="stack w-full">
              @switch (example()) {
                @case ('column-layout') {
                  <cyr-table
                    [columns]="layoutColumns"
                    [rows]="people"
                    resizableColumns
                    reorderableColumns
                    [(columnWidths)]="tableWidths"
                    [(columnOrder)]="tableOrder"
                    scrollHeight="20rem"
                  />
                }
                @case ('row-reorder') {
                  <cyr-table [columns]="taskColumns" [rows]="tableTasks()" reorderableRows (rowReorder)="tableTasks.set($event.rows)" caption="Sprint tasks by priority" />
                }
                @case ('context-menu') {
                  <cyr-context-menu [items]="contextActions" ariaLabel="Row actions" (itemClick)="onContextAction($event)">
                    <cyr-table [columns]="editColumns" [rows]="contextPeople()" [focusableRows]="true" [(contextRow)]="contextTarget" />
                  </cyr-context-menu>
                }
                @case ('state') {
                  <cyr-table #stateTable [columns]="columns" [rows]="people" stateKey="cyrvane-docs-table" searchable paginator [pageSize]="5">
                    <cyr-button cyrTableToolbar variant="outline" (pressed)="stateTable.clearState()">Forget view</cyr-button>
                  </cyr-table>
                }
                @case ('keyboard') {
                  <cyr-table [columns]="columns" [rows]="people" selectionMode="multiple" [(selection)]="keyboardSelection" caption="Team members" />
                  <p class="text-sm text-muted-foreground">{{ keyboardSelection().length }} selected</p>
                }
                @case ('cell-edit') {
                  <cyr-table [columns]="editColumns" [rows]="editPeople()" editMode="cell" (cellEdit)="onCellEdit($event)" />
                }
                @case ('row-edit') {
                  <cyr-table [columns]="editColumns" [rows]="editPeople()" editMode="row" (rowEdit)="onRowEdit($event)" />
                }
                @case ('groups') {
                  <cyr-table [columns]="groupRowColumns" [rows]="people" groupBy="role" collapsibleGroups [(collapsedGroups)]="tableCollapsed" scrollHeight="22rem" />
                }
                @case ('export') {
                  <cyr-table #exportTable [columns]="columns" [rows]="people" searchable paginator [pageSize]="5">
                    <cyr-button cyrTableToolbar variant="outline" (pressed)="exportTable.exportCsv({ fileName: 'people.csv' })">Export CSV</cyr-button>
                  </cyr-table>
                }
                @case ('virtual') {
                  <cyr-table [columns]="virtualColumns" [rows]="virtualItems" scrollHeight="20rem" [virtualRowHeight]="40" caption="Ten thousand items" />
                }
                @case ('filter') {
                  <cyr-table
                    [columns]="filterColumns"
                    [rows]="people"
                    searchable
                    [(search)]="tableSearch"
                    [(filters)]="tableFilters"
                    paginator
                    [pageSize]="5"
                  />
                }
                @case ('filter-menu') {
                  <cyr-table [columns]="menuFilterColumns" [rows]="fewPeople" filterDisplay="menu" [(filters)]="menuFilters" />
                }
                @case ('multi-sort') {
                  <cyr-table [columns]="multiSortColumns" [rows]="fewPeople" sortMode="multiple" [(sorts)]="tableSorts" />
                }
                @case ('scroll') {
                  <cyr-table [columns]="wideColumns" [rows]="people" scrollHeight="18rem" minWidth="56rem" striped />
                }
                @case ('expansion') {
                  <cyr-table #expandTable [columns]="columns" [rows]="fewPeople" [(expandedKeys)]="tableExpanded">
                    <ng-template cyrTableExpansion [cyrTableExpansionOf]="expandTable" let-row>
                      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        <dt class="text-muted-foreground">Age</dt>
                        <dd>{{ row.age }}</dd>
                        <dt class="text-muted-foreground">Status</dt>
                        <dd>{{ row.status }}</dd>
                      </dl>
                    </ng-template>
                  </cyr-table>
                }
                @case ('columns') {
                  <cyr-table
                    [columns]="groupColumns"
                    [rows]="fewPeople"
                    gridlines
                    [headerGroups]="tableHeaderGroups"
                    [(hiddenColumns)]="tableHidden"
                  >
                    <cyr-multi-select cyrTableToolbar class="w-64" label="Hidden columns" [options]="columnChoices" [(value)]="tableHidden" />
                  </cyr-table>
                }
                @case ('sort') {
                  <cyr-table [columns]="sortableColumns" [rows]="fewPeople" [(sort)]="tableSort" />
                  <p class="text-sm text-muted-foreground">sort: {{ sortLabel() }}</p>
                }
                @case ('pagination') {
                  <cyr-table
                    [columns]="sortableColumns"
                    [rows]="people"
                    paginator
                    [pageSizeOptions]="[5, 10, 25]"
                    [(page)]="tablePage"
                    [(pageSize)]="tablePageSize"
                  />
                }
                @case ('selection') {
                  <cyr-table
                    [columns]="columns"
                    [rows]="fewPeople"
                    selectionMode="multiple"
                    [(selection)]="tableSelection"
                  />
                  <p class="text-sm text-muted-foreground">{{ selectionLabel() }}</p>
                }
                @case ('templates') {
                  <cyr-table #peopleTable [columns]="templateColumns" [rows]="fewPeople">
                    <ng-template cyrTableCell="status" [cyrTableCellOf]="peopleTable" let-row>
                      <cyr-tag [label]="row.status" [severity]="statusSeverity(row.status)" />
                    </ng-template>
                    <ng-template cyrTableCell="actions" [cyrTableCellOf]="peopleTable" let-row>
                      <cyr-button size="sm" variant="ghost" (pressed)="lastAction.set(row.name)">
                        Edit
                      </cyr-button>
                    </ng-template>
                  </cyr-table>
                  @if (lastAction(); as name) {
                    <p class="text-sm text-muted-foreground">Editar: {{ name }}</p>
                  }
                }
                @case ('loading') {
                  <cyr-table [columns]="fetchColumns" [rows]="fetchPeople()" [loading]="fetchLoading()">
                    <cyr-button cyrTableToolbar icon="refresh" label="Refresh" [disabled]="fetchLoading()" (pressed)="refreshPeople()" />
                  </cyr-table>
                }
                @case ('loading-skeleton') {
                  <cyr-table [columns]="fetchColumns" [rows]="fetchPeople()" [loading]="fetchLoading()" loadingMode="skeleton">
                    <cyr-button cyrTableToolbar icon="refresh" label="Refresh" [disabled]="fetchLoading()" (pressed)="refreshPeople()" />
                  </cyr-table>
                }
                @case ('empty') {
                  <cyr-table [columns]="fetchColumns" [rows]="fetchPeople()" [loading]="fetchLoading()">
                    <cyr-button cyrTableToolbar variant="outline" [disabled]="fetchLoading()" (pressed)="refreshPeople()">Load people</cyr-button>
                    <cyr-button cyrTableToolbar variant="outline" [disabled]="fetchLoading()" (pressed)="refreshPeople(true)">Load nothing</cyr-button>
                    <ng-template cyrTableEmpty>No people match this request.</ng-template>
                  </cyr-table>
                }
                @case ('lazy') {
                  <cyr-table
                    lazy
                    paginator
                    [columns]="sortableColumns"
                    [rows]="lazyRows()"
                    [totalRecords]="people.length"
                    [(sort)]="lazySort"
                    [(page)]="lazyPage"
                    [(pageSize)]="lazyPageSize"
                  />
                }
                @default {
                  <cyr-table [columns]="columns" [rows]="fewPeople" />
                }
              }
            </div>
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tabs') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('pills') {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" variant="pills" ariaLabel="Settings">
                    <cyr-tab header="Account">
                      <p>Name, email and profile picture.</p>
                    </cyr-tab>
                    <cyr-tab header="Security">
                      <p>Password and two-step verification.</p>
                    </cyr-tab>
                    <cyr-tab header="Notifications">
                      <p>Choose which emails you receive.</p>
                    </cyr-tab>
                  </cyr-tabs>
                </div>
              }
              @case ('icons') {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" fluid ariaLabel="Places">
                    <cyr-tab header="Home" icon="home">
                      <p>Your saved places.</p>
                    </cyr-tab>
                    <cyr-tab header="Map" icon="map">
                      <p>Places near you.</p>
                    </cyr-tab>
                    <cyr-tab header="Favorites" icon="star">
                      <p>Places you marked as favorite.</p>
                    </cyr-tab>
                  </cyr-tabs>
                </div>
              }
              @case ('disabled') {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" ariaLabel="Settings">
                    <cyr-tab header="Account">
                      <p>Name, email and profile picture.</p>
                    </cyr-tab>
                    <cyr-tab header="Security">
                      <p>Password and two-step verification.</p>
                    </cyr-tab>
                    <cyr-tab header="Notifications" disabled>
                      <p>Choose which emails you receive.</p>
                    </cyr-tab>
                  </cyr-tabs>
                </div>
              }
              @case ('manual') {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" activation="manual" ariaLabel="Settings">
                    <cyr-tab header="Account">
                      <p>Name, email and profile picture.</p>
                    </cyr-tab>
                    <cyr-tab header="Security">
                      <p>Password and two-step verification.</p>
                    </cyr-tab>
                    <cyr-tab header="Notifications">
                      <p>Choose which emails you receive.</p>
                    </cyr-tab>
                  </cyr-tabs>
                </div>
              }
              @case ('template') {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" ariaLabel="Inbox">
                    <cyr-tab>
                      <ng-template #header let-active>
                        Inbox
                        <cyr-badge value="4" [severity]="active ? 'primary' : 'secondary'" size="sm" />
                      </ng-template>
                      <p>Four unread messages.</p>
                    </cyr-tab>
                    <cyr-tab header="Archive">
                      <p>Archived messages.</p>
                    </cyr-tab>
                  </cyr-tabs>
                </div>
              }
              @case ('scrollable') {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" ariaLabel="Months">
                    @for (month of months; track month) {
                      <cyr-tab [header]="month">
                        <p>Report for {{ month }}.</p>
                      </cyr-tab>
                    }
                  </cyr-tabs>
                </div>
              }
              @default {
                <div class="w-full max-w-xl">
                  <cyr-tabs [(selected)]="tab" ariaLabel="Settings">
                    <cyr-tab header="Account">
                      <p>Name, email and profile picture.</p>
                    </cyr-tab>
                    <cyr-tab header="Security">
                      <p>Password and two-step verification.</p>
                    </cyr-tab>
                    <cyr-tab header="Notifications">
                      <p>Choose which emails you receive.</p>
                    </cyr-tab>
                  </cyr-tabs>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('kbd') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('combination') {
                <div class="row">
                  <cyr-kbd [keys]="['Ctrl', 'K']" />
                  <cyr-kbd [keys]="['Ctrl', 'Shift', 'P']" />
                  <cyr-kbd [keys]="['⌘', 'S']" separator="" />
                </div>
              }
              @case ('inline') {
                <div class="row">
                  <p class="m-0 text-sm">Press <cyr-kbd size="sm" [keys]="['Ctrl', 'S']" /> to save or <cyr-kbd size="sm">Esc</cyr-kbd> to cancel.</p>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-kbd>Esc</cyr-kbd>
                  <cyr-kbd>Enter</cyr-kbd>
                  <cyr-kbd>Tab</cyr-kbd>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('inplace') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('content') {
                <div class="row">
                  <cyr-inplace>
                    <ng-template cyrInplaceDisplay>View shipping details</ng-template>
                    <ng-template cyrInplaceContent>
                      <p class="m-0 max-w-sm text-sm">Ships in 2 business days from the central warehouse. Free returns within 30 days.</p>
                    </ng-template>
                  </cyr-inplace>
                </div>
              }
              @case ('disabled') {
                <div class="row">
                  <cyr-inplace disabled>
                    <ng-template cyrInplaceDisplay>Locked field</ng-template>
                    <ng-template cyrInplaceContent>Content</ng-template>
                  </cyr-inplace>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-inplace closable ariaLabel="Edit project name" (activeChange)="projectDraft.set(projectName())">
                    <ng-template cyrInplaceDisplay>
                      <span class="font-medium">{{ projectName() }}</span>
                      <cyr-builtin-icon icon="pencil" sizeClass="size-3.5" aria-hidden="true" />
                    </ng-template>
                    <ng-template cyrInplaceContent let-close>
                      <form class="flex items-center gap-2" (submit)="$event.preventDefault(); projectName.set(projectDraft()); close()">
                        <cyr-input-text size="sm" ariaLabel="Project name" [(value)]="projectDraft" />
                        <cyr-button type="submit" size="sm" icon="check" ariaLabel="Save" />
                      </form>
                    </ng-template>
                  </cyr-inplace>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('meter-group') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icons') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-meter-group class="w-full max-w-lg" [max]="28" legendValue="value" [values]="taskStatus" />
                </div>
              }
              @case ('label') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-meter-group class="w-full max-w-lg" labelPosition="start" labelOrientation="vertical" [values]="trafficSources" />
                </div>
              }
              @case ('card') {
                <div class="flex w-full flex-col items-center gap-3">
                  <div class="w-full max-w-sm rounded-lg border border-border p-4">
                    <div class="mb-3 flex items-baseline justify-between">
                      <span class="text-sm font-medium">Storage</span>
                      <span class="text-xs text-muted-foreground">204 of 256 GB used</span>
                    </div>
                    <cyr-meter-group labelPosition="none" [max]="256" unit="GB" [values]="diskUsage" />
                  </div>
                </div>
              }
              @case ('vertical') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-meter-group class="h-56" orientation="vertical" [max]="80" unit="h" legendValue="value" [values]="sprintHours" />
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-meter-group class="w-full max-w-lg" [max]="256" unit="GB" legendValue="value" [values]="diskUsage" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('block-ui') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('icon') {
                <div class="flex w-full flex-col items-center gap-3">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-button variant="outline" class="self-start" (pressed)="archived.set(!archived())">{{ archived() ? 'Restore' : 'Archive' }}</cyr-button>
                    <cyr-block-ui [blocked]="archived()" icon="folder" class="rounded-lg border border-border">
                      <div class="flex flex-col gap-3 p-4">
                        <p class="m-0 text-sm">Archived projects are read only.</p>
                        <cyr-input-text label="Title" fluid />
                        <cyr-button class="self-end">Save</cyr-button>
                      </div>
                    </cyr-block-ui>
                  </div>
                </div>
              }
              @case ('mask') {
                <div class="flex w-full flex-col items-center gap-3">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-button variant="outline" class="self-start" (pressed)="saving.set(!saving())">{{ saving() ? 'Stop' : 'Save' }}</cyr-button>
                    <cyr-block-ui [blocked]="saving()" class="rounded-lg border border-border">
                      <div class="flex flex-col gap-3 p-4">
                        <cyr-input-text label="Email" fluid />
                        <cyr-input-text label="Company" fluid />
                      </div>
                      <ng-template cyrBlockUiMask>
                        <div class="flex items-center gap-2 text-sm font-medium">
                          <cyr-progress-spinner size="sm" />
                          Saving…
                        </div>
                      </ng-template>
                    </cyr-block-ui>
                  </div>
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-button variant="outline" class="self-start" (pressed)="blocked.set(!blocked())">{{ blocked() ? 'Unblock' : 'Block' }}</cyr-button>
                    <cyr-block-ui [blocked]="blocked()" class="rounded-lg border border-border">
                      <div class="flex flex-col gap-3 p-4">
                        <p class="m-0 text-sm">While blocked, the fields and buttons of this panel cannot be used or focused.</p>
                        <cyr-input-text label="Title" fluid />
                        <cyr-button class="self-end">Save</cyr-button>
                      </div>
                    </cyr-block-ui>
                  </div>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('timeline') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('opposite') {
                <div class="flex w-full justify-center">
                  <cyr-timeline ariaLabel="Order status" [events]="orderEvents">
                    <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('progress') {
                <div class="flex w-full justify-center">
                  <cyr-timeline class="w-full max-w-md" ariaLabel="Order status" [activeIndex]="2" [events]="orderEvents">
                    <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('start') {
                <div class="flex w-full justify-center">
                  <cyr-timeline class="w-full max-w-md" ariaLabel="Order status" align="start" [events]="orderEvents">
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('alternate') {
                <div class="flex w-full justify-center">
                  <cyr-timeline ariaLabel="Order status" align="alternate" [events]="orderEvents">
                    <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('marker') {
                <div class="flex w-full justify-center">
                  <cyr-timeline ariaLabel="Order status" [events]="orderEvents">
                    <ng-template cyrTimelineMarker let-event>
                      <span class="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <cyr-builtin-icon [icon]="event.icon" sizeClass="size-3.5" />
                      </span>
                    </ng-template>
                    <ng-template cyrTimelineContent let-event>
                      <div class="font-medium">{{ event.status }}</div>
                      <div class="text-xs text-muted-foreground">{{ event.date }}</div>
                    </ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('cards') {
                <div class="flex w-full justify-center">
                  <cyr-timeline class="w-full max-w-lg" ariaLabel="Release history" connectorStyle="dashed" [events]="releaseEvents">
                    <ng-template cyrTimelineContent let-release>
                      <div class="mb-2 rounded-lg border border-border p-3">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-sm font-semibold">{{ release.version }}</span>
                          <span class="text-xs text-muted-foreground">{{ release.date }}</span>
                        </div>
                        <p class="mb-0 mt-1 text-sm text-muted-foreground">{{ release.summary }}</p>
                      </div>
                    </ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('horizontal') {
                <div class="flex w-full justify-center">
                  <cyr-timeline class="w-full" ariaLabel="Order status" layout="horizontal" [events]="orderEvents">
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
              @case ('horizontal-alternate') {
                <div class="flex w-full justify-center">
                  <cyr-timeline class="w-full" ariaLabel="Order status" layout="horizontal" align="alternate" [activeIndex]="1" [events]="orderEvents">
                    <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-timeline ariaLabel="Order status" [events]="orderEvents">
                    <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
                  </cyr-timeline>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('copy') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('label') {
                <div class="row">
                  <cyr-copy value="https://example.com/invite/8F2K" label="Copy link" copiedLabel="Link copied" variant="outline" size="md" />
                </div>
              }
              @case ('variants') {
                <div class="row">
                  <cyr-copy value="ghost" />
                  <cyr-copy value="outline" variant="outline" />
                  <cyr-copy value="secondary" variant="secondary" />
                  <cyr-copy value="medium" variant="outline" size="md" />
                </div>
              }
              @default {
                <div class="row">
                  <div class="flex items-center gap-2 rounded-md border border-border py-1 pe-1 ps-3 font-mono text-sm">
                    <span>pnpm add @cyrvane/ui</span>
                    <cyr-copy value="pnpm add @cyrvane/ui" ariaLabel="Copy command" />
                  </div>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('code-block') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('syntax') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" title="greeting.ts" lineNumbers highlight [code]="sampleCode" />
                </div>
              }
              @case ('markup') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" language="html" highlight [code]="markupCode" />
                </div>
              }
              @case ('title') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" title="greeting.ts" lineNumbers [code]="sampleCode" />
                </div>
              }
              @case ('floating') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" highlight [code]="installCode" />
                </div>
              }
              @case ('highlight') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" language="ts" lineNumbers highlight [highlightLines]="[2, 3]" [code]="sampleCode" />
                </div>
              }
              @case ('start') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" language="ts" lineNumbers [startLine]="12" [code]="sampleCode" />
                </div>
              }
              @case ('diff') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" title="greeting.ts" diff [code]="diffCode" />
                </div>
              }
              @case ('wrap') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-sm" language="text" wrap [code]="longLine" />
                </div>
              }
              @case ('max') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" language="ts" lineNumbers highlight maxHeight="10rem" [code]="longCode" />
                </div>
              }
              @case ('destructive') {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" variant="destructive" size="sm" title="Build failed" [code]="errorLog" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-code-block class="w-full max-w-xl" language="ts" [code]="sampleCode" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('bubble') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('variants') {
                <div class="flex w-full justify-center">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-bubble>Default</cyr-bubble>
                    <cyr-bubble variant="secondary">Secondary</cyr-bubble>
                    <cyr-bubble variant="muted">Muted</cyr-bubble>
                    <cyr-bubble variant="tinted">Tinted</cyr-bubble>
                    <cyr-bubble variant="outline">Outline</cyr-bubble>
                    <cyr-bubble variant="ghost">Ghost takes the full width without a frame, for long answers.</cyr-bubble>
                    <cyr-bubble variant="destructive">The message could not be sent.</cyr-bubble>
                  </div>
                </div>
              }
              @case ('group') {
                <div class="flex w-full justify-center">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-bubble-group>
                      <cyr-bubble variant="muted">Are we still on for tomorrow?</cyr-bubble>
                      <cyr-bubble variant="muted">I can move it to the afternoon.</cyr-bubble>
                    </cyr-bubble-group>
                    <cyr-bubble-group align="end">
                      <cyr-bubble>Yes!</cyr-bubble>
                      <cyr-bubble>3 pm works for me.</cyr-bubble>
                    </cyr-bubble-group>
                  </div>
                </div>
              }
              @case ('reactions') {
                <div class="flex w-full justify-center">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-bubble variant="muted">
                      The new release is live.
                      <cyr-bubble-reactions ariaLabel="2 reactions: party">
                        <span aria-hidden="true">🎉 2</span>
                      </cyr-bubble-reactions>
                    </cyr-bubble>
                    <cyr-bubble align="end">
                      Great work, team!
                      <cyr-bubble-reactions side="top" align="start" ariaLabel="1 reaction: heart">
                        <span aria-hidden="true">❤️</span>
                      </cyr-bubble-reactions>
                    </cyr-bubble>
                  </div>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <div class="flex w-full max-w-md flex-col gap-3">
                    <cyr-bubble variant="muted">Hi! Can you share the quarterly report?</cyr-bubble>
                    <cyr-bubble align="end">Sure, sending it now.</cyr-bubble>
                  </div>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('attachment') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('image') {
                <div class="flex w-full justify-center">
                  <cyr-attachment name="aurora.png" description="PNG · 6 KB" image="/images/aurora.png" removable />
                </div>
              }
              @case ('states') {
                <div class="flex w-full justify-center">
                  <div class="flex w-full max-w-md flex-col gap-2">
                    <cyr-attachment fluid name="Roadmap.pdf" description="PDF · 1.8 MB" state="idle" removable />
                    <cyr-attachment fluid name="Budget.xlsx" state="uploading" [progress]="64" removable />
                    <cyr-attachment fluid name="Contract.pdf" state="processing" />
                    <cyr-attachment fluid name="Video.mov" state="error" errorText="File larger than 50 MB" retryable removable />
                    <cyr-attachment fluid name="Notes.txt" description="TXT · 4 KB" removable />
                  </div>
                </div>
              }
              @case ('fluid') {
                <div class="flex w-full justify-center">
                  <div class="w-full max-w-lg">
                    <cyr-attachment fluid name="Quarterly report.pdf" description="PDF · 2.4 MB" removable />
                  </div>
                </div>
              }
              @case ('sizes') {
                <div class="flex w-full justify-center">
                  <div class="flex flex-col items-start gap-2">
                    <cyr-attachment name="Quarterly report.pdf" description="PDF · 2.4 MB" />
                    <cyr-attachment size="sm" name="Quarterly report.pdf" description="PDF · 2.4 MB" />
                    <cyr-attachment size="xs" name="Quarterly report.pdf" />
                  </div>
                </div>
              }
              @case ('vertical') {
                <div class="flex w-full justify-center">
                  <cyr-attachment-group ariaLabel="Photos">
                    <cyr-attachment orientation="vertical" name="aurora.png" description="6 KB" image="/images/aurora.png" removable />
                    <cyr-attachment orientation="vertical" name="lagoon.png" description="6 KB" image="/images/lagoon.png" removable />
                    <cyr-attachment orientation="vertical" name="ember.png" description="6 KB" image="/images/ember.png" removable />
                  </cyr-attachment-group>
                </div>
              }
              @case ('group') {
                <div class="flex w-full justify-center">
                  <cyr-attachment-group class="w-full max-w-xl" ariaLabel="Attachments">
                    <cyr-attachment size="sm" name="Quarterly report.pdf" description="2.4 MB" removable />
                    <cyr-attachment size="sm" name="Budget.xlsx" description="96 KB" removable />
                    <cyr-attachment size="sm" name="meadow.png" description="7 KB" image="/images/meadow.png" removable />
                    <cyr-attachment size="sm" name="Notes.txt" description="4 KB" removable />
                  </cyr-attachment-group>
                </div>
              }
              @case ('link') {
                <div class="flex w-full justify-center">
                  <cyr-attachment name="Quarterly report.pdf" description="Open in a new tab" href="/files/quarterly-report.pdf" target="_blank" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-attachment name="Quarterly report.pdf" description="PDF · 2.4 MB" removable />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('resizable') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('vertical') {
                <div class="flex w-full justify-center">
                  <cyr-resizable orientation="vertical" class="h-72 w-full max-w-xl rounded-lg border border-border">
                    <cyr-resizable-panel [defaultSize]="30">
                      <div class="flex h-full items-center justify-center text-sm font-medium">Header</div>
                    </cyr-resizable-panel>
                    <cyr-resizable-handle />
                    <cyr-resizable-panel>
                      <div class="flex h-full items-center justify-center text-sm font-medium">Content</div>
                    </cyr-resizable-panel>
                  </cyr-resizable>
                </div>
              }
              @case ('handle') {
                <div class="flex w-full justify-center">
                  <cyr-resizable class="h-56 w-full max-w-xl rounded-lg border border-border">
                    <cyr-resizable-panel [defaultSize]="50">
                      <div class="flex h-full items-center justify-center text-sm font-medium">One</div>
                    </cyr-resizable-panel>
                    <cyr-resizable-handle withHandle />
                    <cyr-resizable-panel>
                      <div class="flex h-full items-center justify-center text-sm font-medium">Two</div>
                    </cyr-resizable-panel>
                  </cyr-resizable>
                </div>
              }
              @case ('nested') {
                <div class="flex w-full justify-center">
                  <cyr-resizable class="h-72 w-full max-w-xl rounded-lg border border-border">
                    <cyr-resizable-panel [defaultSize]="40">
                      <div class="flex h-full items-center justify-center text-sm font-medium">Files</div>
                    </cyr-resizable-panel>
                    <cyr-resizable-handle withHandle />
                    <cyr-resizable-panel>
                      <cyr-resizable orientation="vertical">
                        <cyr-resizable-panel [defaultSize]="65">
                          <div class="flex h-full items-center justify-center text-sm font-medium">Editor</div>
                        </cyr-resizable-panel>
                        <cyr-resizable-handle withHandle />
                        <cyr-resizable-panel>
                          <div class="flex h-full items-center justify-center text-sm font-medium">Terminal</div>
                        </cyr-resizable-panel>
                      </cyr-resizable>
                    </cyr-resizable-panel>
                  </cyr-resizable>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-resizable class="h-56 w-full max-w-xl rounded-lg border border-border">
                    <cyr-resizable-panel [defaultSize]="35" [minSize]="20">
                      <div class="flex h-full items-center justify-center text-sm font-medium">Sidebar</div>
                    </cyr-resizable-panel>
                    <cyr-resizable-handle />
                    <cyr-resizable-panel [minSize]="30">
                      <div class="flex h-full items-center justify-center text-sm font-medium">Content</div>
                    </cyr-resizable-panel>
                  </cyr-resizable>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('speed-dial') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('direction') {
                <div class="flex w-full justify-center">
                  <div class="grid w-full max-w-2xl grid-cols-2 gap-4">
                    <div class="flex h-64 items-end justify-center rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="up" />
                    </div>
                    <div class="flex h-64 items-start justify-center rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="down" />
                    </div>
                    <div class="flex h-64 items-center justify-end rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="left" />
                    </div>
                    <div class="flex h-64 items-center justify-start rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="right" />
                    </div>
                  </div>
                </div>
              }
              @case ('circle') {
                <div class="flex w-full justify-center">
                  <div class="flex h-72 items-center justify-center">
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="circle" />
                  </div>
                </div>
              }
              @case ('semi-circle') {
                <div class="flex w-full justify-center">
                  <div class="grid w-full max-w-2xl grid-cols-2 gap-4">
                    <div class="flex h-60 items-end justify-center rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="up" />
                    </div>
                    <div class="flex h-60 items-start justify-center rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="down" />
                    </div>
                    <div class="flex h-60 items-center justify-center rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="left" />
                    </div>
                    <div class="flex h-60 items-center justify-center rounded-lg border border-dashed border-border p-4">
                      <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="right" />
                    </div>
                  </div>
                </div>
              }
              @case ('quarter-circle') {
                <div class="flex w-full justify-center">
                  <div class="relative h-80 w-full max-w-2xl rounded-lg border border-dashed border-border">
                    <cyr-speed-dial class="absolute bottom-4 left-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="up-right" />
                    <cyr-speed-dial class="absolute bottom-4 right-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="up-left" />
                    <cyr-speed-dial class="absolute left-4 top-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="down-right" />
                    <cyr-speed-dial class="absolute right-4 top-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="down-left" />
                  </div>
                </div>
              }
              @case ('delay') {
                <div class="flex w-full justify-center">
                  <div class="flex h-72 items-end justify-center gap-16">
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" [transitionDelay]="80" />
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" [transitionDelay]="120" />
                  </div>
                </div>
              }
              @case ('template') {
                <div class="flex w-full justify-center">
                  <div class="flex h-80 items-end justify-center">
                    <cyr-speed-dial ariaLabel="Create" [items]="speedDialItems" itemClass="ps-4 pe-3 py-1">
                      <ng-template cyrSpeedDialItem let-item>
                        <span class="text-sm font-medium">{{ item.label }}</span>
                        <span class="inline-flex size-8 items-center justify-center rounded-full bg-muted">
                          <cyr-builtin-icon [icon]="item.icon ?? 'plus'" sizeClass="size-4" aria-hidden="true" />
                        </span>
                      </ng-template>
                    </cyr-speed-dial>
                  </div>
                </div>
              }
              @case ('button') {
                <div class="flex w-full justify-center">
                  <div class="flex h-72 items-end justify-center">
                    <cyr-speed-dial ariaLabel="Create" [items]="speedDialItems" buttonClass="h-12 w-auto gap-2 rounded-xl px-5" [rotate]="false">
                      <ng-template cyrSpeedDialButton let-open>
                        <cyr-builtin-icon [icon]="open ? 'times' : 'plus'" sizeClass="size-4" aria-hidden="true" />
                        <span class="text-sm font-medium">{{ open ? 'Close' : 'Create' }}</span>
                      </ng-template>
                    </cyr-speed-dial>
                  </div>
                </div>
              }
              @case ('colors') {
                <div class="flex w-full justify-center">
                  <div class="flex h-72 items-end justify-center gap-16">
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" buttonClass="bg-emerald-700 text-white hover:bg-emerald-800" itemClass="border-emerald-700/40 text-emerald-800 dark:text-emerald-200" />
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" buttonClass="rounded-xl bg-foreground text-background hover:bg-foreground/90" itemClass="rounded-lg" />
                  </div>
                </div>
              }
              @case ('tooltip') {
                <div class="flex w-full justify-center">
                  <div class="flex h-72 items-end justify-center gap-16">
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" />
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" [showTooltips]="false" />
                  </div>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <div class="flex h-72 items-end justify-center">
                    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" />
                  </div>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('marker') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('separator') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-marker class="w-full max-w-md" variant="separator" label="Today" />
                </div>
              }
              @case ('border') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-marker class="w-full max-w-md" variant="border" icon="clock" label="Conversation archived after 30 days" />
                </div>
              }
              @case ('status') {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-marker live shimmer icon="spinner" label="Thinking…" />
                </div>
              }
              @default {
                <div class="flex w-full flex-col items-center gap-3">
                  <cyr-marker icon="info" label="Ana joined the conversation" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('drawer') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('position') {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <div class="flex flex-wrap gap-2">
                    <cyr-button label="Start" variant="outline" (click)="start.show()" />
                    <cyr-button label="End" variant="outline" (click)="end.show()" />
                    <cyr-button label="Top" variant="outline" (click)="top.show()" />
                    <cyr-button label="Bottom" variant="outline" (click)="bottom.show()" />
                  </div>
                  <cyr-drawer #start header="Start">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                  <cyr-drawer #end position="end" header="End">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                  <cyr-drawer #top position="top" header="Top">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                  <cyr-drawer #bottom position="bottom" header="Bottom">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                </div>
              }
              @case ('size') {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <cyr-button label="Open details" (click)="drawer.show()" />
                  <cyr-drawer #drawer position="end" size="32rem" header="Order #1042">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                </div>
              }
              @case ('footer') {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <cyr-button label="Edit profile" (click)="drawer.show()" />
                  <cyr-drawer #drawer position="end" header="Edit profile">
                    <cyr-input-text label="Name" />
                    <ng-template cyrDrawerFooter let-close>
                      <cyr-button label="Cancel" variant="outline" (click)="close()" />
                      <cyr-button label="Save" (click)="close()" />
                    </ng-template>
                  </cyr-drawer>
                </div>
              }
              @case ('header') {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <cyr-button label="Show notifications" (click)="drawer.show()" />
                  <cyr-drawer #drawer position="end">
                    <ng-template cyrDrawerHeader>
                      <h2 class="m-0 text-base font-semibold">Notifications</h2>
                      <p class="m-0 text-xs text-muted-foreground">3 unread</p>
                    </ng-template>
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                </div>
              }
              @case ('full') {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <cyr-button label="Open full screen" (click)="drawer.show()" />
                  <cyr-drawer #drawer fullScreen header="Preview">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                </div>
              }
              @case ('non-modal') {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <cyr-button label="Open help" (click)="drawer.show()" />
                  <cyr-drawer #drawer position="end" header="Help" [modal]="false">
                    <p class="m-0 text-sm text-muted-foreground">The page stays usable while this panel is open. Press Escape or the close button to hide it.</p>
                  </cyr-drawer>
                </div>
              }
              @default {
                <div class="flex w-full flex-wrap justify-center gap-2">
                  <cyr-button label="Open filters" (click)="drawer.show()" />
                  <cyr-drawer #drawer header="Filters">
                    <p class="m-0 text-sm text-muted-foreground">Narrow the results by status, owner and date. Changes apply as soon as you pick them.</p>
                  </cyr-drawer>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('sidebar') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('playground') {
                <div class="flex w-full justify-center">
                  <div class="flex w-full max-w-4xl flex-col gap-4">
                    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
                      <cyr-select-button label="Variant" [options]="sidebarVariants" [(value)]="sidebarVariant" />
                      <cyr-select-button label="Collapsible" [options]="sidebarCollapsibles" [(value)]="sidebarCollapsible" />
                      <cyr-select-button label="Side" [options]="sidebarSides" [(value)]="sidebarSide" />
                      <cyr-toggle-switch label="Overlay" [(value)]="sidebarOverlay" />
                      <cyr-toggle-switch label="Open on hover" [(value)]="sidebarHover" />
                      <cyr-toggle-switch label="Backdrop" [(value)]="sidebarBackdrop" />
                    </div>
                    <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                      <cyr-sidebar ariaLabel="Workspace" [variant]="sidebarVariant()" [collapsible]="sidebarCollapsible()" [side]="sidebarSide()" [overlay]="sidebarOverlay()" [openOnHover]="sidebarHover()" [backdrop]="sidebarBackdrop()">
                        <cyr-sidebar-header>
                          <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                            <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                            <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                          </div>
                        </cyr-sidebar-header>
                        <cyr-sidebar-content>
                          <cyr-sidebar-group label="Workspace">
                            <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                          </cyr-sidebar-group>
                          <cyr-sidebar-group label="Planning">
                            <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                          </cyr-sidebar-group>
                        </cyr-sidebar-content>
                        <cyr-sidebar-footer>
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                        </cyr-sidebar-footer>
                      </cyr-sidebar>
                      <div class="flex min-w-0 flex-1 flex-col">
                        <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                          <cyr-sidebar-trigger />
                          <span class="text-sm font-medium">Overview</span>
                        </div>
                        <div class="flex flex-1 flex-col gap-3 p-4">
                          <div class="h-24 rounded-lg bg-muted"></div>
                          <div class="flex-1 rounded-lg bg-muted"></div>
                        </div>
                      </div>
                    </cyr-sidebar-layout>
                  </div>
                </div>
              }
              @case ('collapsed') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" [collapsed]="true">
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @case ('hover') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" [collapsed]="true" openOnHover>
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @case ('overlay') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" overlay backdrop>
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @case ('offcanvas') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" collapsible="offcanvas">
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @case ('floating') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" variant="floating">
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @case ('end') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" side="end">
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @case ('mobile') {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace" [mobileBreakpoint]="100000">
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
                    <cyr-sidebar ariaLabel="Workspace">
                      <cyr-sidebar-header>
                        <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap text-sm font-semibold">
                          <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">L</span>
                          <span class="truncate transition-opacity duration-200 ease-out motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0">Lumen Labs</span>
                        </div>
                      </cyr-sidebar-header>
                      <cyr-sidebar-content>
                        <cyr-sidebar-group label="Workspace">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarItems" />
                        </cyr-sidebar-group>
                        <cyr-sidebar-group label="Planning">
                          <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarPlanningItems" />
                        </cyr-sidebar-group>
                      </cyr-sidebar-content>
                      <cyr-sidebar-footer>
                        <cyr-sidebar-nav [(activeId)]="sidebarActive" [items]="sidebarFooterItems" />
                      </cyr-sidebar-footer>
                    </cyr-sidebar>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                        <cyr-sidebar-trigger />
                        <span class="text-sm font-medium">Overview</span>
                      </div>
                      <div class="flex flex-1 flex-col gap-3 p-4">
                        <div class="h-24 rounded-lg bg-muted"></div>
                        <div class="flex-1 rounded-lg bg-muted"></div>
                      </div>
                    </div>
                  </cyr-sidebar-layout>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tiered-menu') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('popup') {
                <div class="row">
                  <cyr-button label="Actions" (click)="menu.toggle($event)" />
                  <cyr-tiered-menu #menu popup ariaLabel="Note actions" [items]="tieredItems" />
                </div>
              }
              @case ('template') {
                <div class="row">
                  <cyr-tiered-menu ariaLabel="Note actions" [items]="tieredItems">
                    <ng-template cyrTieredMenuItem let-item let-hasSubmenu="hasSubmenu">
                      <span class="flex-1">{{ item.label }}</span>
                      @if (!hasSubmenu && item.label) {
                        <span class="text-xs text-muted-foreground">Ready</span>
                      }
                    </ng-template>
                  </cyr-tiered-menu>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-tiered-menu ariaLabel="Note actions" [items]="tieredItems" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('menubar') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('slots') {
                <div class="flex w-full justify-center">
                  <cyr-menubar ariaLabel="Board" [items]="menubarItems" class="w-full max-w-2xl">
                    <span cyrMenubarStart class="px-2 text-sm font-semibold">Pinboard</span>
                    <cyr-button cyrMenubarEnd label="Share" size="small" />
                  </cyr-menubar>
                </div>
              }
              @case ('mobile') {
                <div class="flex w-full justify-center">
                  <cyr-menubar ariaLabel="Board" [items]="menubarItems" [mobileBreakpoint]="100000" class="w-full max-w-2xl" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-menubar ariaLabel="Board" [items]="menubarItems" class="w-full max-w-2xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('mega-menu') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('custom') {
                @defer (on viewport; prefetch on idle; hydrate on viewport) {
                  <app-mega-menu-custom-demo />
                } @placeholder {
                  <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
                }
              }
              @case ('hover') {
                <div class="flex w-full justify-center pb-72">
                  <cyr-mega-menu ariaLabel="Travel guide" openOnHover [items]="megaItems" class="w-full max-w-2xl" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center pb-72">
                  <cyr-mega-menu ariaLabel="Travel guide" [items]="megaItems" class="w-full max-w-2xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('dock') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('vertical') {
                <div class="flex w-full justify-center py-6">
                  <cyr-dock ariaLabel="Apps" position="start" [items]="dockItems" />
                </div>
              }
              @case ('sizes') {
                <div class="flex w-full justify-center py-6">
                  <cyr-dock ariaLabel="Apps" [size]="32" [magnifiedSize]="56" [items]="dockItems" />
                </div>
              }
              @case ('static') {
                <div class="flex w-full justify-center py-6">
                  <cyr-dock ariaLabel="Apps" static [items]="dockItems" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center py-6">
                  <cyr-dock ariaLabel="Apps" [items]="dockItems" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('command-menu') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('dialog') {
                <div class="flex w-full justify-center">
                  <cyr-button label="Open commands" (click)="commandOpen.set(true)" />
                  <cyr-command-menu ariaLabel="Commands" shortcut="j" placeholder="Type a command…" [items]="commandItems" [(visible)]="commandOpen" />
                </div>
              }
              @case ('template') {
                <div class="flex w-full justify-center">
                  <cyr-command-menu inline ariaLabel="Commands" [items]="commandItems" class="w-full max-w-md">
                    <ng-template cyrCommandMenuItem let-item let-active="active">
                      <span class="flex-1">{{ item.label }}</span>
                      @if (active) {
                        <span class="text-xs">Enter</span>
                      }
                    </ng-template>
                  </cyr-command-menu>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-command-menu inline ariaLabel="Commands" [items]="commandItems" class="w-full max-w-md" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('order-list') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('drag') {
                <div class="flex w-full justify-center">
                  <cyr-order-list header="Trip checklist" dataKey="id" dragDrop [(value)]="orderItems" class="w-full max-w-md" />
                </div>
              }
              @case ('filter') {
                <div class="flex w-full justify-center">
                  <cyr-order-list header="Trip checklist" dataKey="id" filter controls="end" [(value)]="orderItems" class="w-full max-w-md" />
                </div>
              }
              @case ('template') {
                <div class="flex w-full justify-center">
                  <cyr-order-list header="Trip checklist" dataKey="id" [(value)]="orderItems" class="w-full max-w-md">
                    <ng-template cyrOrderListItem let-item let-index="index">
                      <span class="w-6 text-muted-foreground tabular-nums">{{ index + 1 }}.</span>
                      <span>{{ item.label }}</span>
                    </ng-template>
                  </cyr-order-list>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-order-list header="Trip checklist" dataKey="id" [(value)]="orderItems" [(selection)]="orderSelection" class="w-full max-w-md" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('organization-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('collapsible') {
                <div class="flex w-full justify-center">
                  <cyr-organization-chart ariaLabel="Studio team" collapsible [value]="orgChart" />
                </div>
              }
              @case ('selection') {
                <div class="flex w-full justify-center">
                  <cyr-organization-chart ariaLabel="Studio team" selectionMode="single" [(selection)]="orgSelection" [value]="orgChart" />
                </div>
              }
              @case ('template') {
                <div class="flex w-full justify-center">
                  <cyr-organization-chart ariaLabel="Studio team" [value]="orgChart">
                    <ng-template cyrOrganizationChartNode let-node>
                      <cyr-avatar size="sm" [initials]="node.label?.slice(0, 1) ?? ''" />
                      <span class="text-sm font-semibold">{{ node.label }}</span>
                      <cyr-tag [label]="node.description" />
                    </ng-template>
                  </cyr-organization-chart>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-organization-chart ariaLabel="Studio team" [value]="orgChart" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tree-table') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('edit-cell') {
                <cyr-tree-table [value]="ttTasks()" [columns]="ttTaskColumns" editMode="cell" [(expandedKeys)]="ttTaskExpanded" (cellEdit)="onTtCellEdit($event)" caption="Project plan" class="w-full" />
              }
              @case ('edit-row') {
                <cyr-tree-table [value]="ttTasks()" [columns]="ttTaskColumns" editMode="row" [(expandedKeys)]="ttTaskExpanded" (rowEdit)="onTtRowEdit($event)" caption="Project plan" class="w-full" />
              }
              @case ('column-layout') {
                <cyr-tree-table
                  [value]="ttTeams"
                  [columns]="ttTeamColumns"
                  resizableColumns
                  reorderableColumns
                  [(columnWidths)]="ttWidths"
                  [(columnOrder)]="ttOrder"
                  [(expandedKeys)]="ttLayoutExpanded"
                  caption="Teams"
                  class="w-full"
                />
              }
              @case ('context-menu') {
                <cyr-context-menu [items]="contextActions" ariaLabel="Row actions" (itemClick)="onTtContextAction($event)">
                  <cyr-tree-table [value]="ttContextFiles()" [columns]="treeColumns" [(contextNode)]="ttContextTarget" [(expandedKeys)]="ttExpanded" caption="Files" class="w-full" />
                </cyr-context-menu>
              }
              @case ('state') {
                <cyr-tree-table #ttStateTable [value]="ttTeams" [columns]="ttTeamColumns" stateKey="cyrvane-docs-tree-table" searchable paginator [pageSize]="4" caption="Teams" class="w-full">
                  <cyr-button cyrTreeTableToolbar variant="outline" (pressed)="ttStateTable.clearState()">Forget view</cyr-button>
                </cyr-tree-table>
              }
              @case ('filter') {
                <cyr-tree-table [value]="ttTeams" [columns]="ttFilterColumns" [(filters)]="ttFilters" caption="Teams" class="w-full" />
              }
              @case ('filter-menu') {
                <cyr-tree-table
                  [value]="ttTeams"
                  [columns]="ttFilterColumns"
                  filterDisplay="menu"
                  filterScope="node"
                  [(filters)]="ttMenuFilters"
                  caption="Teams"
                  class="w-full"
                />
              }
              @case ('multi-sort') {
                <cyr-tree-table [value]="treeNodes" [columns]="ttSortColumns" sortMode="multiple" [(sorts)]="ttSorts" [(expandedKeys)]="ttSortExpanded" caption="Files" class="w-full" />
              }
              @case ('columns') {
                <cyr-tree-table [value]="ttTeams" [columns]="ttTeamColumns" gridlines [headerGroups]="ttGroups()" [(hiddenColumns)]="ttHidden" caption="Teams" class="w-full">
                  <cyr-multi-select cyrTreeTableToolbar class="w-64" label="Hidden columns" [options]="ttColumnChoices" [(value)]="ttHidden" />
                </cyr-tree-table>
              }
              @case ('scroll') {
                <cyr-tree-table [value]="ttTeams" [columns]="ttWideColumns" minWidth="56rem" scrollHeight="18rem" [(expandedKeys)]="ttScrollExpanded" caption="Teams" class="w-full" />
              }
              @case ('selection-rows') {
                <cyr-tree-table [value]="treeNodes" [columns]="treeColumns" selectionMode="multiple" [(selection)]="ttRowSelection" [(expandedKeys)]="ttExpanded" caption="Files" class="w-full" />
                <p class="text-sm text-muted-foreground">Selected: {{ ttRowSelection().join(', ') || 'none' }}</p>
              }
              @case ('search') {
                <cyr-tree-table [value]="ttTeams" [columns]="ttTeamColumns" searchable caption="Teams" class="w-full" />
              }
              @case ('paginator') {
                <cyr-tree-table [value]="ttTeams" [columns]="ttTeamColumns" paginator [pageSize]="3" [pageSizeOptions]="[3, 5, 10]" caption="Teams" class="w-full" />
              }
              @case ('look') {
                <cyr-tree-table [value]="ttTeams" [columns]="ttTeamColumns" size="sm" gridlines striped [(expandedKeys)]="ttLookExpanded" caption="Teams" class="w-full" />
              }
              @case ('loading') {
                <cyr-tree-table [value]="ttFetchTeams()" [columns]="ttTeamColumns" [loading]="ttFetchLoading()" caption="Teams" class="w-full">
                  <cyr-button cyrTreeTableToolbar icon="refresh" label="Refresh" [disabled]="ttFetchLoading()" (pressed)="ttRefresh()" />
                </cyr-tree-table>
              }
              @case ('loading-skeleton') {
                <cyr-tree-table [value]="ttFetchTeams()" [columns]="ttTeamColumns" [loading]="ttFetchLoading()" loadingMode="skeleton" caption="Teams" class="w-full">
                  <cyr-button cyrTreeTableToolbar icon="refresh" label="Refresh" [disabled]="ttFetchLoading()" (pressed)="ttRefresh()" />
                </cyr-tree-table>
              }
              @case ('empty') {
                <cyr-tree-table [value]="ttFetchTeams()" [columns]="ttTeamColumns" [loading]="ttFetchLoading()" caption="Teams" class="w-full">
                  <cyr-button cyrTreeTableToolbar variant="outline" [disabled]="ttFetchLoading()" (pressed)="ttRefresh()">Load teams</cyr-button>
                  <cyr-button cyrTreeTableToolbar variant="outline" [disabled]="ttFetchLoading()" (pressed)="ttRefresh(true)">Load nothing</cyr-button>
                  <ng-template cyrTreeTableEmpty>No teams match this request.</ng-template>
                </cyr-tree-table>
              }
              @case ('lazy') {
                <cyr-tree-table [value]="ttFolders()" [columns]="ttFolderColumns" [loadingKeys]="ttLoadingKeys()" (nodeExpand)="ttLoadChildren($event.node)" caption="Folders" class="w-full" />
              }
              @case ('selection') {
                <div class="flex w-full justify-center">
                  <cyr-tree-table ariaLabel="Files" selectionMode="checkbox" [(selection)]="ttSelection" [value]="treeNodes" [columns]="treeColumns" [(expandedKeys)]="ttExpanded" class="w-full max-w-2xl" />
                </div>
              }
              @case ('template') {
                <div class="flex w-full justify-center">
                  <cyr-tree-table ariaLabel="Files" [value]="treeNodes" [columns]="treeColumns" [(expandedKeys)]="ttExpanded" class="w-full max-w-2xl">
                    <ng-template cyrTreeTableCell="kind" let-data>
                      <cyr-tag [label]="data.kind" />
                    </ng-template>
                  </cyr-tree-table>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-tree-table ariaLabel="Files" [value]="treeNodes" [columns]="treeColumns" [(expandedKeys)]="ttExpanded" class="w-full max-w-2xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('gallery') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('fullscreen') {
                <div class="flex w-full justify-center">
                  <cyr-gallery ariaLabel="Landscapes" fullScreen circular [images]="galleryImages" class="w-full max-w-xl" />
                </div>
              }
              @case ('autoplay') {
                <div class="flex w-full justify-center">
                  <cyr-gallery ariaLabel="Landscapes" [autoPlay]="3000" circular [images]="galleryImages" class="w-full max-w-xl" />
                </div>
              }
              @case ('side') {
                <div class="flex w-full justify-center">
                  <cyr-gallery ariaLabel="Landscapes" thumbnailsPosition="end" [images]="galleryImages" class="w-full max-w-xl" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-gallery ariaLabel="Landscapes" [images]="galleryImages" class="w-full max-w-xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('compare') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('labels') {
                <div class="flex w-full justify-center">
                  <cyr-compare showLabels beforeSrc="/images/ember.png" beforeAlt="Original photo" afterSrc="/images/meadow.png" afterAlt="Edited photo" class="w-full max-w-xl" />
                </div>
              }
              @case ('vertical') {
                <div class="flex w-full justify-center">
                  <cyr-compare orientation="vertical" showLabels beforeSrc="/images/aurora.png" beforeAlt="Night sky" afterSrc="/images/ember.png" afterAlt="Sunset" class="w-full max-w-xl" />
                </div>
              }
              @case ('hover') {
                <div class="flex w-full justify-center">
                  <cyr-compare hover beforeSrc="/images/lagoon.png" beforeAlt="Lagoon" afterSrc="/images/meadow.png" afterAlt="Meadow" class="w-full max-w-xl" />
                </div>
              }
              @case ('content') {
                <div class="flex w-full justify-center">
                  <cyr-compare showLabels beforeLabel="Light" afterLabel="Dark" aspectRatio="3 / 1" class="w-full max-w-xl">
                    <div cyrCompareBefore class="flex size-full items-center justify-center bg-white text-2xl font-semibold text-zinc-900">Plain text</div>
                    <div cyrCompareAfter class="flex size-full items-center justify-center bg-zinc-900 text-2xl font-semibold text-white">Plain text</div>
                  </cyr-compare>
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-compare beforeSrc="/images/aurora.png" beforeAlt="Night sky" afterSrc="/images/lagoon.png" afterAlt="Lagoon" [(value)]="compareValue" class="w-full max-w-xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('terminal') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('prompt') {
                <div class="flex w-full justify-center">
                  <cyr-terminal prompt="garden ~ %" welcome="A custom prompt." [commands]="terminalCommands" class="w-full max-w-2xl" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-terminal welcome="Type help to see the commands." [commands]="terminalCommands" class="w-full max-w-2xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('chat') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('typing') {
                <div class="flex w-full justify-center">
                  <cyr-chat currentUserId="me" [users]="chatUsers" [messages]="chatMessages()" [typing]="['ravi']" (send)="chatSend($event)" class="w-full max-w-lg" />
                </div>
              }
              @case ('readonly') {
                <div class="flex w-full justify-center">
                  <cyr-chat currentUserId="me" readonly [showAvatars]="false" otherVariant="outline" [users]="chatUsers" [messages]="chatMessages()" class="w-full max-w-lg" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-chat currentUserId="me" [users]="chatUsers" [messages]="chatMessages()" (send)="chatSend($event)" class="w-full max-w-lg" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('image-editor') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('square') {
                <div class="flex w-full justify-center">
                  <cyr-image-editor src="/images/aurora.png" alt="Night sky" [aspectRatio]="1" [showAdjustments]="false" class="w-full max-w-2xl" />
                </div>
              }
              @default {
                <div class="flex w-full justify-center">
                  <cyr-image-editor src="/images/meadow.png" alt="Soft green field" fileName="meadow.png" class="w-full max-w-2xl" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tag') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('severity') {
                <div class="row">
                  <cyr-tag label="Primary" />
                  <cyr-tag label="Secondary" severity="secondary" />
                  <cyr-tag label="Success" severity="success" />
                  <cyr-tag label="Info" severity="info" />
                  <cyr-tag label="Warn" severity="warn" />
                  <cyr-tag label="Danger" severity="danger" />
                  <cyr-tag label="Contrast" severity="contrast" />
                </div>
              }
              @case ('pill') {
                <div class="row">
                  <cyr-tag label="Primary" rounded />
                  <cyr-tag label="Success" severity="success" rounded />
                  <cyr-tag label="Danger" severity="danger" rounded />
                </div>
              }
              @case ('icon') {
                <div class="row">
                  <cyr-tag label="Approved" icon="check" severity="success" />
                  <cyr-tag label="Favorite" icon="star" severity="warn" />
                  <cyr-tag label="Removed" icon="times" severity="danger" />
                </div>
              }
              @case ('template') {
                <div class="row">
                  <cyr-tag severity="secondary" rounded>
                    <span class="size-2 rounded-full bg-emerald-500"></span>
                    Online
                  </cyr-tag>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-tag label="Primary" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('textarea') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('autoResize') {
                <cyr-textarea class="w-72" [(value)]="story" label="Story" [rows]="3" autoResize />
              }
              @case ('maxlength') {
                <cyr-textarea class="w-72" [(value)]="bio" label="Bio" [rows]="3" [maxlength]="160" helpText="Up to 160 characters." />
              }
              @case ('icon') {
                <div class="stack w-72">
                  <cyr-textarea icon="info" label="Notes" [rows]="3" />
                  <cyr-textarea icon="question" iconPos="right" label="Question" [rows]="3" />
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-textarea size="small" placeholder="Small" />
                  <cyr-textarea placeholder="Normal" />
                  <cyr-textarea size="large" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-textarea class="w-72" variant="filled" label="Notes" />
              }
              @case ('invalid') {
                <cyr-textarea class="w-72" invalid invalidText="Notes are required." label="Notes" />
              }
              @case ('disabled') {
                <cyr-textarea class="w-72" disabled label="Notes" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-textarea class="w-72" label="Static" labelType="static" />
                  <cyr-textarea class="w-72" label="Over" labelType="over" />
                  <cyr-textarea class="w-72" label="In" labelType="in" />
                  <cyr-textarea class="w-72" label="On" labelType="on" />
                  <cyr-textarea class="w-72" label="Inset" labelType="inset" />
                </div>
              }
              @case ('helpText') {
                <cyr-textarea class="w-72" label="Notes" helpText="Up to 500 characters." />
              }
              @default {
                <cyr-textarea class="w-72" [(value)]="notes" label="Notes" [rows]="4" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('text-editor') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('toolbar') {
                <cyr-text-editor class="w-full max-w-2xl" [(value)]="comment" [toolbar]="compactToolbar" label="Comment" placeholder="Write a comment" />
              }
              @case ('tasks') {
                <cyr-text-editor class="w-full max-w-2xl" [(value)]="checklist" [toolbar]="checklistToolbar" label="Release checklist" />
              }
              @case ('methods') {
                <div class="w-full max-w-2xl">
                  <cyr-text-editor #editor="cyrTextEditor" [(value)]="reply" label="Reply" />
                  <div class="mt-3 flex flex-wrap gap-2">
                    <cyr-button outlined (click)="editor.insertHtml(replySignature)">Insert signature</cyr-button>
                    <cyr-button outlined (click)="editor.wrapSelection('mark', { 'data-comment': 'review' })">Mark for review</cyr-button>
                  </div>
                </div>
              }
              @case ('toolbarEnd') {
                <cyr-text-editor class="w-full max-w-2xl" [(value)]="note" label="Note" (onTextChange)="noteLength.set($event.textValue.length)">
                  <ng-template #toolbarEnd>
                    <span class="px-2 text-xs text-muted-foreground">{{ noteLength() }} characters</span>
                  </ng-template>
                </cyr-text-editor>
              }
              @case ('height') {
                <cyr-text-editor class="w-full max-w-2xl" [(value)]="longText" label="Description" editorClass="min-h-72" />
              }
              @case ('readonly') {
                <cyr-text-editor class="w-full max-w-2xl" [value]="article()" label="Article" readonly [showToolbar]="false" />
              }
              @case ('invalid') {
                <cyr-text-editor class="w-full max-w-2xl" invalid invalidText="Content is required." label="Content" />
              }
              @case ('disabled') {
                <cyr-text-editor class="w-full max-w-2xl" disabled label="Content" />
              }
              @case ('helpText') {
                <cyr-text-editor class="w-full max-w-2xl" label="Content" helpText="Describe the change in a few lines." />
              }
              @default {
                <cyr-text-editor class="w-full max-w-2xl" [(value)]="content" label="Content" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('toast') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('severity') {
                <div class="row">
                  @for (severity of toastSeverities; track severity) {
                    <cyr-button variant="outline" (pressed)="notify(severity)">{{ severity }}</cyr-button>
                  }
                </div>
              }
              @case ('position') {
                <div class="row">
                  <cyr-toast position="top-center" key="top" />
                  <cyr-button variant="outline" (pressed)="notifyTop()">Top center</cyr-button>
                </div>
              }
              @case ('sticky') {
                <div class="row">
                  <cyr-button variant="outline" (pressed)="notifySticky()">Sticky</cyr-button>
                  <cyr-button variant="ghost" (pressed)="clearToasts()">Clear all</cyr-button>
                </div>
              }
              @case ('template') {
                <div class="row">
                  <cyr-toast key="invite" position="top-right">
                    <ng-template #message let-toast let-close="close">
                      <img class="size-10 shrink-0 rounded-full" [src]="toast.data" alt="" />
                      <div class="min-w-0 flex-1">
                        <p class="font-semibold">{{ toast.title }}</p>
                        <p class="opacity-80">{{ toast.description }}</p>
                        <div class="mt-3 flex gap-2">
                          <cyr-button size="sm" (pressed)="close()">Accept</cyr-button>
                          <cyr-button size="sm" variant="outline" (pressed)="close()">Later</cyr-button>
                        </div>
                      </div>
                    </ng-template>
                  </cyr-toast>
                  <cyr-button variant="outline" (pressed)="notifyInvite()">Invitation</cyr-button>
                </div>
              }
              @default {
                <div class="row">
                  <cyr-button (pressed)="showToast()">Show toast</cyr-button>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('toggle-button') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('labels') {
                <cyr-toggle-button [(value)]="subscribed" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="plus" ariaLabel="Subscribe" />
              }
              @case ('iconOnly') {
                <cyr-toggle-button [(value)]="pinned" onIcon="map-pin" offIcon="map" ariaLabel="Pin location" />
              }
              @case ('template') {
                <cyr-toggle-button [(value)]="favorite">
                  <ng-template #content let-pressed>
                    <cyr-builtin-icon [fallback]="pressed ? 'star' : 'star-off'" [filled]="pressed" />
                    <span>{{ pressed ? 'Saved' : 'Save' }}</span>
                  </ng-template>
                </cyr-toggle-button>
              }
              @case ('allowEmpty') {
                <cyr-toggle-button [(value)]="accepted" [allowEmpty]="false">Accept</cyr-toggle-button>
              }
              @case ('size') {
                <div class="flex flex-wrap items-center gap-3">
                  <cyr-toggle-button size="small">Small</cyr-toggle-button>
                  <cyr-toggle-button>Normal</cyr-toggle-button>
                  <cyr-toggle-button size="large">Large</cyr-toggle-button>
                </div>
              }
              @case ('invalid') {
                <cyr-toggle-button invalid invalidText="This option is required.">Bold</cyr-toggle-button>
              }
              @case ('disabled') {
                <cyr-toggle-button disabled>Bold</cyr-toggle-button>
              }
              @case ('helpText') {
                <cyr-toggle-button helpText="Applies to the selected text.">Bold</cyr-toggle-button>
              }
              @default {
                <cyr-toggle-button [(value)]="bold">Bold</cyr-toggle-button>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('toggle-switch') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('values') {
                <cyr-toggle-switch [(value)]="theme" label="Dark theme" trueValue="dark" falseValue="light" />
              }
              @case ('template') {
                <cyr-toggle-switch [(value)]="darkMode" label="Dark mode">
                  <ng-template #handle let-checked="checked">
                    <cyr-builtin-icon [fallback]="checked ? 'check' : 'times'" sizeClass="size-3" />
                  </ng-template>
                </cyr-toggle-switch>
              }
              @case ('readonly') {
                <cyr-toggle-switch [value]="true" label="Two-factor authentication" readonly />
              }
              @case ('controlled') {
                <div class="flex flex-col gap-4">
                  <cyr-toggle-switch
                    controlled
                    [value]="airplaneMode()"
                    label="Airplane mode"
                    (onChange)="setAirplaneMode($event.checked)"
                  />
                  <cyr-toggle-switch
                    controlled
                    [value]="wifi()"
                    label="Wi-Fi"
                    [helpText]="airplaneMode() ? 'Turn off airplane mode to use Wi-Fi.' : ''"
                    (onChange)="setWifi($event.checked)"
                  />
                </div>
              }
              @case ('size') {
                <div class="stack items-start">
                  <cyr-toggle-switch size="small" label="Small" />
                  <cyr-toggle-switch label="Normal" />
                  <cyr-toggle-switch size="large" label="Large" />
                </div>
              }
              @case ('invalid') {
                <cyr-toggle-switch invalid invalidText="You must accept the terms." label="Accept terms" />
              }
              @case ('disabled') {
                <cyr-toggle-switch disabled label="Notifications" />
              }
              @case ('helpText') {
                <cyr-toggle-switch label="Notifications" helpText="We only send important updates." />
              }
              @default {
                <cyr-toggle-switch [(value)]="notifications" label="Notifications" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('cascade-select') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('size') {
                <div class="stack w-72">
                  <cyr-cascade-select size="small" [options]="cascadeOptions" placeholder="Small" />
                  <cyr-cascade-select [options]="cascadeOptions" placeholder="Normal" />
                  <cyr-cascade-select size="large" [options]="cascadeOptions" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-cascade-select
                  class="w-72"
                  variant="filled"
                  [options]="cascadeOptions"
                  placeholder="Select"
                />
              }
              @case ('invalid') {
                <cyr-cascade-select
                  class="w-72"
                  invalid invalidText="Select a city."
                  [options]="cascadeOptions"
                  placeholder="Select"
                />
              }
              @case ('disabled') {
                <cyr-cascade-select
                  class="w-72"
                  disabled
                  [options]="cascadeOptions"
                  placeholder="Select"
                />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-cascade-select
                    class="w-72"
                    label="Static"
                    labelType="static"
                    [options]="cascadeOptions"
                  />
                  <cyr-cascade-select
                    class="w-72"
                    label="Over"
                    labelType="over"
                    [options]="cascadeOptions"
                  />
                  <cyr-cascade-select
                    class="w-72"
                    label="In"
                    labelType="in"
                    [options]="cascadeOptions"
                  />
                  <cyr-cascade-select
                    class="w-72"
                    label="On"
                    labelType="on"
                    [options]="cascadeOptions"
                  />
                  <cyr-cascade-select
                    class="w-72"
                    label="Inset"
                    labelType="inset"
                    [options]="cascadeOptions"
                  />
                </div>
              }
              @case ('helpText') {
                <cyr-cascade-select
                  class="w-72"
                  [options]="cascadeOptions"
                  label="City"
                  helpText="Select a country and a city."
                />
              }
              @case ('loading') {
                <div class="stack w-72">
                  <cyr-cascade-select [options]="cascadeOptions" label="City" loading />
                  <cyr-cascade-select [options]="cascadeOptions" label="City" loading loadingText="Loading cities…" />
                </div>
              }
              @case ('template') {
                <cyr-cascade-select [(value)]="templateCity" [options]="cascadeCountries" optionLabel="name" optionGroupChildren="items" placeholder="Select a city" class="w-72">
                  <ng-template #option let-option>
                    <span class="flex items-center gap-2">
                      @if (option.code) {
                        <span [cyrCountryFlag]="option.code"></span>
                      } @else if (option.items) {
                        <cyr-builtin-icon fallback="compass" class="text-muted-foreground" />
                      } @else {
                        <cyr-builtin-icon fallback="map-pin" class="text-muted-foreground" />
                      }
                      {{ option.name }}
                    </span>
                  </ng-template>
                  <ng-template #header>
                    <p class="text-base font-medium">Available countries</p>
                  </ng-template>
                  <ng-template #footer>
                    <cyr-button severity="secondary" size="small" [fluid]="true" icon="plus" label="Add new" />
                  </ng-template>
                  <ng-template #triggericon>
                    <cyr-builtin-icon fallback="map" />
                  </ng-template>
                </cyr-cascade-select>
              }
              @case ('countryFlags') {
                <cyr-cascade-select class="w-72" [options]="cascadeCountries" optionLabel="name" countryFlags placeholder="Select a city" />
              }
              @default {
                <cyr-cascade-select
                  class="w-72"
                  [(value)]="cascadeValue"
                  [options]="cascadeOptions"
                  label="City"
                />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-color') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('popover') {
                <div class="flex flex-wrap items-start gap-6">
                  <cyr-input-color [(value)]="accentColor" mode="popover" />
                  <cyr-input-color [(value)]="popoverColor" mode="popover" showAlpha showEyeDropper showInput />
                </div>
              }
              @case ('label') {
                <div class="flex flex-wrap items-start gap-6">
                  <cyr-input-color [(value)]="labelColor" label="Brand color" />
                  <cyr-input-color [(value)]="labelAccentColor" mode="popover" label="Accent color" />
                </div>
              }
              @case ('controls') {
                <cyr-input-color [(value)]="simpleColor" showSaturation showBrightness showAlpha showPreview showEyeDropper showInput />
              }
              @case ('format') {
                <cyr-input-color [(value)]="rgbaColor" format="rgba" showInput />
              }
              @case ('invalid') {
                <cyr-input-color invalid invalidText="Choose a color." mode="popover" />
              }
              @case ('disabled') {
                <div class="flex flex-wrap gap-6">
                  <cyr-input-color disabled mode="popover" />
                  <cyr-input-color disabled />
                </div>
              }
              @case ('helpText') {
                <cyr-input-color mode="popover" helpText="Used for buttons and links." />
              }
              @case ('preview') {
                <cyr-input-color [(value)]="color" showSaturation showBrightness showAlpha showPreview showEyeDropper showInput />
              }
              @case ('basic') {
                <cyr-input-color [(value)]="basicColor" />
              }
              @default {
                <cyr-input-color [(value)]="color" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-group') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('multiple') {
                <div class="stack w-80">
                  <cyr-input-group>
                    <span cyrInputGroupAddon><cyr-builtin-icon icon="clock" /></span>
                    <span cyrInputGroupAddon><cyr-builtin-icon icon="star" /></span>
                    <cyr-input-number ariaLabel="Price" placeholder="Price" />
                    <span cyrInputGroupAddon>$</span>
                    <span cyrInputGroupAddon>.00</span>
                  </cyr-input-group>
                </div>
              }
              @case ('button') {
                <div class="stack w-80">
                  <cyr-input-group>
                    <cyr-button label="Search" />
                    <cyr-input-text ariaLabel="Keyword" placeholder="Keyword" />
                    <span cyrInputGroupAddon class="text-xs">8 results</span>
                  </cyr-input-group>
                  <cyr-input-group>
                    <cyr-input-text ariaLabel="Keyword" placeholder="Keyword" />
                    <cyr-button icon="search" severity="secondary" ariaLabel="Search" />
                  </cyr-input-group>
                  <cyr-input-group>
                    <cyr-button icon="check" severity="secondary" ariaLabel="Vote yes" />
                    <cyr-input-text ariaLabel="Vote" placeholder="Vote" />
                    <cyr-button icon="times" severity="secondary" ariaLabel="Vote no" />
                  </cyr-input-group>
                </div>
              }
              @case ('checkboxRadio') {
                <div class="stack w-80">
                  <cyr-input-group>
                    <span cyrInputGroupAddon>
                      <cyr-checkbox [(value)]="groupNewsletter" ariaLabel="Send the newsletter to this email" />
                    </span>
                    <cyr-input-text type="email" ariaLabel="Email" placeholder="Email" />
                  </cyr-input-group>
                  <cyr-radio-group [(value)]="groupPhone" label="Primary phone">
                    <cyr-input-group>
                      <span cyrInputGroupAddon>
                        <cyr-radio-button value="home" ariaLabel="Home phone is the primary phone" />
                      </span>
                      <cyr-input-text type="tel" ariaLabel="Home phone" placeholder="Home phone" />
                    </cyr-input-group>
                    <cyr-input-group>
                      <span cyrInputGroupAddon>
                        <cyr-radio-button value="work" ariaLabel="Work phone is the primary phone" />
                      </span>
                      <cyr-input-text type="tel" ariaLabel="Work phone" placeholder="Work phone" />
                    </cyr-input-group>
                  </cyr-radio-group>
                </div>
              }
              @case ('select') {
                <div class="stack w-96">
                  <cyr-input-group>
                    <span cyrInputGroupAddon><cyr-builtin-icon icon="map-pin" /></span>
                    <cyr-select [(value)]="groupCity" [options]="options" ariaLabel="City" placeholder="Select a city" />
                  </cyr-input-group>
                  <cyr-input-group ariaLabel="Website and city">
                    <span cyrInputGroupAddon>www</span>
                    <cyr-input-text ariaLabel="Website" placeholder="Website" />
                    <cyr-select [options]="options" ariaLabel="City" placeholder="Select a city" />
                  </cyr-input-group>
                </div>
              }
              @case ('labels') {
                <div class="label-grid">
                  <div class="w-72">
                    <cyr-label inputId="group-static">Static label</cyr-label>
                    <cyr-input-group class="mt-2 block">
                      <span cyrInputGroupAddon>&#64;</span>
                      <cyr-input-text inputId="group-static" />
                    </cyr-input-group>
                  </div>
                  <cyr-input-group class="w-72">
                    <span cyrInputGroupAddon><cyr-builtin-icon icon="map-pin" /></span>
                    <cyr-input-text label="Over label" labelType="over" />
                  </cyr-input-group>
                  <cyr-input-group class="w-72">
                    <span cyrInputGroupAddon>$</span>
                    <cyr-input-number label="In label" labelType="in" />
                    <span cyrInputGroupAddon>.00</span>
                  </cyr-input-group>
                  <cyr-input-group class="w-72">
                    <span cyrInputGroupAddon>www</span>
                    <cyr-input-text label="On label" labelType="on" />
                  </cyr-input-group>
                  <cyr-input-group class="w-72">
                    <span cyrInputGroupAddon><cyr-builtin-icon icon="search" /></span>
                    <cyr-input-text label="Inset label" labelType="inset" />
                  </cyr-input-group>
                </div>
              }
              @case ('labelled') {
                <div class="stack w-80">
                  <cyr-label inputId="website">Website</cyr-label>
                  <cyr-input-group>
                    <span cyrInputGroupAddon id="website-prefix">https://</span>
                    <cyr-input-text inputId="website" ariaDescribedBy="website-prefix" />
                  </cyr-input-group>
                </div>
              }
              @default {
                <div class="stack w-80">
                  <cyr-input-group>
                    <span cyrInputGroupAddon>&#64;</span>
                    <cyr-input-text [(value)]="groupValue" ariaLabel="Username" placeholder="Username" />
                  </cyr-input-group>
                  <cyr-input-group>
                    <span cyrInputGroupAddon>https://</span>
                    <cyr-input-text ariaLabel="Website" placeholder="website" />
                    <span cyrInputGroupAddon>.com</span>
                  </cyr-input-group>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-mask') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('formats') {
                <div class="stack w-72">
                  <cyr-input-text cyrInputMask="(999) 999-9999" label="Phone" helpText="Example: (555) 123-4567" />
                  <cyr-input-text cyrInputMask="99-9999999" label="Tax ID" helpText="Example: 12-3456789" />
                  <cyr-input-text cyrInputMask="aaa-999" label="Plate" helpText="Example: abc-123" />
                </div>
              }
              @case ('optional') {
                <cyr-input-text class="w-72" cyrInputMask="(999) 999-9999? x99999" label="Phone and extension" helpText="The extension is optional." />
              }
              @case ('slotChar') {
                <cyr-input-text class="w-72" cyrInputMask="(999) 999-9999" slotChar="#" label="Phone" />
              }
              @case ('showMask') {
                <div class="stack w-72">
                  <cyr-input-text cyrInputMask="(999) 999-9999" showMask label="Phone" helpText="Example: (555) 123-4567" />
                  <cyr-input-text cyrInputMask="aa-9999" showMask label="Locker code" labelType="in" />
                </div>
              }
              @case ('unmasked') {
                <div class="stack w-72">
                  <cyr-input-text
                    #phone="cyrInputMask"
                    cyrInputMask="(999) 999-9999"
                    [(value)]="maskedPhone"
                    label="Phone"
                  />
                  <p class="text-sm">Value: {{ maskedPhone() }}</p>
                  <p class="text-sm">Unmasked: {{ phone.unmaskedValue() }}</p>
                  <p class="text-sm">Complete: {{ phone.complete() }}</p>
                </div>
              }
              @case ('complete') {
                <div class="stack w-72">
                  <cyr-input-text
                    cyrInputMask="999999"
                    label="Verification code"
                    helpText="6 digits"
                    (onComplete)="maskedCode.set($event.unmaskedValue)"
                  />
                  <p class="text-sm" aria-live="polite">{{ maskedCode() ? 'Code ' + maskedCode() + ' ready' : '' }}</p>
                </div>
              }
              @case ('autoClear') {
                <cyr-input-text class="w-72" cyrInputMask="99-999999" autoClear label="Serial" helpText="Example: 12-345678. An incomplete value is cleared." />
              }
              @case ('keepCharPositions') {
                <cyr-input-text class="w-72" cyrInputMask="999-999-999" keepCharPositions label="Account" />
              }
              @default {
                <cyr-input-text class="w-72" cyrInputMask="aa-9999" [(value)]="serial" label="Locker code" helpText="Example: ab-1234" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('input-tags') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('delimiter') {
                <cyr-input-tags class="w-72" label="Tags" delimiter="," placeholder="Type and press comma" />
              }
              @case ('max') {
                <cyr-input-tags class="w-72" label="Tags" [max]="3" helpText="Up to 3 tags." />
              }
              @case ('addOn') {
                <cyr-input-tags class="w-72" label="Tags" addOnBlur addOnTab />
              }
              @case ('typeahead') {
                <cyr-input-tags
                  [(value)]="skills"
                  label="Skills"
                  typeahead
                  [suggestions]="skillSuggestions()"
                  (completeMethod)="searchSkills($event)"
                />
              }
              @case ('icon') {
                <div class="stack w-72">
                  <cyr-input-tags icon="map-pin" label="Cities" />
                  <cyr-input-tags icon="search" iconPos="right" label="Keywords" />
                </div>
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-input-tags size="small" placeholder="Small" />
                  <cyr-input-tags placeholder="Normal" />
                  <cyr-input-tags size="large" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-input-tags class="w-72" variant="filled" label="Tags" />
              }
              @case ('invalid') {
                <cyr-input-tags class="w-72" invalid invalidText="Add at least one tag." label="Tags" />
              }
              @case ('disabled') {
                <cyr-input-tags class="w-72" disabled label="Tags" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-input-tags class="w-72" label="Static" labelType="static" />
                  <cyr-input-tags class="w-72" label="Over" labelType="over" />
                  <cyr-input-tags class="w-72" label="In" labelType="in" />
                  <cyr-input-tags class="w-72" label="On" labelType="on" />
                  <cyr-input-tags class="w-72" label="Inset" labelType="inset" />
                </div>
              }
              @case ('helpText') {
                <cyr-input-tags class="w-72" label="Tags" helpText="Press Enter to add a tag." />
              }
              @default {
                <cyr-input-tags class="w-72" [(value)]="tags" label="Tags" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('country-flag') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('elements') {
                <div class="flex flex-wrap items-center gap-4">
                  <img cyrCountryFlag="es" flagAlt="Spain" class="h-6 w-8" />
                  <cyr-button severity="secondary">
                    <span cyrCountryFlag="es"></span> Spanish
                  </cyr-button>
                </div>
              }
              @case ('sizes') {
                <div class="flex items-end gap-4">
                  <span cyrCountryFlag="jp" class="h-3 w-4"></span>
                  <span cyrCountryFlag="jp" class="h-6 w-8"></span>
                  <span cyrCountryFlag="jp" class="h-12 w-16 rounded-md"></span>
                </div>
              }
              @case ('source') {
                <span cyrCountryFlag="mx" class="h-6 w-8"></span>
              }
              @case ('formats') {
                <div class="flex items-center gap-4 text-2xl">
                  <span cyrCountryFlag="ar"></span>
                  <span cyrCountryFlag="ARG"></span>
                  <span cyrCountryFlag="BR" flagFormat="iso2"></span>
                  <span cyrCountryFlag="bra" flagFormat="iso3"></span>
                </div>
              }
              @default {
                <span cyrCountryFlag="ar" class="h-6 w-8"></span>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('key-filter') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('presets') {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-text class="w-72" label="Integer" [cyrKeyFilter]="'int'" />
                  <cyr-input-text class="w-72" label="Positive integer" [cyrKeyFilter]="'pint'" />
                  <cyr-input-text class="w-72" label="Number" [cyrKeyFilter]="'num'" />
                  <cyr-input-text class="w-72" label="Money" [cyrKeyFilter]="'money'" />
                  <cyr-input-text class="w-72" label="Hex" [cyrKeyFilter]="'hex'" />
                  <cyr-input-text class="w-72" label="Alphabetic" [cyrKeyFilter]="'alpha'" />
                  <cyr-input-text class="w-72" label="Alphanumeric" [cyrKeyFilter]="'alphanum'" />
                </div>
              }
              @case ('regex') {
                <cyr-input-text class="w-72" label="Block spaces" [cyrKeyFilter]="noSpace" />
                <cyr-input-text class="w-72" label="Block < >" [cyrKeyFilter]="noTags" />
              }
              @case ('validateOnly') {
                <cyr-input-text class="w-72" label="Hex color" [cyrKeyFilter]="hexColor" validateOnly />
              }
              @default {
                <div class="flex flex-wrap gap-4">
                  <cyr-input-text class="w-72" label="Integer" [cyrKeyFilter]="'int'" />
                  <cyr-input-text class="w-72" label="Positive integer" [cyrKeyFilter]="'pint'" />
                  <cyr-input-text class="w-72" label="Number" [cyrKeyFilter]="'num'" />
                  <cyr-input-text class="w-72" label="Money" [cyrKeyFilter]="'money'" />
                  <cyr-input-text class="w-72" label="Hex" [cyrKeyFilter]="'hex'" />
                  <cyr-input-text class="w-72" label="Alphabetic" [cyrKeyFilter]="'alpha'" />
                  <cyr-input-text class="w-72" label="Alphanumeric" [cyrKeyFilter]="'alphanum'" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('knob') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('minMax') {
                <cyr-knob [(value)]="temperature" label="Temperature" [min]="-20" [max]="40" valueTemplate="{value}°C" />
              }
              @case ('step') {
                <cyr-knob [(value)]="knobValue" label="Volume" [step]="10" />
              }
              @case ('appearance') {
                <cyr-knob [(value)]="knobValue" label="Volume" [size]="120" [strokeWidth]="4" valueColor="var(--destructive)" />
              }
              @case ('readonly') {
                <cyr-knob [value]="60" label="Battery" valueTemplate="{value}%" readonly />
              }
              @case ('invalid') {
                <cyr-knob invalid invalidText="Set a volume." label="Volume" />
              }
              @case ('disabled') {
                <cyr-knob disabled [value]="30" label="Volume" />
              }
              @case ('helpText') {
                <cyr-knob label="Volume" helpText="Drag around the dial or use the arrow keys." />
              }
              @default {
                <cyr-knob [(value)]="knobValue" label="Volume" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('listbox') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('multiple') {
                <cyr-listbox class="w-72" [(value)]="selectedCities" [options]="options" label="Cities" multiple />
              }
              @case ('checkbox') {
                <cyr-listbox class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Countries" checkbox filter />
              }
              @case ('checkmark') {
                <cyr-listbox class="w-72" [options]="options" label="City" checkmark />
              }
              @case ('group') {
                <cyr-listbox class="w-72" [options]="groupedCities" label="City" group scrollHeight="16rem" />
              }
              @case ('filter') {
                <cyr-listbox class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Country" filter filterPlaceHolder="Search" />
              }
              @case ('template') {
                <cyr-listbox class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Country">
                  <ng-template #item let-country>
                    <span class="flex items-center gap-2">
                      <span [cyrCountryFlag]="country.code"></span>
                      {{ country.label }}
                    </span>
                  </ng-template>
                </cyr-listbox>
              }
              @case ('striped') {
                <cyr-listbox class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Country" striped />
              }
              @case ('invalid') {
                <cyr-listbox class="w-72" [options]="options" label="City" invalid invalidText="Select a city." />
              }
              @case ('disabled') {
                <cyr-listbox class="w-72" [options]="options" label="City" disabled />
              }
              @case ('helpText') {
                <cyr-listbox class="w-72" [options]="options" label="City" helpText="Pick the closest city." />
              }
              @default {
                <cyr-listbox class="w-72" [(value)]="selectedCity" [options]="options" ariaLabel="City" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('multi-select') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('chips') {
                <cyr-multi-select class="w-72" [(value)]="chipCities" [options]="options" label="Cities" display="chip" />
              }
              @case ('group') {
                <cyr-multi-select class="w-72" [options]="groupedCities" label="Cities" group display="chip" />
              }
              @case ('filter') {
                <cyr-multi-select class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Countries" filter countryFlags />
              }
              @case ('maxLabels') {
                <cyr-multi-select class="w-72" [(value)]="manyCountries" [options]="countries" optionLabel="label" optionValue="code" label="Countries" [maxSelectedLabels]="2" selectedItemsLabel="{0} countries selected" />
              }
              @case ('selectionLimit') {
                <cyr-multi-select class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Up to 2 countries" [selectionLimit]="2" />
              }
              @case ('template') {
                <cyr-multi-select class="w-72" [options]="countries" optionLabel="label" optionValue="code" label="Countries">
                  <ng-template #item let-country>
                    <span class="flex items-center gap-2">
                      <span [cyrCountryFlag]="country.code"></span>
                      {{ country.label }}
                    </span>
                  </ng-template>
                  <ng-template #footer>
                    <p class="text-sm text-muted-foreground">Pick the countries you ship to.</p>
                  </ng-template>
                </cyr-multi-select>
              }
              @case ('clearIcon') {
                <cyr-multi-select class="w-72" [options]="options" label="Cities" showClear />
              }
              @case ('loading') {
                <cyr-multi-select class="w-72" [options]="options" label="Cities" loading />
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-multi-select size="small" [options]="options" placeholder="Small" />
                  <cyr-multi-select [options]="options" placeholder="Normal" />
                  <cyr-multi-select size="large" [options]="options" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-multi-select class="w-72" variant="filled" [options]="options" label="Cities" />
              }
              @case ('invalid') {
                <cyr-multi-select class="w-72" invalid invalidText="Select at least one city." [options]="options" label="Cities" />
              }
              @case ('disabled') {
                <cyr-multi-select class="w-72" disabled [options]="options" label="Cities" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-multi-select class="w-72" label="Static" labelType="static" [options]="options" />
                  <cyr-multi-select class="w-72" label="Over" labelType="over" [options]="options" />
                  <cyr-multi-select class="w-72" label="In" labelType="in" [options]="options" />
                  <cyr-multi-select class="w-72" label="On" labelType="on" [options]="options" />
                  <cyr-multi-select class="w-72" label="Inset" labelType="inset" [options]="options" />
                </div>
              }
              @case ('helpText') {
                <cyr-multi-select class="w-72" [options]="options" label="Cities" helpText="Pick one or more." />
              }
              @default {
                <cyr-multi-select class="w-72" [(value)]="selectedCities" [options]="options" label="Cities" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('signature-pad') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <div class="flex w-full max-w-md flex-col gap-3">
              @switch (example()) {
                @case ('forms') {
                  <cyr-signature-pad [formControl]="signatureControl" label="Signature" helpText="Sign to accept the agreement." />
                  <p class="text-sm text-muted-foreground">{{ signatureControl.valid ? 'Signed' : 'Not signed yet' }}</p>
                }
                @case ('svg') {
                  <cyr-signature-pad [(value)]="signatureInitials" label="Initials" format="svg" height="8rem" [penWidth]="4" penColor="#2563eb" exportColor="#2563eb" />
                }
                @case ('toolbar') {
                  <cyr-signature-pad #signaturePad label="Signature" [showToolbar]="false" />
                  <div class="flex gap-2">
                    <cyr-button variant="outline" label="Undo" (pressed)="signaturePad.undo()" />
                    <cyr-button variant="outline" label="Clear" (pressed)="signaturePad.clear()" />
                  </div>
                }
                @case ('readonly') {
                  <cyr-signature-pad [value]="savedSignature" label="Saved signature" readonly />
                }
                @case ('invalid') {
                  <cyr-signature-pad invalid invalidText="Sign the form." label="Signature" />
                }
                @case ('disabled') {
                  <cyr-signature-pad disabled label="Signature" />
                }
                @default {
                  <cyr-signature-pad [(value)]="signature" label="Signature" />
                  @if (signature()) {
                    <img [src]="signature()" alt="Signature preview" class="h-16 self-start" />
                  }
                }
              }
            </div>
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('rating') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('stars') {
                <cyr-rating [stars]="10" label="Score" />
              }
              @case ('half') {
                <cyr-rating [(value)]="halfScore" label="Rating" allowHalf />
              }
              @case ('template') {
                <cyr-rating label="Rating">
                  <ng-template #onicon>
                    <cyr-builtin-icon fallback="check" sizeClass="size-5" />
                  </ng-template>
                  <ng-template #officon>
                    <cyr-builtin-icon fallback="minus" sizeClass="size-5" />
                  </ng-template>
                </cyr-rating>
              }
              @case ('vertical') {
                <cyr-rating label="Rating" orientation="vertical" />
              }
              @case ('readonly') {
                <cyr-rating [value]="4" label="Average rating" readonly />
              }
              @case ('invalid') {
                <cyr-rating invalid invalidText="Rate the product." label="Rating" />
              }
              @case ('disabled') {
                <cyr-rating disabled [value]="3" label="Rating" />
              }
              @case ('helpText') {
                <cyr-rating label="Rating" helpText="How was your experience?" />
              }
              @default {
                <cyr-rating [(value)]="score" label="Rating" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('slider') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('step') {
                <cyr-slider class="w-72" [(value)]="volume" label="Volume" [step]="10" />
              }
              @case ('range') {
                <cyr-slider class="w-72" [(value)]="priceRange" label="Price" range [minStepsBetweenHandles]="10" />
              }
              @case ('vertical') {
                <cyr-slider class="inline-block" [(value)]="volume" ariaLabel="Volume" orientation="vertical" />
              }
              @case ('events') {
                <div class="stack w-72">
                  <cyr-slider [(value)]="volume" label="Volume" (onSlideEnd)="savedVolume.set($event.value)" />
                  <p class="text-sm text-muted-foreground">Saved: {{ savedVolume() }}</p>
                </div>
              }
              @case ('invalid') {
                <cyr-slider class="w-72" invalid invalidText="Set a volume." label="Volume" />
              }
              @case ('disabled') {
                <cyr-slider class="w-72" disabled [value]="30" label="Volume" />
              }
              @case ('helpText') {
                <cyr-slider class="w-72" label="Volume" helpText="Use the arrow keys for fine adjustments." />
              }
              @default {
                <cyr-slider class="w-72" [(value)]="volume" label="Volume" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tree-select') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('multiple') {
                <cyr-tree-select class="w-72" [(value)]="selectedNodes" [options]="treeSelectNodes" label="Items" selectionMode="multiple" display="chip" />
              }
              @case ('checkbox') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Items" selectionMode="checkbox" display="chip" />
              }
              @case ('filter') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Item" filter filterMode="lenient" />
              }
              @case ('expanded') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Item" [(expandedKeys)]="expandedKeys" />
              }
              @case ('template') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Item">
                  <ng-template #node let-node>
                    <span class="flex items-center gap-2">
                      <cyr-builtin-icon [fallback]="node.children ? 'map' : 'map-pin'" />
                      {{ node.label }}
                    </span>
                  </ng-template>
                  <ng-template #footer>
                    <p class="px-3 py-2 text-sm text-muted-foreground">Folders expand with the right arrow.</p>
                  </ng-template>
                </cyr-tree-select>
              }
              @case ('clearIcon') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Item" showClear />
              }
              @case ('loading') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Item" loading />
              }
              @case ('size') {
                <div class="stack w-72">
                  <cyr-tree-select size="small" [options]="treeSelectNodes" placeholder="Small" />
                  <cyr-tree-select [options]="treeSelectNodes" placeholder="Normal" />
                  <cyr-tree-select size="large" [options]="treeSelectNodes" placeholder="Large" />
                </div>
              }
              @case ('filled') {
                <cyr-tree-select class="w-72" variant="filled" [options]="treeSelectNodes" label="Item" />
              }
              @case ('invalid') {
                <cyr-tree-select class="w-72" invalid invalidText="Select an item." [options]="treeSelectNodes" label="Item" />
              }
              @case ('disabled') {
                <cyr-tree-select class="w-72" disabled [options]="treeSelectNodes" label="Item" />
              }
              @case ('labels') {
                <div class="label-grid">
                  <cyr-tree-select class="w-72" label="Static" labelType="static" [options]="treeSelectNodes" />
                  <cyr-tree-select class="w-72" label="Over" labelType="over" [options]="treeSelectNodes" />
                  <cyr-tree-select class="w-72" label="In" labelType="in" [options]="treeSelectNodes" />
                  <cyr-tree-select class="w-72" label="On" labelType="on" [options]="treeSelectNodes" />
                  <cyr-tree-select class="w-72" label="Inset" labelType="inset" [options]="treeSelectNodes" />
                </div>
              }
              @case ('helpText') {
                <cyr-tree-select class="w-72" [options]="treeSelectNodes" label="Item" helpText="Expand a folder to see its items." />
              }
              @default {
                <cyr-tree-select class="w-72" [(value)]="selectedNode" [options]="treeSelectNodes" label="Item" />
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('toolbar') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('center') {
                <div class="flex w-full flex-col gap-4">
                  <cyr-toolbar ariaLabel="Player">
                    <span cyrToolbarStart class="text-sm font-medium">Track 4</span>
                    <div cyrToolbarCenter class="flex gap-1">
                      <cyr-button icon="chevrons-left" variant="ghost" ariaLabel="Previous" />
                      <cyr-button icon="play" ariaLabel="Play" />
                      <cyr-button icon="chevrons-right" variant="ghost" ariaLabel="Next" />
                    </div>
                    <span cyrToolbarEnd class="text-sm text-muted-foreground">3:42</span>
                  </cyr-toolbar>
                </div>
              }
              @case ('search') {
                <div class="flex w-full flex-col gap-4">
                  <cyr-toolbar ariaLabel="Products">
                    <cyr-input-text cyrToolbarStart label="Search products" placeholder="Search" />
                    <div cyrToolbarEnd class="flex gap-2">
                      <cyr-button label="Filters" variant="outline" />
                      <cyr-button label="Export" />
                    </div>
                  </cyr-toolbar>
                </div>
              }
              @case ('plain') {
                <div class="flex w-full flex-col gap-4">
                  <cyr-toolbar ariaLabel="Text format" variant="plain">
                    <div cyrToolbarStart class="flex gap-1">
                      <cyr-button label="Bold" variant="ghost" size="sm" />
                      <cyr-button label="Italic" variant="ghost" size="sm" />
                      <cyr-button label="Underline" variant="ghost" size="sm" />
                    </div>
                  </cyr-toolbar>
                </div>
              }
              @default {
                <div class="flex w-full flex-col gap-4">
                  <cyr-toolbar ariaLabel="Document actions">
                    <div cyrToolbarStart class="flex gap-2">
                      <cyr-button label="New" icon="plus" />
                      <cyr-button label="Refresh" icon="refresh" variant="outline" />
                    </div>
                    <div cyrToolbarEnd class="flex gap-2">
                      <cyr-button icon="search" variant="ghost" ariaLabel="Search" />
                      <cyr-button icon="trash" variant="ghost" severity="danger" ariaLabel="Delete" />
                    </div>
                  </cyr-toolbar>
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tooltip') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('position') {
                <div class="row">
                  <div class="field">
                    <cyr-input-text
                      placeholder="Right"
                      cyrTooltip="Shown to your team"
                      tooltipPosition="right"
                    />
                  </div>
                  <div class="field">
                    <cyr-input-text
                      placeholder="Top"
                      cyrTooltip="Shown to your team"
                      tooltipPosition="top"
                    />
                  </div>
                  <div class="field">
                    <cyr-input-text
                      placeholder="Bottom"
                      cyrTooltip="Shown to your team"
                      tooltipPosition="bottom"
                    />
                  </div>
                  <div class="field">
                    <cyr-input-text
                      placeholder="Left"
                      cyrTooltip="Shown to your team"
                      tooltipPosition="left"
                    />
                  </div>
                </div>
              }
              @case ('delay') {
                <div class="row">
                  <cyr-button
                    variant="outline"
                    cyrTooltip="Help"
                    [tooltipShowDelay]="500"
                    [tooltipHideDelay]="1000"
                  >
                    500 ms / 1000 ms
                  </cyr-button>
                  <cyr-button
                    variant="outline"
                    cyrTooltip="Help"
                    [tooltipShowDelay]="1000"
                    [tooltipHideDelay]="500"
                  >
                    1000 ms / 500 ms
                  </cyr-button>
                </div>
              }
              @case ('event') {
                <div class="field field--wide">
                  <cyr-input-text
                    placeholder="Focus to see the tooltip"
                    cyrTooltip="Shown to your team"
                    tooltipEvent="focus"
                  />
                </div>
              }
              @case ('auto-hide') {
                <div class="row">
                  <cyr-button
                    variant="outline"
                    cyrTooltip="Stays visible over the tooltip"
                    [tooltipAutoHide]="false"
                  >
                    autoHide: false
                  </cyr-button>
                  <cyr-button
                    variant="outline"
                    cyrTooltip="Hides on leave"
                    [tooltipAutoHide]="true"
                  >
                    autoHide: true
                  </cyr-button>
                </div>
              }
              @case ('custom') {
                <ng-template #ayuda>
                  <span class="flex flex-col items-start gap-ui-1 text-left">
                    <strong>Shortcut</strong>
                    <span>Save with Ctrl + S</span>
                  </span>
                </ng-template>
                <cyr-button variant="outline" [cyrTooltip]="ayuda" tooltipPosition="bottom"
                  >Custom</cyr-button
                >
              }
              @case ('options') {
                <cyr-button variant="outline" cyrTooltip="Help" [tooltipOptions]="tooltipOptions"
                  >Options</cyr-button
                >
              }
              @case ('ellipsis') {
                <div class="flex flex-col items-start gap-ui-2">
                  <span class="block w-40 truncate" tabindex="0" cyrTooltip="Quarterly report for the sales team" tooltipShowOnEllipsis>
                    Quarterly report for the sales team
                  </span>
                  <span class="block w-40 truncate" tabindex="0" cyrTooltip="Short text" tooltipShowOnEllipsis>Short text</span>
                </div>
              }
              @case ('life') {
                <cyr-button variant="outline" cyrTooltip="Copied" tooltipEvent="focus" [tooltipLife]="1500">Copy</cyr-button>
              }
              @default {
                <cyr-button variant="outline" cyrTooltip="Help text">Hover</cyr-button>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tree') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            @switch (example()) {
              @case ('single') {
                <div class="flex w-full max-w-sm flex-col gap-3">
                  <cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" selectionMode="single" [(selection)]="treeSelection" ariaLabel="Files" />
                  <p class="text-sm text-muted-foreground">Selected: {{ treeSelection().join(', ') || '—' }}</p>
                </div>
              }
              @case ('multiple') {
                <div class="flex w-full max-w-sm flex-col gap-3">
                  <cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" selectionMode="multiple" [(selection)]="treeMultiple" ariaLabel="Files" />
                  <p class="text-sm text-muted-foreground">Selected: {{ treeMultiple().join(', ') || '—' }}</p>
                </div>
              }
              @case ('controlled') {
                <div class="flex w-full max-w-sm flex-col gap-3">
                  <div class="flex gap-2">
                    <cyr-button size="sm" variant="outline" (pressed)="filesTree.expandAll()">Expand all</cyr-button>
                    <cyr-button size="sm" variant="outline" (pressed)="filesTree.collapseAll()">Collapse all</cyr-button>
                  </div>
                  <cyr-tree #filesTree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files" />
                </div>
              }
              @case ('dragdrop') {
                <div class="flex w-full max-w-sm flex-col gap-3">
                  <cyr-tree [(nodes)]="dndTree" [(expandedKeys)]="dndExpanded" dragDrop ariaLabel="Files" (nodeDrop)="onTreeDrop($event)" />
                  <p class="text-sm text-muted-foreground">Last move: {{ treeMove() }}</p>
                </div>
              }
              @case ('template') {
                <div class="flex w-full max-w-sm flex-col gap-3">
                  <cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files">
                    <ng-template #node let-node let-expanded="expanded">
                      <cyr-builtin-icon [icon]="node.children ? 'folder' : 'file'" sizeClass="size-4" />
                      <span class="flex-1 truncate">{{ node.label }}</span>
                      @if (node.children) {
                        <cyr-badge [value]="node.children.length" severity="secondary" />
                      }
                    </ng-template>
                  </cyr-tree>
                </div>
              }
              @default {
                <div class="flex w-full max-w-sm flex-col gap-3">
                  <cyr-tree [nodes]="fileTree" [(expandedKeys)]="treeExpanded" ariaLabel="Files" />
                </div>
              }
            }
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('overlay') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-overlay-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('card') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-card-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('panel') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-panel-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('fieldset') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-fieldset-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('collapsible') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-collapsible-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('click-outside') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-click-outside-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('scroll-area') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-scroll-area-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('aspect-ratio') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-aspect-ratio-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('empty-state') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-empty-state-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('description-list') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-description-list-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('stat-card') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-stat-card-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('alert') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-alert-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('countdown') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-countdown-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('counting-number') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-counting-number-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('qr-code') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-qr-code-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('infinite-scroll') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-infinite-scroll-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('observers') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-observers-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('pipes') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-pipes-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('hotkeys') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-hotkeys-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('table-of-contents') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-table-of-contents-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('tab-nav') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-tab-nav-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('calendar') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-calendar-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('kanban') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-kanban-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('sortable-list') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-sortable-list-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('image') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-image-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('video') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-video-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('notification-center') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-notification-center-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('mention') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-mention-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('virtual-scroller') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-virtual-scroller-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('viewer-3d') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-viewer-3d-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('ripple') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-ripple-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('line-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-line-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('range-area-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-range-area-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('bar-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-bar-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('waterfall-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-waterfall-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('scatter-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-scatter-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('combo-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-combo-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('pie-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-pie-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('gauge-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-gauge-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('radar-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-radar-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('polar-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-polar-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('heatmap-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-heatmap-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('treemap-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-treemap-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('candlestick-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-candlestick-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('chart-sync') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-chart-sync-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('scatter-3d-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-scatter-3d-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('bar-3d-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-bar-3d-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('surface-chart') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-surface-chart-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('function-plot') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-function-plot-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('spreadsheet') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-spreadsheet-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('diagram') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-diagram-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @case ('map') {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-map-demo [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
        @default {
          @defer (on viewport; prefetch on idle; hydrate on viewport) {
            <app-ai-demo [slug]="slug()" [example]="example()" />
          } @placeholder {
            <div class="cyr-skeleton-wave relative min-h-40 w-full overflow-hidden rounded-md bg-muted" aria-hidden="true"></div>
          }
        }
      }
    </div>
  `,
  styles: `
    .demo {
      position: relative;
      display: flex;
      min-height: 8rem;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }

    .stack {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .surface {
      border: 1px dashed var(--site-line);
      border-radius: 0.75rem;
      padding: 2rem;
      color: var(--site-muted);
    }

    .field {
      width: 9.5rem;
    }

    .field--wide {
      width: 16rem;
    }

    .label-grid {
      display: flex;
      width: min(100%, 18rem);
      flex-direction: column;
      gap: 1.75rem;
      padding-top: 1.25rem;
    }

    .label-grid--wide {
      width: min(100%, 28rem);
    }

    .field cyr-input-text {
      display: block;
    }

    .w-56 {
      width: 14rem;
    }

    .w-72 {
      width: 18rem;
    }

    .w-full {
      width: 100%;
    }

    .position-matrix {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
      width: min(100%, 34rem);
    }

    .position-matrix cyr-button {
      display: flex;
      width: 100%;
    }

    .position-arrow {
      width: 0.9rem;
      height: 0.9rem;
      flex: none;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .position-dot {
      width: 0.35rem;
      height: 0.35rem;
      border-radius: 999px;
      background: currentColor;
    }

    .max-w-md {
      max-width: 28rem;
    }

    .max-w-xl {
      max-width: 36rem;
    }
  `,
})
export class ComponentDemoComponent {
  readonly slug = input.required<string>();
  readonly example = input('preview');
  private readonly toastService = inject(CyrToastService);
  private readonly confirmationService = inject(ConfirmationService);
  readonly tooltipOptions: CyrTooltipOptions = {
    tooltipPosition: 'left',
    tooltipEvent: 'hover',
    tooltipShowDelay: 150,
    tooltipHideDelay: 150,
    tooltipAutoHide: false,
    tooltipHideOnEscape: true,
    tooltipDisabled: false,
  };

  readonly buttonLoading = signal(false);
  readonly textValue = signal('');
  readonly numberValue = signal<number | null>(3);
  readonly otpValue = signal('');
  // --- generated demo fields ---
  readonly content = signal('<h2>Release notes</h2><p>Write <strong>rich text</strong> with the toolbar or the keyboard shortcuts.</p>');
  readonly comment = signal('');
  readonly compactToolbar: TextEditorToolbar = [['bold', 'italic', 'underline'], ['bulletList', 'orderedList'], ['link']];
  readonly checklist = signal(
    '<ul data-type="task"><li data-checked="true">Freeze the branch</li><li data-checked="false">Run the migration</li></ul>' +
      '<pre>pnpm run migrate --env=staging</pre>',
  );
  readonly checklistToolbar: TextEditorToolbar = [['heading'], ['bold', 'italic', 'code'], ['bulletList', 'taskList'], ['codeBlock']];
  readonly reply = signal('<p>Thanks for the report. Select a sentence and mark it for review.</p>');
  readonly replySignature = '<p>Best regards,<br>The support team</p>';
  readonly note = signal('');
  readonly noteLength = signal(0);
  readonly longText = signal('');
  readonly article = signal('<h3>Getting started</h3><p>This content can be read and selected, but not edited.</p><ul><li>Lists</li><li>Links</li></ul>');
  readonly signupPassword = signal('');
  readonly customPassword = signal('');
  readonly passwordRules = [
      { id: 'length', label: 'At least 12 characters', test: (value: string) => value.length >= 12 },
      { id: 'number', label: 'One number', test: /\d/ },
      { id: 'symbol', label: 'One symbol', test: /[^\p{L}\p{N}\s]/u },
    ];
  readonly selectionCode = signal('123456');
  readonly maskedPhone = signal('');
  readonly maskedCode = signal('');
  readonly groupNewsletter = signal(false);
  readonly groupPhone = signal('home');
  readonly groupCity = signal<string | null>(null);
  readonly photos = signal<readonly File[]>([]);
  simulateUpload(event: { complete: () => void }): void {
    setTimeout(() => event.complete(), 800);
  }
  readonly temperature = signal(18);
  readonly volume = signal(40);
  readonly savedVolume = signal<number | readonly [number, number]>(40);
  readonly priceRange = signal<readonly [number, number]>([20, 80]);
  readonly score = signal<number | null>(3);
  readonly halfScore = signal<number | null>(2.5);
  readonly bold = signal(false);
  readonly subscribed = signal(false);
  readonly pinned = signal(false);
  readonly accepted = signal(false);
  readonly notifications = signal(true);
  readonly theme = signal<'dark' | 'light'>('light');
  readonly darkMode = signal(false);
  readonly plan = signal('pro');
  readonly airplaneMode = signal(false);
  readonly wifi = signal(true);
  
  setAirplaneMode(on: boolean): void {
    this.airplaneMode.set(on);
    if (on) {
      this.wifi.set(false);
    }
  }
  
  setWifi(on: boolean): void {
    if (!this.airplaneMode()) {
      this.wifi.set(on);
    }
  }
  readonly billingPlan = signal('pro');
  readonly projectCount = 5;
  
  pickPlan(plan: string): void {
    if (plan !== 'free' || this.projectCount <= 3) {
      this.billingPlan.set(plan);
    }
  }
  readonly checkboxToppings = signal<readonly string[]>([]);
  readonly checkboxCategories = signal<readonly string[]>(['M']);
  readonly contactControl = new FormControl<string[]>([], { nonNullable: true, validators: Validators.required });
  readonly signature = signal('');
  readonly signatureInitials = signal('');
  readonly signatureControl = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly savedSignature = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 120'><path d='M24 84 C36 30 58 24 60 66 S78 104 98 62 S124 34 136 72 S164 92 186 54 S226 40 238 76 S276 84 300 52' fill='none' stroke='#000' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/></svg>");
  readonly selectedCategory = signal('M');
  readonly view = signal('list');
  readonly textStyles = signal<string[]>(['bold']);
  readonly styleOptions = [
    { label: 'Bold', value: 'bold' },
    { label: 'Italic', value: 'italic' },
    { label: 'Underline', value: 'underline' },
  ];
  readonly mapOptions = [
    { label: 'Map', value: 'map', icon: 'map' },
    { label: 'Places', value: 'places', icon: 'map-pin' },
    { label: 'Directions', value: 'directions', icon: 'compass' },
  ] as const;
  readonly planOptions = [
    { label: 'Free', value: 'free' },
    { label: 'Pro', value: 'pro' },
    { label: 'Enterprise', value: 'enterprise', unavailable: true },
  ];
  readonly selectedNode = signal<CyrTreeSelectNode | readonly CyrTreeSelectNode[] | null>(null);
  readonly selectedNodes = signal<CyrTreeSelectNode | readonly CyrTreeSelectNode[] | null>([]);
  readonly expandedKeys = signal<Readonly<Record<string, boolean>>>({ garden: true, beds: true });
  readonly selectedCity = signal<string | null>(null);
  readonly selectedCities = signal<string[]>([]);
  readonly chipCities = signal<string[]>(['nyc', 'bue']);
  readonly manyCountries = signal<string[]>(['ar', 'br', 'mx']);
  readonly city = signal('');
  readonly country = signal('');
  readonly clearableCity = signal('nyc');
  readonly noSpace = /[^\s]/;
  readonly noTags = /^[^<>]+$/;
  readonly hexColor = /^#[0-9a-f]{0,6}$/i;
  readonly username = new FormControl('', [Validators.required, Validators.minLength(4)]);
  private readonly accountModel = signal({ email: '' });
  readonly account = form(this.accountModel, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
  readonly tags = signal<string[]>(['angular', 'signals']);
  readonly skills = signal<string[]>([]);
  readonly skillSuggestions = signal<string[]>([]);
  private readonly allSkills = ['Angular', 'CSS', 'HTML', 'JavaScript', 'Node.js', 'RxJS', 'TypeScript'];
  searchSkills(event: { query: string }): void {
    const query = event.query.toLowerCase();
    this.skillSuggestions.set(this.allSkills.filter((skill) => skill.toLowerCase().includes(query)));
  }
  readonly code = signal('');
  readonly quantity = signal<number | null>(42723);
  readonly clearNumber = signal<number | null>(15);
  readonly serial = signal('');
  readonly password = signal('');
  readonly newPassword = signal('');
  readonly clearPassword = signal('');
  readonly notes = signal('');
  readonly story = signal('');
  readonly bio = signal('');
  readonly name = signal('');
  readonly email = signal('');
  readonly website = signal('');
  readonly dateValue = signal('');
  readonly date = signal<Date | null>(null);
  readonly formattedDate = signal<Date | null>(null);
  readonly iconDate = signal<Date | null>(null);
  readonly inputIconDate = signal<Date | null>(null);
  readonly customIconDate = signal<Date | null>(null);
  readonly rangeLimitedDate = signal<Date | null>(null);
  readonly minDate = new Date(2026, 0, 10);
  readonly maxDate = new Date(2026, 1, 20);
  readonly workDate = signal<Date | null>(null);
  readonly holidays = [new Date(2026, 11, 25), new Date(2026, 11, 31)];
  readonly dates = signal<Date[]>([]);
  readonly rangeDates = signal<Date[]>([]);
  readonly barDate = signal<Date | null>(null);
  readonly customBarDates = signal<Date[]>([]);
  readonly tripMode = signal<'exact' | 'flexible'>('exact');
  readonly dateTime12 = signal<Date | null>(null);
  readonly dateTime = signal<Date | null>(null);
  readonly time = signal<Date | null>(null);
  readonly month = signal<Date | null>(null);
  readonly year = signal<Date | null>(null);
  readonly tripDates = signal<Date[]>([]);
  readonly weekDate = signal<Date | null>(null);
  readonly isoDate = signal('');
  readonly templateDate = signal<Date | null>(null);
  readonly inlineDate = signal<Date | null>(null);
  readonly clearableDate = signal<Date | null>(new Date(2026, 11, 3));
  readonly checked = signal(false);
  readonly pizza = signal<string[]>([]);
  readonly categories = [
    { name: 'Cooking', key: 'C' },
    { name: 'Music', key: 'M' },
    { name: 'Painting', key: 'P' },
    { name: 'Reading', key: 'R' },
  ];
  readonly selectedCategories = signal<string[]>(['M']);
  readonly channels = ['Email', 'SMS', 'Push'];
  readonly selectedChannels = signal<string[]>(['Email']);
  readonly allChannels = computed(() => this.selectedChannels().length === this.channels.length);
  readonly someChannels = computed(() => this.selectedChannels().length > 0 && !this.allChannels());
  readonly favorite = signal(true);

  setTripMode(mode: 'exact' | 'flexible'): void {
    this.tripMode.set(mode);
  }

  toggleAllChannels(checked: boolean): void {
    this.selectedChannels.set(checked ? [...this.channels] : []);
  }
  readonly interests = ['Design', 'Code', 'Writing', 'Music'];
  readonly pickedInterests = signal<string[]>(['Design']);
  
  pickInterests(next: string[]): void {
    if (next.length <= 2) {
      this.pickedInterests.set(next);
    }
  }
  readonly dialogOpen = signal(false);
  readonly pdfEngine = new SamplePdfEngine();
  readonly pdfThumbs = signal(true);
  readonly previewOpen = signal(false);
  readonly confirmPosition = signal<CyrDialogPosition>('center');
  readonly confirmPositionMatrix: readonly (readonly ConfirmPositionCell[])[] = [
    [
      { position: 'topleft', arrow: true, rotate: 315 },
      { position: 'top', arrow: true, rotate: 0 },
      { position: 'topright', arrow: true, rotate: 45 },
    ],
    [
      { position: 'left', arrow: true, rotate: 270 },
      { position: 'center', arrow: false, rotate: 0 },
      { position: 'right', arrow: true, rotate: 90 },
    ],
    [
      { position: 'bottomleft', arrow: true, rotate: 225 },
      { position: 'bottom', arrow: true, rotate: 180 },
      { position: 'bottomright', arrow: true, rotate: 135 },
    ],
  ];
  readonly page = signal(1);
  readonly radioValue = signal('pro');
  readonly cascadeValue = signal<string | null>(null);
  readonly color = signal('#3b82f6');
  readonly simpleColor = signal('#22c55e');
  readonly accentColor = signal('#f97316');
  readonly labelColor = signal('#8b5cf6');
  readonly labelAccentColor = signal('#f97316');
  readonly popoverColor = signal('#14b8a6');
  readonly basicColor = signal('#3b82f6');
  readonly rgbaColor = signal('rgba(236, 72, 153, 1)');
  readonly iconValue = signal('');
  readonly groupValue = signal('');
  readonly maskValue = signal('');
  readonly tagsValue = signal<string[]>([]);
  readonly knobValue = signal(40);
  readonly listboxValue = signal<string | readonly string[] | null>(null);
  readonly multiValue = signal<readonly string[]>([]);
  readonly ratingValue = signal<number | null>(3);
  readonly sliderValue = signal(40);
  readonly treeSelectValue = signal<CyrTreeSelectNode | readonly CyrTreeSelectNode[] | null>(null);
  readonly selectValue = signal('nyc');
  readonly tab = signal(0);
  readonly files = signal<readonly File[]>([]);
  readonly progress = signal(35);
  private progressTimer: ReturnType<typeof setInterval> | undefined;

  restart(): void {
    this.progress.set(0);
    clearInterval(this.progressTimer);
    this.progressTimer = setInterval(() => {
      this.progress.update((value) => Math.min(100, value + 5));
      if (this.progress() >= 100) {
        clearInterval(this.progressTimer);
      }
    }, 300);
  }
  readonly home = { icon: 'home', href: '/', ariaLabel: 'Home' };
  readonly breadcrumbIcons = [
    { icon: 'home', href: '/', ariaLabel: 'Home' },
    { label: 'Places', icon: 'map', href: '/components/breadcrumb' },
    { label: 'Buenos Aires', icon: 'map-pin' },
  ];
  readonly chipTags = signal(['Angular', 'Signals', 'Tailwind', 'Accessibility']);

  resetTags(): void {
    this.chipTags.set(['Angular', 'Signals', 'Tailwind', 'Accessibility']);
  }

  removeTag(tag: string): void {
    this.chipTags.update((tags) => tags.filter((item) => item !== tag));
  }
  readonly faq = signal<CyrAccordionValue>('shipping');
  readonly faqMultiple = signal<CyrAccordionValue>(['shipping', 'returns']);
  readonly months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  readonly paragraphs = Array.from(
    { length: 8 },
    (_, index) => `Section ${index + 1}. These terms describe how the service works, what you can expect from it and what we expect from you while you use it.`,
  );
  readonly searchText = signal('Angular signals');
  readonly recipes = ['Lemon tart', 'Lentil soup', 'Lime pickle', 'Pumpkin bread', 'Pea risotto', 'Plum jam'];
  readonly recipeQuery = signal('');
  readonly recipeSearches = signal(0);
  readonly recipeResults = computed(() => {
    const term = this.recipeQuery().trim().toLowerCase();
    return this.recipes.filter((recipe) => recipe.toLowerCase().includes(term));
  });

  searchRecipes(term: string): void {
    this.recipeQuery.set(term);
    this.recipeSearches.update((count) => count + 1);
  }
  readonly toastSeverities = ['success', 'info', 'warn', 'danger', 'secondary', 'contrast'] as const;
  readonly dialogPlaces: readonly CyrDialogPosition[] = ['top', 'bottom', 'left', 'right'];
  readonly dialogPlace = signal<CyrDialogPosition>('top');
  readonly dialogPlaceOpen = signal(false);
  readonly dialogMaxOpen = signal(false);
  readonly dialogFreeOpen = signal(false);
  readonly dialogTplOpen = signal(false);
  readonly teamMembers = ['Lara Fuentes', 'Tomas Rivas', 'Nadia Paz'];

  notify(severity: CyrToastSeverity): void {
    const text: Record<string, [string, string]> = {
      success: ['Saved', 'Your changes are live.'],
      info: ['New version', 'Reload to get the latest features.'],
      warn: ['Storage almost full', 'You are using 90% of your space.'],
      danger: ['Upload failed', 'Check your connection and try again.'],
      secondary: ['Draft kept', 'You can finish it later.'],
      contrast: ['Copied', 'The link is in your clipboard.'],
    };
    const [title, description] = text[severity];
    this.toastService.show({ severity, title, description });
  }

  notifyTop(): void {
    this.toastService.show({ key: 'top', severity: 'info', title: 'Sync complete', description: '12 files were updated.' });
  }

  notifySticky(): void {
    this.toastService.show({ sticky: true, severity: 'warn', title: 'Session expiring', description: 'Save your work; this stays until you close it.' });
  }

  clearToasts(): void {
    this.toastService.clear();
    this.toastService.clear('top');
    this.toastService.clear('invite');
  }

  notifyInvite(): void {
    this.toastService.show({ key: 'invite', sticky: true, title: 'Lara Fuentes', description: 'Invited you to the Design workspace.', data: 'images/avatar-lf.svg' });
  }

  openDialogAt(place: CyrDialogPosition): void {
    this.dialogPlace.set(place);
    this.dialogPlaceOpen.set(true);
  }

  notifyArchived(): void {
    this.toastService.show({ severity: 'success', title: 'Archived', description: 'The project moved to the archive.' });
  }

  confirmRemove(event: MouseEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      key: 'removeMember',
      target,
      message: 'Remove Tomas from the team?',
      icon: 'danger',
      acceptButtonProps: { label: 'Remove', severity: 'danger' },
      rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
      accept: () => this.toastService.show({ severity: 'info', title: 'Member removed', description: 'Tomas no longer has access.' }),
    });
  }

  readonly menuActions: readonly CyrMenuItem[] = [
    { label: 'Edit', icon: 'pencil' },
    { label: 'Duplicate', icon: 'copy' },
    { separator: true },
    { label: 'Delete', icon: 'trash' },
  ];
  readonly menuGroups: readonly CyrMenuItem[] = [
    {
      label: 'Document',
      items: [
        { label: 'New', icon: 'plus' },
        { label: 'Search', icon: 'search' },
      ],
    },
    {
      label: 'Profile',
      items: [
        { label: 'Settings', icon: 'user', badge: '2' },
        { label: 'Help', icon: 'question', url: '/installation' },
        { label: 'Archive', icon: 'folder', disabled: true },
      ],
    },
  ];
  readonly shortcuts: Record<string, string> = { Edit: 'Ctrl E', Duplicate: 'Ctrl D', Delete: 'Del' };
  readonly menuChoice = signal('—');
  readonly contextFiles = ['Budget.xlsx', 'Roadmap.pdf', 'Team photo.png'];
  readonly fileTree: readonly CyrTreeNode[] = [
    {
      key: 'documents',
      label: 'Documents',
      icon: 'folder',
      children: [
        {
          key: 'work',
          label: 'Work',
          icon: 'folder',
          children: [
            { key: 'budget', label: 'Budget.xlsx', icon: 'file' },
            { key: 'roadmap', label: 'Roadmap.pdf', icon: 'file' },
          ],
        },
        { key: 'personal', label: 'Personal', icon: 'folder', children: [{ key: 'trips', label: 'Trips.docx', icon: 'file' }] },
      ],
    },
    {
      key: 'pictures',
      label: 'Pictures',
      icon: 'folder',
      children: [
        { key: 'beach', label: 'Beach.png', icon: 'file' },
        { key: 'mountain', label: 'Mountain.png', icon: 'file', disabled: true },
      ],
    },
    { key: 'notes', label: 'Notes.txt', icon: 'file' },
  ];
  readonly dndTree = signal<readonly CyrTreeNode[]>(this.fileTree);
  readonly dndExpanded = signal<readonly string[]>(['documents', 'work']);
  readonly treeMove = signal('—');

  onTreeDrop(event: CyrTreeNodeDropEvent): void {
    this.treeMove.set(`${event.dragNode.label} ${event.position} ${event.dropNode.label}`);
  }

  readonly treeExpanded = signal<readonly string[]>(['documents']);
  readonly treeSelection = signal<readonly string[]>([]);
  readonly treeMultiple = signal<readonly string[]>(['budget']);
  readonly wizardSteps: readonly CyrStep[] = [
    { label: 'Account', description: 'Your details' },
    { label: 'Workspace', description: 'Name and plan' },
    { label: 'Invite', description: 'Add your team' },
  ];
  readonly wizardText = [
    'Enter your name and email to create the account.',
    'Choose a name for the workspace and a plan.',
    'Invite the people you work with. You can skip this step.',
  ];
  readonly wizardIndex = signal(0);
  readonly wizardVertical = signal(0);
  readonly wizardLinear = signal(0);
  readonly orderSteps: readonly CyrStep[] = [
    { label: 'Cart', icon: 'plus' },
    { label: 'Shipping', icon: 'map-pin' },
    { label: 'Payment', icon: 'star', disabled: true },
    { label: 'Review', icon: 'eye' },
  ];
  readonly orderIndex = signal(1);

  onMenuClick(event: CyrMenuItemClickEvent): void {
    this.menuChoice.set(event.item.label ?? '—');
  }

  onFileAction(file: string, event: CyrMenuItemClickEvent): void {
    this.menuChoice.set(`${event.item.label} ${file}`);
  }

  readonly addressOpen = signal(false);
  readonly trapActive = signal(false);

  readonly renaming = signal(false);
  readonly fileName = signal('Quarterly report.pdf');

  readonly projectName = signal('Website redesign');
  readonly blocked = signal(false);
  readonly saving = signal(false);
  readonly orderEvents = [
    { status: 'Booked', date: '02/03/2026 09:00', icon: 'calendar' },
    { status: 'Confirmed', date: '02/03/2026 11:30', icon: 'check' },
    { status: 'Checked in', date: '05/03/2026 15:00', icon: 'map-pin' },
    { status: 'Checked out', date: '09/03/2026 10:00', icon: 'home' },
  ];

  readonly sampleCode = "function greet(name: string): string {\n  const time = new Date().getHours();\n  const part = time < 12 ? 'morning' : 'afternoon';\n  return 'Good ' + part + ', ' + name + '!';\n}";
  readonly installCode = "pnpm add @cyrvane/ui";
  readonly diffCode = "function greet(name: string): string {\n-  return 'Hello ' + name;\n+  const part = new Date().getHours() < 12 ? 'morning' : 'afternoon';\n+  return 'Good ' + part + ', ' + name + '!';\n}";
  readonly longLine = "The block keeps long lines on one row and scrolls sideways; with wrap they break to fit the width instead.";
  readonly longCode = "const item1 = createItem(1);\nconst item2 = createItem(2);\nconst item3 = createItem(3);\nconst item4 = createItem(4);\nconst item5 = createItem(5);\nconst item6 = createItem(6);\nconst item7 = createItem(7);\nconst item8 = createItem(8);\nconst item9 = createItem(9);\nconst item10 = createItem(10);\nconst item11 = createItem(11);\nconst item12 = createItem(12);\nconst item13 = createItem(13);\nconst item14 = createItem(14);\nconst item15 = createItem(15);\nconst item16 = createItem(16);\nconst item17 = createItem(17);\nconst item18 = createItem(18);\nconst item19 = createItem(19);\nconst item20 = createItem(20);";
  readonly errorLog = "ERROR in src/app/app.ts:14:7\nTS2322: Type 'number' is not assignable to type 'string'.\n\n14   title: string = 42;\n           ~~~~~";
  readonly speedDialItems: CyrMenuItem[] = [
    { label: 'Edit', icon: 'pencil' },
    { label: 'Copy', icon: 'copy' },
    { label: 'Download', icon: 'download' },
    { label: 'Delete', icon: 'trash' },
  ];

  readonly projectDraft = signal('');
  readonly archived = signal(false);
  readonly diskUsage: CyrMeterItem[] = [
    { label: 'System', value: 32 },
    { label: 'Apps', value: 58 },
    { label: 'Photos', value: 74 },
    { label: 'Backups', value: 40 },
  ];
  readonly taskStatus: CyrMeterItem[] = [
    { label: 'Done', value: 18, color: '#10b981', icon: 'check' },
    { label: 'In progress', value: 7, color: '#0ea5e9', icon: 'clock' },
    { label: 'Blocked', value: 3, color: '#ef4444', icon: 'warning' },
  ];
  readonly trafficSources: CyrMeterItem[] = [
    { label: 'Search', value: 42 },
    { label: 'Social', value: 23 },
    { label: 'Direct', value: 18 },
    { label: 'Email', value: 9 },
  ];
  readonly sprintHours: CyrMeterItem[] = [
    { label: 'Design', value: 12 },
    { label: 'Development', value: 34 },
    { label: 'Testing', value: 14 },
  ];
  readonly releaseEvents = [
    { version: 'v2.0.0', date: 'Mar 2026', summary: 'New theming engine and signal-based forms.' },
    { version: 'v1.4.0', date: 'Nov 2025', summary: 'Tree drag and drop and a smaller stepper.' },
    { version: 'v1.0.0', date: 'Jun 2025', summary: 'First stable release.' },
  ];

  readonly markupCode = "<section class=\"card\">\n  <!-- Greeting -->\n  <h2 id=\"title\">Good morning</h2>\n  <button type=\"button\" disabled>Save</button>\n</section>";

  readonly sidebarActive = signal<string | undefined>('overview');
  readonly sidebarItems: CyrMenuItem[] = [
    { id: 'overview', label: 'Overview', icon: 'home' },
    { id: 'inbox', label: 'Inbox', icon: 'file', badge: '12' },
    { id: 'search', label: 'Search', icon: 'search' },
  ];
  readonly sidebarPlanningItems: CyrMenuItem[] = [
    {
      id: 'roadmap',
      label: 'Roadmap',
      icon: 'map',
      items: [
        { id: 'planned', label: 'Planned' },
        { id: 'building', label: 'Building' },
        { id: 'shipped', label: 'Shipped' },
      ],
    },
    { id: 'calendar', label: 'Calendar', icon: 'calendar', badge: '3' },
    { id: 'people', label: 'People', icon: 'user' },
  ];
  readonly sidebarFooterItems: CyrMenuItem[] = [{ id: 'settings', label: 'Settings', icon: 'settings' }];
  readonly sidebarVariants = [{ label: 'Default', value: 'default' }, { label: 'Floating', value: 'floating' }];
  readonly sidebarCollapsibles = [{ label: 'Icon', value: 'icon' }, { label: 'Offcanvas', value: 'offcanvas' }, { label: 'None', value: 'none' }];
  readonly sidebarSides = [{ label: 'Start', value: 'start' }, { label: 'End', value: 'end' }];
  readonly sidebarVariant = signal<CyrSidebarVariant>('floating');
  readonly sidebarCollapsible = signal<CyrSidebarCollapsible>('icon');
  readonly sidebarSide = signal<CyrSidebarSide>('start');
  readonly sidebarOverlay = signal(false);
  readonly sidebarHover = signal(false);
  readonly sidebarBackdrop = signal(false);

  readonly tieredItems: CyrMenuItem[] = [
    {
      label: 'New',
      icon: 'plus',
      items: [
        { label: 'Note', icon: 'file' },
        { label: 'Folder', icon: 'folder' },
        {
          label: 'From template',
          items: [
            { label: 'Meeting notes' },
            { label: 'Weekly plan' },
            { label: 'Trip checklist' },
          ],
        },
      ],
    },
    {
      label: 'Share',
      icon: 'user',
      items: [
        { label: 'Copy link', icon: 'copy' },
        { label: 'Invite people', icon: 'user' },
      ],
    },
    { label: 'Export', icon: 'download' },
    { separator: true },
    { label: 'Move to trash', icon: 'trash' },
  ];
  readonly menubarItems: CyrMenuItem[] = [
    {
      label: 'Board',
      items: [
        { label: 'New card', icon: 'plus' },
        { label: 'Duplicate board', icon: 'copy' },
        {
          label: 'Recent boards',
          items: [
            { label: 'Garden plan' },
            { label: 'Reading list' },
            { label: 'Bike repairs' },
          ],
        },
        { separator: true },
        { label: 'Archive', icon: 'trash' },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Columns' },
        { label: 'Calendar', icon: 'calendar' },
        { label: 'Timeline', icon: 'clock' },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'Shortcuts' },
        { label: 'Send feedback' },
      ],
    },
  ];
  readonly megaItems: CyrMenuItem[] = [
    {
      label: 'Trips',
      items: [
        {
          label: 'Destinations',
          items: [
            { label: 'Mountains', title: 'Huts, trails and passes', icon: 'compass', url: '#' },
            { label: 'Coast', title: 'Quiet bays and lighthouses', icon: 'map', url: '#' },
            { label: 'Cities', title: 'Walkable old towns', icon: 'map-pin', url: '#' },
          ],
        },
        {
          label: 'Planning',
          items: [
            { label: 'Itineraries', title: 'Day by day routes', icon: 'calendar', url: '#' },
            { label: 'Packing lists', title: 'Ready to print', icon: 'file', url: '#' },
          ],
        },
      ],
    },
    {
      label: 'Guides',
      items: [
        {
          label: 'Seasons',
          items: [
            { label: 'Spring', url: '#' },
            { label: 'Summer', url: '#' },
            { label: 'Autumn', url: '#' },
            { label: 'Winter', url: '#' },
          ],
        },
        {
          label: 'Topics',
          items: [
            { label: 'Camping', url: '#' },
            { label: 'Photography', url: '#' },
            { label: 'Night skies', url: '#' },
          ],
        },
      ],
    },
    { label: 'About', url: '#' },
  ];
  readonly dockItems: CyrMenuItem[] = [
    { label: 'Home', icon: 'home' },
    { label: 'Search', icon: 'search' },
    { label: 'Files', icon: 'folder' },
    { label: 'Calendar', icon: 'calendar' },
    { label: 'Photos', icon: 'eye' },
    { label: 'Settings', icon: 'settings' },
    { label: 'Trash', icon: 'trash' },
  ];
  readonly commandItems: CyrMenuItem[] = [
    {
      label: 'Suggestions',
      items: [
        { label: 'Open calendar', icon: 'calendar' },
        { label: 'Search files', icon: 'search', title: 'find documents' },
        { label: 'Settings', icon: 'settings', badge: 'Ctrl ,' },
      ],
    },
    {
      label: 'Create',
      items: [
        { label: 'New note', icon: 'file', badge: 'Ctrl N' },
        { label: 'New folder', icon: 'folder' },
        { label: 'Import', icon: 'download', disabled: true },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'Profile', icon: 'user' },
        { label: 'Lock screen', icon: 'lock' },
      ],
    },
  ];
  readonly commandOpen = signal(false);
  readonly orderItems = signal([
    { id: 'p1', label: 'Pack the tent' },
    { id: 'p2', label: 'Check the weather' },
    { id: 'p3', label: 'Fill the water bottles' },
    { id: 'p4', label: 'Charge the headlamp' },
    { id: 'p5', label: 'Print the trail map' },
    { id: 'p6', label: 'Leave a note with the route' },
  ]);
  readonly orderSelection = signal<{ id: string; label: string }[]>([]);
  readonly orgChart: CyrOrganizationChartNode = {
    key: 'lead',
    label: 'Rosa Ibarra',
    description: 'Studio lead',
    children: [
      {
        key: 'design',
        label: 'Tomás Rey',
        description: 'Design',
        children: [
          { key: 'ux', label: 'Nadia Pérez', description: 'Research' },
          { key: 'ui', label: 'Leo Martín', description: 'Interface' },
        ],
      },
      {
        key: 'build',
        label: 'Iris Novak',
        description: 'Engineering',
        children: [
          { key: 'web', label: 'Omar Haddad', description: 'Web' },
          { key: 'apps', label: 'Kai Sato', description: 'Apps' },
          { key: 'data', label: 'Mila Costa', description: 'Data' },
        ],
      },
      { key: 'ops', label: 'Bruno Silva', description: 'Operations' },
    ],
  };
  readonly orgSelection = signal<readonly string[]>(['build']);
  readonly treeNodes: CyrTreeTableNode[] = [
    {
      key: 'photos',
      data: { name: 'Photos', size: 4200, kind: 'Folder' },
      children: [
        {
          key: 'trips',
          data: { name: 'Trips', size: 3100, kind: 'Folder' },
          children: [
            { key: 'coast', data: { name: 'coast.png', size: 1800, kind: 'Image' } },
            { key: 'ridge', data: { name: 'ridge.png', size: 1300, kind: 'Image' } },
          ],
        },
        { key: 'garden', data: { name: 'garden.png', size: 1100, kind: 'Image' } },
      ],
    },
    {
      key: 'notes',
      data: { name: 'Notes', size: 64, kind: 'Folder' },
      children: [
        { key: 'recipes', data: { name: 'recipes.md', size: 40, kind: 'Text' } },
        { key: 'books', data: { name: 'books.md', size: 24, kind: 'Text' } },
      ],
    },
    { key: 'budget', data: { name: 'budget.csv', size: 12, kind: 'Table' } },
  ];
  readonly treeColumns: CyrTableColumn[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'size', header: 'Size (KB)', sortable: true, align: 'right' },
    { key: 'kind', header: 'Kind' },
  ];
  readonly ttExpanded = signal<readonly string[]>(['photos']);
  readonly ttSelection = signal<readonly string[]>([]);
  readonly ttTeamColumns: CyrTableColumn<{ name: string; role: string; city: string }>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'role', header: 'Role' },
    { key: 'city', header: 'City' },
  ];
  readonly ttTeams: CyrTreeTableNode<{ name: string; role: string; city: string }>[] = (
    [
      ['design', 'Design', [['Ana', 'Lead designer', 'Córdoba'], ['Bruno', 'Product designer', 'Mar del Plata']]],
      ['platform', 'Platform', [['Leo', 'Backend engineer', 'Rosario'], ['Camila', 'Site reliability', 'Neuquén'], ['Joaquín', 'Backend engineer', 'Córdoba']]],
      ['product', 'Product', [['Sofía', 'Product manager', 'Mendoza']]],
      ['marketing', 'Marketing', [['Valentina', 'Content lead', 'La Plata'], ['Franco', 'Growth analyst', 'Rosario']]],
      ['support', 'Support', [['Tomás', 'Support agent', 'Salta'], ['Agustina', 'Support lead', 'Córdoba']]],
      ['sales', 'Sales', [['Martina', 'Account executive', 'Tucumán'], ['Gonzalo', 'Sales manager', 'Buenos Aires']]],
      ['finance', 'Finance', [['Florencia', 'Accountant', 'Mendoza']]],
    ] as const
  ).map(([key, team, members]) => ({
    key,
    data: { name: team, role: `${members.length} people`, city: '' },
    children: members.map(([name, role, city]) => ({ key: `${key}-${name}`, data: { name, role, city } })),
  }));
  readonly ttLookExpanded = signal<readonly string[]>(['design', 'platform']);
  readonly ttFilterColumns: CyrTableColumn<{ name: string; role: string; city: string }>[] = [
    { key: 'name', header: 'Name', filter: 'text', filterPlaceholder: 'Name' },
    { key: 'role', header: 'Role', filter: 'text', filterPlaceholder: 'Role' },
    { key: 'city', header: 'City', filter: 'select' },
  ];
  readonly ttFilters = signal<CyrTableFilters>({});
  readonly ttMenuFilters = signal<CyrTableFilters>({ role: { value: 'engineer' } });
  readonly ttSortColumns: CyrTableColumn[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'kind', header: 'Kind', sortable: true },
    { key: 'size', header: 'Size (KB)', sortable: true, align: 'right' },
  ];
  readonly ttSorts = signal<readonly CyrTableSort[]>([
    { key: 'kind', direction: 'asc' },
    { key: 'size', direction: 'desc' },
  ]);
  readonly ttSortExpanded = signal<readonly string[]>(['photos', 'trips']);
  readonly ttHidden = signal<readonly string[]>([]);
  readonly ttColumnChoices: readonly CyrOption[] = this.ttTeamColumns.map((column) => ({ value: column.key, label: column.header }));
  /** The groups follow the shown columns, so their spans stay right when one is hidden. */
  readonly ttGroups = computed<CyrTableHeaderGroup[]>(() => {
    const hidden = new Set(this.ttHidden());
    const person = ['name', 'role'].filter((key) => !hidden.has(key)).length;
    const place = hidden.has('city') ? 0 : 1;
    return [
      ...(person > 0 ? [{ header: 'Person', span: person }] : []),
      ...(place > 0 ? [{ header: 'Place', span: place }] : []),
    ];
  });
  readonly ttWideColumns: CyrTableColumn<{ name: string; role: string; city: string }>[] = [
    { key: 'name', header: 'Name', width: '12rem', fixed: 'start' },
    { key: 'role', header: 'Role', width: '12rem' },
    { key: 'city', header: 'City', width: '10rem' },
    { key: 'email', header: 'Email', width: '16rem', value: (member) => (member.city ? `${member.name.toLowerCase()}@example.com` : '') },
    { key: 'status', header: 'Status', width: '8rem', fixed: 'end', value: (member) => (member.city ? 'Active' : '') },
  ];
  readonly ttScrollExpanded = signal<readonly string[]>(['design', 'platform', 'support']);
  readonly ttRowSelection = signal<readonly string[]>([]);
  readonly ttTaskColumns: CyrTableColumn<{ name: string; hours: number | null; status: string }>[] = [
    { key: 'name', header: 'Task', editor: 'text' },
    { key: 'hours', header: 'Hours', align: 'right', width: '7rem', editor: 'number' },
    {
      key: 'status',
      header: 'Status',
      width: '10rem',
      editor: 'select',
      editorOptions: ['To do', 'In progress', 'Done'].map((status) => ({ label: status, value: status })),
    },
  ];
  readonly ttTasks = signal<CyrTreeTableNode<{ name: string; hours: number | null; status: string }>[]>(
    (
      [
        ['website', 'Website refresh', 'In progress', [['Wireframes', 12, 'Done'], ['Visual design', 20, 'In progress'], ['Build pages', 40, 'To do']]],
        ['mobile', 'Mobile app', 'To do', [['User interviews', 8, 'Done'], ['Prototype', 16, 'To do']]],
        ['launch', 'Launch', 'To do', [['Press kit', 6, 'To do'], ['Release notes', 4, 'To do']]],
      ] as const
    ).map(([key, name, status, tasks]) => ({
      key,
      data: { name, hours: tasks.reduce((sum, task) => sum + task[1], 0), status },
      children: tasks.map(([task, hours, state]) => ({ key: `${key}-${task}`, data: { name: task, hours, status: state } })),
    })),
  );
  readonly ttTaskExpanded = signal<readonly string[]>(['website', 'mobile']);
  /** Copy of the tree with new values in one node. */
  private ttUpdate<T>(nodes: readonly CyrTreeTableNode<T>[], key: string, changes: Partial<T>): CyrTreeTableNode<T>[] {
    return nodes.map((node) =>
      node.key === key
        ? { ...node, data: { ...node.data, ...changes } }
        : { ...node, children: node.children && this.ttUpdate(node.children, key, changes) },
    );
  }
  onTtCellEdit({ node, key, value }: CyrTreeTableCellEditEvent<{ name: string; hours: number | null; status: string }>): void {
    this.ttTasks.update((tasks) => this.ttUpdate(tasks, node.key, { [key]: value }));
  }
  onTtRowEdit({ node, changes }: CyrTreeTableRowEditEvent<{ name: string; hours: number | null; status: string }>): void {
    this.ttTasks.update((tasks) => this.ttUpdate(tasks, node.key, changes));
  }
  readonly ttWidths = signal<Readonly<Record<string, string>>>({});
  readonly ttOrder = signal<readonly string[]>([]);
  readonly ttLayoutExpanded = signal<readonly string[]>(['design']);
  readonly ttContextFiles = signal<CyrTreeTableNode[]>(this.treeNodes);
  readonly ttContextTarget = signal<CyrTreeTableNode | null>(null);
  /** Moves a node first among its siblings, or removes it. */
  private ttChange(nodes: readonly CyrTreeTableNode[], key: string, top: boolean): CyrTreeTableNode[] {
    const node = nodes.find((item) => item.key === key);
    if (node) {
      const others = nodes.filter((item) => item !== node);
      return top ? [node, ...others] : others;
    }
    return nodes.map((item) => ({ ...item, children: item.children && this.ttChange(item.children, key, top) }));
  }
  onTtContextAction({ item }: CyrMenuItemClickEvent): void {
    const node = this.ttContextTarget();
    if (node) {
      this.ttContextFiles.update((files) => this.ttChange(files, node.key, item.id === 'top'));
    }
  }
  readonly ttFetchTeams = signal<readonly CyrTreeTableNode<{ name: string; role: string; city: string }>[]>(this.ttTeams.slice(0, 5));
  readonly ttFetchLoading = signal(false);
  /** Simulates a request: loading for a moment, then the teams, or no rows when empty. */
  ttRefresh(empty = false): void {
    this.ttFetchLoading.set(true);
    setTimeout(() => {
      this.ttFetchTeams.set(empty ? [] : this.ttTeams.slice(0, 5));
      this.ttFetchLoading.set(false);
    }, 1500);
  }
  readonly ttFolderColumns: CyrTableColumn<{ name: string; kind: string }>[] = [
    { key: 'name', header: 'Name' },
    { key: 'kind', header: 'Kind' },
  ];
  readonly ttFolders = signal<CyrTreeTableNode<{ name: string; kind: string }>[]>([
    { key: 'reports', data: { name: 'Reports', kind: 'Folder' }, leaf: false },
    { key: 'invoices', data: { name: 'Invoices', kind: 'Folder' }, leaf: false },
    { key: 'contracts', data: { name: 'Contracts', kind: 'Folder' }, leaf: false },
  ]);
  readonly ttLoadingKeys = signal<readonly string[]>([]);
  ttLoadChildren(node: CyrTreeTableNode<{ name: string; kind: string }>): void {
    if (node.children) {
      return;
    }
    this.ttLoadingKeys.update((keys) => [...keys, node.key]);
    setTimeout(() => {
      const children = [1, 2, 3].map((n) => ({ key: `${node.key}-${n}`, data: { name: `${node.data.name} ${n}.pdf`, kind: 'Document' } }));
      this.ttFolders.update((nodes) => nodes.map((item) => (item.key === node.key ? { ...item, children } : item)));
      this.ttLoadingKeys.update((keys) => keys.filter((key) => key !== node.key));
    }, 1200);
  }
  readonly galleryImages: CyrGalleryImage[] = [
    { src: '/images/aurora.png', alt: 'Green and violet bands over a dark sky', caption: 'Aurora', description: 'Long exposure at midnight' },
    { src: '/images/lagoon.png', alt: 'Calm turquoise water', caption: 'Lagoon', description: 'Low tide in the morning' },
    { src: '/images/ember.png', alt: 'Warm orange glow', caption: 'Ember', description: 'Last light of the day' },
    { src: '/images/meadow.png', alt: 'Soft green field', caption: 'Meadow', description: 'Early spring' },
  ];
  readonly compareValue = signal(50);
  readonly terminalCommands = {
    help: 'Commands: help, date, echo, clear',
    date: () => new Date().toDateString(),
    echo: (args: readonly string[]) => args.join(' '),
  };
  readonly chatUsers: CyrChatUser[] = [
    { id: 'me', name: 'Sam Ortiz' },
    { id: 'ana', name: 'Ana Lima' },
    { id: 'ravi', name: 'Ravi Kumar' },
  ];
  readonly chatMessages = signal<CyrChatMessage[]>([
    { id: 'm1', authorId: 'ana', text: 'Are we still meeting at the park on Saturday?', time: '2026-05-02T09:12:00' },
    { id: 'm2', authorId: 'ana', text: 'I can bring the frisbee.', time: '2026-05-02T09:12:30' },
    { id: 'm3', authorId: 'me', text: 'Yes! Ten o\'clock by the fountain.', time: '2026-05-02T09:15:00' },
    { id: 'm4', authorId: 'ravi', text: 'Count me in, I\'ll bring snacks.', time: '2026-05-02T09:20:00' },
  ]);
  chatSend(event: { text: string }): void {
    this.chatMessages.update((messages) => [
      ...messages,
      { id: `m${messages.length + 1}`, authorId: 'me', text: event.text, time: new Date().toISOString() },
    ]);
  }
  readonly pickSource = signal<readonly CyrOption[]>([
    { value: 'bue', label: 'Buenos Aires' },
    { value: 'bcn', label: 'Barcelona' },
    { value: 'lis', label: 'Lisbon' },
    { value: 'mex', label: 'Mexico City' },
    { value: 'mvd', label: 'Montevideo' },
    { value: 'scl', label: 'Santiago', disabled: true },
  ]);
  readonly pickTarget = signal<readonly CyrOption[]>([{ value: 'nyc', label: 'New York' }]);
  readonly pickMembers = signal<readonly DemoMember[]>([
    { value: 'lucia', label: 'Lucía Ferreyra', role: 'Product Manager', initials: 'LF' },
    { value: 'tomas', label: 'Tomás Rivero', role: 'Engineer', initials: 'TR' },
    { value: 'carla', label: 'Carla Méndez', role: 'Designer', initials: 'CM' },
    { value: 'diego', label: 'Diego Paz', role: 'Engineer', initials: 'DP' },
    { value: 'sofia', label: 'Sofía Luna', role: 'QA', initials: 'SL' },
  ]);
  readonly pickTeam = signal<readonly DemoMember[]>([
    { value: 'martin', label: 'Martín Acosta', role: 'Engineer', initials: 'MA' },
    { value: 'valeria', label: 'Valeria Ortiz', role: 'Designer', initials: 'VO' },
  ]);
  readonly pickProducts = signal<readonly { id: number; name: string }[]>(
    ['Desk Lamp', 'Notebook', 'Backpack', 'Headphones', 'Water Bottle', 'Keyboard', 'Coffee Mug', 'Sunglasses', 'Umbrella'].map(
      (name, index) => ({ id: index + 1, name }),
    ),
  );
  readonly pickChosen = signal<readonly { id: number; name: string }[]>([]);
  readonly sourceOptions = signal<readonly CyrOption[]>([
    { value: 'alpha', label: 'Alpha' },
    { value: 'beta', label: 'Beta' },
    { value: 'gamma', label: 'Gamma' },
  ]);
  readonly targetOptions = signal<readonly CyrOption[]>([]);

  readonly options: readonly CyrOption[] = [
    { value: 'nyc', label: 'New York' },
    { value: 'bcn', label: 'Barcelona' },
    { value: 'bue', label: 'Buenos Aires' },
  ];
  readonly cascadeOptions: readonly CascadeDemoOption[] = [
    {
      label: 'Argentina',
      value: 'ar',
      items: [
        { label: 'Buenos Aires', value: 'bue' },
        { label: 'Córdoba', value: 'cor' },
      ],
    },
    {
      label: 'Spain',
      value: 'es',
      items: [
        { label: 'Barcelona', value: 'bcn' },
        { label: 'Madrid', value: 'mad' },
      ],
    },
  ];
  readonly countries = [
    { label: 'Argentina', code: 'ar' },
    { label: 'Australia', code: 'au' },
    { label: 'Brazil', code: 'br' },
    { label: 'Canada', code: 'ca' },
    { label: 'Spain', code: 'es' },
    { label: 'United States', code: 'us' },
    { label: 'Mexico', code: 'mx' },
  ];
  readonly countriesIso3 = [
    { label: 'Germany', value: 'de', iso3: 'DEU' },
    { label: 'France', value: 'fr', iso3: 'FRA' },
    { label: 'Italy', value: 'it', iso3: 'ITA' },
    { label: 'Japan', value: 'jp', iso3: 'JPN' },
  ];
  readonly cascadeCountries = [
    {
      name: 'Argentina',
      code: 'AR',
      items: [
        { name: 'Buenos Aires', items: [{ name: 'La Plata', value: 'lpl' }, { name: 'Mar del Plata', value: 'mdq' }, { name: 'Bahía Blanca', value: 'bhi' }] },
        { name: 'Mendoza', items: [{ name: 'San Rafael', value: 'afa' }, { name: 'Malargüe', value: 'lgs' }] },
      ],
    },
    {
      name: 'Chile',
      code: 'CL',
      items: [
        { name: 'Valparaíso', items: [{ name: 'Viña del Mar', value: 'vdm' }, { name: 'Quilpué', value: 'qlp' }] },
        { name: 'Biobío', items: [{ name: 'Concepción', value: 'ccp' }, { name: 'Chillán', value: 'yai' }] },
      ],
    },
    {
      name: 'Uruguay',
      code: 'UY',
      items: [
        { name: 'Maldonado', items: [{ name: 'Punta del Este', value: 'pdp' }, { name: 'Piriápolis', value: 'pir' }] },
        { name: 'Colonia', items: [{ name: 'Carmelo', value: 'crm' }, { name: 'Nueva Helvecia', value: 'nhv' }] },
        { name: 'Rocha', items: [{ name: 'La Paloma', value: 'lpa' }, { name: 'Cabo Polonio', value: 'cpo' }] },
      ],
    },
  ];
  readonly groupedCities = [
    { label: 'Argentina', code: 'ar', items: [{ label: 'Buenos Aires', value: 'bue' }, { label: 'Córdoba', value: 'cor' }, { label: 'Rosario', value: 'ros' }] },
    { label: 'Spain', code: 'es', items: [{ label: 'Barcelona', value: 'bcn' }, { label: 'Madrid', value: 'mad' }, { label: 'Seville', value: 'svq' }] },
    { label: 'Mexico', code: 'mx', items: [{ label: 'Guadalajara', value: 'gdl' }, { label: 'Monterrey', value: 'mty' }] },
  ];
  readonly items = Array.from({ length: 10000 }, (_, index) => ({ label: `Item ${index + 1}`, value: index + 1 }));
  private readonly acCities: readonly CyrOption[] = [
    { value: 'bue', label: 'Buenos Aires' },
    { value: 'bcn', label: 'Barcelona' },
    { value: 'cor', label: 'Córdoba' },
    { value: 'mad', label: 'Madrid' },
    { value: 'mex', label: 'Mexico City' },
    { value: 'nyc', label: 'New York' },
  ];
  readonly acResults = signal<readonly CyrOption[]>([]);
  readonly acSearching = signal(false);
  private acPending: ReturnType<typeof setTimeout> | undefined;

  /** Búsqueda simulada del ejemplo "Cargando" del Autocomplete. */
  acSearch(event: AutoCompleteCompleteEvent): void {
    clearTimeout(this.acPending);
    this.acSearching.set(true);
    this.acPending = setTimeout(() => {
      const query = event.query.toLowerCase();
      this.acResults.set(this.acCities.filter((city) => city.label.toLowerCase().includes(query)));
      this.acSearching.set(false);
    }, 800);
  }
  readonly templateCountry = signal<string | null>(null);
  readonly templateCity = signal<string | null>(null);
  readonly tagSuggestions: readonly string[] = ['Angular', 'Signals', 'Tailwind'];
  readonly treeSelectNodes: readonly CyrTreeSelectNode[] = [
    {
      key: 'garden',
      label: 'Garden',
      children: [
        {
          key: 'beds',
          label: 'Beds',
          children: [
            { key: 'tomatoes', label: 'Tomatoes' },
            { key: 'basil', label: 'Basil' },
          ],
        },
        { key: 'tools', label: 'Tools', children: [{ key: 'shears', label: 'Shears' }] },
      ],
    },
    {
      key: 'kitchen',
      label: 'Kitchen',
      children: [
        { key: 'bread', label: 'Bread' },
        { key: 'soups', label: 'Soups' },
        { key: 'desserts', label: 'Desserts' },
      ],
    },
    {
      key: 'library',
      label: 'Library',
      children: [
        { key: 'poetry', label: 'Poetry', children: [{ key: 'haiku', label: 'Haiku' }, { key: 'sonnets', label: 'Sonnets' }] },
        { key: 'essays', label: 'Essays', children: [{ key: 'travel', label: 'Travel' }] },
      ],
    },
  ];
  readonly viewOptions: readonly CyrOption[] = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' },
  ];
  readonly splitItems: readonly CyrMenuItem[] = [
    { label: 'Save as draft', icon: 'file' },
    { label: 'Schedule', icon: 'calendar' },
    { separator: true },
    { label: 'Installation', icon: 'info', url: '/installation' },
  ];
  readonly breadcrumbs = [
    { label: 'Docs', href: '/installation' },
    { label: 'Components', href: '/components/button' },
    { label: 'Breadcrumb' },
  ];
  readonly slides: CyrCarouselItem[] = [
    { src: slideImage('#6d28d9', '#1d4ed8'), alt: 'Purple and blue gradient', title: 'Aurora' },
    { src: slideImage('#0f766e', '#15803d'), alt: 'Teal and green gradient', title: 'Lagoon' },
    { src: slideImage('#b91c1c', '#c2410c'), alt: 'Red and orange gradient', title: 'Ember' },
    { src: slideImage('#15803d', '#a16207'), alt: 'Green and yellow gradient', title: 'Meadow' },
    { src: slideImage('#be185d', '#6d28d9'), alt: 'Pink and violet gradient', title: 'Dusk' },
    { src: slideImage('#1d4ed8', '#0e7490'), alt: 'Blue and cyan gradient', title: 'Glacier' },
  ];
  readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
    (color) => ({ color }),
  );
  readonly widths = [160, 240, 120, 300, 200, 140, 260, 180];
  readonly breakpoints: CyrCarouselBreakpoints = {
    640: { perView: 2 },
    1024: { perView: 3, gap: '1.5rem' },
  };
  readonly people: readonly DemoPerson[] = DEMO_PEOPLE;
  readonly fewPeople = DEMO_PEOPLE.slice(0, 5);
  readonly columns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name' },
    { key: 'role', header: 'Role' },
    { key: 'city', header: 'City' },
  ];
  readonly sortableColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'role', header: 'Role', sortable: true },
    { key: 'age', header: 'Age', sortable: true, align: 'right', width: '6rem' },
  ];
  readonly templateColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status' },
    { key: 'actions', header: '', align: 'right', width: '7rem' },
  ];
  readonly fetchColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name' },
    { key: 'role', header: 'Role' },
    { key: 'city', header: 'City' },
    { key: 'age', header: 'Age', align: 'right', width: '6rem' },
  ];
  readonly fetchPeople = signal<readonly DemoPerson[]>(DEMO_PEOPLE.slice(0, 6));
  readonly fetchLoading = signal(false);
  /** Simulates a request: loading for a moment, then the people, or no rows when empty. */
  refreshPeople(empty = false): void {
    this.fetchLoading.set(true);
    setTimeout(() => {
      this.fetchPeople.set(empty ? [] : DEMO_PEOPLE.slice(0, 6));
      this.fetchLoading.set(false);
    }, 1500);
  }
  readonly layoutColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'role', header: 'Role' },
    { key: 'city', header: 'City' },
    { key: 'age', header: 'Age', align: 'right', width: '6rem' },
  ];
  readonly tableWidths = signal<Readonly<Record<string, string>>>({});
  readonly tableOrder = signal<readonly string[]>([]);
  readonly taskColumns: readonly CyrTableColumn<{ title: string; owner: string }>[] = [
    { key: 'title', header: 'Task' },
    { key: 'owner', header: 'Owner' },
  ];
  readonly tableTasks = signal([
    { title: 'Fix the login timeout', owner: 'Ana' },
    { title: 'Write the release notes', owner: 'Leo' },
    { title: 'Review the pricing page', owner: 'Sofía' },
    { title: 'Update the onboarding emails', owner: 'Mateo' },
    { title: 'Plan the team offsite', owner: 'Camila' },
  ]);
  readonly contextActions: readonly CyrMenuItem[] = [
    { id: 'top', label: 'Move to top' },
    { id: 'remove', label: 'Remove' },
  ];
  readonly contextPeople = signal<DemoPerson[]>(DEMO_PEOPLE.slice(0, 5).map((person) => ({ ...person })));
  readonly contextTarget = signal<DemoPerson | null>(null);
  onContextAction({ item }: CyrMenuItemClickEvent): void {
    const row = this.contextTarget();
    if (!row) {
      return;
    }
    const others = this.contextPeople().filter((person) => person !== row);
    this.contextPeople.set(item.id === 'top' ? [row, ...others] : others);
  }
  readonly keyboardSelection = signal<readonly DemoPerson[]>([]);
  readonly editColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', editor: 'text' },
    { key: 'role', header: 'Role', editor: 'select' },
    { key: 'age', header: 'Age', align: 'right', width: '7rem', editor: 'number' },
  ];
  readonly editPeople = signal<DemoPerson[]>(DEMO_PEOPLE.slice(0, 5).map((person) => ({ ...person })));
  onCellEdit({ row, key, value }: CyrTableCellEditEvent<DemoPerson>): void {
    this.editPeople.update((people) => people.map((person) => (person === row ? { ...person, [key]: value } : person)));
  }
  onRowEdit({ row, changes }: CyrTableRowEditEvent<DemoPerson>): void {
    this.editPeople.update((people) => people.map((person) => (person === row ? { ...person, ...changes } : person)));
  }
  readonly groupRowColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name' },
    { key: 'city', header: 'City' },
    { key: 'age', header: 'Age', align: 'right', width: '6rem' },
  ];
  readonly tableCollapsed = signal<readonly unknown[]>([]);
  readonly virtualColumns: readonly CyrTableColumn<{ id: number; name: string; stock: number }>[] = [
    { key: 'id', header: '#', align: 'right', width: '6rem' },
    { key: 'name', header: 'Name', sortable: true },
    { key: 'stock', header: 'Stock', align: 'right', sortable: true },
  ];
  readonly virtualItems = Array.from({ length: 10000 }, (_, index) => ({ id: index + 1, name: `Item ${index + 1}`, stock: (index * 37) % 500 }));
  readonly filterColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', sortable: true, filter: 'text', filterPlaceholder: 'Any name' },
    { key: 'role', header: 'Role', filter: 'select' },
    { key: 'city', header: 'City', filter: 'text' },
    { key: 'age', header: 'Age', align: 'right', width: '7rem', filter: 'number' },
  ];
  readonly tableSearch = signal('');
  readonly tableFilters = signal<CyrTableFilters>({});
  readonly menuFilterColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', filter: 'text' },
    { key: 'role', header: 'Role', filter: 'select' },
    { key: 'age', header: 'Age', align: 'right', width: '8rem', filter: 'number' },
  ];
  readonly menuFilters = signal<CyrTableFilters>({ age: { value: 30, match: 'gte' } });
  readonly multiSortColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'role', header: 'Role', sortable: true },
    { key: 'city', header: 'City', sortable: true },
    { key: 'age', header: 'Age', sortable: true, align: 'right', width: '6rem' },
  ];
  readonly tableSorts = signal<readonly CyrTableSort[]>([
    { key: 'role', direction: 'asc' },
    { key: 'age', direction: 'desc' },
  ]);
  readonly wideColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', width: '9rem', fixed: 'start' },
    { key: 'role', header: 'Role', width: '10rem' },
    { key: 'city', header: 'City', width: '10rem' },
    { key: 'email', header: 'Email', width: '14rem', value: (person) => `${person.name.toLowerCase()}@mail.test` },
    { key: 'age', header: 'Age', width: '6rem', align: 'right' },
    { key: 'status', header: 'Status', width: '7rem', fixed: 'end' },
  ];
  readonly tableExpanded = signal<readonly unknown[]>([]);
  readonly groupColumns: readonly CyrTableColumn<DemoPerson>[] = [
    { key: 'name', header: 'Name', footer: 'Total' },
    { key: 'role', header: 'Role' },
    { key: 'city', header: 'City' },
    { key: 'age', header: 'Age', align: 'right', footer: `Avg ${Math.round(DEMO_PEOPLE.slice(0, 5).reduce((sum, person) => sum + person.age, 0) / 5)}` },
  ];
  readonly tableHeaderGroups: readonly CyrTableHeaderGroup[] = [
    { header: 'Person', span: 2 },
    { header: 'Details', span: 2 },
  ];
  readonly columnChoices: readonly CyrOption[] = this.groupColumns.map((column) => ({ value: column.key, label: column.header }));
  readonly tableHidden = signal<readonly string[]>([]);
  readonly tableSort = signal<CyrTableSort | null>(null);
  readonly sortLabel = computed(() => {
    const sort = this.tableSort();
    return sort ? `${sort.key} ${sort.direction}` : 'null';
  });
  readonly tablePage = signal(1);
  readonly tablePageSize = signal(5);
  readonly tableSelection = signal<readonly DemoPerson[]>([]);
  readonly selectionLabel = computed(() => {
    const names = this.tableSelection().map((person) => person.name);
    return names.length > 0 ? names.join(', ') : '—';
  });
  readonly lastAction = signal<string | null>(null);
  readonly paginatorPageSize = signal(10);
  readonly lazySort = signal<CyrTableSort | null>(null);
  readonly lazyPage = signal(1);
  readonly lazyPageSize = signal(5);
  /** Simulates the server response: sorts and slices the requested page. */
  readonly lazyRows = computed(() => {
    const sort = this.lazySort();
    const rows = [...DEMO_PEOPLE];
    if (sort) {
      const key = sort.key as keyof DemoPerson;
      const factor = sort.direction === 'asc' ? 1 : -1;
      rows.sort((left, right) => (left[key] > right[key] ? factor : left[key] < right[key] ? -factor : 0));
    }
    const start = (this.lazyPage() - 1) * this.lazyPageSize();
    return rows.slice(start, start + this.lazyPageSize());
  });

  statusSeverity(status: DemoPerson['status']): CyrTagSeverity {
    return status === 'Activo' ? 'success' : 'warn';
  }

  loadButton(): void {
    this.buttonLoading.set(true);
    setTimeout(() => {
      this.buttonLoading.set(false);
    }, 2000);
  }

  showToast(): void {
    this.toastService.show({
      title: 'Done',
      description: 'Sample toast from Cyrvane UI.',
      severity: 'success',
    });
  }

  confirmPreview(event: MouseEvent): void {
    this.confirmSave(event, undefined);
  }

  confirmSave(event: MouseEvent, key: string | undefined): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      key,
      target,
      header: 'Please confirm',
      message: 'Publish the new schedule for the whole team?',
      icon: 'warning',
      rejectButtonProps: {
        label: 'Cancel',
        severity: 'secondary',
        outlined: true,
      },
      acceptButtonProps: {
        label: 'Save',
      },
      accept: () => {
        this.toastService.show({
          severity: 'info',
          title: 'Confirmed',
          description: 'The change was applied.',
        });
      },
      reject: () => {
        this.toastService.show({
          severity: 'danger',
          title: 'Rejected',
          description: 'Nothing was changed.',
        });
      },
    });
  }

  confirmDelete(event: MouseEvent, key: string | undefined): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      key,
      target,
      header: 'Delete draft',
      message: 'Delete the draft? It cannot be recovered.',
      icon: 'info',
      rejectButtonProps: {
        label: 'Cancel',
        severity: 'secondary',
        outlined: true,
      },
      acceptButtonProps: {
        label: 'Delete',
        severity: 'danger',
      },
      accept: () => {
        this.toastService.show({
          severity: 'info',
          title: 'Confirmed',
          description: 'Record deleted',
        });
      },
      reject: () => {
        this.toastService.show({
          severity: 'danger',
          title: 'Rejected',
          description: 'Nothing was changed.',
        });
      },
    });
  }

  confirmAtPosition(event: MouseEvent, position: CyrDialogPosition): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmPosition.set(position);
    this.confirmationService.confirm({
      key: 'positionDialog',
      target,
      position,
      header: 'Please confirm',
      message: 'Save the changes to this note?',
      icon: 'info',
      rejectButtonProps: {
        label: 'Cancel',
        severity: 'secondary',
        outlined: true,
      },
      acceptButtonProps: {
        label: 'Save',
      },
      accept: () => {
        this.toastService.show({
          severity: 'info',
          title: 'Confirmed',
          description: 'The change was applied.',
        });
      },
      reject: () => {
        this.toastService.show({
          severity: 'danger',
          title: 'Rejected',
          description: 'Nothing was changed.',
        });
      },
    });
  }

  confirmTemplate(event: MouseEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      key: 'templateDialog',
      target,
      message: 'Please confirm to proceed moving forward.',
      accept: () => {
        this.toastService.show({
          severity: 'info',
          title: 'Confirmed',
          description: 'The change was applied.',
        });
      },
      reject: () => {
        this.toastService.show({
          severity: 'danger',
          title: 'Rejected',
          description: 'Nothing was changed.',
        });
      },
    });
  }

  confirmHeadless(event: MouseEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof EventTarget)) {
      return;
    }
    this.confirmationService.confirm({
      key: 'headlessDialog',
      target,
      header: 'Are you sure?',
      message: 'Please confirm to proceed.',
      accept: () => {
        this.toastService.show({
          severity: 'info',
          title: 'Confirmed',
          description: 'The change was applied.',
        });
      },
      reject: () => {
        this.toastService.show({
          severity: 'danger',
          title: 'Rejected',
          description: 'Nothing was changed.',
        });
      },
    });
  }
}
