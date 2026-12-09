import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrPaginatorComponent, type CyrPaginatorState, type CyrPaginatorVariant } from '@cyrvane/ui';

@Component({
  imports: [CyrPaginatorComponent],
  template: `
    <cyr-paginator
      id="pager"
      [(page)]="page"
      [(pageSize)]="pageSize"
      [total]="120"
      [variant]="variant()"
      [showFirstLast]="firstLast()"
      [pageSizeOptions]="[10, 20, 50]"
      showRange
      [rangeTemplate]="rangeTemplate()"
      [previousLabel]="previousLabel()"
      (changed)="last.set($event)"
    />
    <cyr-paginator id="single" [total]="5" [alwaysShow]="false" />
  `,
})
class HostComponent {
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly variant = signal<CyrPaginatorVariant>('label');
  readonly firstLast = signal(false);
  readonly rangeTemplate = signal<string | undefined>(undefined);
  readonly previousLabel = signal<string | undefined>(undefined);
  readonly last = signal<CyrPaginatorState | null>(null);
}

describe('cyr-paginator', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const pager = root.querySelector('#pager') as HTMLElement;
    const button = (text: string) =>
      (Array.from(pager.querySelectorAll('button')) as HTMLButtonElement[]).find(
        (el) => el.textContent?.trim() === text || el.getAttribute('aria-label') === text,
      ) as HTMLButtonElement;
    return { fixture, root, pager, host: fixture.componentInstance, button };
  }

  it('label style: words, current page and range', async () => {
    const { fixture, host, pager, button } = await setup();
    expect(button('Anterior').disabled).toBe(true);
    button('3').click();
    fixture.detectChanges();
    expect(host.page()).toBe(3);
    expect(button('3').getAttribute('aria-current')).toBe('page');
    expect(button('3').getAttribute('aria-label')).toBe('Página 3');
    expect(pager.textContent).toContain('21–30 de 120');
    expect(host.last()).toEqual({ page: 3, pageSize: 10, pageCount: 12, total: 120, first: 20 });
    button('Siguiente').click();
    fixture.detectChanges();
    expect(host.page()).toBe(4);
  });

  it('chevron and text styles use icons with accessible names', async () => {
    for (const variant of ['chevron', 'text'] as const) {
      const { fixture, host, button } = await setup();
      host.variant.set(variant);
      host.firstLast.set(true);
      fixture.detectChanges();
      button('Última página').click();
      fixture.detectChanges();
      expect(host.page()).toBe(12);
      expect(button('Página siguiente').disabled).toBe(true);
      button('Primera página').click();
      fixture.detectChanges();
      expect(host.page()).toBe(1);
      expect(button('Página anterior').querySelector('cyr-builtin-icon')).not.toBeNull();
      TestBed.resetTestingModule();
    }
  });

  it('first and last buttons in the label style', async () => {
    const { fixture, host, button } = await setup();
    host.firstLast.set(true);
    fixture.detectChanges();
    button('Última').click();
    fixture.detectChanges();
    expect(host.page()).toBe(12);
    expect(button('Primera').disabled).toBe(false);
  });

  it('texts can be replaced', async () => {
    const { fixture, host, pager, button } = await setup();
    host.previousLabel.set('Back');
    host.rangeTemplate.set('Page {page} of {pageCount} · {first}-{last} / {total}');
    fixture.detectChanges();
    expect(button('Back')).toBeDefined();
    expect(pager.textContent).toContain('Page 1 of 12 · 1-10 / 120');
  });

  it('rows per page keeps the first visible row', async () => {
    const { fixture, host, pager } = await setup();
    host.page.set(5);
    fixture.detectChanges();
    const paginator = fixture.debugElement.children[0]?.componentInstance as CyrPaginatorComponent;
    paginator.changePageSize(20);
    fixture.detectChanges();
    expect(host.pageSize()).toBe(20);
    expect(host.page()).toBe(3);
    expect(pager.querySelector('cyr-select')).not.toBeNull();
  });

  it('alwaysShow false hides a single page', async () => {
    const { root } = await setup();
    expect(root.querySelector('#single')?.classList.contains('hidden')).toBe(true);
  });
});
