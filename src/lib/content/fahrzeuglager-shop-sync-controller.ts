import { storage } from 'wxt/utils/storage';

import { getSettings } from '../settings';
import { normalizeText } from '../text';
import { getColumnIndex } from './dom';

const BUTTON_ATTR = 'data-fahrzeuglager-shop-sync';
const PANEL_ATTR = 'data-fahrzeuglager-shop-sync-panel';
const SHOP_BUTTON_VALUE = 'In Shop aktualisieren';
const IDLE_LABEL = ` ${SHOP_BUTTON_VALUE}`;
const LOG_PREFIX = '[In Shop aktualisieren]';
const LIST_PATH = '/start.php';
const LIST_SEARCH = 'men_tool=fahrzeuglager';

const STATE_KEY = 'local:fahrzeuglagerShopSyncState';
const STOP_KEY = 'local:fahrzeuglagerShopSyncStop';
/** A run whose last step is older than this is considered abandoned and is not resumed. */
const STALE_AFTER_MS = 10 * 60_000;
/** Short pause before each click, so the user can follow along. */
const CLICK_DELAY_MS = 400;
const TABLE_DRAW_TIMEOUT_MS = 60_000;
/**
 * After a (re)load the list may be drawn more than once (saved state, column filters).
 * The table counts as settled once it has not changed for this long and DataTables'
 * "Bitte warten..." indicator is hidden.
 */
const TABLE_SETTLE_MS = 1500;
/** How long to wait for a toastr save confirmation that arrives after the page load (XHR). */
const TOASTR_TIMEOUT_MS = 15_000;
type RowResult = 'ok' | 'skipped' | 'failed';
type ToastrMessage = { type: 'success' | 'error' | 'warning' | 'info'; text: string };
type Bike = {
  /** edit_id, used internally only (never touch a bike twice); empty for unreadable rows. */
  id: string;
  artNr: string;
  marke: string;
  modell: string;
  /** Marke + Modell, for the panel and the console. */
  name: string;
};
type LogEntry = { time: string; kind: RowResult; bike: Bike; reason: string };

type Step = 'list' | 'edit' | 'afterUpdate';

type SyncState = {
  /** The list page (GET) to return to after each bike. */
  listUrl: string;
  step: Step;
  current: Bike | null;
  /** Bikes already handled (updated, skipped or failed) — never touched twice. */
  doneIds: string[];
  counts: { ok: number; skipped: number; failed: number };
  /** Shown in the result panel, which is rebuilt from it on every page load. */
  log: LogEntry[];
  updatedAt: number;
};

