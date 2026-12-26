import { InjectionToken } from '@angular/core';

/** Size of a page at scale 1, in CSS pixels (1 PDF point = 1 CSS pixel at 100%). */
export interface CyrPdfPageSize {
  width: number;
  height: number;
}

export type CyrPdfRotation = 0 | 90 | 180 | 270;

export interface CyrPdfRenderOptions {
  /** Zoom; 1 is 100%. The canvas must be sized to the page size times scale times pixelRatio. */
  scale: number;
  /** Extra rotation, clockwise, on top of the page's own. */
  rotation: CyrPdfRotation;
  /** Device pixels per CSS pixel, for sharp text on dense screens. */
  pixelRatio: number;
  /** Aborted when the page is no longer needed, such as when the zoom changes again. */
  signal: AbortSignal;
}

/** A loaded document, as the engine exposes it to the viewer. */
export interface CyrPdfDocument {
  readonly pageCount: number;
  /** Size of a page (1-based) without the extra rotation. */
  pageSize(page: number): CyrPdfPageSize | Promise<CyrPdfPageSize>;
  /** Draws a page (1-based) into the canvas, sizing the canvas itself. */
  renderPage(page: number, canvas: HTMLCanvasElement, options: CyrPdfRenderOptions): Promise<void>;
  /** Frees the resources of the document. */
  destroy?(): void;
}

export type CyrPdfSource = string | ArrayBuffer | Uint8Array | Blob;

/**
 * Adapter between the viewer and the PDF engine of the app. The library ships no engine: the app
 * implements this interface with the one it chooses and passes it to the viewer or provides it with
 * CYR_PDF_ENGINE.
 */
export interface CyrPdfEngine {
  /** The signal is aborted when the document is no longer needed: stop loading it and free it. */
  load(source: CyrPdfSource, signal?: AbortSignal): Promise<CyrPdfDocument>;
}

/** Engine for every PDF viewer of the app: `{ provide: CYR_PDF_ENGINE, useValue: myEngine }`. */
export const CYR_PDF_ENGINE = new InjectionToken<CyrPdfEngine>('CYR_PDF_ENGINE');
