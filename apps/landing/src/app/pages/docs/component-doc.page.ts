import { isPlatformBrowser, ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import type { ComponentDoc } from '../../docs/catalog/types';
import { ComponentDemoComponent } from '../../docs/component-demo.component';
import { type CodeTab, CodeBlockComponent } from '../../shared/code-block/code-block.component';
import { buildExampleTs } from '../../docs/example-ts';
import { KeyComboComponent } from '../../shared/key-combo/key-combo.component';

@Component({
  selector: 'app-component-doc-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslocoPipe, CodeBlockComponent, ComponentDemoComponent, KeyComboComponent],
  templateUrl: './component-doc.page.html',
  styleUrl: './component-doc.page.css',
})
export class ComponentDocPage {
  readonly slug = input.required<string>();
  readonly activeSection = signal('preview');
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    inject(ViewportScroller).setOffset([0, 80]);
    afterNextRender(() => {
      this.markSection();
    });
    effect(() => {
      this.sectionIds();
      this.markSection();
    });
  }

  /** Loaded by the route before the page shows. */
  readonly doc = input.required<ComponentDoc>();
  readonly examples = computed(() => {
    const examples = this.doc().examples;
    if (examples === undefined) {
      return [];
    }
    return examples;
  });
  /** HTML / TypeScript tabs of each example. */
  readonly exampleTabs = computed(() => {
    const slug = this.doc().slug;
    const tabs = new Map<string, readonly CodeTab[]>();
    for (const example of this.examples()) {
      tabs.set(example.id, [
        { label: 'HTML', language: 'html', code: example.usageHtml },
        {
          label: 'TypeScript',
          language: 'ts',
          code: buildExampleTs({ slug, exampleId: example.id, html: example.usageHtml, usageTs: example.usageTs }),
        },
      ]);
    }
    return tabs;
  });
  readonly apiToc = computed(() => {
    const items: { id: string; labelKey: string; label?: string }[] = [];
    if (this.doc().api.length > 0) {
      items.push({ id: 'api-properties', labelKey: 'docs.apiProperties' });
    }
    if (this.emitters().length > 0) {
      items.push({ id: 'api-emitters', labelKey: 'docs.apiEmitters' });
    }
    if (this.methods().length > 0) {
      items.push({ id: 'api-methods', labelKey: 'docs.apiMethods' });
    }
    if (this.templates().length > 0) {
      items.push({ id: 'api-templates', labelKey: 'docs.apiTemplates' });
    }
    if (this.interfaces().length > 0) {
      items.push({ id: 'api-interfaces', labelKey: 'docs.apiInterfaces' });
    }
    for (const service of this.services()) {
      items.push({
        id: `api-service-${service.name}`,
        labelKey: 'docs.apiMethods',
        label: service.name,
      });
    }
    return items;
  });
  readonly sectionIds = computed(() => {
    const ids = ['preview', 'cli', 'usage'];
    if (this.examples().length > 0) {
      ids.push('examples');
      for (const example of this.examples()) {
        ids.push(example.id);
      }
    }
    ids.push('api');
    for (const item of this.apiToc()) {
      ids.push(item.id);
    }
    ids.push('accessibility');
    return ids;
  });
  readonly screenReaderKey = computed(() => {
    const accessibility = this.doc().accessibility;
    if (accessibility === undefined) {
      return 'docs.screenReaderBody';
    }
    return accessibility.screenReaderKey;
  });
  readonly keyboard = computed(() => {
    const accessibility = this.doc().accessibility;
    if (accessibility === undefined) {
      return [];
    }
    return accessibility.keyboard;
  });
  readonly buttonKeyboard = computed(() => {
    const accessibility = this.doc().accessibility;
    if (accessibility === undefined) {
      return [];
    }
    return accessibility.buttonKeyboard;
  });
  readonly extraKeyboards = computed(() => this.doc().accessibility?.extraKeyboards ?? []);
  readonly accessibilitySnippet = computed(() => this.doc().accessibility?.snippet ?? '');
  readonly keyboardTitleKey = computed(() => this.doc().accessibility?.keyboardTitleKey ?? 'docs.keyboard');
  readonly buttonKeyboardTitleKey = computed(
    () => this.doc().accessibility?.buttonKeyboardTitleKey ?? 'docs.buttonKeyboard',
  );
  readonly hasApiDefaults = computed(() =>
    this.doc().api.some((item) => item.defaultValue !== undefined),
  );
  readonly emitters = computed(() => {
    const emitters = this.doc().emitters;
    if (emitters === undefined) {
      return [];
    }
    return emitters;
  });
  readonly methods = computed(() => {
    const methods = this.doc().methods;
    if (methods === undefined) {
      return [];
    }
    return methods;
  });
  readonly templates = computed(() => {
    const templates = this.doc().templates;
    if (templates === undefined) {
      return [];
    }
    return templates;
  });
  readonly interfaces = computed(() => {
    const interfaces = this.doc().interfaces;
    if (interfaces === undefined) {
      return [];
    }
    return interfaces;
  });
  readonly services = computed(() => {
    const services = this.doc().services;
    if (services === undefined) {
      return [];
    }
    return services;
  });
  readonly hasExtendedApi = computed(() => {
    if (this.emitters().length > 0) {
      return true;
    }
    if (this.methods().length > 0) {
      return true;
    }
    if (this.templates().length > 0) {
      return true;
    }
    if (this.interfaces().length > 0) {
      return true;
    }
    return this.services().length > 0;
  });

  private scrollFrame: number | null = null;

  /** Batches scroll events: at most one calculation per frame. */
  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (!isPlatformBrowser(this.platformId) || this.scrollFrame !== null) {
      return;
    }
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = null;
      this.markSection();
    });
  }

  markSection(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const ids = this.sectionIds();
    const first = ids[0];
    if (first === undefined) {
      return;
    }
    let active = first;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxScroll > 0 && window.scrollY >= maxScroll - 4) {
      active = ids[ids.length - 1] ?? first;
    } else {
      for (const id of ids) {
        const section = document.getElementById(id);
        if (section === null) {
          continue;
        }
        if (section.getBoundingClientRect().top <= 220) {
          active = id;
        }
      }
    }
    if (active === this.activeSection()) {
      return;
    }
    this.activeSection.set(active);
    this.revealActiveTocLink();
  }

  /** Keeps the active item visible when the table of contents has its own scroll. */
  private revealActiveTocLink(): void {
    requestAnimationFrame(() => {
      const toc = document.querySelector<HTMLElement>('.toc');
      const link = toc?.querySelector<HTMLElement>('a.is-active');
      if (toc == null || link == null || toc.scrollHeight <= toc.clientHeight) {
        return;
      }
      // .toc is sticky, so it is the offsetParent of its links.
      const top = link.offsetTop;
      if (top < toc.scrollTop) {
        toc.scrollTop = top - 8;
      } else if (top + link.offsetHeight > toc.scrollTop + toc.clientHeight) {
        toc.scrollTop = top + link.offsetHeight - toc.clientHeight + 8;
      }
    });
  }

  readonly importCode = computed(() => this.doc().importStatement);
  readonly usageCode = computed(() => this.doc().usageHtml);
  readonly cliCode = computed(() => `npx @cyrvane/ui add ${this.doc().slug}`);
}
