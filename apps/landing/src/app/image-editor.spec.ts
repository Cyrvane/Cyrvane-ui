import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_IMAGE_EDITOR_INITIAL, CyrImageEditorComponent, type CyrImageEditorRect } from '@cyrvane/ui';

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

  describe('with an image', () => {
    /** Image that has loaded, or not, as soon as it is asked for. */
    class FakeImage {
      crossOrigin = '';
      naturalWidth = 2000;
      naturalHeight = 1000;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(value: string) {
        queueMicrotask(() => (value.includes('missing') ? this.onerror : this.onload)?.());
      }
    }
    const original = { image: globalThis.Image, context: HTMLCanvasElement.prototype.getContext, blob: HTMLCanvasElement.prototype.toBlob };

    beforeEach(() => {
      globalThis.Image = FakeImage as unknown as typeof Image;
      const context = { translate: () => undefined, rotate: () => undefined, scale: () => undefined, drawImage: () => undefined };
      HTMLCanvasElement.prototype.getContext = (() => context) as unknown as typeof original.context;
      HTMLCanvasElement.prototype.toBlob = function (done) {
        done(new Blob([`${this.width}x${this.height}`]));
      };
    });
    afterEach(() => {
      globalThis.Image = original.image;
      HTMLCanvasElement.prototype.getContext = original.context;
      HTMLCanvasElement.prototype.toBlob = original.blob;
    });

    @Component({
      imports: [CyrImageEditorComponent],
      template: `<cyr-image-editor [src]="src()" [aspectRatio]="ratio()" (cropChange)="frame = $event" />`,
    })
    class PhotoComponent {
      readonly editor = viewChild.required(CyrImageEditorComponent);
      readonly src = signal('/wide.png');
      readonly ratio = signal<number | undefined>(undefined);
      frame: CyrImageEditorRect | null = null;
    }

    async function setupPhoto(ratio?: number) {
      const fixture = TestBed.createComponent(PhotoComponent);
      const host = fixture.componentInstance;
      host.ratio.set(ratio);
      const settle = async () => {
        for (let i = 0; i < 2; i++) {
          fixture.detectChanges();
          await fixture.whenStable();
        }
      };
      await settle();
      const el = fixture.nativeElement as HTMLElement;
      const frame = () => el.querySelector<HTMLElement>('[role="slider"]')!;
      const size = async () => (await host.editor().toBlob())?.text() ?? null;
      const canvas = el.querySelector('canvas')!;
      canvas.getBoundingClientRect = () => new DOMRect(0, 0, 400, 200);
      const pointer = (type: string, on: EventTarget, x: number, y: number, pointerId = 1) =>
        on.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId, pointerType: 'touch', clientX: x, clientY: y }));
      return { host, settle, frame, size, pointer, el };
    }

    it('starts without edits when another image is given', async () => {
      const { host, settle, size, el } = await setupPhoto();
      host.editor().startCrop();
      host.editor().applyCrop();
      host.editor().rotate(90);
      host.editor().startCrop();
      await settle();
      expect(await size()).toBe('800x1600');
      host.src.set('/other.png');
      await settle();
      expect(host.editor().state()).toEqual(CYR_IMAGE_EDITOR_INITIAL);
      expect(await size()).toBe('2000x1000');
      expect(host.frame).toBeNull();
      expect((el.querySelector('button[aria-label="Deshacer"]') as HTMLButtonElement).disabled).toBe(true);
    });

    it('gives nothing back when the new image cannot be loaded', async () => {
      const { host, settle, size } = await setupPhoto();
      expect(await size()).toBe('2000x1000');
      host.src.set('/missing.png');
      await settle();
      expect(await size()).toBeNull();
      expect(host.editor().toDataURL()).toBeNull();
    });

    it('keeps the ratio when the keyboard takes the frame to the edges', async () => {
      const { host, settle, frame, size } = await setupPhoto(1);
      const resize = async (key: string, times: number) => {
        for (let i = 0; i < times; i++) {
          frame().dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: true, bubbles: true, cancelable: true }));
        }
        await settle();
        return (host.frame!.width * 2000) / (host.frame!.height * 1000);
      };
      host.editor().startCrop();
      await settle();
      expect(await resize('ArrowRight', 40)).toBeCloseTo(1);
      expect(host.frame!.height).toBeCloseTo(1);
      expect(await resize('ArrowLeft', 80)).toBeCloseTo(1);
      expect(Math.min(host.frame!.width, host.frame!.height)).toBeCloseTo(0.05);
      expect(await resize('ArrowDown', 80)).toBeCloseTo(1);
      host.editor().applyCrop();
      expect(await size()).toBe('1000x1000');
    });

    it('is dragged with a finger, and a second one does not move it', async () => {
      const { host, settle, frame, pointer } = await setupPhoto();
      host.editor().startCrop();
      await settle();
      expect(frame().classList.contains('touch-none')).toBe(true);
      pointer('pointerdown', frame(), 200, 100);
      pointer('pointermove', document, 220, 110);
      await settle();
      expect(host.frame!.x).toBeCloseTo(0.15);
      expect(host.frame!.y).toBeCloseTo(0.15);
      pointer('pointermove', document, 0, 0, 2);
      pointer('pointerup', document, 0, 0, 2);
      pointer('pointermove', document, 180, 90);
      await settle();
      expect(host.frame!.x).toBeCloseTo(0.05);
      pointer('pointercancel', document, 180, 90);
      pointer('pointermove', document, 220, 110);
      await settle();
      expect(host.frame!.x).toBeCloseTo(0.05);
    });

    it('keeps the ratio and the opposite corner when a corner is dragged past the edge', async () => {
      const { host, settle, frame, pointer } = await setupPhoto(1);
      host.editor().startCrop();
      await settle();
      const start = host.frame!;
      const corner = frame().querySelectorAll(':scope > span')[0];
      pointer('pointerdown', corner, 100, 20);
      pointer('pointermove', document, -400, -400);
      await settle();
      const end = host.frame!;
      expect((end.width * 2000) / (end.height * 1000)).toBeCloseTo(1);
      expect(end.x + end.width).toBeCloseTo(start.x + start.width);
      expect(end.y + end.height).toBeCloseTo(start.y + start.height);
      expect(end.y).toBeCloseTo(0);
      pointer('pointermove', document, 900, 900);
      await settle();
      expect((host.frame!.width * 2000) / (host.frame!.height * 1000)).toBeCloseTo(1);
    });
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
