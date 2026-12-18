// Shared helpers for every scene. run.sh wraps this file plus one scene file into
//   async page => { const CFG = {...}; <prelude> ; <scene> }
// and runs it with `playwright-cli run-code`. `page` is whatever tab the attached
// browser has focused; scenes never touch it — they open their own tabs.
//
// SAFETY: every ERP tab opened through newErpPage() has a network guard that aborts
// all non-GET requests (POST/PUT/PATCH/DELETE) and every URL in BLOCKED_URLS, so
// even a mis-click cannot save, book, sign, print or download anything. Blocked
// requests are listed in the scene's output.

const ctx = page.context();
const ERP = 'https://erp.app-room.ch';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const BLOCKED_URLS = [
  /men_tool=inventur/i, // never touch Inventur, not even read
  /\/lager\/export\/pdf_klebetiketten\.php/, // CUPS direct print trigger
  /\/agenda\/view_pdf\.php/, // CUPS direct print trigger
  /\/Kassenbon\.php/i, // CUPS direct print trigger
];
const out = [];
const opened = [];
const blocked = [];

function log(...parts) {
  out.push(parts.join(' '));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function assertSafeUrl(url) {
  for (const pattern of BLOCKED_URLS) {
    if (pattern.test(url)) throw new Error(`refusing to open blocked URL ${url}`);
  }
}

async function guard(p) {
  await p.route('**/*', (route) => {
    const request = route.request();
    const url = request.url();
    const method = request.method();
    if (!SAFE_METHODS.has(method) || BLOCKED_URLS.some((pattern) => pattern.test(url))) {
      blocked.push(`${method} ${url}`);
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });
  // Anything that tries to open a new tab (print preview, PDF, download) is closed at once.
  p.on('popup', (popup) => {
    blocked.push(`popup ${popup.url()}`);
    void popup.close().catch(() => {});
  });
  p.on('dialog', (dialog) => void dialog.dismiss().catch(() => {}));
}

async function newPage({ width = CFG.width, height = CFG.height } = {}) {
  const p = await ctx.newPage();
  opened.push(p);
  await p.setViewportSize({ width, height });
  return p;
}

const EXTENSION_GONE =
  'EXTENSION GONE: Cycle Customiser is not loaded in the dev browser (chrome://extensions is empty). ' +
  'Quit that browser and run `pnpm dev:screenshots` again.';

/** Throws EXTENSION_GONE unless the extension answers (its manifest loads). */
async function assertExtensionLoaded() {
  const p = await newPage({ width: 400, height: 300 });
  try {
    await p.goto(extensionUrl('manifest.json'));
  } catch {
    throw new Error(EXTENSION_GONE);
  } finally {
    await p.close().catch(() => {});
  }
}

/**
 * Waits until the extension's content script runs in the page's top frame (its isolated
 * world exists). The ERP sometimes loads without it; then the page is reloaded once.
 */
async function assertContentScript(p, timeout = 10000) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const session = await ctx.newCDPSession(p);
    let booted = false;
    session.on('Runtime.executionContextCreated', ({ context }) => {
      if (context.origin === `chrome-extension://${CFG.extensionId}` && context.auxData?.isDefault === false) booted = true;
    });
    await session.send('Runtime.enable'); // replays the contexts that already exist
    const deadline = Date.now() + timeout;
    while (!booted && Date.now() < deadline) await sleep(200);
    await session.detach().catch(() => {});
    if (booted) return;
    if (attempt === 1) {
      log('note: content script did not start, reloading the page once');
      await p.reload({ waitUntil: 'domcontentloaded' });
    }
  }
  await assertExtensionLoaded();
  throw new Error(`the extension's content script did not start on ${p.url()}`);
}

/**
 * Rewrites a JSON (GET) response before the ERP sees it: `edit(json)` changes it in place.
 * Routes registered later win in Playwright, so this runs before the guard's catch-all;
 * it only ever handles GET requests, everything else still falls through to the guard.
 */
