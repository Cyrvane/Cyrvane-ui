import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrImageEditorComponent, type CyrImageEditorRect } from '@cyrvane/ui';

@Component({
  imports: [CyrImageEditorComponent],
  template: `<cyr-image-editor src="/photo.png" (cropChange)="frames.push($event); touched()" />`,
})
class HostComponent {
  readonly editor = viewChild.required(CyrImageEditorComponent);
  readonly frames: (CyrImageEditorRect | null)[] = [];
  readonly touched = signal(0);
}

const FIRST = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };

describe('cyr-image-editor', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const press = async (key: string) => {
      const frame = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[tabindex="0"][aria-label]:not(button)')!;
      frame.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await settle();
    };
    await settle();
    return { host, settle, press };
  }

  it('emits nothing before the first crop frame', async () => {
    const { host } = await setup();
    expect(host.frames).toEqual([]);
  });

  it('emits the crop frame when it appears and each time it moves', async () => {
    const { host, settle, press } = await setup();
    host.editor().startCrop();
    await settle();
    expect(host.frames).toEqual([FIRST]);
    await press('ArrowRight');
    expect(host.frames.length).toBe(2);
    expect(host.frames[1]!.x).toBeGreaterThan(FIRST.x);
    expect(host.frames[1]!.width).toBeCloseTo(FIRST.width);
  });

  it('emits null once when the crop is cancelled or applied', async () => {
    const { host, settle } = await setup();
    host.editor().startCrop();
    await settle();
    host.editor().cancelCrop();
    await settle();
    expect(host.frames).toEqual([FIRST, null]);
    host.editor().startCrop();
    await settle();
    host.editor().applyCrop();
    await settle();
    expect(host.frames).toEqual([FIRST, null, FIRST, null]);
    expect(host.editor().state().crop).toEqual(FIRST);
  });

  it('does not emit again for what its listener reads', async () => {
    const { host, settle } = await setup();
    host.editor().startCrop();
    await settle();
    host.touched.set(1);
    await settle();
    expect(host.frames).toEqual([FIRST]);
  });
});
