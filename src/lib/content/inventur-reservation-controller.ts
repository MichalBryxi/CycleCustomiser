import { storage } from 'wxt/utils/storage';

import { normalizeText } from '../text';
import { readXlsxSheets, type XlsxSheet } from '../xlsx';
import { injectStyle } from './inject-style';

type ReservationEntry = {
  values: number[];
};

type ReservationData = {
  fileName: string;
  loadedAt: number;
  locations: string[];
  /** Keyed by normalised barcode; a barcode can appear on several rows. */
  entries: Record<string, ReservationEntry[]>;
};

const STORAGE_KEY = 'local:inventurReservationData' as const;
const BARCODE_INPUT_ID = 'art_ean';
const RESULT_CONTAINER_ID = 'cycle-inventur-reservation';
const STYLE_ID = 'cycle-inventur-reservation-style';
const RESERVATION_HEADER = /reservation\s*=+\s*>\s*übernahme/i;
const SAME_SCAN_DEBOUNCE_MS = 400;
const SLIDE_DURATION_MS = 450;

const CSS = `
/* All sets share one grid cell, so the incoming set pushes the outgoing one sideways. */
#${RESULT_CONTAINER_ID} { clear: both; overflow: hidden; display: grid; padding-top: 6px; }
.cycle-ir-set {
  grid-area: 1 / 1; padding: 6px 15px;
  animation: cycle-ir-in ${SLIDE_DURATION_MS}ms ease-in-out;
}
.cycle-ir-set.cycle-ir-leaving {
  animation: cycle-ir-out ${SLIDE_DURATION_MS}ms ease-in-out forwards;
  pointer-events: none;
}
.cycle-ir-boxes { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
.cycle-ir-box {
  display: inline-block; padding: 6px 12px; border-radius: 4px;
  font-size: 16px; border: 1px solid transparent; white-space: nowrap;
}
.cycle-ir-box.cycle-ir-zero { background: #f4f4f4; color: #b5b5b5; border-color: #e6e6e6; }
.cycle-ir-box.cycle-ir-hit {
  background: #1fd14a; color: #fff; font-weight: bold; border-color: #13a636;
  animation: cycle-ir-blink .8s ease-in-out infinite alternate;
}
.cycle-ir-box.cycle-ir-info { background: #f4f4f4; color: #888; border-color: #e6e6e6; }
@keyframes cycle-ir-blink {
  from { background: #1fd14a; box-shadow: 0 0 10px #1fd14a; }
  to { background: #b9f5c8; color: #0b6b22; box-shadow: none; }
}
@keyframes cycle-ir-in {
  from { transform: translateX(-100%); }
  to { transform: none; }
}
@keyframes cycle-ir-out {
  from { transform: none; }
  to { transform: translateX(100%); }
}
`;

/** Barcodes stored as numbers lose leading zeros, so compare without them. */
function normalizeBarcode(value: string) {
  const text = normalizeText(value);
  return /^\d+(\.0+)?$/.test(text) ? text.replace(/\.0+$/, '').replace(/^0+(?=\d)/, '') : text;
}

function parseQuantity(value: string | undefined) {
  const number = Number(normalizeText(value).replace(',', '.'));
  return Number.isFinite(number) ? number : 0;
}

