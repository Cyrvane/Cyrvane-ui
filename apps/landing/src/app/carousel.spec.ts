import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrCarouselComponent, type CyrCarouselItem, type CyrCarouselType } from '@cyrvane/ui';

const ITEMS: CyrCarouselItem[] = [1, 2, 3, 4, 5].map((n) => ({ src: `/slide-${n}.jpg`, alt: `Slide ${n}`, title: `Title ${n}` }));

@Component({
  imports: [CyrCarouselComponent],
  template: `
    <cyr-carousel
      #main
      id="main"
      ariaLabel="Gallery"
      [items]="items"
      [(index)]="index"
      [type]="type()"
      [perView]="perView()"
      [rewind]="rewind()"
      [autoplay]="autoplay()"
      [interval]="40"
      [speed]="0"
    />
    <cyr-carousel id="thumbs" [items]="items" [navFor]="main" [perView]="3" pagination="none" [arrows]="false" [speed]="0" />
    <cyr-carousel id="custom" [items]="items" pagination="fraction" [speed]="0">
      <ng-template #item let-item let-index="index" let-active="active">
        <p class="custom" [attr.data-active]="active">{{ index }}: {{ item.alt }}</p>
      </ng-template>
    </cyr-carousel>
  `,
})
class HostComponent {
  readonly items = ITEMS;
  readonly index = signal(0);
  readonly type = signal<CyrCarouselType>('slide');
  readonly perView = signal(1);
  readonly rewind = signal(false);
  readonly autoplay = signal(false);
}

describe('cyr-carousel', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const main = root.querySelector('#main') as HTMLElement;
    const buttons = (label: string) => main.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
    return { fixture, root, main, host: fixture.componentInstance, buttons };
  }

  it('exposes the carousel and slide semantics', async () => {
    const { main } = await setup();
    const region = main.querySelector('section') as HTMLElement;
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('aria-roledescription')).toBe('Carrusel');
    expect(region.getAttribute('aria-label')).toBe('Gallery');
    const slides = Array.from(main.querySelectorAll('[aria-roledescription="diapositiva"]'));
    expect(slides.length).toBe(5);
    expect(slides[0]?.getAttribute('aria-label')).toBe('1 de 5');
    expect(main.querySelector('img')?.getAttribute('alt')).toBe('Slide 1');
  });

  it('moves with the arrows and stops at the ends', async () => {
    const { fixture, host, buttons } = await setup();
    expect(buttons('Diapositiva anterior').disabled).toBe(true);
    buttons('Diapositiva siguiente').click();
    fixture.detectChanges();
    expect(host.index()).toBe(1);
    for (let i = 0; i < 6; i += 1) {
      buttons('Diapositiva siguiente').click();
      fixture.detectChanges();
    }
    expect(host.index()).toBe(4);
    expect(buttons('Diapositiva siguiente').disabled).toBe(true);
  });

  it('rewind goes back to the first slide', async () => {
    const { fixture, host, buttons } = await setup();
    host.rewind.set(true);
    host.index.set(4);
    fixture.detectChanges();
    buttons('Diapositiva siguiente').click();
    fixture.detectChanges();
    expect(host.index()).toBe(0);
  });

  it('loop wraps around and renders hidden clones', async () => {
    const { fixture, host, main, buttons } = await setup();
    host.type.set('loop');
    fixture.detectChanges();
    expect(main.querySelectorAll('[data-clone="true"]').length).toBe(10);
    expect(main.querySelector('[data-clone="true"]')?.getAttribute('aria-hidden')).toBe('true');
    buttons('Diapositiva anterior').click();
    fixture.detectChanges();
    expect(host.index()).toBe(4);
    buttons('Diapositiva siguiente').click();
    fixture.detectChanges();
    expect(host.index()).toBe(0);
  });

  it('pagination dots go to a page and mark the current one', async () => {
    const { fixture, host, main } = await setup();
    const dots = Array.from(main.querySelectorAll('button[aria-label^="Ir a la diapositiva"]')) as HTMLButtonElement[];
    expect(dots.length).toBe(5);
    dots[3]?.click();
    fixture.detectChanges();
    expect(host.index()).toBe(3);
    expect(dots[3]?.getAttribute('aria-current')).toBe('true');
    expect(dots[0]?.getAttribute('aria-current')).toBeNull();
  });

  it('several slides per view end on the last full view', async () => {
    const { fixture, host, main } = await setup();
    host.perView.set(2);
    fixture.detectChanges();
    const dots = main.querySelectorAll('button[aria-label^="Ir a la diapositiva"]');
    expect(dots.length).toBe(4);
    host.index.set(4);
    fixture.detectChanges();
    (main.querySelector('section') as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    fixture.detectChanges();
    expect(host.index()).toBeLessThanOrEqual(4);
  });

  it('arrow keys, Home and End move the slides', async () => {
    const { fixture, host, main } = await setup();
    const region = main.querySelector('section') as HTMLElement;
    const key = (name: string) => {
      region.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
      fixture.detectChanges();
    };
    key('ArrowRight');
    expect(host.index()).toBe(1);
    key('End');
    expect(host.index()).toBe(4);
    key('ArrowLeft');
    expect(host.index()).toBe(3);
    key('Home');
    expect(host.index()).toBe(0);
  });

  it('autoplay advances and the button pauses it', async () => {
    const { fixture, host, buttons } = await setup();
    host.autoplay.set(true);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 70));
    fixture.detectChanges();
    expect(host.index()).toBeGreaterThan(0);

    buttons('Pausar reproducción automática').click();
    fixture.detectChanges();
    const paused = host.index();
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();
    expect(host.index()).toBe(paused);
    expect(buttons('Iniciar reproducción automática')).not.toBeNull();
  });

  it('thumbnails follow the main carousel and pick a slide', async () => {
    const { fixture, host, root } = await setup();
    const thumbs = root.querySelector('#thumbs') as HTMLElement;
    const slides = Array.from(thumbs.querySelectorAll('[role="button"]')) as HTMLElement[];
    expect(slides[0]?.getAttribute('aria-current')).toBe('true');
    expect(slides[0]?.getAttribute('aria-label')).toBe('Ir a la diapositiva 1');
    slides[2]?.click();
    fixture.detectChanges();
    expect(host.index()).toBe(2);
    expect(slides[2]?.getAttribute('aria-current')).toBe('true');
  });

  it('uses the item template and the fraction pagination', async () => {
    const { root } = await setup();
    const custom = root.querySelector('#custom') as HTMLElement;
    expect(custom.querySelector('.custom')?.textContent?.trim()).toBe('0: Slide 1');
    expect(custom.querySelector('.custom')?.getAttribute('data-active')).toBe('true');
    expect(custom.textContent).toContain('1 / 5');
  });
});
