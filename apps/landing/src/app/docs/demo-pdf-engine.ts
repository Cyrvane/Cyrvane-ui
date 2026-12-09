import type { CyrPdfDocument, CyrPdfEngine, CyrPdfPageSize, CyrPdfRenderOptions } from '@cyrvane/ui';

const PAGE: CyrPdfPageSize = { width: 612, height: 792 };
const LANDSCAPE: CyrPdfPageSize = { width: 792, height: 612 };

interface SamplePage {
  size: CyrPdfPageSize;
  heading: string;
  lines: number;
  table?: boolean;
  chart?: boolean;
}

const PAGES: readonly SamplePage[] = [
  { size: PAGE, heading: 'Harbor Lights Cooperative', lines: 6 },
  { size: PAGE, heading: '1. Summary of the season', lines: 14, chart: true },
  { size: PAGE, heading: '2. Members and boats', lines: 6, table: true },
  { size: LANDSCAPE, heading: '3. Catch by month', lines: 3, chart: true, table: true },
  { size: PAGE, heading: '4. Repairs and upkeep', lines: 18 },
  { size: PAGE, heading: '5. Plans for next year', lines: 10, table: true },
];

/**
 * Engine of the documentation: draws a made-up document instead of reading a file, to show the
 * viewer without shipping a PDF engine. An app wraps its own engine in the same interface.
 */
export class SamplePdfEngine implements CyrPdfEngine {
  async load(): Promise<CyrPdfDocument> {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      pageCount: PAGES.length,
      pageSize: (page) => PAGES[page - 1].size,
      renderPage: async (page, canvas, options) => drawPage(PAGES[page - 1], page, canvas, options),
    };
  }
}

function drawPage(sample: SamplePage, number: number, canvas: HTMLCanvasElement, options: CyrPdfRenderOptions): void {
  if (options.signal.aborted) {
    return;
  }
  const { width, height } = sample.size;
  const turned = options.rotation % 180 !== 0;
  const factor = options.scale * options.pixelRatio;
  canvas.width = Math.round((turned ? height : width) * factor);
  canvas.height = Math.round((turned ? width : height) * factor);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((options.rotation * Math.PI) / 180);
  ctx.scale(factor, factor);
  ctx.translate(-width / 2, -height / 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  const margin = 56;
  let y = margin;

  if (number === 1) {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, width, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 30px system-ui, sans-serif';
    ctx.fillText(sample.heading, margin, 100);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Annual report · Season 2026', margin, 132);
    y = 230;
  } else {
    ctx.fillStyle = '#111827';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(sample.heading, margin, y + 10);
    y += 44;
  }

  // Lines of text, drawn as soft bars.
  ctx.fillStyle = '#d1d5db';
  for (let i = 0; i < sample.lines; i++) {
    const end = i % 5 === 4 ? 0.55 : 0.92 - ((i * 37) % 11) / 100;
    ctx.fillRect(margin, y, (width - margin * 2) * end, 8);
    y += i % 5 === 4 ? 30 : 18;
  }
  y += 16;

  if (sample.chart) {
    const values = [42, 65, 38, 80, 72, 55, 90, 61];
    const chartHeight = 140;
    const barWidth = (width - margin * 2) / values.length - 10;
    ctx.strokeStyle = '#e5e7eb';
    ctx.strokeRect(margin, y, width - margin * 2, chartHeight);
    values.forEach((value, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#14b8a6' : '#0f766e';
      const barHeight = (value / 100) * (chartHeight - 20);
      ctx.fillRect(margin + 10 + i * (barWidth + 10), y + chartHeight - barHeight, barWidth - 4, barHeight);
    });
    y += chartHeight + 28;
  }

  if (sample.table && y < height - 160) {
    const rows = 5;
    const columns = 4;
    const cellWidth = (width - margin * 2) / columns;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r === 0 ? '#f3f4f6' : '#ffffff';
      ctx.fillRect(margin, y, width - margin * 2, 26);
      ctx.strokeStyle = '#e5e7eb';
      ctx.strokeRect(margin, y, width - margin * 2, 26);
      for (let c = 0; c < columns; c++) {
        ctx.fillStyle = r === 0 ? '#6b7280' : '#9ca3af';
        ctx.fillRect(margin + c * cellWidth + 10, y + 10, cellWidth * (r === 0 ? 0.5 : 0.35 + ((r + c) % 3) * 0.1), 6);
      }
      y += 26;
    }
  }

  ctx.fillStyle = '#6b7280';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${number} / ${PAGES.length}`, width / 2, height - 28);
  ctx.textAlign = 'start';
}
