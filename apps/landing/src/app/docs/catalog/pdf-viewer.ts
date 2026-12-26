import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'pdf-viewer',
  name: 'PDF Viewer',
  category: 'media',
  descriptionKey: 'components.pdf-viewer.description',
  importStatement: `import { CyrPdfViewerComponent, CYR_PDF_ENGINE } from '@cyrvane/ui';`,
  selector: 'cyr-pdf-viewer',
  usageHtml: `<cyr-pdf-viewer src="/files/quarterly-report.pdf" title="Quarterly report" />`,
  api: [
    { name: 'src', type: `string | ArrayBuffer | Uint8Array | Blob`, defaultValue: `—`, descriptionKey: 'components.pdf-viewer.api.src' },
    { name: 'title', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pdf-viewer.api.title' },
    { name: 'height', type: `string`, defaultValue: `'70vh'`, descriptionKey: 'components.pdf-viewer.api.height' },
    { name: 'page', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pdf-viewer.api.page' },
    { name: 'toolbar', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pdf-viewer.api.toolbar' },
    { name: 'showHeader', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pdf-viewer.api.showHeader' },
    { name: 'downloadable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pdf-viewer.api.downloadable' },
    { name: 'fileName', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pdf-viewer.api.fileName' },
    { name: 'native', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.pdf-viewer.api.native' },
    { name: 'engine', type: `CyrPdfEngine | undefined`, defaultValue: `undefined`, descriptionKey: 'components.pdf-viewer.api.engine' },
    { name: 'zoom', type: `'fit-width' | 'fit-page' | number`, defaultValue: `'fit-width'`, descriptionKey: 'components.pdf-viewer.api.zoom' },
    { name: 'rotation', type: `0 | 90 | 180 | 270`, defaultValue: `0`, descriptionKey: 'components.pdf-viewer.api.rotation' },
    { name: 'thumbnails', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.pdf-viewer.api.thumbnails' },
    { name: 'showThumbnails', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.pdf-viewer.api.showThumbnails' },
  ],
  emitters: [
    { name: 'loaded', parameters: 'CyrPdfLoadEvent', descriptionKey: 'components.pdf-viewer.emitters.loaded' },
    { name: 'loadError', parameters: 'unknown', descriptionKey: 'components.pdf-viewer.emitters.loadError' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.pdf-viewer.examples.basic.title',
      descriptionKey: 'components.pdf-viewer.examples.basic.description',
      usageHtml: `<cyr-pdf-viewer class="w-full" src="/files/quarterly-report.pdf" title="Quarterly report" height="32rem" fileName="quarterly-report.pdf" [(thumbnails)]="pdfThumbs" />`,
      keyboard: [],
    },
    {
      id: 'preview',
      titleKey: 'components.pdf-viewer.examples.preview.title',
      descriptionKey: 'components.pdf-viewer.examples.preview.description',
      usageHtml: `<cyr-attachment interactive popup="dialog" name="Quarterly report.pdf" description="PDF · Preview" (activate)="previewOpen.set(true)" />
<cyr-dialog [(visible)]="previewOpen" header="Quarterly report.pdf" width="56rem" maximizable>
  <div>
    <cyr-pdf-viewer src="/files/quarterly-report.pdf" title="Quarterly report" height="70vh" [toolbar]="false" />
  </div>
</cyr-dialog>`,
      usageTs: `readonly pdfEngine = new AppPdfEngine(); // see the Engine example
readonly previewOpen = signal(false);`,
      keyboard: [],
    },
    {
      id: 'engine',
      titleKey: 'components.pdf-viewer.examples.engine.title',
      descriptionKey: 'components.pdf-viewer.examples.engine.description',
      usageHtml: `<cyr-pdf-viewer class="w-full" [engine]="pdfEngine" src="harbor-report" title="Harbor Lights annual report" height="32rem" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPdfViewerComponent, type CyrPdfDocument, type CyrPdfEngine, type CyrPdfSource } from '@cyrvane/ui';

/** Your own engine: anything that can draw pages on a canvas. */
class AppPdfEngine implements CyrPdfEngine {
  async load(source: CyrPdfSource, signal?: AbortSignal): Promise<CyrPdfDocument> {
    // Read the source, then expose pageCount, pageSize and renderPage. The signal is aborted when
    // the document is no longer needed: pass it to fetch to stop the download.
    throw new Error('Connect your engine here');
  }
}

@Component({
  selector: 'app-pdf-viewer-engine-demo',
  imports: [CyrPdfViewerComponent],
  template: \`
    <cyr-pdf-viewer [engine]="pdfEngine" src="harbor-report" title="Harbor Lights annual report" height="32rem" />
  \`,
})
export class PdfViewerEngineDemo {
  readonly pdfEngine = new AppPdfEngine();
}`,
      keyboard: [],
    },
    {
      id: 'page',
      titleKey: 'components.pdf-viewer.examples.page.title',
      descriptionKey: 'components.pdf-viewer.examples.page.description',
      usageHtml: `<cyr-pdf-viewer class="w-full" native src="/files/quarterly-report.pdf" title="Quarterly report, highlights" height="28rem" [page]="2" [toolbar]="false" [downloadable]="false" />`,
      keyboard: [],
    },
    {
      id: 'plain',
      titleKey: 'components.pdf-viewer.examples.plain.title',
      descriptionKey: 'components.pdf-viewer.examples.plain.description',
      usageHtml: `<cyr-pdf-viewer class="w-full" native src="/files/quarterly-report.pdf" title="Quarterly report" height="28rem" [showHeader]="false" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.pdf-viewer.accessibility.screenReader',
    snippet: `<cyr-pdf-viewer src="files/report.pdf" title="Quarterly report" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.pdf-viewer.accessibility.tab' },
      { key: 'pageDown / pageUp', descriptionKey: 'components.pdf-viewer.accessibility.scroll' },
      { key: 'home / end', descriptionKey: 'components.pdf-viewer.accessibility.homeEnd' },
      { key: 'n / p', descriptionKey: 'components.pdf-viewer.accessibility.nextPrev' },
      { key: 'ctrl + = / ctrl + -', descriptionKey: 'components.pdf-viewer.accessibility.zoom' },
      { key: 'ctrl + 0', descriptionKey: 'components.pdf-viewer.accessibility.fit' },
    ],
    buttonKeyboard: [],
  },
};