function parseReservationSheet(sheet: XlsxSheet): Omit<ReservationData, 'fileName' | 'loadedAt'> | null {
  const grid = new Map<number, Map<number, string>>();
  for (const cell of sheet.cells) {
    if (!grid.has(cell.row)) grid.set(cell.row, new Map());
    grid.get(cell.row)!.set(cell.col, cell.value);
  }

  const groupCell = sheet.cells.find((cell) => RESERVATION_HEADER.test(normalizeText(cell.value)));
  if (!groupCell) return null;

  // The group header spans its columns via a merged cell; without a merge it covers one column.
  const merge = sheet.merges.find(
    (range) =>
      range.startRow <= groupCell.row &&
      groupCell.row <= range.endRow &&
      range.startCol <= groupCell.col &&
      groupCell.col <= range.endCol,
  );
  const firstCol = merge?.startCol ?? groupCell.col;
  const lastCol = merge?.endCol ?? groupCell.col;

  const headerRow = Array.from(grid.keys())
    .filter((row) => row > groupCell.row)
    .sort((a, b) => a - b)
    .find((row) =>
      Array.from(grid.get(row)!.values()).some((value) => normalizeText(value).toLowerCase() === 'barcode'),
    );
  if (headerRow === undefined) return null;

  const headers = grid.get(headerRow)!;
  const findColumn = (label: string) =>
    Array.from(headers.entries()).find(([, value]) => normalizeText(value).toLowerCase() === label)?.[0];
  const barcodeCol = findColumn('barcode')!;

  const locationCols: number[] = [];
  for (let col = firstCol; col <= lastCol; col++) {
    if (normalizeText(headers.get(col))) locationCols.push(col);
  }
  if (!locationCols.length) return null;

  const entries: ReservationData['entries'] = {};
  for (const [row, cells] of grid) {
    if (row <= headerRow) continue;
    const barcode = normalizeBarcode(cells.get(barcodeCol) ?? '');
    if (!barcode) continue;
    (entries[barcode] ??= []).push({
      values: locationCols.map((col) => parseQuantity(cells.get(col))),
    });
  }

  return {
    locations: locationCols.map((col) => normalizeText(headers.get(col))),
    entries,
  };
}

async function parseReservationFile(file: File): Promise<ReservationData> {
  const sheets = await readXlsxSheets(file);
  for (const sheet of sheets) {
    const parsed = parseReservationSheet(sheet);
    if (parsed) return { ...parsed, fileName: file.name, loadedAt: Date.now() };
  }
  throw new Error('Keine Spaltengruppe „RESERVATION => ÜBERNAHME" mit einer Spalte „Barcode" gefunden.');
}

