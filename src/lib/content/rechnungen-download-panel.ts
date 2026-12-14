const PANEL_ATTR = 'data-rechnungen-download-all-panel';
const TITLE = 'Alle Rechnungen herunterladen';

export type DownloadProgress = {
  /** Documents handled so far (saved + failed). */
  handled: number;
  total: number | null;
  saved: number;
  failed: string[];
  page: number;
  pageCount: number | null;
  /** What is happening right now, e.g. "R-3491-17898" or "Nächste Seite wird geladen …". */
  current: string;
};

/**
 * Progress panel pinned to the bottom right of the screen while "Alle Rechnungen
 * herunterladen" runs, then the result until closed.
 *
 * The Rechnungen frame is stretched to its full content height by the ERP, so
 * `position: fixed` inside it would stick to the bottom of the long page, not the screen.
 * The panel is therefore rendered in the surrounding ERP page (same origin).
 */
export class RechnungenDownloadPanel {
  private readonly doc = getPanelDocument();
  private panel: HTMLElement | null = null;

  constructor(private readonly onStop: () => void) {}

  showProgress(progress: DownloadProgress) {
    const panel = this.reset();
    const { doc } = this;

    const status = doc.createElement('div');
    status.style.cssText = 'display: flex; align-items: center; gap: 8px; margin-bottom: 6px;';
    const text = doc.createElement('span');
    text.style.flex = '1';
    text.textContent =
      `Beleg ${progress.handled}${progress.total !== null ? ` / ${progress.total}` : ''}` +
      ` · Seite ${progress.page}${progress.pageCount !== null ? ` / ${progress.pageCount}` : ''}`;
    const stop = doc.createElement('button');
    stop.type = 'button';
    stop.style.cssText = buttonStyle('#d9534f', '#d43f3a', '#fff');
    stop.textContent = 'Stopp';
    stop.addEventListener('click', () => {
      stop.disabled = true;
      stop.textContent = 'Wird gestoppt …';
      this.onStop();
    });
    status.append(text, stop);

    const bar = doc.createElement('div');
    bar.style.cssText = 'height: 8px; background: #eee; border-radius: 4px; overflow: hidden;';
    const fill = doc.createElement('div');
    const ratio = progress.total ? Math.min(1, progress.handled / progress.total) : 0;
    fill.style.cssText = `height: 100%; width: ${(ratio * 100).toFixed(1)}%; background: #5cb85c;`;
    bar.append(fill);

    const current = doc.createElement('div');
    current.style.cssText = 'margin-top: 6px; color: #666;';
    current.textContent = progress.current;

    const counts = doc.createElement('div');
    counts.style.marginTop = '2px';
    counts.textContent = `${progress.saved} gespeichert, ${progress.failed.length} fehlgeschlagen`;

    panel.append(status, bar, current, counts, this.failureList(progress.failed));
  }

  showResult(outcome: string, lines: string[], failed: string[]) {
    const panel = this.reset();
    const { doc } = this;
    const summary = doc.createElement('div');
    summary.style.cssText = 'white-space: pre-line; margin-bottom: 4px;';
    summary.textContent = [outcome, ...lines].join('\n');
    panel.append(summary, this.failureList(failed, true));
  }

  private failureList(failed: string[], open = false) {
    const { doc } = this;
    const details = doc.createElement('details');
    if (failed.length === 0) return details;
    details.open = open;
    details.style.marginTop = '4px';
    const summary = doc.createElement('summary');
    summary.style.cssText = 'cursor: pointer; font-weight: bold; color: #a94442;';
    summary.textContent = `Fehlgeschlagen (${failed.length})`;
    const list = doc.createElement('ul');
    list.style.cssText = 'margin: 4px 0; padding-left: 18px;';
    for (const entry of failed) {
      const item = doc.createElement('li');
      item.textContent = entry;
      list.append(item);
    }
    details.append(summary, list);
    return details;
  }

  /** Creates the panel on first use and returns it with the header only. */
  private reset() {
    const { doc } = this;
    if (!this.panel?.isConnected) {
      doc.querySelector(`[${PANEL_ATTR}]`)?.remove(); // left over from an earlier run
      this.panel = doc.createElement('div');
      this.panel.setAttribute(PANEL_ATTR, 'true');
      this.panel.style.cssText =
        'position: fixed; right: 16px; bottom: 16px; z-index: 100000; width: 400px; ' +
        'max-width: calc(100vw - 32px); max-height: 60vh; overflow: auto; padding: 10px 12px; ' +
        'background: #fff; border: 1px solid #ccc; border-radius: 4px; ' +
        'box-shadow: 0 2px 10px rgba(0,0,0,.25); font: 13px/1.4 "Helvetica Neue", Helvetica, Arial, sans-serif; ' +
        'color: #333; text-align: left;';
      doc.body.append(this.panel);
    }
    const panel = this.panel;

    const header = doc.createElement('div');
    header.style.cssText = 'display: flex; align-items: center; gap: 8px; margin-bottom: 6px;';
    const title = doc.createElement('strong');
    title.style.flex = '1';
    title.textContent = TITLE;
    const close = doc.createElement('button');
    close.type = 'button';
    close.style.cssText =
      'border: 0; background: none; font-size: 20px; line-height: 1; cursor: pointer; color: #666; padding: 0 2px;';
    close.title = 'Schliessen';
    close.setAttribute('aria-label', 'Schliessen');
    close.textContent = '×';
    close.addEventListener('click', () => panel.remove());
    header.append(title, close);

    panel.replaceChildren(header);
    return panel;
  }
}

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