async function rewriteJson(p, urlGlob, edit) {
  await p.route(urlGlob, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const json = await response.json();
    edit(json);
    return route.fulfill({ response, json });
  });
}

async function newErpPage(path, size, { setup } = {}) {
  const url = path.startsWith('http') ? path : ERP + path;
  assertSafeUrl(url);
  const p = await newPage(size);
  await guard(p);
  if (setup) await setup(p);
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  if (/\/login|\/auth/i.test(p.url())) throw new Error(`not logged in (landed on ${p.url()})`);
  await assertContentScript(p);
  return p;
}

/** Opens one of the extension's own pages; a missing extension gives a clear error. */
async function openExtensionPage(p, file) {
  try {
    await p.goto(extensionUrl(file));
  } catch (error) {
    if (/ERR_BLOCKED_BY_CLIENT/.test(error.message)) throw new Error(EXTENSION_GONE);
    throw error;
  }
}

function extensionUrl(file) {
  return `chrome-extension://${CFG.extensionId}/${file}`;
}

/** Wait for a CSS selector or XPath in the page or any of its frames; returns the Locator. */
async function waitAny(p, selector, timeout = CFG.timeout) {
  const sel = selector.startsWith('//') ? `xpath=${selector}` : selector;
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    for (const frame of p.frames()) {
      const locator = frame.locator(sel).first();
      if (await locator.count().catch(() => 0)) return locator;
    }
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${selector}`);
}

function file(name) {
  return `${CFG.out}/cycle-customiser-${name}.png`;
}

/**
 * "Look here" marks: a wavy, hand-drawn-looking purple outline with a soft shadow, drawn as an overlay in the top document around what the extension changed.
 * `marks` is a list of selectors, or { selector, group: true } to wrap all matches in one
 * outline (e.g. a highlighted column). Elements inside iframes are found too. Returns
 * the number of outlines drawn.
 */
async function drawMarks(p, marks = []) {
  const boxes = [];
  for (const entry of marks) {
    const { selector, group = false } = typeof entry === 'string' ? { selector: entry } : entry;
    const sel = selector.startsWith('//') ? `xpath=${selector}` : selector;
    const found = [];
    for (const frame of p.frames()) {
      for (const el of await frame.locator(sel).all().catch(() => [])) {
        const box = await el.boundingBox().catch(() => null);
        if (box && box.width > 1 && box.height > 1) found.push(box);
      }
    }
    if (!found.length) continue;
    if (group) {
      const x = Math.min(...found.map((b) => b.x));
      const y = Math.min(...found.map((b) => b.y));
      const r = Math.max(...found.map((b) => b.x + b.width));
      const b = Math.max(...found.map((b) => b.y + b.height));
      boxes.push({ x, y, width: r - x, height: b - y });
    } else {
      boxes.push(...found.slice(0, 12));
    }
  }
  if (!boxes.length) return 0;
  await p.evaluate((boxes) => {
    const PAD = 7, AMP = 1.8, WAVE = 16, STEP = 2, COLOR = '#8b5cf6';
    const layer = document.createElement('div');
    layer.id = 'cycle-screenshot-marks';
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
    for (const box of boxes) {
      const w = box.width + 2 * PAD, h = box.height + 2 * PAD;
      const r = Math.min(14, w / 2, h / 2);
      // Walk the rounded rectangle and push every point out along its normal by a sine.
      const straightW = w - 2 * r, straightH = h - 2 * r, arc = (Math.PI * r) / 2;
      const total = 2 * straightW + 2 * straightH + 4 * arc;
      const corner = (cx, cy, a0, s) => {
        const a = a0 + s / r;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)];
      };
      const at = (s) => {
        const segs = [
          [straightW, (d) => [r + d, 0, 0, -1]],
          [arc, (d) => corner(w - r, r, -Math.PI / 2, d)],
          [straightH, (d) => [w, r + d, 1, 0]],
          [arc, (d) => corner(w - r, h - r, 0, d)],
          [straightW, (d) => [w - r - d, h, 0, 1]],
          [arc, (d) => corner(r, h - r, Math.PI / 2, d)],
          [straightH, (d) => [0, h - r - d, -1, 0]],
          [arc, (d) => corner(r, r, Math.PI, d)],
        ];
        for (const [len, fn] of segs) {
          if (s <= len) return fn(s);
          s -= len;
        }
        return [r, 0, 0, -1];
      };
      const waves = Math.max(4, Math.round(total / WAVE));
      const pts = [];
      for (let s = 0; s <= total; s += STEP) {
        const [x, y, nx, ny] = at(s);
        const off = AMP * Math.sin((2 * Math.PI * waves * s) / total);
        pts.push(`${(x + nx * off + 4).toFixed(1)},${(y + ny * off + 4).toFixed(1)}`);
      }
      const svgNs = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNs, 'svg');
      svg.setAttribute('width', String(w + 8));
      svg.setAttribute('height', String(h + 8));
      svg.style.cssText = `position:absolute;left:${box.x + scrollX - PAD - 4}px;top:${box.y + scrollY - PAD - 4}px;overflow:visible;filter:drop-shadow(0 3px 5px rgba(76,29,149,.45));`;
      const path = document.createElementNS(svgNs, 'path');
      path.setAttribute('d', `M${pts.join(' L')} Z`);
      path.setAttribute('fill', 'rgba(139,92,246,0.07)');
      path.setAttribute('stroke', COLOR);
      path.setAttribute('stroke-width', '3.5');
      path.setAttribute('stroke-linejoin', 'round');
      svg.append(path);
      layer.append(svg);
    }
    document.body.append(layer);
  }, boxes);
  return boxes.length;
}

/** Redacted on every ERP screenshot: the Mandant switcher and the logged-in user. */
const ERP_ALWAYS_REDACT = ['[data-cy="topbar-location-switch"]', '[data-cy="dropdown-profile-topbar"]'];

/**
 * Collects the boxes (top-page viewport coordinates) to black out. A spec is
 *   - a CSS / XPath selector: every visible match, in any frame;
 *   - { column: 'Kunde', skipRows: '[data-cycle-demo-row]' }: the non-empty body cells under
 *     every table header with exactly that text, in any frame (DEMO rows are fake data);
 *   - { firstLine: selector }: only the first text line of the match, e.g. the
 *     "Hi <name>" greeting of the signature dialog.
 * Boxes are clipped to what is really visible (scroll areas, iframe, viewport). A box behind
 * an open dialog is cut around the dialog: it still covers the dimmed (readable!) page, but
 * never paints over the dialog's own content.
 */
async function redactionBoxes(p, specs, { fullPage = false } = {}) {
  const counts = specs.map(() => 0);
  const boxes = [];
  let occluders = [];
  for (const frame of p.frames()) {
    const offset = { x: 0, y: 0 };
    if (frame !== p.mainFrame()) {
      const element = await frame.frameElement().catch(() => null);
      const box = element && (await element.boundingBox().catch(() => null));
      if (!box) continue;
      // The frame's content starts inside its border and padding (the ERP pads its iframe).
      const inset = await element.evaluate((e) => {
        const cs = getComputedStyle(e);
        return {
          x: parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
          y: parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop),
        };
      });
      offset.x = box.x + inset.x;
      offset.y = box.y + inset.y;
    }
    const result = await frame
      .evaluate(
        ({ specs, fullPage }) => {
          const OVERFLOW = /(hidden|auto|scroll|clip)/;
          const visibleRect = (r, el) => {
            let { left, top, right, bottom } = r;
            for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
              const cs = getComputedStyle(a);
              if (OVERFLOW.test(cs.overflowX) || OVERFLOW.test(cs.overflowY)) {
                const ar = a.getBoundingClientRect();
                left = Math.max(left, ar.left); top = Math.max(top, ar.top);
                right = Math.min(right, ar.right); bottom = Math.min(bottom, ar.bottom);
              }
            }
            left = Math.max(left, 0); right = Math.min(right, innerWidth);
            if (!fullPage) { top = Math.max(top, 0); bottom = Math.min(bottom, innerHeight); }
            return right - left > 1 && bottom - top > 1 ? { x: left, y: top, width: right - left, height: bottom - top } : null;
          };
          const shown = (el) => {
            const cs = getComputedStyle(el);
            return cs.visibility !== 'hidden' && cs.display !== 'none' && el.getClientRects().length > 0;
          };
          const byPath = (xpath) => {
            const snap = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
            return Array.from({ length: snap.snapshotLength }, (_, i) => snap.snapshotItem(i));
          };
          const inDialog = (el) => !!el.closest('.modal.show, [role="dialog"]');
          const out = specs.map((spec) => {
            const found = [];
            const add = (el, rect) => {
              const r = rect && visibleRect(rect, el);
              if (r) found.push({ ...r, inDialog: inDialog(el) });
            };
            if (typeof spec === 'string') {
              const els = spec.startsWith('//') ? byPath(spec) : [...document.querySelectorAll(spec)];
              for (const el of els) if (el instanceof Element && shown(el)) add(el, el.getBoundingClientRect());
            } else if (spec.column) {
              for (const th of document.querySelectorAll('table th')) {
                if (th.innerText.trim().replace(/\s+/g, ' ') !== spec.column) continue;
                // Some ERP tables put every row in its own <tbody>.
                for (const row of [...th.closest('table').tBodies].flatMap((b) => [...b.rows])) {
                  if (spec.skipRows && row.matches(spec.skipRows)) continue;
                  const cell = row.cells[th.cellIndex];
                  if (cell && cell.innerText.trim() && shown(cell)) add(cell, cell.getBoundingClientRect());
                }
              }
            } else if (spec.firstLine) {
              const el = document.querySelector(spec.firstLine);
              const walker = el && document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
              let node;
              while (walker && (node = walker.nextNode()) && !node.textContent.trim());
              if (node) {
                const range = document.createRange();
                range.selectNodeContents(node);
                add(node.parentElement, range.getBoundingClientRect());
              }
            }
            return found;
          });
          const dialogs = [...document.querySelectorAll('.modal.show .modal-content, [role="dialog"]')]
            .map((d) => d.getBoundingClientRect())
            .filter((r) => r.width > 0 && r.height > 0)
            .map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height }));
          return { out, dialogs };
        },
        { specs, fullPage },
      )
      .catch(() => null);
    if (!result) continue;
    result.out.forEach((found, i) => {
      counts[i] += found.length;
      for (const b of found) boxes.push({ ...b, x: b.x + offset.x, y: b.y + offset.y });
    });
    if (frame === p.mainFrame()) occluders = result.dialogs;
  }
  specs.forEach((spec, i) => {
    if (!counts[i] && !ERP_ALWAYS_REDACT.includes(spec)) log(`note: redaction ${JSON.stringify(spec)} matched nothing`);
  });
  // Cut page boxes around open dialogs (rectangle difference → up to 4 pieces each).
  let pieces = boxes;
  for (const o of occluders) {
    pieces = pieces.flatMap((b) => {
      if (b.inDialog) return [b];
      const ox2 = o.x + o.width, oy2 = o.y + o.height, bx2 = b.x + b.width, by2 = b.y + b.height;
      if (o.x >= bx2 || ox2 <= b.x || o.y >= by2 || oy2 <= b.y) return [b];
      const parts = [];
      if (b.y < o.y) parts.push({ x: b.x, y: b.y, width: b.width, height: o.y - b.y });
      if (by2 > oy2) parts.push({ x: b.x, y: oy2, width: b.width, height: by2 - oy2 });
      const midTop = Math.max(b.y, o.y), midBottom = Math.min(by2, oy2);
      if (b.x < o.x) parts.push({ x: b.x, y: midTop, width: o.x - b.x, height: midBottom - midTop });
      if (bx2 > ox2) parts.push({ x: ox2, y: midTop, width: bx2 - ox2, height: midBottom - midTop });
      return parts.filter((r) => r.width > 1 && r.height > 1);
    });
  }
  return pieces;
}

/** Black rectangles over personal data, on top of everything (marks included). */
async function drawRedactions(p, specs, options) {
  const all = p.url().startsWith(ERP) ? [...ERP_ALWAYS_REDACT, ...specs] : specs;
  const boxes = await redactionBoxes(p, all, options);
  if (!boxes.length) return;
  await p.evaluate((boxes) => {
    const layer = document.createElement('div');
    layer.id = 'cycle-screenshot-redactions';
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
    for (const b of boxes) {
      const box = document.createElement('div');
      box.style.cssText = `position:absolute;background:#000;left:${b.x + scrollX}px;top:${b.y + scrollY}px;width:${b.width}px;height:${b.height}px;`;
      layer.append(box);
    }
    document.body.append(layer);
  }, boxes);
}

