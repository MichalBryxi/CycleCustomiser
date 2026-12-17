import { storage } from 'wxt/utils/storage';

import { injectStyle } from './inject-style';

const STORAGE_KEY = 'local:inventurEinzelmodusActive' as const;
const SUCCESS_SOUND_STORAGE_KEY = 'local:inventurEinzelmodusSuccessSound' as const;
const STYLE_ID = 'cycle-inventur-einzelmodus-style';
const BARCODE_INPUT_ID = 'art_ean';
const BOOK_BUTTON_ID = 'btn_einbuchen';
/** Hidden field the ERP fills with the article ID when the barcode lookup finds an article. */
const ARTICLE_ID_INPUT_ID = 'art_id';
/** The barcode counts as complete once nothing has been typed for this long. */
const INPUT_SETTLE_MS = 250;
/** After a request finished, wait until no further request has finished for this long. */
const NETWORK_QUIET_MS = 200;
/** Give up when the ERP never sends a request after the click. */
const REQUEST_TIMEOUT_MS = 8000;

const CSS = `
.cycle-ez { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 6px 12px 6px 0; vertical-align: middle; user-select: none; }
.cycle-ez-group { display: inline-flex; align-items: center; gap: 8px; margin-right: 12px; }
.cycle-ez-switch { position: relative; display: inline-block; width: 40px; height: 22px; margin: 0; cursor: pointer; }
.cycle-ez-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
.cycle-ez-slider {
  position: absolute; inset: 0; background: #ccc; border-radius: 22px; transition: background .2s;
}
.cycle-ez-slider::before {
  content: ''; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px;
  background: #fff; border-radius: 50%; transition: transform .2s;
}
.cycle-ez-switch input:checked + .cycle-ez-slider { background: #62cb31; }
.cycle-ez-switch input:checked + .cycle-ez-slider::before { transform: translateX(18px); }
.cycle-ez-label { font-weight: 600; cursor: pointer; margin: 0; }
.cycle-ez-status { font-size: 12px; color: #888; }
.cycle-ez-status.cycle-ez-error { color: #c0392b; font-weight: 600; }
`;

/** Debug logging (set to true to trace a scan); filter the console (of the inventur iframe) for "[Einzelmodus]". */
const DEBUG = false;
const t0 = performance.now();
function log(...args: unknown[]) {
  if (DEBUG) console.log(`[Einzelmodus +${Math.round(performance.now() - t0)}ms]`, ...args);
}

function describe(element: Element | null) {
  if (!element) return 'null';
  const id = element.id ? `#${element.id}` : '';
  return `${element.tagName.toLowerCase()}${id}`;
}

class ScanAborted extends Error {}

function getArticleId() {
  const input = document.getElementById(ARTICLE_ID_INPUT_ID);
  return input instanceof HTMLInputElement ? input.value.trim() : '';
}

/**
 * Runs `action`, then resolves once a request started by it has finished and no other
 * request has finished for NETWORK_QUIET_MS. Uses the Resource Timing API, which content
 * scripts share with the page, so the ERP's own jQuery XHR does not need to be hooked.
 *
 * The observer must be registered BEFORE the action: the ERP's lookup is a synchronous XHR
 * that has already finished when `focus()` returns.
 */
