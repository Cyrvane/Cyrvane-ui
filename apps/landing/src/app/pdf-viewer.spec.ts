import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrPdfViewerComponent, type CyrPdfDocument, type CyrPdfEngine, type CyrPdfSource } from '@cyrvane/ui';

const HTML = '<script>localStorage.setItem("pwned", "yes")</script>';

/** Engine that answers when the test says so, and counts what it opened and closed. */
class FakeEngine implements CyrPdfEngine {
  readonly requests: { source: CyrPdfSource; signal: AbortSignal | undefined; finish: (pages: number) => void; fail: () => void }[] = [];
  open = 0;

  load(source: CyrPdfSource, signal?: AbortSignal): Promise<CyrPdfDocument> {
    return new Promise((resolve, reject) => {
      this.requests.push({
        source,
        signal,
        fail: () => reject(new Error('Not a PDF')),
        finish: (pages) => {
          this.open++;
          resolve({
            pageCount: pages,
            pageSize: () => ({ width: 600, height: 800 }),
            renderPage: () => Promise.resolve(),
            destroy: () => void this.open--,
          });
        },
      });
    });
  }
}

@Component({
  imports: [CyrPdfViewerComponent],
  template: `
    @if (shown()) {
      <cyr-pdf-viewer [src]="src()" [engine]="engine" [native]="native()" [(page)]="page" (loadError)="errors = errors + 1" />
    }
  `,
})
class HostComponent {
  readonly engine = new FakeEngine();
  readonly src = signal<CyrPdfSource>('/a.pdf');
  readonly native = signal(false);
  readonly page = signal<number | undefined>(undefined);
  readonly shown = signal(true);
  errors = 0;
}

describe('cyr-pdf-viewer', () => {
  /** Blobs behind the addresses that are still open. */
  const blobs = new Map<string, Blob>();
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL, fetch: globalThis.fetch };
  // jsdom does not scroll.
  const scrollTo = Element.prototype.scrollTo;
  let sequence = 0;

  beforeEach(() => {
    blobs.clear();
    Element.prototype.scrollTo = () => undefined;
    URL.createObjectURL = (blob: Blob) => {
      const url = `blob:http://localhost/${++sequence}`;
      blobs.set(url, blob);
      return url;
    };
    URL.revokeObjectURL = (url: string) => void blobs.delete(url);
    globalThis.fetch = ((url: string) => {
      const blob = blobs.get(url.replace(/^\s*blob:/i, 'blob:').replace(/#.*$/, ''));
      return blob ? Promise.resolve({ blob: () => Promise.resolve(blob) }) : Promise.reject(new TypeError('Failed to fetch'));
    }) as typeof fetch;
  });

  afterEach(() => {
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
    globalThis.fetch = original.fetch;
    Element.prototype.scrollTo = scrollTo;
  });

  async function setup(change?: (host: HostComponent) => void) {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    change?.(host);
    const el = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        fixture.detectChanges();
      }
    };
    fixture.detectChanges();
    await settle();
    /** Every address the viewer opens, embeds or downloads. */
    const addresses = () =>
      [...el.querySelectorAll('a[href], iframe')].map((node) => node.getAttribute('href') ?? node.getAttribute('src') ?? '');
    return { fixture, host, el, settle, addresses, last: () => host.engine.requests[host.engine.requests.length - 1] };
  }

  describe('address of a file', () => {
    const sources: [string, () => CyrPdfSource][] = [
      ['an HTML file with the name of a PDF', () => new File([HTML], 'invoice.pdf', { type: 'text/html' })],
      ['an SVG blob', () => new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/svg+xml' })],
      ['a blob without a type', () => new Blob([HTML])],
      ['bytes', () => new TextEncoder().encode(HTML)],
      ['an address of an HTML blob', () => URL.createObjectURL(new Blob([HTML], { type: 'text/html' }))],
      ['that address written in another way', () => ` BLOB:${URL.createObjectURL(new Blob([HTML], { type: 'text/html' })).slice(5)}`],
    ];

    for (const [name, source] of sources) {
      for (const native of [false, true]) {
        it(`is always a PDF: ${name}, ${native ? 'in the browser viewer' : 'with an engine'}`, async () => {
          const { addresses } = await setup((host) => {
            host.src.set(source());
            host.native.set(native);
          });
          expect(addresses().map((address) => blobs.get(address)?.type)).toEqual(Array(native ? 3 : 2).fill('application/pdf'));
        });
      }
    }

    it('keeps web addresses as they are', async () => {
      const { addresses } = await setup();
      expect(addresses()).toEqual(['/a.pdf', '/a.pdf']);
    });

    it('is released when the file changes and when the viewer goes away', async () => {
      const { host, settle } = await setup((it) => it.src.set(new Blob(['one'])));
      expect(blobs.size).toBe(1);
      host.src.set(new Blob(['two']));
      await settle();
      expect(blobs.size).toBe(1);
      host.shown.set(false);
      await settle();
      expect(blobs.size).toBe(0);
    });
  });

  describe('loading another document', () => {
    it('opens it at the first page, not at the one that was being read', async () => {
      const { el, host, settle, last } = await setup();
      last().finish(20);
      await settle();
      const input = el.querySelector('input') as HTMLInputElement;
      input.value = '10';
      input.dispatchEvent(new Event('change'));
      await settle();
      expect(host.page()).toBe(10);
      host.src.set('/b.pdf');
      await settle();
      last().finish(20);
      await settle();
      expect(input.value).toBe('1');
      expect(host.page()).toBe(1);
    });

    it('opens it at the page set together with it', async () => {
      const { el, host, settle, last } = await setup();
      last().finish(20);
      await settle();
      const input = el.querySelector('input') as HTMLInputElement;
      input.value = '10';
      input.dispatchEvent(new Event('change'));
      await settle();
      host.src.set('/b.pdf');
      host.page.set(5);
      await settle();
      // The pages of the previous document go away, and the browser scrolls to the top.
      el.querySelector('[role="document"]')?.dispatchEvent(new Event('scroll'));
      await settle();
      expect(host.page()).toBe(5);
      last().finish(20);
      await settle();
      expect(host.page()).toBe(5);
      expect(input.value).toBe('5');
    });

    it('cancels the one that was loading, and closes it if it arrives', async () => {
      const { host, settle, last } = await setup();
      const first = last();
      expect(first.signal?.aborted).toBe(false);
      host.src.set('/b.pdf');
      await settle();
      expect(first.signal?.aborted).toBe(true);
      first.finish(3);
      last().finish(5);
      await settle();
      expect(host.engine.open).toBe(1);
      host.shown.set(false);
      await settle();
      expect(host.engine.open).toBe(0);
    });

    it('cancels the load when the viewer goes away', async () => {
      const { host, settle, last } = await setup();
      host.shown.set(false);
      await settle();
      expect(last().signal?.aborted).toBe(true);
      expect(host.errors).toBe(0);
    });

    it('tells when a document cannot be read', async () => {
      const { el, host, settle, last } = await setup();
      last().fail();
      await settle();
      expect(host.errors).toBe(1);
      expect(el.querySelector('[role="alert"]')).not.toBeNull();
    });
  });
});