async function clearOverlays(p) {
  await p
    .evaluate(() => ['cycle-screenshot-marks', 'cycle-screenshot-redactions'].forEach((id) => document.getElementById(id)?.remove()))
    .catch(() => {});
}

async function decorate(p, name, mark, redact, options = {}) {
  const drawn = await drawMarks(p, mark);
  if (mark.length && !drawn) log(`note: nothing to mark in ${name}`);
  await drawRedactions(p, redact, options);
}

async function shot(p, name, { mark = [], redact = [], ...options } = {}) {
  await decorate(p, name, mark, redact, { fullPage: !!options.fullPage });
  await p.screenshot({ path: file(name), ...options });
  await clearOverlays(p);
  log('saved', file(name));
}

/** Screenshot of one element plus a margin, so marks around it stay in the picture. */
async function shotOf(locator, name, { mark = [], redact = [], margin = 24 } = {}) {
  const p = locator.page();
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  const view = p.viewportSize();
  const x = Math.max(0, box.x - margin), y = Math.max(0, box.y - margin);
  const clip = {
    x, y,
    width: Math.min(view.width - x, box.width + 2 * margin),
    height: Math.min(view.height - y, box.height + 2 * margin),
  };
  await decorate(p, name, mark, redact);
  await p.screenshot({ path: file(name), clip });
  await clearOverlays(p);
  log('saved', file(name));
}

