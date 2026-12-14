import { normalizeText } from '../text';
import { ZipWriter } from '../zip-writer';
import { getColumnIndex } from './dom';
import { type DownloadProgress, RechnungenDownloadPanel } from './rechnungen-download-panel';

const BUTTON_ATTR = 'data-rechnungen-download-all';
const TABLE_ID = 'overview_rechnungen';
const LOG_PREFIX = '[Alle Rechnungen herunterladen]';
/** Pause between two documents, so the ERP is not flooded with requests. */
const ROW_DELAY_MS = 300;
const TABLE_TIMEOUT_MS = 60_000;
/** The table counts as settled once it has not changed for this long and is not loading. */
const TABLE_SETTLE_MS = 800;

type Doc = { fileId: string; belegNr: string };

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Office > Rechnungen: downloads the PDF of every row of #overview_rechnungen, page by page.
 *
 * Per row this does what a user would do — submit the row's "doc" form (file_id, button=doc)
 * and click "Dokument herunterladen" on the page that opens — but via fetch(), so the list
 * stays on screen and the pagination does not have to be restored after every document.
 * Pagination uses only the table's own enabled "Nächste" link; the user's filter applies.
 * All PDFs are collected into one ZIP, saved at the end (also after a stop or an error,
 * with whatever was collected): "YYYY.MM.DD HH:mm - Rechnungen - <Mandant>.zip".
 */
export class RechnungenDownloadAllController {
  private running = false;
  private stopRequested = false;

