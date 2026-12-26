/// <reference path="./pdfjs-worker.d.ts" />
import type { CyrPdfDocument, CyrPdfEngine, CyrPdfRenderOptions, CyrPdfSource } from './pdf-engine';

export interface CyrPdfJsEngineOptions {
  /**
   * Address of pdf.worker.min.mjs, served by the app, to read the PDF in a worker thread.
   * Without it, the PDF is read on the main thread, which is slower with large files.
   */
  workerSrc?: string;
}

type PdfJs = typeof import('pdfjs-dist');

let library: Promise<PdfJs> | null = null;

function loadLibrary(workerSrc: string | undefined): Promise<PdfJs> {
  library ??= (async () => {
    const pdfjs = await import('pdfjs-dist');
    if (workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    } else {
      // Main thread fallback: the worker code runs in the page.
      (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs');
    }
    return pdfjs;
  })();
  return library;
}

async function toParams(source: CyrPdfSource): Promise<{ url: string } | { data: Uint8Array }> {
  if (typeof source === 'string') {
    return { url: source };
  }
  if (source instanceof Blob) {
    return { data: new Uint8Array(await source.arrayBuffer()) };
  }
  // Copy, because the engine takes over the buffer it is given.
  return { data: source instanceof Uint8Array ? source.slice() : new Uint8Array(source.slice(0)) };
}

/** Default engine of cyr-pdf-viewer, built on PDF.js (Apache 2.0), loaded only when a PDF is shown. */
export class CyrPdfJsEngine implements CyrPdfEngine {
  constructor(private readonly options: CyrPdfJsEngineOptions = {}) {}

  async load(source: CyrPdfSource, signal?: AbortSignal): Promise<CyrPdfDocument> {
    const pdfjs = await loadLibrary(this.options.workerSrc);
    const params = await toParams(source);
    if (signal?.aborted) {
      throw signal.reason;
    }
    const task = pdfjs.getDocument(params);
    const close = () => void task.destroy().catch(() => undefined);
    signal?.addEventListener('abort', close, { once: true });
    let pdf: Awaited<typeof task.promise>;
    try {
      pdf = await task.promise;
    } catch (error) {
      // A file that cannot be read would keep its worker running.
      close();
      throw error;
    } finally {
      signal?.removeEventListener('abort', close);
    }
    const pages = new Map<number, ReturnType<typeof pdf.getPage>>();
    const page = (number: number) => {
      let entry = pages.get(number);
      if (!entry) {
        entry = pdf.getPage(number);
        pages.set(number, entry);
      }
      return entry;
    };

    return {
      pageCount: pdf.numPages,
      pageSize: async (number) => {
        const viewport = (await page(number)).getViewport({ scale: 1 });
        return { width: viewport.width, height: viewport.height };
      },
      renderPage: async (number, canvas, options: CyrPdfRenderOptions) => {
        const current = await page(number);
        if (options.signal.aborted) {
          return;
        }
        const viewport = current.getViewport({ scale: options.scale, rotation: (current.rotate + options.rotation) % 360 });
        const ratio = options.pixelRatio;
        // Draw off screen, then copy, so the old picture stays visible while the new one is drawn.
        const buffer = document.createElement('canvas');
        buffer.width = Math.floor(viewport.width * ratio);
        buffer.height = Math.floor(viewport.height * ratio);
        const task = current.render({
          canvas: buffer,
          viewport,
          transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
        });
        const cancel = () => task.cancel();
        options.signal.addEventListener('abort', cancel, { once: true });
        try {
          await task.promise;
        } finally {
          options.signal.removeEventListener('abort', cancel);
        }
        if (options.signal.aborted) {
          return;
        }
        canvas.width = buffer.width;
        canvas.height = buffer.height;
        canvas.getContext('2d')?.drawImage(buffer, 0, 0);
      },
      destroy: close,
    };
  }
}