/** chrome.storage.local of the extension, read/written from its own options page. */
async function extStorage() {
  const p = await newPage({ width: 800, height: 600 });
  await openExtensionPage(p, 'options.html');
  return {
    get: (keys) => p.evaluate((k) => chrome.storage.local.get(k), keys),
    set: (items) => p.evaluate((i) => chrome.storage.local.set(i), items),
    remove: (keys) => p.evaluate((k) => chrome.storage.local.remove(k), keys),
  };
}

/**
 * The ERP opens its own modal on some pages (e.g. "Dublettenprüfung" on a rental). Closing it
 * through the ERP is a WRITE — even Escape sends PUT …/keepnewcontact — so it is only hidden
 * in the DOM for the screenshot: no click, no key, no request. Waits up to `wait` ms for it.
 */
async function hideErpModals(p, wait = 4000) {
  const deadline = Date.now() + wait;
  while (Date.now() < deadline) {
    const titles = await p.evaluate(() => {
      const open = [...document.querySelectorAll('.modal.show')].filter((m) => m.getBoundingClientRect().height > 0);
      for (const modal of open) modal.style.setProperty('display', 'none', 'important');
      if (open.length) {
        document.querySelectorAll('.modal-backdrop').forEach((b) => b.style.setProperty('display', 'none', 'important'));
        document.body.classList.remove('modal-open');
      }
      return open.map((m) => m.innerText.trim().split('\n')[0]);
    });
    if (titles.length) {
      log(`hid ERP modal(s) in the DOM only: ${titles.join(', ')}`);
      return;
    }
    await sleep(250);
  }
}

async function cleanup() {
  for (const p of opened) await p.close({ runBeforeUnload: false }).catch(() => {});
  if (blocked.length) log(`guard blocked ${blocked.length} request(s):\n  ` + blocked.join('\n  '));
}