function formatDateTime(timestamp: number) {
  return new Date(timestamp).toLocaleString('de-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Inline !important: ERP/Bootstrap CSS (e.g. `.btn { display: inline-block }`) beats the `hidden` attribute. */
function setVisible(element: HTMLElement, visible: boolean) {
  if (visible) element.style.removeProperty('display');
  else element.style.setProperty('display', 'none', 'important');
}

export class InventurReservationController {
  private data: ReservationData | null = null;
  private statusLabel: HTMLElement | null = null;
  private loadButton: HTMLButtonElement | null = null;
  private removeButton: HTMLButtonElement | null = null;
  private listening = false;
  private lastScan = { barcode: '', at: 0 };

  mount(wrapper: HTMLElement) {
    injectStyle(STYLE_ID, CSS);
    this.renderLoader(wrapper);
    void storage.getItem<ReservationData>(STORAGE_KEY).then((data) => {
      this.data = data;
      this.renderStatus();
    });
    storage.watch<ReservationData>(STORAGE_KEY, (data) => {
      this.data = data;
      if (!data) this.clearResults();
      this.renderStatus();
    });
    this.listenForScans();
  }

  private renderLoader(wrapper: HTMLElement) {
    // Inline, so it shares one line with the Einzelmodus switches (a sibling wrapper).
    wrapper.style.display = 'inline-block';
    wrapper.style.verticalAlign = 'middle';
    wrapper.style.margin = '6px 0';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    setVisible(fileInput, false);
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      fileInput.value = '';
      if (file) void this.loadFile(file);
    });

    this.loadButton = document.createElement('button');
    this.loadButton.type = 'button';
    this.loadButton.className = 'btn btn-sm btn-default';
    this.loadButton.innerHTML = '<i class="fa fa-file-excel-o"></i> Artikelreservation laden';
    this.loadButton.addEventListener('click', () => fileInput.click());

    this.removeButton = document.createElement('button');
    this.removeButton.type = 'button';
    this.removeButton.className = 'btn btn-sm btn-default';
    this.removeButton.addEventListener('click', () => void this.removeFile());

    // Only used for "reading …" and errors.
    this.statusLabel = document.createElement('small');
    this.statusLabel.style.cssText = 'margin-left: 8px;';

    wrapper.append(this.loadButton, this.removeButton, fileInput, this.statusLabel);
    this.renderStatus();
  }

  private renderStatus(message?: string, isError = false) {
    const data = this.data;
    if (this.loadButton) setVisible(this.loadButton, !data);
    if (this.removeButton) {
      setVisible(this.removeButton, !!data);
      this.removeButton.innerHTML = '<i class="fa fa-trash"></i> Artikelreservation entfernen';
      if (data) {
        const info = document.createElement('span');
        info.style.cssText = 'margin-left: 6px; opacity: .65;';
        info.textContent = `(${data.fileName} · ${Object.keys(data.entries).length} Barcodes · geladen ${formatDateTime(data.loadedAt)})`;
        this.removeButton.append(info);
      }
    }
    if (this.statusLabel) {
      setVisible(this.statusLabel, !!message);
      this.statusLabel.style.color = isError ? '#c0392b' : '#888';
      this.statusLabel.textContent = message ?? '';
    }
  }

  private async loadFile(file: File) {
    this.renderStatus(`${file.name} wird gelesen …`);
    try {
      const data = await parseReservationFile(file);
      await storage.setItem(STORAGE_KEY, data);
      this.data = data;
      this.renderStatus();
    } catch (error) {
      this.renderStatus(
        `${file.name}: ${error instanceof Error ? error.message : String(error)}`,
        true,
      );
    }
  }

  /** Without a file there is nothing to look up, so no boxes are shown at all. */
  private async removeFile() {
    await storage.removeItem(STORAGE_KEY);
    this.data = null;
    this.clearResults();
    this.renderStatus();
  }

  private clearResults() {
    document.getElementById(RESULT_CONTAINER_ID)?.remove();
  }

  /** Document-level delegation: the ERP may re-render the barcode input. */
  private listenForScans() {
    if (this.listening) return;
    this.listening = true;

    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Enter') this.handleScanEvent(event.target);
      },
      true,
    );
    document.addEventListener('change', (event) => this.handleScanEvent(event.target), true);
  }

  private handleScanEvent(target: EventTarget | null) {
    const data = this.data;
    if (!data) return;
    if (!(target instanceof HTMLInputElement) || target.id !== BARCODE_INPUT_ID) return;
    const barcode = normalizeBarcode(target.value);
    if (!barcode) return;

    // Enter usually fires keydown and change for the same scan; show it once.
    const now = Date.now();
    if (barcode === this.lastScan.barcode && now - this.lastScan.at < SAME_SCAN_DEBOUNCE_MS) return;
    this.lastScan = { barcode, at: now };

    this.showResult(data, barcode, normalizeText(target.value));
  }

  private getResultContainer() {
    const existing = document.getElementById(RESULT_CONTAINER_ID);
    if (existing) return existing;

    const container = document.createElement('div');
    container.id = RESULT_CONTAINER_ID;
    const panelBody = document.getElementById('btn_einbuchen')?.closest('.panel-body');
    const fallback = document.getElementById(BARCODE_INPUT_ID)?.closest('.panel-body');
    (panelBody ?? fallback ?? document.body).append(container);
    return container;
  }

  private buildResultSet(data: ReservationData, barcode: string, displayBarcode: string) {
    const set = document.createElement('div');
    set.className = 'cycle-ir-set';

    const addBoxes = (boxes: Array<{ text: string; kind: 'zero' | 'hit' | 'info' }>) => {
      const boxesEl = document.createElement('div');
      boxesEl.className = 'cycle-ir-boxes';
      for (const box of boxes) {
        const boxEl = document.createElement('span');
        boxEl.className = `cycle-ir-box cycle-ir-${box.kind}`;
        boxEl.textContent = box.text;
        boxesEl.append(boxEl);
      }
      set.append(boxesEl);
    };


    const entries = data.entries[barcode];
    if (!entries?.length) {
      addBoxes([{ text: `${displayBarcode} nicht in ${data.fileName} gefunden`, kind: 'info' }]);
      return set;
    }

    // A barcode on several rows gets one line of boxes per row.
    for (const entry of entries) {
      addBoxes(
        data.locations.map((location, index) => {
          const value = entry.values[index] ?? 0;
          return { text: `${location} = ${value}`, kind: value === 0 ? 'zero' : 'hit' };
        }),
      );
    }
    return set;
  }

  /** New boxes slide in from the left and push the previous ones out to the right. */
  private showResult(data: ReservationData, barcode: string, displayBarcode: string) {
    const container = this.getResultContainer();

    for (const old of Array.from(container.children) as HTMLElement[]) {
      if (old.classList.contains('cycle-ir-leaving')) continue;
      old.classList.add('cycle-ir-leaving');
      setTimeout(() => old.remove(), SLIDE_DURATION_MS);
    }

    container.append(this.buildResultSet(data, barcode, displayBarcode));
  }
}