function runAndWaitForNetwork(action: () => void, signal: AbortSignal, label: string) {
  const since = performance.now();
  return new Promise<void>((resolve, reject) => {
    let quietTimer: ReturnType<typeof setTimeout> | undefined;

    const finish = (error?: Error) => {
      observer.disconnect();
      clearTimeout(quietTimer);
      clearTimeout(timeout);
      log(`${label}: network wait finished`, error ? `with ${error.name}: ${error.message}` : 'OK');
      if (error) reject(error);
      else resolve();
    };

    const onEntries = (entries: PerformanceEntry[]) => {
      for (const entry of entries) {
        const timing = entry as PerformanceResourceTiming;
        log(
          `${label}: resource entry`,
          entry.startTime >= since ? '(counts)' : '(too old, ignored)',
          timing.initiatorType,
          entry.name,
          `start ${Math.round(entry.startTime)} end ${Math.round(timing.responseEnd)}`,
        );
      }
      const fresh = entries.filter((entry) => entry.startTime >= since);
      if (!fresh.length) return;
      clearTimeout(quietTimer);
      quietTimer = setTimeout(() => finish(), NETWORK_QUIET_MS);
    };

    const observer = new PerformanceObserver((list) => onEntries(list.getEntries()));
    observer.observe({ type: 'resource' });
    log(`${label}: watching network, resource entries so far:`, performance.getEntriesByType('resource').length);
    const timeout = setTimeout(
      () => finish(new Error('Das ERP hat nicht geantwortet.')),
      REQUEST_TIMEOUT_MS,
    );
    signal.addEventListener('abort', () => finish(new ScanAborted()));

    try {
      action();
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export class InventurEinzelmodusController {
  private active = false;
  private toggle: HTMLInputElement | null = null;
  private successSound = false;
  private successSoundToggle: HTMLInputElement | null = null;
  private statusLabel: HTMLElement | null = null;
  private listening = false;
  private settleTimer: ReturnType<typeof setTimeout> | undefined;
  private run: AbortController | null = null;
  private audio: AudioContext | null = null;

  mount(wrapper: HTMLElement) {
    log('mount in', location.href, 'top frame?', window === window.top);
    injectStyle(STYLE_ID, CSS);
    this.render(wrapper);
    void storage.getItem<boolean>(STORAGE_KEY, { fallback: false }).then((active) => this.setActive(active));
    void storage.getItem<boolean>(SUCCESS_SOUND_STORAGE_KEY, { fallback: false }).then((enabled) => {
      this.successSound = enabled;
      if (this.successSoundToggle) this.successSoundToggle.checked = enabled;
    });
    this.listenForInput();
  }

  private render(wrapper: HTMLElement) {
    wrapper.className = 'cycle-ez';

    this.toggle = this.createSwitch(wrapper, 'cycle-ez-toggle', 'Einzelmodus', (active) => {
      void storage.setItem(STORAGE_KEY, active);
      this.setActive(active);
    });
    this.successSoundToggle = this.createSwitch(wrapper, 'cycle-ez-success-sound', 'Ton bei Erfolg', (enabled) => {
      void storage.setItem(SUCCESS_SOUND_STORAGE_KEY, enabled);
      this.successSound = enabled;
      log('successSound =', enabled);
    });

    this.statusLabel = document.createElement('span');
    this.statusLabel.className = 'cycle-ez-status';
    wrapper.append(this.statusLabel);
  }

  private createSwitch(wrapper: HTMLElement, id: string, label: string, onChange: (checked: boolean) => void) {
    const group = document.createElement('span');
    group.className = 'cycle-ez-group';

    const switchLabel = document.createElement('label');
    switchLabel.className = 'cycle-ez-switch';
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.id = id;
    toggle.addEventListener('change', () => {
      // The click is a user gesture, so the audio context can start here for later sounds.
      if (toggle.checked) void this.getAudio()?.resume();
      onChange(toggle.checked);
    });
    const slider = document.createElement('span');
    slider.className = 'cycle-ez-slider';
    switchLabel.append(toggle, slider);

    const text = document.createElement('label');
    text.className = 'cycle-ez-label';
    text.htmlFor = id;
    text.textContent = label;

    group.append(switchLabel, text);
    wrapper.append(group);
    return toggle;
  }

  private setActive(active: boolean) {
    log('active =', active);
    this.active = active;
    if (this.toggle) this.toggle.checked = active;
    if (!active) this.cancel();
    this.setStatus('');
  }

  /** Only errors are shown; a successful booking leaves the line empty. */
  private setStatus(message: string, isError = false) {
    if (!this.statusLabel) return;
    this.statusLabel.textContent = message;
    this.statusLabel.classList.toggle('cycle-ez-error', isError);
  }

  private cancel() {
    clearTimeout(this.settleTimer);
    this.run?.abort();
    this.run = null;
  }

  /** Document-level delegation: the ERP may re-render the barcode input. */
  private listenForInput() {
    if (this.listening) return;
    this.listening = true;

    if (DEBUG) {
      // Log every focus/blur/change/key event on the barcode field and the button.
      for (const type of ['keydown', 'change', 'blur', 'focus', 'focusout', 'focusin', 'click']) {
        document.addEventListener(
          type,
          (event) => {
            const target = event.target as Element | null;
            if (target?.id !== BARCODE_INPUT_ID && target?.id !== BOOK_BUTTON_ID) return;
            const key = event instanceof KeyboardEvent ? ` key=${event.key}` : '';
            log(`event ${type} on ${describe(target)}${key}`, 'trusted:', event.isTrusted, 'value:', (target as HTMLInputElement).value);
          },
          true,
        );
      }
      // Log every colour change of the barcode field.
      const barcode = document.getElementById(BARCODE_INPUT_ID);
      if (barcode) {
        new MutationObserver(() => log('barcode field style ->', JSON.stringify(barcode.getAttribute('style')))).observe(
          barcode,
          { attributes: true, attributeFilter: ['style'] },
        );
      } else {
        log('WARNING: #art_ean not found at mount');
      }
      log('#btn_einbuchen at mount:', describe(document.getElementById(BOOK_BUTTON_ID)));
    }

    document.addEventListener(
      'input',
      (event) => {
        if (!this.active) return;
        const target = event.target;
        if (!(target instanceof HTMLInputElement) || target.id !== BARCODE_INPUT_ID) return;
        log('input on #art_ean, value:', target.value, `-> processing in ${INPUT_SETTLE_MS}ms unless more input`);

        // A new keystroke restarts the wait and cancels a scan still in progress.
        this.cancel();
        if (!target.value.trim()) return;
        this.settleTimer = setTimeout(() => void this.processScan(target), INPUT_SETTLE_MS);
      },
      true,
    );
  }

  private async processScan(barcodeInput: HTMLInputElement) {
    const run = new AbortController();
    this.run = run;
    const barcode = barcodeInput.value.trim();
    log('processScan', barcode, {
      inputConnected: barcodeInput.isConnected,
      sameInputAsInDom: barcodeInput === document.getElementById(BARCODE_INPUT_ID),
      activeElement: describe(document.activeElement),
      documentHasFocus: document.hasFocus(),
      style: barcodeInput.getAttribute('style'),
    });

    try {
      const bookButton = document.getElementById(BOOK_BUTTON_ID);
      if (!(bookButton instanceof HTMLInputElement) || bookButton.disabled) {
        throw new Error('Button „Einbuchen" nicht gefunden.');
      }

      // A programmatic click() moves no focus, so the ERP would never see the barcode field
      // being left. Focusing the button blurs the field like a real click does: the browser
      // fires `change` + `blur` there and the ERP looks the article up.
      this.setStatus('');
      log('art_id before lookup =', JSON.stringify(getArticleId()));
      await runAndWaitForNetwork(
        () => {
          log('calling bookButton.focus()');
          bookButton.focus();
          log('after focus(): activeElement =', describe(document.activeElement));
        },
        run.signal,
        'lookup',
      );

      // No article ID = not found; clicking now would create a new article, so stop here.
      const articleId = getArticleId();
      log('after lookup: art_id =', JSON.stringify(articleId));
      if (!articleId) {
        this.playErrorSound();
        this.setStatus(`${barcode}: Artikel nicht gefunden — nicht eingebucht`, true);
        return;
      }

      await runAndWaitForNetwork(
        () => {
          log('calling bookButton.click()');
          bookButton.click();
        },
        run.signal,
        'einbuchen',
      );
      if (this.successSound) this.playSuccessSound();
      log('art_id after einbuchen =', JSON.stringify(getArticleId()));

      // Ready for the next scan, unless the ERP moved the focus somewhere on purpose.
      const focused = document.activeElement;
      if (!focused || focused === document.body || focused === bookButton) {
        document.getElementById(BARCODE_INPUT_ID)?.focus();
      }
    } catch (error) {
      if (error instanceof ScanAborted) {
        log('scan aborted (new input or switched off)');
        return;
      }
      log('scan failed:', error);
      this.playErrorSound();
      this.setStatus(`${barcode}: ${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      if (this.run === run) this.run = null;
    }
  }

  private getAudio() {
    try {
      this.audio ??= new AudioContext();
    } catch {
      return null;
    }
    return this.audio;
  }

  /** A short, bright, rising two-note chime — the opposite of the error buzz. */
  private playSuccessSound() {
    const audio = this.getAudio();
    log('playSuccessSound, audio state:', audio?.state ?? 'no AudioContext');
    if (!audio) return;
    void audio.resume();

    const notes = [880, 1318.5]; // A5 → E6
    const noteLength = 0.09;
    notes.forEach((frequency, index) => {
      const start = audio.currentTime + index * noteLength;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + noteLength * (index === notes.length - 1 ? 2 : 1));
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + noteLength * 2);
    });
  }

  /** A short, low, falling buzz ("eeeergh"). */
  private playErrorSound() {
    const audio = this.getAudio();
    log('playErrorSound, audio state:', audio?.state ?? 'no AudioContext');
    if (!audio) return;
    void audio.resume();

    const start = audio.currentTime;
    const duration = 0.45;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(220, start);
    oscillator.frequency.exponentialRampToValueAtTime(90, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
    gain.gain.setValueAtTime(0.35, start + duration - 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
}
