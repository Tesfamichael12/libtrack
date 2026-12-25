export interface PdfReportInput {
  title: string;
  subtitle?: string;
  generatedAt?: string;
  summary?: string[];
  columns: string[];
  rows: unknown[][];
}

const PAGE_WIDTH = 842;
const PAGE_HEIGHT = 595;
const MARGIN = 36;
const BASE_FONT_SIZE = 8;
const ROW_HEIGHT = 17;

function ascii(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pdfEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function truncate(value: unknown, maxChars: number): string {
  const text = ascii(value);
  if (text.length <= maxChars) return text;
  if (maxChars <= 3) return text.slice(0, maxChars);
  return `${text.slice(0, maxChars - 3)}...`;
}

function textCommand(
  text: string,
  x: number,
  y: number,
  size: number,
  font: 'F1' | 'F2',
  rgb: [number, number, number] = [0.071, 0.129, 0.106],
): string {
  return `BT /${font} ${size} Tf ${rgb.join(' ')} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${pdfEscape(
    text,
  )}) Tj ET`;
}

function lineCommand(x1: number, y1: number, x2: number, y2: number, width = 0.6): string {
  return `${width} w 0.87 0.84 0.78 RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(
    2,
  )} ${y2.toFixed(2)} l S`;
}

function columnWidths(columns: string[], rows: unknown[][]): number[] {
  const available = PAGE_WIDTH - MARGIN * 2;
  const weights = columns.map((column, index) => {
    const maxChars = rows.reduce((maximum, row) => {
      const length = ascii(row[index]).length;
      return Math.max(maximum, length);
    }, ascii(column).length);
    return Math.min(Math.max(maxChars, 6), 34);
  });
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  return weights.map((weight) => (weight / totalWeight) * available);
}

function maxCharsForWidth(width: number, fontSize: number): number {
  return Math.max(3, Math.floor(width / (fontSize * 0.52)));
}

function renderPage({
  title,
  subtitle,
  generatedAt,
  summary,
  columns,
  rows,
  pageNumber,
  pageCount,
}: {
  title: string;
  subtitle?: string;
  generatedAt?: string;
  summary: string[];
  columns: string[];
  rows: unknown[][];
  pageNumber: number;
  pageCount: number;
}): string {
  const commands: string[] = [];
  const left = MARGIN;
  const right = PAGE_WIDTH - MARGIN;

  commands.push(textCommand(ascii(title), left, 558, 18, 'F1'));
  if (subtitle) {
    commands.push(textCommand(ascii(subtitle), left, 539, 9, 'F2', [0.325, 0.384, 0.353]));
  }
  if (generatedAt) {
    commands.push(
      textCommand(`Generated ${ascii(generatedAt)}`, left, 524, 8, 'F2', [0.325, 0.384, 0.353]),
    );
  }

  let cursorY = generatedAt ? 506 : 519;
  for (const line of summary) {
    commands.push(textCommand(ascii(line), left, cursorY, 8, 'F2', [0.325, 0.384, 0.353]));
    cursorY -= 12;
  }

  const widths = columnWidths(columns, rows);
  const xs: number[] = [];
  let runningX = left;
  for (const width of widths) {
    xs.push(runningX);
    runningX += width;
  }

  const tableTop = cursorY - 4;
  commands.push(textCommand('', left, tableTop, BASE_FONT_SIZE, 'F1'));
  columns.forEach((column, index) => {
    const width = widths[index];
    commands.push(
      textCommand(
        truncate(column.toUpperCase(), maxCharsForWidth(width - 8, BASE_FONT_SIZE)),
        xs[index] + 3,
        tableTop,
        BASE_FONT_SIZE,
        'F1',
        [0.325, 0.384, 0.353],
      ),
    );
  });
  commands.push(lineCommand(left, tableTop - 6, right, tableTop - 6, 0.8));

  let rowY = tableTop - 21;
  if (rows.length === 0) {
    commands.push(
      textCommand('No rows match the selected filters.', left + 3, rowY, 9, 'F2', [
        0.325, 0.384, 0.353,
      ]),
    );
  }

  rows.forEach((row) => {
    columns.forEach((_, index) => {
      const width = widths[index];
      commands.push(
        textCommand(
          truncate(row[index], maxCharsForWidth(width - 8, BASE_FONT_SIZE)),
          xs[index] + 3,
          rowY,
          BASE_FONT_SIZE,
          'F2',
        ),
      );
    });
    commands.push(lineCommand(left, rowY - 6, right, rowY - 6, 0.35));
    rowY -= ROW_HEIGHT;
  });

  commands.push(
    textCommand(
      `LibTrack - Synthetic data only - Page ${pageNumber} of ${pageCount}`,
      left,
      24,
      7.5,
      'F2',
      [0.325, 0.384, 0.353],
    ),
  );

  return commands.join('\n');
}

export function buildPdfReport(input: PdfReportInput): Buffer {
  const summary = (input.summary ?? []).filter(Boolean);
  const summaryHeight = (summary.length + (input.generatedAt ? 1 : 0)) * 12;
  const rowsPerPage = Math.max(1, Math.floor((506 - summaryHeight - 4 - 52) / ROW_HEIGHT));

  const pages: unknown[][][] = [];
  if (input.rows.length === 0) {
    pages.push([]);
  } else {
    for (let offset = 0; offset < input.rows.length; offset += rowsPerPage) {
      pages.push(input.rows.slice(offset, offset + rowsPerPage));
    }
  }

  const pageCount = pages.length;
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  // 1 = Catalog, 2 = Pages, 3 = Helvetica-Bold, 4 = Helvetica.
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

  pages.forEach((pageRows, index) => {
    const pageObjectId = 5 + index * 2;
    const contentObjectId = pageObjectId + 1;
    pageObjectIds.push(pageObjectId);

    const content = renderPage({
      title: input.title,
      subtitle: input.subtitle,
      generatedAt: input.generatedAt,
      summary,
      columns: input.columns,
      rows: pageRows,
      pageNumber: index + 1,
      pageCount,
    });

    objects[pageObjectId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjectId} 0 R >>`;
    objects[contentObjectId] = `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`;
  });

  objects[2] =
    `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`;

  const chunks: string[] = ['%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'];
  const offsets: number[] = [0];
  let currentOffset = chunks[0].length;
  const objectCount = objects.length - 1;

  for (let index = 1; index <= objectCount; index += 1) {
    offsets[index] = currentOffset;
    const object = `${index} 0 obj\n${objects[index]}\nendobj\n`;
    chunks.push(object);
    currentOffset += object.length;
  }

  const xrefOffset = currentOffset;
  const xrefLines = [`xref\n0 ${objectCount + 1}`, '0000000000 65535 f '];
  for (let index = 1; index <= objectCount; index += 1) {
    xrefLines.push(`${String(offsets[index]).padStart(10, '0')} 00000 n `);
  }
  const trailer = `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(`${xrefLines.join('\n')}\n${trailer}`);
  return Buffer.from(chunks.join(''), 'latin1');
}