type RowInfo = {
  row: HTMLTableRowElement;
  editForm: HTMLFormElement;
  pencilButton: HTMLButtonElement;
  bike: Bike;
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fahrzeuglager: for every row whose "In Shop" basket is green, clicks the row's pencil,
 * clicks "In Shop aktualisieren" on the edit page that opens, returns to the list and
 * continues with the next bike / the next page — in the visible frame, like a user would.
 *
 * Every click loads a new page, so progress is kept in extension storage (`local:`) and
 * picked up by resume() on each page load. Which bikes are processed is up to the user's
 * list filter; the checks here only make sure nothing but the intended element is clicked:
 * - pencil: exactly the ERP's edit form of that row (see readRow)
 * - edit page: exactly one "In Shop aktualisieren" submit button, posting to the ERP itself
 * - pagination: only the enabled "Nächste" link of #lagerliste_table
 */
export class FahrzeuglagerShopSyncController {
  private label: Text | null = null;

  /** Toolbar button on the list page. */
  mount(wrapper: HTMLElement) {
    if (wrapper.querySelector(`[${BUTTON_ATTR}]`)) return;

    // Same placement as the "Etiketten drucken" button: a float:right sibling of the
    // toolbar forms in #hbreadcrumb.
    const hbreadcrumb = document.getElementById('hbreadcrumb');
    if (hbreadcrumb) hbreadcrumb.append(wrapper);
    wrapper.style.cssText = 'float: right; margin-left: 3px; margin-top: 3px;';

    const icon = document.createElement('i');
    icon.className = 'fa fa-refresh';
    this.label = document.createTextNode(IDLE_LABEL);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm btn-default';
    btn.setAttribute(BUTTON_ATTR, 'true');
    btn.append(icon, this.label);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      void this.handleStartClick();
    });
    wrapper.append(btn);

    void loadState().then((state) => {
      if (state) this.setLabel(' läuft …');
    });
  }

  /** Runs on every page load of the Fahrzeuglager frame; continues an active run. */
  async resume() {
    // Once per page load: a second, concurrent copy would work on a stale state.
    if (runActiveOnThisPage) return;
    runActiveOnThisPage = true;

    consoleLogEnabled = (await getSettings()).fahrzeuglagerShopSyncConsoleLog;
    const state = await loadState();
    if (!state) return;

    if (Date.now() - state.updatedAt > STALE_AFTER_MS) {
      log('warn', 'Abgebrochener Lauf gefunden (zu alt) – wird nicht fortgesetzt.');
      await clearState();
      return;
    }

    this.renderPanel(state);
    if (await storage.getItem<boolean>(STOP_KEY)) {
      await this.finish(state, 'Gestoppt');
      return;
    }

    const onListPage = this.getListTable() !== null;
    try {
      if (state.step === 'edit' && !onListPage) {
        await this.handleEditPage(state);
      } else if (state.step === 'afterUpdate' && !onListPage) {
        await this.handleAfterUpdate(state);
      } else if (onListPage) {
        if (state.step === 'afterUpdate' && state.current) {
          // The ERP answered "In Shop aktualisieren" with the list: its messages are here.
          await this.recordSaveResult(state);
        } else if (state.step === 'edit' && state.current) {
          this.record(
            state,
            'failed',
            state.current,
            'Bleistift geklickt, aber die Liste statt der Detailseite wurde geladen',
          );
          this.markCurrentDone(state);
        }
        await saveState(state);
        await this.handleListPage(state);
      } else {
        // Neither the expected page nor the list: stop rather than click anything.
        await this.finish(state, 'Abgebrochen (unerwartete Seite)');
      }
    } catch (error) {
      log('error', error);
      await this.finish(state, `Abgebrochen (${error instanceof Error ? error.message : error})`);
    }
  }

  private async handleStartClick() {
    if (await loadState()) {
      await storage.setItem(STOP_KEY, true);
      this.setLabel(' Wird gestoppt …');
      return;
    }

    if (!this.getListTable() || !this.isListPage(location)) {
      window.alert('Fahrzeuglager-Tabelle nicht gefunden.');
      return;
    }

    const maximum = this.maximumUpdateCount();
    const estimateText =
      maximum === null
        ? 'Anzahl unbekannt.'
        : `Mit dem aktuellen Filter werden maximal ${maximum} Fahrzeuge aktualisiert.`;
    const confirmed = window.confirm(
      `${estimateText}\n\n` +
        `Für jedes Fahrzeug mit grünem Warenkorb wird der Bleistift geöffnet und „${SHOP_BUTTON_VALUE}" geklickt, ` +
        'ab der aktuellen Seite bis zur letzten Seite.\n' +
        'Stoppen über den Button unten rechts.',
    );
    if (!confirmed) return;

    await storage.removeItem(STOP_KEY);
    const state: SyncState = {
      listUrl: location.href,
      step: 'list',
      current: null,
      doneIds: [],
      counts: { ok: 0, skipped: 0, failed: 0 },
      log: [],
      updatedAt: Date.now(),
    };
    await saveState(state);
    log('info', 'Start.');
    this.setLabel(' läuft …');
    runActiveOnThisPage = false; // the load-time resume() found no run and returned
    await this.resume();
  }

  /** Upper bound: remaining pages (current one included) × rows per page. */
  private maximumUpdateCount(): number | null {
    const info = normalizeText(document.getElementById('lagerliste_table_info')?.textContent);
    const match = info.match(/([\d'’.]+)\s+bis\s+([\d'’.]+)\s+von\s+([\d'’.]+)/);
    if (!match) return null;
    const [first, last, total] = match.slice(1).map((value) => Number(value.replace(/['’.]/g, '')));
    const pageLength =
      Number(document.querySelector<HTMLSelectElement>('select[name="lagerliste_table_length"]')?.value) ||
      last - first + 1;
    const remainingPages = Math.ceil((total - first + 1) / pageLength);
    return remainingPages * pageLength;
  }

  // ── List page ────────────────────────────────────────────────────────────

  private async handleListPage(state: SyncState) {
    const table = this.getListTable()!;
    await this.waitForTableRows(table);
    await this.waitForTableSettled(table);

    while (true) {
      if (await storage.getItem<boolean>(STOP_KEY)) {
        await this.finish(state, 'Gestoppt');
        return;
      }

      log(
        'info',
        `Liste: Seite ${this.getActivePageNumber()}, ${table.tBodies[0]?.rows.length ?? 0} Zeilen, ` +
          `„${normalizeText(document.getElementById('lagerliste_table_info')?.textContent)}"`,
      );
      const target = this.findNextTarget(table, state);
      await saveState(state); // persists rows skipped/failed while searching
      this.renderPanel(state);

      if (target) {
        state.step = 'edit';
        state.current = target.bike;
        await saveState(state);
        this.renderPanel(state);
        target.row.scrollIntoView({ block: 'center' });
        await delay(CLICK_DELAY_MS);
        target.pencilButton.click(); // page navigates; resume() continues on the edit page
        return;
      }

      const next = this.findNextPageLink();
      if (!next) {
        await this.finish(state, 'Fertig');
        return;
      }
      const page = this.getActivePageNumber();
      const firstRow = table.tBodies[0]?.rows[0] ?? null;
      await delay(CLICK_DELAY_MS);
      next.click();
      await this.waitForTableRedraw(table, firstRow);
      await this.waitForTableSettled(table);
      const newPage = this.getActivePageNumber();
      if (newPage !== page + 1) {
        throw new Error(`nach „Nächste" wird Seite ${newPage} statt ${page + 1} angezeigt`);
      }
    }
  }

  /** First row on this page not handled yet with a green basket; logs the others on the way. */
  private findNextTarget(table: HTMLTableElement, state: SyncState): RowInfo | null {
    for (const [index, row] of Array.from(table.tBodies[0]?.rows ?? []).entries()) {
      if (!row.querySelector('input[name="edit_id"]')) continue; // "Keine Daten" row etc.

      const info = this.readRow(table, row);
      if (typeof info === 'string') {
        const key = `row:${this.getActivePageNumber()}:${index}`;
        if (!state.doneIds.includes(key)) {
          state.doneIds.push(key);
          const page = this.getActivePageNumber();
          this.record(state, 'failed', this.unreadableRow(page, index), info);
        }
        continue;
      }
      if (state.doneIds.includes(info.bike.id)) continue;

      const basket = row.querySelector('i.show_in_shop_icon');
      if (!basket?.classList.contains('text-success')) {
        state.doneIds.push(info.bike.id);
        this.record(
          state,
          'skipped',
          info.bike,
          basket ? 'Warenkorb nicht grün' : 'kein Warenkorb-Symbol',
        );
        continue;
      }
      return info;
    }
    return null;
  }

  /**
   * The row's pencil form must look exactly like the ERP's edit form before it is clicked:
   * POST to the list page itself, carrying only edit_id (digits) and button=Edit, exactly one
   * submit button (the pencil), and edit_id must be the same bike as the row's basket icon.
   */
  private readRow(table: HTMLTableElement, row: HTMLTableRowElement): RowInfo | string {
    const editForm = row.querySelector<HTMLInputElement>('input[name="edit_id"]')?.form;
    if (!editForm) return 'kein Bearbeiten-Formular';

    if (editForm.method.toLowerCase() !== 'post') return 'Bearbeiten-Formular ist kein POST';
    if (!this.isListPage(new URL(editForm.action, location.href))) {
      return `Bearbeiten-Formular zeigt auf unerwartete Adresse (${editForm.action})`;
    }

    const fields = Array.from(editForm.elements).filter(
      (el): el is HTMLInputElement => el instanceof HTMLInputElement,
    );
    const fieldSummary = fields.map((f) => `${f.name}=${f.value}`).sort().join('&');
    const editId = fields.find((f) => f.name === 'edit_id')?.value ?? '';
    if (!/^\d+$/.test(editId) || fieldSummary !== `button=Edit&edit_id=${editId}`) {
      return `Bearbeiten-Formular unerwartet (${fieldSummary})`;
    }

    const submitButtons = Array.from(
      editForm.querySelectorAll<HTMLButtonElement>('button[type="submit"]'),
    );
    if (submitButtons.length !== 1 || !submitButtons[0].querySelector('i.fa-pencil')) {
      return 'Bleistift-Button nicht eindeutig';
    }

    const basketId = row.querySelector<HTMLElement>('i.show_in_shop_icon')?.dataset.id;
    if (basketId !== undefined && basketId !== editId) {
      return `ID passt nicht (Formular ${editId}, Warenkorb ${basketId})`;
    }

    return {
      row,
      editForm,
      pencilButton: submitButtons[0],
      bike: this.describeRow(table, row, editId),
    };
  }

  // ── Edit page ────────────────────────────────────────────────────────────

  private async handleEditPage(state: SyncState) {
    const current = state.current!;
    const shopButtons = this.findShopButtons(document);

    let problem: { kind: 'skipped' | 'failed'; reason: string } | null = null;
    if (shopButtons.length === 0) {
      problem = { kind: 'skipped', reason: `kein „${SHOP_BUTTON_VALUE}"-Button` };
    } else if (shopButtons.length > 1) {
      problem = { kind: 'failed', reason: `${shopButtons.length} „${SHOP_BUTTON_VALUE}"-Buttons gefunden` };
    } else {
      const form = shopButtons[0].form;
      if (!form) {
        problem = { kind: 'failed', reason: 'Button ohne Formular' };
      } else if (new URL(form.action, location.href).origin !== location.origin) {
        problem = { kind: 'failed', reason: `Formular sendet an fremde Adresse (${form.action})` };
      } else if (!form.noValidate && !shopButtons[0].formNoValidate && !form.checkValidity()) {
        // The browser would block a manual click too (validation bubble), so don't click.
        const invalid = Array.from(
          form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(':invalid'),
        )
          .filter((field) => field.name || field.id)
          .map(
            (field) => `${field.name || field.id} = „${field.value}" (${field.validationMessage})`,
          );
        problem = { kind: 'failed', reason: `Formular ungültig: ${invalid.join('; ') || 'unbekannt'}` };
      }
    }

    if (problem) {
      this.record(state, problem.kind, current, problem.reason);
      await this.backToList(state);
      return;
    }

    state.step = 'afterUpdate';
    await saveState(state);
    shopButtons[0].scrollIntoView({ block: 'center' });
    await delay(CLICK_DELAY_MS);
    shopButtons[0].click(); // page navigates; resume() continues in handleAfterUpdate
  }

  /**
   * The ERP reports the save result as toastr messages: either an inline script on the page
   * after the POST (`toastr.error(...)` in $(document).ready) or later from an XHR.
   * Only an explicit success message counts as updated.
   */
  private async handleAfterUpdate(state: SyncState) {
    await this.recordSaveResult(state);
    await this.backToList(state);
  }

  /** Records the outcome of the current bike's save from the ERP's messages on this page. */
  private async recordSaveResult(state: SyncState) {
    const current = state.current!;
    const found = [...this.readToastrScripts(), ...this.readToastrElements()];
    // The same message usually shows up twice: in the inline script and as the rendered toast.
    const unique = (messages: ToastrMessage[]) =>
      messages.filter(
        (m, i) => messages.findIndex((o) => o.type === m.type && o.text === m.text) === i,
      );
    const result = unique(found.length > 0 ? found : await this.waitForToastr());

    const alert = normalizeText(document.querySelector('.alert-danger')?.textContent);
    // Every message of this save goes into the log, in order; the types decide the status.
    const allMessages = [...result.map((m) => m.text), alert].filter(Boolean).join('; ');

    if (result.some((m) => m.type === 'error' || m.type === 'warning') || alert) {
      this.record(state, 'failed', current, allMessages);
    } else if (result.some((m) => m.type === 'success')) {
      this.record(state, 'ok', current, allMessages);
    } else {
      const details = allMessages ? ` (${allMessages})` : '';
      this.record(state, 'failed', current, `keine Bestätigung erhalten${details}`);
    }
    this.markCurrentDone(state);
  }

  private markCurrentDone(state: SyncState) {
    if (state.current) state.doneIds.push(state.current.id);
    state.current = null;
    state.step = 'list';
  }

  /** toastr calls in the page's inline scripts, e.g. toastr.error(`<strong>Fehler: </strong> …`). */
  private readToastrScripts(): ToastrMessage[] {
    const pattern = /toastr\.(success|error|warning|info)\(\s*(`|'|")([\s\S]*?)\2\s*[,)]/g;
    return Array.from(document.querySelectorAll('script:not([src])')).flatMap((script) =>
      Array.from((script.textContent ?? '').matchAll(pattern), (match) => ({
        type: match[1] as ToastrMessage['type'],
        text: stripHtml(match[3]),
      })),
    );
  }

  /** Toasts already shown by toastr (#toast-container .toast-success / -error / …). */
  private readToastrElements(): ToastrMessage[] {
    return Array.from(document.querySelectorAll<HTMLElement>('#toast-container .toast')).flatMap(
      (toast) => {
        const type = (['success', 'error', 'warning', 'info'] as const).find((t) =>
          toast.classList.contains(`toast-${t}`),
        );
        if (!type) return [];
        const text = normalizeText(toast.querySelector('.toast-message')?.textContent ?? toast.textContent);
        return [{ type, text }];
      },
    );
  }

  /** Waits for a toast triggered later (XHR); resolves with [] after TOASTR_TIMEOUT_MS. */
  private waitForToastr() {
    return new Promise<ToastrMessage[]>((resolve) => {
      const check = () => {
        const messages = this.readToastrElements();
        if (messages.length === 0) return;
        observer.disconnect();
        clearTimeout(timer);
        resolve(messages);
      };
      // toastr appends #toast-container to <body> and the toasts into it.
      const observer = new MutationObserver(check);
      observer.observe(document.body, { childList: true, subtree: true });
      const timer = setTimeout(() => {
        observer.disconnect();
        resolve([]);
      }, TOASTR_TIMEOUT_MS);
      check();
    });
  }


  private async backToList(state: SyncState) {
    this.markCurrentDone(state);
    await saveState(state);
    await delay(CLICK_DELAY_MS);
    // Reload the list (GET). DataTables' saved state restores filter and page.
    // history.back() would land on a POST page and trigger a resubmit prompt.
    location.assign(state.listUrl);
  }

  private findShopButtons(doc: Document) {
    return Array.from(
      doc.querySelectorAll<HTMLButtonElement>('button[type="submit"][name="button"]'),
    ).filter(
      (button) =>
        button.value === SHOP_BUTTON_VALUE && normalizeText(button.textContent) === SHOP_BUTTON_VALUE,
    );
  }

  // ── Logging, finishing, banner ───────────────────────────────────────────

  private record(state: SyncState, kind: RowResult, bike: Bike, reason = '') {
    const name = bikeLabel(bike);
    state.counts[kind]++;
    state.log.push({ time: new Date().toISOString(), kind, bike, reason });
    const line =
      kind === 'ok'
        ? `✓ ${name}: aktualisiert`
        : kind === 'skipped'
          ? `– ${name}: übersprungen (${reason})`
          : `✗ ${name}: fehlgeschlagen (${reason})`;
    if (kind === 'failed') log('error', line);
    else log('info', line);
  }

  private async finish(state: SyncState, outcome: string) {
    await clearState();
    const { ok, skipped, failed } = state.counts;
    log('info',
      `${outcome}: ${ok} aktualisiert, ${skipped} übersprungen, ${failed} fehlgeschlagen.`,
    );
    this.setLabel(IDLE_LABEL);
    state.current = null;
    this.renderPanel(state, outcome);
  }

  /**
   * Result panel (bottom right): progress and a stop button while running, then the final
   * outcome. Collapsible sections per result. Closed only by its × button, never automatically.
   * While a run is active it is rebuilt from the stored state on every page load.
   */
  private renderPanel(state: SyncState, finishedOutcome?: string) {
    const doc = getPanelDocument();
    let panel = doc.querySelector<HTMLElement>(`[${PANEL_ATTR}]`);
    // Keep the user's expanded/collapsed choice across re-renders on the same page.
    const openSections = new Map<string, boolean>();
    panel?.querySelectorAll<HTMLDetailsElement>('details[data-kind]').forEach((details) => {
      openSections.set(details.dataset.kind!, details.open);
    });

    if (!panel) {
      panel = doc.createElement('div');
      panel.setAttribute(PANEL_ATTR, 'true');
      panel.style.cssText =
        'position: fixed; right: 16px; bottom: 16px; z-index: 100000; width: 440px; ' +
        'max-width: calc(100vw - 32px); max-height: 60vh; overflow: auto; padding: 10px 12px; ' +
        'background: #fff; border: 1px solid #ccc; border-radius: 4px; ' +
        'box-shadow: 0 2px 10px rgba(0,0,0,.25); font: 13px/1.4 "Helvetica Neue", Helvetica, Arial, sans-serif; ' +
        'color: #333; text-align: left;';
      doc.body.append(panel);
    }
    panel.replaceChildren();

    // Header: title, close icon
    const header = doc.createElement('div');
    header.style.cssText = 'display: flex; align-items: center; gap: 8px; margin-bottom: 6px;';
    const title = doc.createElement('strong');
    title.style.flex = '1';
    title.textContent = SHOP_BUTTON_VALUE;
    const close = doc.createElement('button');
    close.type = 'button';
    close.style.cssText =
      'border: 0; background: none; font-size: 20px; line-height: 1; cursor: pointer; color: #666; padding: 0 2px;';
    close.title = 'Schliessen';
    close.setAttribute('aria-label', 'Schliessen');
    close.textContent = '×';
    close.addEventListener('click', () => panel!.remove());
    header.append(title, close);

    // Status line, plus stop button while running
    const status = doc.createElement('div');
    status.style.cssText = 'display: flex; align-items: center; gap: 8px; margin-bottom: 6px;';
    const statusText = doc.createElement('span');
    statusText.style.flex = '1';
    const { ok, skipped, failed } = state.counts;
    const totals = `${ok} aktualisiert, ${failed} fehlgeschlagen, ${skipped} übersprungen`;
    statusText.textContent = finishedOutcome
      ? `${finishedOutcome}: ${totals}`
      : `Läuft${state.current ? `: ${bikeLabel(state.current)}` : ' …'}`;
    status.append(statusText);
    if (!finishedOutcome) {
      const stop = doc.createElement('button');
      stop.type = 'button';
      stop.style.cssText = buttonStyle('#d9534f', '#d43f3a', '#fff');
      stop.textContent = 'Stopp';
      stop.addEventListener('click', () => {
        void storage.setItem(STOP_KEY, true);
        stop.disabled = true;
        stop.textContent = 'Wird gestoppt …';
      });
      status.append(stop);
    }

    const sections = (
      [
        { kind: 'failed', label: 'Fehlgeschlagen', color: '#a94442', openByDefault: true },
        { kind: 'ok', label: 'Aktualisiert', color: '#3c763d', openByDefault: false },
        { kind: 'skipped', label: 'Übersprungen', color: '#777', openByDefault: false },
      ] as const
    ).map(({ kind, label, color, openByDefault }) => {
      const entries = state.log.filter((entry) => entry.kind === kind);
      const details = doc.createElement('details');
      details.dataset.kind = kind;
      details.open = openSections.get(kind) ?? (openByDefault && entries.length > 0);
      details.style.marginTop = '4px';
      const summary = doc.createElement('summary');
      summary.style.cssText = `cursor: pointer; font-weight: bold; color: ${color};`;
      summary.textContent = `${label} (${entries.length})`;
      const list = doc.createElement('ul');
      list.style.cssText = 'margin: 4px 0 4px 0; padding-left: 18px;';
      for (const entry of entries) {
        const item = doc.createElement('li');
        const label = bikeLabel(entry.bike);
        item.textContent = entry.reason ? `${label} — ${entry.reason}` : label;
        list.append(item);
      }
      details.append(summary, list);
      return details;
    });

    const download = doc.createElement('button');
    download.type = 'button';
    download.style.cssText = `${buttonStyle('#fff', '#ccc', '#333')} margin-top: 8px;`;
    download.disabled = state.log.length === 0;
    download.textContent = '⬇ Protokoll als CSV herunterladen';
    download.addEventListener('click', () => downloadCsv(state.log));

    panel.append(header, status, ...sections, download);
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private getListTable() {
    return document.querySelector<HTMLTableElement>('#lagerliste_table');
  }

  private isListPage(url: URL | Location) {
    return (
      url.origin === location.origin && url.pathname === LIST_PATH && url.search.includes(LIST_SEARCH)
    );
  }

  /** Only the enabled DataTables "Nächste" link of #lagerliste_table. */
  private findNextPageLink() {
    const next = document.getElementById('lagerliste_table_next');
    if (!next || !next.classList.contains('next') || next.classList.contains('disabled')) return null;
    const link = next.querySelector<HTMLAnchorElement>(':scope > a');
    if (!link || normalizeText(link.textContent) !== 'Nächste') return null;
    return link;
  }

  private getActivePageNumber() {
    const active = document.querySelector('#lagerliste_table_paginate li.paginate_button.active');
    return Number(normalizeText(active?.textContent)) || 0;
  }

  /** The table is filled by an AJAX call after page load; wait for its first draw. */
  private waitForTableRows(table: HTMLTableElement) {
    const isDrawn = () =>
      table.querySelector('tbody input[name="edit_id"], tbody td.dataTables_empty') !== null;
    return this.waitForTable(table, isDrawn, 'Tabelle wurde nicht geladen');
  }

  /** Resolves once the table has not changed for TABLE_SETTLE_MS and is not loading. */
  private waitForTableSettled(table: HTMLTableElement) {
    const wrapper = table.closest('.dataTables_wrapper') ?? table;
    const isLoading = () => {
      const processing = document.getElementById('lagerliste_table_processing');
      return processing !== null && getComputedStyle(processing).display !== 'none';
    };
    return new Promise<void>((resolve, reject) => {
      let quietTimer: ReturnType<typeof setTimeout>;
      const done = () => {
        if (isLoading()) {
          restartQuietTimer(); // still loading: keep waiting for the next quiet period
          return;
        }
        observer.disconnect();
        clearTimeout(timeout);
        resolve();
      };
      const restartQuietTimer = () => {
        clearTimeout(quietTimer);
        quietTimer = setTimeout(done, TABLE_SETTLE_MS);
      };
      const observer = new MutationObserver(restartQuietTimer);
      const timeout = setTimeout(() => {
        observer.disconnect();
        clearTimeout(quietTimer);
        reject(new Error('Tabelle kommt nicht zur Ruhe'));
      }, TABLE_DRAW_TIMEOUT_MS);
      observer.observe(wrapper, { childList: true, subtree: true, attributes: true, characterData: true });
      restartQuietTimer();
    });
  }

  /** Resolves once DataTables has replaced the previous page's rows. */
  private waitForTableRedraw(table: HTMLTableElement, previousFirstRow: HTMLTableRowElement | null) {
    const isRedrawn = () =>
      (!previousFirstRow || !previousFirstRow.isConnected) && (table.tBodies[0]?.rows.length ?? 0) > 0;
    return this.waitForTable(table, isRedrawn, 'nächste Seite wurde nicht geladen');
  }

  private waitForTable(table: HTMLTableElement, isReady: () => boolean, timeoutMessage: string) {
    return new Promise<void>((resolve, reject) => {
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
        reject(new Error(timeoutMessage));
      }, TABLE_DRAW_TIMEOUT_MS);
      observer.observe(table, { childList: true, subtree: true });
    });
  }

  private describeRow(table: HTMLTableElement, row: HTMLTableRowElement, editId: string): Bike {
    const cell = (label: string, fallbackIndex: number) => {
      const index = getColumnIndex(table, label);
      return row.cells[index === -1 ? fallbackIndex : index] as HTMLElement | undefined;
    };
    const marke = normalizeText(cell('Marke', 2)?.textContent);
    const modell = normalizeText(cell('Modell', 3)?.textContent);
    // First line only: a variant-group badge (e.g. "G-84850") may follow below the number.
    const artNr = normalizeText(cell('Art. Nr.', 0)?.innerText.split('\n')[0]);
    return { id: editId, artNr, marke, modell, name: [marke, modell].filter(Boolean).join(' ') };
  }

  private unreadableRow(page: number, index: number): Bike {
    return { id: '', artNr: '', marke: '', modell: '', name: `Seite ${page}, Zeile ${index + 1}` };
  }

  private setLabel(text: string) {
    if (this.label && this.label.data !== text) this.label.data = text;
  }
}

function loadState() {
  return storage.getItem<SyncState>(STATE_KEY);
}

function saveState(state: SyncState) {
  state.updatedAt = Date.now();
  return storage.setItem<SyncState>(STATE_KEY, state);
}

async function clearState() {
  await storage.removeItem(STATE_KEY);
  await storage.removeItem(STOP_KEY);
}

const RESULT_LABELS: Record<RowResult, string> = {
  ok: 'aktualisiert',
  failed: 'fehlgeschlagen',
  skipped: 'übersprungen',
};

/** Semicolon-separated with a UTF-8 BOM, so Excel (de-CH) opens it with columns and umlauts intact. */
function downloadCsv(log: LogEntry[]) {
  const header = ['Zeit', 'Ergebnis', 'Grund', 'Art. Nr.', 'Marke', 'Modell'];
  const rows = log.map(({ time, kind, reason, bike }) => [
    formatLocalTime(new Date(time)),
    RESULT_LABELS[kind],
    reason,
    bike.artNr,
    // Unreadable rows have no Marke/Modell; their "Seite x, Zeile y" label goes here instead.
    bike.marke || (bike.id ? '' : bike.name),
    bike.modell,
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(';'))
    .join('\r\n');

  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `in-shop-aktualisieren-${formatLocalTime(new Date()).replace(/[: ]/g, '-')}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "2026-12-09 11:18:01" in local time. */
function formatLocalTime(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/** "Marke Modell X (Art. Nr. 12345)" */
function bikeLabel(bike: Bike) {
  return bike.artNr ? `${bike.name} (Art. Nr. ${bike.artNr})` : bike.name;
}

/** Console output only when enabled in the settings (read on every page load in resume()). */
let consoleLogEnabled = false;

function log(level: 'info' | 'warn' | 'error', ...args: unknown[]) {
  if (consoleLogEnabled) console[level](LOG_PREFIX, ...args);
}

/**
 * The Fahrzeuglager frame is stretched to its full content height by the ERP, so
 * `position: fixed` inside it sticks to the bottom of the long page, not the screen.
 * Render the panel in the surrounding ERP page instead (same origin), which also keeps it
 * in place while the frame navigates. Falls back to the frame's own document.
 */
function getPanelDocument(): Document {
  try {
    if (window.top && window.top !== window && window.top.location.origin === location.origin) {
      return window.top.document;
    }
  } catch {
    // cross-origin top window: not accessible
  }
  return document;
}

function buttonStyle(background: string, border: string, color: string) {
  return (
    `background: ${background}; border: 1px solid ${border}; color: ${color}; ` +
    'border-radius: 3px; padding: 1px 6px; font-size: 12px; line-height: 1.5; cursor: pointer;'
  );
}

/** Text of an HTML snippet; DOMParser documents are inert (no scripts, no image loads). */
function stripHtml(html: string) {
  return normalizeText(new DOMParser().parseFromString(html, 'text/html').body.textContent);
}

/** Set once resume() has taken over this page, so it never runs twice concurrently. */
let runActiveOnThisPage = false;
