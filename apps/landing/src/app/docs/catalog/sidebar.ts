import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'sidebar',
  name: 'Sidebar',
  category: 'navigation',
  descriptionKey: 'components.sidebar.description',
  importStatement: `import { CyrSidebarLayoutComponent, CyrSidebarComponent, CyrSidebarNavComponent, CyrSidebarTriggerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-sidebar',
  usageHtml: `<cyr-sidebar-layout>
  <cyr-sidebar>…</cyr-sidebar>
  <main>…</main>
</cyr-sidebar-layout>`,
  api: [
    { name: 'side', type: `'start' | 'end'`, defaultValue: `'start'`, descriptionKey: 'components.sidebar.api.side' },
    { name: 'variant', type: `'default' | 'floating'`, defaultValue: `'default'`, descriptionKey: 'components.sidebar.api.variant' },
    { name: 'collapsible', type: `'icon' | 'offcanvas' | 'none'`, defaultValue: `'icon'`, descriptionKey: 'components.sidebar.api.collapsible' },
    { name: 'collapsed', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sidebar.api.collapsed' },
    { name: 'overlay', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sidebar.api.overlay' },
    { name: 'openOnHover', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sidebar.api.openOnHover' },
    { name: 'backdrop', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sidebar.api.backdrop' },
    { name: 'mobileOpen', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sidebar.api.mobileOpen' },
    { name: 'mobileBreakpoint', type: `number`, defaultValue: `768`, descriptionKey: 'components.sidebar.api.mobileBreakpoint' },
    { name: 'width', type: `string`, defaultValue: `'16rem'`, descriptionKey: 'components.sidebar.api.width' },
    { name: 'collapsedWidth', type: `string`, defaultValue: `'calc(var(--spacing-ui-2) * 4 + 1rem)'`, descriptionKey: 'components.sidebar.api.collapsedWidth' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.sidebar.api.ariaLabel' },
  ],
  emitters: [
    { name: 'collapsedChange', parameters: 'boolean', descriptionKey: 'components.sidebar.emitters.collapsedChange' },
    { name: 'mobileOpenChange', parameters: 'boolean', descriptionKey: 'components.sidebar.emitters.mobileOpenChange' },
  ],
  templates: [
    { name: 'cyrSidebarNavIcon', type: 'CyrSidebarNavIconContext', descriptionKey: 'components.sidebar.templates.cyrSidebarNavIcon' },
  ],
  methods: [
    { name: 'toggle', parameters: '', descriptionKey: 'components.sidebar.methods.toggle' },
    { name: 'collapse', parameters: '', descriptionKey: 'components.sidebar.methods.collapse' },
    { name: 'closeMobile', parameters: '', descriptionKey: 'components.sidebar.methods.closeMobile' },
  ],
  interfaces: [
    {
      name: 'CyrSidebarNavComponent',
      descriptionKey: 'components.sidebar.interfaces.nav.description',
      props: [
        { name: 'items', type: `readonly CyrMenuItem[]`, descriptionKey: 'components.sidebar.interfaces.nav.items' },
        { name: 'activeId', type: `string | undefined`, descriptionKey: 'components.sidebar.interfaces.nav.activeId' },
        { name: 'itemClick', type: `CyrSidebarItemClickEvent`, descriptionKey: 'components.sidebar.interfaces.nav.itemClick' },
      ],
    },
    {
      name: 'CyrSidebarGroupComponent',
      descriptionKey: 'components.sidebar.interfaces.group.description',
      props: [
        { name: 'label', type: `string | undefined`, descriptionKey: 'components.sidebar.interfaces.group.label' },
      ],
    },
    {
      name: 'CyrSidebarTriggerComponent',
      descriptionKey: 'components.sidebar.interfaces.trigger.description',
      props: [
        { name: 'sidebar', type: `CyrSidebarComponent | undefined`, descriptionKey: 'components.sidebar.interfaces.trigger.sidebar' },
        { name: 'ariaLabel', type: `string | undefined`, descriptionKey: 'components.sidebar.interfaces.trigger.ariaLabel' },
      ],
    },
    {
      name: 'CyrSidebarItemClickEvent',
      descriptionKey: 'components.sidebar.interfaces.event.description',
      props: [
        { name: 'originalEvent', type: `Event`, descriptionKey: 'components.sidebar.interfaces.event.originalEvent' },
        { name: 'item', type: `CyrMenuItem`, descriptionKey: 'components.sidebar.interfaces.event.item' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.sidebar.examples.basic.title',
      descriptionKey: 'components.sidebar.examples.basic.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'playground',
      titleKey: 'components.sidebar.examples.playground.title',
      descriptionKey: 'components.sidebar.examples.playground.description',
      usageHtml: `<div class="flex w-full max-w-4xl flex-col gap-4">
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
</div>`,
      keyboard: [],
    },
    {
      id: 'collapsed',
      titleKey: 'components.sidebar.examples.collapsed.title',
      descriptionKey: 'components.sidebar.examples.collapsed.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'hover',
      titleKey: 'components.sidebar.examples.hover.title',
      descriptionKey: 'components.sidebar.examples.hover.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'overlay',
      titleKey: 'components.sidebar.examples.overlay.title',
      descriptionKey: 'components.sidebar.examples.overlay.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'offcanvas',
      titleKey: 'components.sidebar.examples.offcanvas.title',
      descriptionKey: 'components.sidebar.examples.offcanvas.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'floating',
      titleKey: 'components.sidebar.examples.floating.title',
      descriptionKey: 'components.sidebar.examples.floating.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'end',
      titleKey: 'components.sidebar.examples.end.title',
      descriptionKey: 'components.sidebar.examples.end.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
    {
      id: 'mobile',
      titleKey: 'components.sidebar.examples.mobile.title',
      descriptionKey: 'components.sidebar.examples.mobile.description',
      usageHtml: `<cyr-sidebar-layout class="h-[30rem] w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-background">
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
</cyr-sidebar-layout>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.sidebar.accessibility.screenReader',
    snippet: `<cyr-sidebar ariaLabel="Workspace">
  <cyr-sidebar-nav activeId="overview" [items]="items" />
</cyr-sidebar>`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.sidebar.accessibility.tab' },
      { key: 'Enter', descriptionKey: 'components.sidebar.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.sidebar.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
