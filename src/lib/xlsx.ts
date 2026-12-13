/**
 * Minimal, dependency-free .xlsx reader: unzips with the browser's
 * DecompressionStream and parses the sheet XML with DOMParser.
 * Returns cell values (formula cells give their cached result).
 */

export type XlsxCell = { row: number; col: number; value: string };

export type XlsxSheet = {
  path: string;
  cells: XlsxCell[];
  /** Merged ranges, 0-based inclusive. */
  merges: Array<{ startRow: number; startCol: number; endRow: number; endCol: number }>;
};

type ZipEntry = { name: string; method: number; compressedSize: number; localHeaderOffset: number };

function readZipEntries(bytes: Uint8Array): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Keine gültige .xlsx-Datei (ZIP-Verzeichnis fehlt).');

  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  for (let i = 0; i < count; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    entries.push({
      method: view.getUint16(offset + 10, true),
      compressedSize: view.getUint32(offset + 20, true),
      localHeaderOffset: view.getUint32(offset + 42, true),
      name: decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength)),
    });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function readZipEntryText(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const start = entry.localHeaderOffset;
  const dataStart = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
  const data = bytes.slice(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return new TextDecoder().decode(data);
  if (entry.method !== 8) throw new Error(`Nicht unterstützte Komprimierung in ${entry.name}.`);
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

function parseXml(text: string) {
  return new DOMParser().parseFromString(text, 'application/xml');
}

/** "AB12" → { row: 11, col: 27 } (0-based). */
export function parseCellRef(ref: string) {
  const match = /^([A-Z]+)(\d+)$/.exec(ref.toUpperCase());
  if (!match) return null;
  let col = 0;
  for (const char of match[1]) col = col * 26 + (char.charCodeAt(0) - 64);
  return { row: Number(match[2]) - 1, col: col - 1 };
}

/** Text of an <si>/<is> element, skipping phonetic runs. */
function richText(element: Element) {
  return Array.from(element.getElementsByTagName('t'))
    .filter((t) => t.parentElement?.localName !== 'rPh')
    .map((t) => t.textContent ?? '')
    .join('');
}

export async function readXlsxSheets(file: Blob): Promise<XlsxSheet[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const entries = readZipEntries(bytes);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));

  const sharedStringsEntry = byName.get('xl/sharedStrings.xml');
  const sharedStrings = sharedStringsEntry
    ? Array.from(
        parseXml(await readZipEntryText(bytes, sharedStringsEntry)).getElementsByTagName('si'),
      ).map(richText)
    : [];

  const sheetEntries = entries
    .filter((entry) => /^xl\/worksheets\/[^/]+\.xml$/.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const sheets: XlsxSheet[] = [];
  for (const entry of sheetEntries) {
    const doc = parseXml(await readZipEntryText(bytes, entry));
    const cells: XlsxCell[] = [];
    for (const c of Array.from(doc.getElementsByTagName('c'))) {
      const position = parseCellRef(c.getAttribute('r') ?? '');
      if (!position) continue;
      const type = c.getAttribute('t');
      let value: string;
      if (type === 'inlineStr') {
        const inline = c.getElementsByTagName('is')[0];
        value = inline ? richText(inline) : '';
      } else {
        const raw = c.getElementsByTagName('v')[0]?.textContent ?? '';
        value = type === 's' ? (sharedStrings[Number(raw)] ?? '') : raw;
      }
      if (value !== '') cells.push({ ...position, value });
    }

    const merges = Array.from(doc.getElementsByTagName('mergeCell')).flatMap((mergeCell) => {
      const [from, to] = (mergeCell.getAttribute('ref') ?? '').split(':');
      const start = parseCellRef(from ?? '');
      const end = parseCellRef(to ?? from ?? '');
      if (!start || !end) return [];
      return [{ startRow: start.row, startCol: start.col, endRow: end.row, endCol: end.col }];
    });

    sheets.push({ path: entry.name, cells, merges });
  }
  return sheets;
}