  mount(wrapper: HTMLElement) {
    if (wrapper.querySelector(`[${BUTTON_ATTR}]`)) return;

    // float:right siblings in #hbreadcrumb render in reverse DOM order, so appending
    // last makes this the leftmost (first) button of the toolbar.
    const hbreadcrumb = document.getElementById('hbreadcrumb');
    if (hbreadcrumb) hbreadcrumb.append(wrapper);
    wrapper.style.cssText = 'float: right; margin-left: 3px; margin-top: 3px;';

    const icon = document.createElement('i');
    icon.className = 'fa fa-download';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm btn-default';
    btn.setAttribute(BUTTON_ATTR, 'true');
    btn.append(icon, ' Alle Rechnungen herunterladen');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      // Progress and the stop button are in the panel; a second run is not started.
      if (!this.running) void this.run();
    });
    wrapper.append(btn);
  }

  private async run() {
    const table = document.getElementById(TABLE_ID) as HTMLTableElement | null;
    if (!table) {
      window.alert('Rechnungstabelle nicht gefunden.');
      return;
    }

    const total = this.getTotalEntries();
    const confirmed = window.confirm(
      `${total !== null ? `${total} Belege` : 'Alle Belege'} (aktueller Filter, alle Seiten ab Seite 1) ` +
        'als PDF herunterladen und als eine ZIP-Datei speichern?\n\n' +
        'Zum Abbrechen während des Downloads im Fortschrittsfenster unten rechts auf „Stopp" klicken; ' +
        'die bis dahin geladenen PDFs werden trotzdem als ZIP gespeichert.',
    );
    if (!confirmed) return;

    // Taken at the start, so the name matches when the export was made.
    const zipName = this.buildZipName(new Date());
    const zip = new ZipWriter();
    this.running = true;
    this.stopRequested = false;
    const panel = new RechnungenDownloadPanel(() => {
      this.stopRequested = true;
    });
    const done = new Set<string>();
    const progress: DownloadProgress = {
      handled: 0,
      total,
      saved: 0,
      failed: [],
      page: 1,
      pageCount: null,
      current: 'Seite 1 wird geladen …',
    };
    const update = (current: string) => {
      progress.current = current;
      progress.page = this.getActivePageNumber() || progress.page;
      progress.pageCount = this.getPageCount() ?? progress.pageCount;
      panel.showProgress(progress);
    };
    // Leaving the list (menu click, reload) ends the content script mid-run; the panel lives
    // in the outer page, so mark it as aborted instead of leaving a stale "running" state.
    const onPageHide = () =>
      panel.showResult('Abgebrochen: die Rechnungsliste wurde verlassen.', ['Es wurde keine ZIP-Datei gespeichert.'], progress.failed);
    window.addEventListener('pagehide', onPageHide);
    let fatal: string | null = null;

    try {
      update('Seite 1 wird geladen …');
      await this.goToFirstPage(table);

      for (;;) {
        for (const doc of this.readRows(table)) {
          if (this.stopRequested) break;
          if (done.has(doc.fileId)) continue;
          done.add(doc.fileId);
          update(`Lade ${doc.belegNr || `Beleg ${doc.fileId}`} …`);
          try {
            await zip.add(this.buildFilename(doc), await this.fetchPdf(doc));
            progress.saved++;
          } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            console.warn(LOG_PREFIX, doc.belegNr || doc.fileId, reason);
            progress.failed.push(`${doc.belegNr || doc.fileId}: ${reason}`);
          }
          progress.handled++;
          await delay(ROW_DELAY_MS);
        }
        if (this.stopRequested) break;

        const next = this.findNextPageLink();
        if (!next) break;
        update('Nächste Seite wird geladen …');
        const firstRow = table.tBodies[0]?.rows[0] ?? null;
        next.click();
        await this.waitForRedraw(table, firstRow);
        await this.waitForSettled(table);
      }
    } catch (error) {
      fatal = error instanceof Error ? error.message : String(error);
      console.error(LOG_PREFIX, fatal);
    }

    if (zip.size > 0) {
      update('ZIP-Datei wird erstellt …');
      this.saveBlob(zip.toBlob(), zipName);
    }
    window.removeEventListener('pagehide', onPageHide);
    this.running = false;

    const lines = [
      zip.size > 0 ? `${progress.saved} PDF(s) gespeichert in:\n${zipName}` : 'Keine PDFs heruntergeladen.',
    ];
    if (fatal) lines.push(`Fehler: ${fatal}`);
    panel.showResult(
      this.stopRequested ? 'Download gestoppt.' : fatal ? 'Download abgebrochen.' : 'Download abgeschlossen.',
      lines,
      progress.failed,
    );
  }

  /** Fetches the document page of one row, then the PDF behind its "Dokument herunterladen" link. */
  private async fetchPdf(doc: Doc): Promise<Blob> {
    const body = new URLSearchParams({ file_id: doc.fileId, button: 'doc' });
    const pageResponse = await fetch(location.href, { method: 'POST', body, credentials: 'include' });
    if (!pageResponse.ok) throw new Error(`Dokumentseite: HTTP ${pageResponse.status}`);

    const html = await pageResponse.text();
    const page = new DOMParser().parseFromString(html, 'text/html');
    const link = page.querySelector<HTMLAnchorElement>(
      'a[download][title="Dokument herunterladen"], a[download].bill-print-download-icon-btn',
    );
    const href = link?.getAttribute('href');
    if (!href) throw new Error('Link „Dokument herunterladen" nicht gefunden');

    const pdfUrl = new URL(href, location.href);
    if (pdfUrl.origin !== location.origin) throw new Error('Download-Link zeigt nicht auf das ERP');

    const pdfResponse = await fetch(pdfUrl, { credentials: 'include' });
    if (!pdfResponse.ok) throw new Error(`PDF: HTTP ${pdfResponse.status}`);
    const blob = await pdfResponse.blob();
    const head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
    if (String.fromCharCode(...head) !== '%PDF-') throw new Error('Antwort ist kein PDF');
    return blob;
  }

  private saveBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    // Revoking right away can cancel the download before Chrome has read the blob.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  /** "2026.12.14 09:05 - Rechnungen - 1234 _ Muster Filiale _ Muster AG.zip" */
  private buildZipName(now: Date) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp =
      `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())} ` +
      `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    return `${stamp} - Rechnungen - ${this.getMandant()}.zip`;
  }

  /**
   * The current location from the top bar of the ERP shell (outside this iframe), e.g.
   * "1234 | Muster Filiale | Muster AG", with characters not allowed in Windows/Unix
   * file names replaced by "_".
   */
  private getMandant() {
    let text = '';
    try {
      const trigger = window.top?.document.querySelector('[data-cy="topbar-location-switch"]');
      text = normalizeText(trigger?.querySelector('.btn-content > div')?.textContent);
    } catch {
      // Cross-origin top frame: fall back below.
    }
    const safe = text.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '');
    return safe || 'Unbekannter Mandant';
  }

  private buildFilename(doc: Doc) {
    const name = doc.belegNr.replace(/[^\w.-]+/g, '_') || `beleg-${doc.fileId}`;
    return `${name}.pdf`;
  }

  private readRows(table: HTMLTableElement): Doc[] {
    const belegIndex = getColumnIndex(table, 'Beleg-Nr.');
    return Array.from(table.tBodies[0]?.rows ?? []).flatMap((row) => {
      const form = Array.from(row.querySelectorAll('form')).find(
        (f) => f.querySelector<HTMLInputElement>('input[name="button"]')?.value === 'doc',
      );
      const fileId = form?.querySelector<HTMLInputElement>('input[name="file_id"]')?.value.trim();
      if (!fileId) return [];
      const belegNr = normalizeText(row.cells[belegIndex === -1 ? 0 : belegIndex]?.textContent);
      return [{ fileId, belegNr }];
    });
  }

  /** "Einträge 1 bis 25 von 3'075" → 3075; null when not shown. */
  private getTotalEntries(): number | null {
    const info = normalizeText(document.getElementById(`${TABLE_ID}_info`)?.textContent);
    const match = info.match(/von\s+([\d'’.,\s]+)/i);
    if (!match) return null;
    const n = Number(match[1].replace(/\D/g, ''));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  private async goToFirstPage(table: HTMLTableElement) {
    const previous = document.getElementById(`${TABLE_ID}_previous`);
    if (!previous || previous.classList.contains('disabled')) return;
    const first = Array.from(
      document.querySelectorAll<HTMLAnchorElement>(`#${TABLE_ID}_paginate li.paginate_button > a`),
    ).find((a) => normalizeText(a.textContent) === '1');
    if (!first) throw new Error('Seite 1 nicht gefunden');
    const firstRow = table.tBodies[0]?.rows[0] ?? null;
    first.click();
    await this.waitForRedraw(table, firstRow);
    await this.waitForSettled(table);
  }

  private getActivePageNumber() {
    const active = document.querySelector(`#${TABLE_ID}_paginate li.paginate_button.active`);
    return Number(normalizeText(active?.textContent)) || 0;
  }

  /** Highest page number in the pagination (the last page is always listed). */
  private getPageCount(): number | null {
    const numbers = Array.from(
      document.querySelectorAll(`#${TABLE_ID}_paginate li.paginate_button`),
      (li) => Number(normalizeText(li.textContent)),
    ).filter((n) => Number.isInteger(n) && n > 0);
    return numbers.length > 0 ? Math.max(...numbers) : null;
  }

  /** Only the enabled DataTables "Nächste" link of #overview_rechnungen. */
  private findNextPageLink() {
    const next = document.getElementById(`${TABLE_ID}_next`);
    if (!next || next.classList.contains('disabled')) return null;
    return next.querySelector<HTMLAnchorElement>(':scope > a');
  }

  /** Resolves once DataTables has replaced the previous page's rows. */
  private waitForRedraw(table: HTMLTableElement, previousFirstRow: HTMLTableRowElement | null) {
    return new Promise<void>((resolve, reject) => {
      const isReady = () =>
        (!previousFirstRow || !previousFirstRow.isConnected) && (table.tBodies[0]?.rows.length ?? 0) > 0;
      if (isReady()) {
        resolve();
        return;
      }
      const observer = new MutationObserver(() => {
        if (!isReady()) return;
        observer.disconnect();
        clearTimeout(timer);
        resolve();
      });
      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error('nächste Seite wurde nicht geladen'));
      }, TABLE_TIMEOUT_MS);
      observer.observe(table, { childList: true, subtree: true });
    });
  }

  /** Resolves once the table has not changed for TABLE_SETTLE_MS and is not loading. */
  private waitForSettled(table: HTMLTableElement) {
    const wrapper = table.closest('.dataTables_wrapper') ?? table;
    const isLoading = () => {
      const processing = document.getElementById(`${TABLE_ID}_processing`);
      return processing !== null && getComputedStyle(processing).display !== 'none';
    };
    return new Promise<void>((resolve, reject) => {
      let quietTimer: ReturnType<typeof setTimeout>;
      const restartQuietTimer = () => {
        clearTimeout(quietTimer);
        quietTimer = setTimeout(() => {
          if (isLoading()) {
            restartQuietTimer();
            return;
          }
          observer.disconnect();
          clearTimeout(timeout);
          resolve();
        }, TABLE_SETTLE_MS);
      };
      const observer = new MutationObserver(restartQuietTimer);
      const timeout = setTimeout(() => {
        observer.disconnect();
        clearTimeout(quietTimer);
        reject(new Error('Tabelle kommt nicht zur Ruhe'));
      }, TABLE_TIMEOUT_MS);
      observer.observe(wrapper, { childList: true, subtree: true, attributes: true, characterData: true });
      restartQuietTimer();
    });
  }
}
