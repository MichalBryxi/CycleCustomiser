// Anonymisation: personal data is replaced in the ERP's *responses*, before the page renders
// it, with fakes that are unmistakably test data (John/Jane Doe, Demo/Test, example.com,
// 555 phone numbers). No black boxes.
//
//   - JSON API (/json/v1/…): named fields per endpoint (MASK_JSON).
//   - Legacy DataTables (AJAX_class.php, positional aaData rows): columns by title, read from
//     the page's own DataTables settings, hidden columns included (MASK_DATATABLES).
//   - Other legacy responses: a masking function per URL pattern (MASK_CUSTOM).
//
// The same real value always gets the same fake (hash-based), so the list, the detail page
// and the signature greeting agree. Every replaced value is remembered; assertNoLeaks() fails
// the scene (its screenshots are then trashed) if any of them, or an e-mail address or phone
// number that is not one of our fakes, is still visible.

// Only names nobody mistakes for a real person (the English and German placeholder names).
const FIRST_NAMES = ['John', 'Jane', 'Max', 'Erika'];
const LAST_NAMES = ['Doe', 'Demo', 'Test', 'Example', 'Mustermann'];
/** fake person name → the real value it stands for, so two people never share a fake. */
const personOwners = new Map();
const CITIES = ['Demo City', 'Testville'];
// 555-0100…0199: the range reserved for fictional use.
const FAKE_PHONE_PREFIX = '+1 555-01';
const leakOriginals = new Set();

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}
const pick = (list, text) => list[hash(text) % list.length];

// Every replaced value is checked whole. Single words only where a word alone is personal:
// first/last name fields, and the first name of a person ("Hi Max" in the signature
// greeting). Other words ("Rental", a town name) also appear in menus and business data.
const leakSource = new Map();
/** real value → its fake, for free text (greetings) that repeats values seen elsewhere. */
const fakes = new Map();

function remember(kind, original) {
  const value = String(original ?? '').trim();
  // The Mandant number also prefixes document numbers (Beleg-Nr.); it is not personal.
  if (value.length < 3 || kind === 'mandantNr') return;
  leakOriginals.add(value);
  leakSource.set(value, kind);
  if (kind === 'person' || kind === 'contact') {
    const name = value.split(/[,\n]/)[0].replace(/\([^)]*\)/g, ' ').trim().split(/\s+/);
    const first = name[0];
    if (name.length >= 2 && name.length <= 3 && first.length >= 3 && /^\p{Lu}\p{Ll}+$/u.test(first) && !leakSource.has(first)) {
      leakOriginals.add(first);
      leakSource.set(first, `first name of ${kind}`);
    }
  }
}

/** "1234567…" with as many digits as the original has characters (min. `min`, max. 13). */
function digits(v, min = 5) {
  const length = Math.min(13, Math.max(min, v.replace(/\s/g, '').length));
  return '1234567890123'.slice(0, length);
}
const numbering = new Map();
/** 1, 2, 3… per kind, in the order the distinct values are first seen. */
function numbered(kind, v) {
  const seen = numbering.get(kind) ?? numbering.set(kind, new Map()).get(kind);
  if (!seen.has(v.trim())) seen.set(v.trim(), seen.size + 1);
  return seen.get(v.trim());
}
const INVENTORY_KINDS = new Set(['docNr', 'objectLabel', 'artNr', 'barcode', 'brand', 'model', 'serial', 'color', 'price']);

const FAKE = {
  first: (v) => pick(FIRST_NAMES, v.trim()),
  last: (v) => pick(LAST_NAMES, v.trim()),
  /** "Max Muster (Online)" → "John Doe (Online)": first word = first name, the rest = last names. */
  person: (v) => {
    const [, name, suffix = ''] = v.match(/^(.*?)(\s*\([^)]*\))?$/s);
    const words = name.trim().split(/\s+/);
    const base = [FAKE.first(words[0]), ...words.slice(1).map(FAKE.last)].join(' ');
    // Same fake for the same person; a different person with the same fake gets a number.
    let candidate = base;
    for (let n = 2; personOwners.has(candidate) && personOwners.get(candidate) !== name.trim(); n++) candidate = `${base} ${n}`;
    personOwners.set(candidate, name.trim());
    return candidate + suffix;
  },
  street: (v) => `Test Street ${(hash(v) % 9) + 1}`,
  // Keyed on the zip digits / the city name alone, so "1234 Town" in a label and the
  // separate zip and city fields get the same fakes.
  zip: (v) => `999${hash(v.replace(/\D/g, '')) % 10}`,
  city: (v) => pick(CITIES, v.trim()),
  zipCity: (v) => {
    const m = v.trim().match(/^(\d{4,5})\s+(.+)$/);
    return m ? `${FAKE.zip(m[1])} ${FAKE.city(m[2])}` : `${FAKE.zip(v)} ${FAKE.city(v)}`;
  },
  /** "Name, street, zip city, country" (or one per line): each part faked by what it looks like. */
  contact: (v) => {
    const separator = v.includes('\n') ? '\n' : ', ';
    return v
      .split(separator)
      .map((part, i) => (i === 0 ? FAKE.person(part) : /\d{4}/.test(part) ? FAKE.zipCity(part) : FAKE.street(part)))
      .join(separator);
  },
  email: (v) => {
    const name = FAKE.person(v.split('@')[0].replace(/[._-]+/g, ' ')).toLowerCase().replace(/\s+/g, '.');
    return `${name.normalize('NFD').replace(/[^\w.]/g, '')}@example.com`;
  },
  phone: (v) => `${FAKE_PHONE_PREFIX}${String(hash(v) % 100).padStart(2, '0')}`,
  text: () => 'Test comment (demo data)',
  birthday: () => '01.01.2000',
  number: () => '70',
  location: (v) => `Demo Branch ${'ABCDEFGH'[hash(v.trim()) % 8]}`,
  company: () => 'Demo AG',
  mandantNr: () => '1234',
  // Inventory (not personal, but the real stock is nobody's business either): labels are
  // numbered per distinct value ("Test Marke 1", "Test Marke 2"), numbers are 12345…
  artNr: (v) => digits(v),
  barcode: (v) => digits(v),
  serial: (v) => digits(v),
  brand: (v) => `Test Marke ${numbered('brand', v)}`,
  model: (v) => `Test Modell ${numbered('model', v)}`,
  color: (v) => `Test Farbe ${numbered('color', v)}`,
  /** "5100.00" → "1234.00", "929.00" → "123.00": same magnitude, obviously made up. */
  /** Mietobjekt label "<EAN> / <brand> / <model…> / <size> / Rahmenhöhe: <size>". */
  objectLabel: (v) => {
    const parts = v.split(' / ').map((s) => s.trim());
    const tail = parts.slice(-2).filter((s, i) => i === 1 ? /^Rahmenh/.test(s) : true);
    const keep = parts.length >= 4 && /^Rahmenh/.test(parts.at(-1)) ? parts.slice(-2) : [];
    const middle = parts.slice(1, parts.length - keep.length);
    return [
      digits(parts[0]),
      middle.length ? `Test Marke ${numbered('brand', middle[0])}` : null,
      middle.length > 1 ? `Test Modell ${numbered('model', middle.slice(1).join(' / '))}` : null,
      ...keep,
    ].filter(Boolean).join(' / ');
  },
  /** Document numbers: every digit run becomes 1234… of the same length ("R-3756-7752" → "R-1234-1234"). */
  docNr: (v) => v.replace(/\d+/g, (run) => digits(run, 1)),
  price: (v) => {
    const [whole, decimals] = v.trim().split('.');
    return digits(whole, 1) + (decimals !== undefined ? '.' + '0'.repeat(decimals.length) : '');
  },
};

function fake(kind, value) {
  if (typeof value !== 'string' || !value.trim()) return value;
  // Fahrzeuglager "Standort": a location code, or "<code>_RENT <renter>"; only the renter is personal.
  if (kind === 'standort') {
    // "<location>_RENT <renter>": both parts are faked.
    const m = value.match(/^(.*?)(_RENT\s*)(.+)$/s);
    if (m) return fake('standort', m[1]) + m[2] + fake('person', m[3]);
    // Location names (the Mandant's own among them) → neutral branch names. Not remembered
    // for the leak check (codes like "Lager" also name menus), but the same name is faked
    // wherever the table repeats it (see maskDataTable).
    const branch = fakes.get(value.trim()) ?? FAKE.location(value);
    fakes.set(value.trim(), branch);
    return branch;
  }
  if (kind === 'knownValues') return replaceKnown(value);
  // Inventory data is faked, but not leak-checked: its values (prices, "M", colours) are
  // too generic and also appear in unrelated places.
  if (!INVENTORY_KINDS.has(kind)) remember(kind, value);
  const result = FAKE[kind](value);
  fakes.set(value.trim(), result);
  if (kind === 'first' || kind === 'last') return result;
  // The first name alone (as in "Hi Max"), mapped to the fake's first word.
  const first = value.trim().split(/\s+/)[0];
  if (leakSource.get(first)?.startsWith('first name of') && !fakes.has(first)) fakes.set(first, result.split(/\s+/)[0]);
  return result;
}

/** Free text (e.g. the signature greeting HTML): every real value seen so far → its fake. */
function replaceKnown(text) {
  let out = text;
  for (const original of [...fakes.keys()].sort((a, b) => b.length - a.length)) {
    const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'gu'), (_, before) => before + fakes.get(original));
  }
  return out;
}

// ── JSON API ─────────────────────────────────────────────────────────────────────────────
// Paths: dot-separated keys, "[]" walks every array item.
const MASK_JSON = [
  ['/json/v1/rental/rent/DataTableData', { 'data.data[].customer': 'contact', 'data.data[].userInserted': 'person', 'data.data[].comment': 'text' }],
  ['/json/v1/rental/rent/signature/', { 'data.msg': 'knownValues' }],
  ['/json/v1/rental/rent/item/', { 'data.rentpositions[].name': 'person', 'data.comment': 'text', 'data.securityInformation': 'text', 'data.rentpositions[].birthday': 'birthday', 'data.rentpositions[].weight': 'number' }],
  ['/json/v1/rental/rent/ContactMailAndPhone/', { 'data.email': 'email', 'data.mobile': 'phone' }],
  ['/json/v1/address/contact/item/', {
    'data.firstName': 'first', 'data.lastName': 'last', 'data.label': 'contact', 'data.street': 'street', 'data.zip': 'zip',
    'data.city': 'city', 'data.mailAddress1': 'email', 'data.phoneMobile1': 'phone', 'data.comment': 'text',
  }],
  ['/json/v1/address/contact/dropdown/', { 'data[].label': 'contact' }],
  ['/json/v1/user/user/dropdown', { 'data[].label': 'person' }],
  // Mandant (top bar location switch and company settings)
  ['/json/v1/company/instance/SidebarInstanceinformation', {
    'data.company.location': 'location', 'data.company.companyname': 'company', 'data.company.city': 'zipCity',
    'data.company.phone': 'phone', 'data.company.dbs_name': 'mandantNr', 'data.company.public_dbs_name': 'mandantNr',
  }],
  ['/json/v1/company/instance/availableInstances', { 'data[].location': 'location', 'data[].companyname': 'company', 'data[].city': 'zipCity', 'data[].phone': 'phone' }],
  ['/json/v1/settings/company/data', { 'data.location': 'location', 'data.companyName': 'company', 'data.place': 'zipCity', 'data.phoneNr': 'phone', 'data.mail': 'email' }],
  ['/json/v1/system/settings/list', { 'data.org_firma.fir_location': 'location', 'data.org_firma.fir_name': 'company' }],
  ['/json/v1/company/location/items', {
    'data[].companyname': 'company', 'data[].location': 'location', 'data[].street': 'street',
    'data[].city': 'zipCity', 'data[].phone': 'phone', 'data[].mail': 'email',
  }],
  // Mietobjekt dropdowns on the rental form (also what the rental print shows)
  ['/json/v1/rental/objectitem/availableobjectItemdropdown', { 'data[].label': 'objectLabel' }],
  ['/json/v1/rental/object/AvailableObjectItemDropdown/', { 'data[].label': 'objectLabel' }],
  // Mietflotte list
  ['/json/v1/rental/objectitem/DataTableData', {
    'data.data[].rentean': 'barcode', 'data.data[].artNumber': 'artNr', 'data.data[].brand': 'brand',
    'data.data[].model': 'model', 'data.data[].color': 'color', 'data.data[].serial': 'serial',
  }],
];

function maskPath(node, keys, kind) {
  if (!keys.length || node == null) return;
  const [key, ...rest] = keys;
  const isArray = key.endsWith('[]');
  const name = isArray ? key.slice(0, -2) : key;
  const target = name ? node[name] : node;
  if (isArray) {
    if (!Array.isArray(target)) return;
    if (!rest.length) target.forEach((v, i) => (target[i] = fake(kind, v)));
    else target.forEach((item) => maskPath(item, rest, kind));
  } else if (!rest.length) {
    if (name in node) node[name] = fake(kind, node[name]);
  } else {
    maskPath(target, rest, kind);
  }
}

// ── Legacy DataTables (AJAX_class.php?table_id=…) ───────────────────────────────────────
const MASK_DATATABLES = {
  lagerliste_table: {
    'Art. Nr.': 'artNr', Barcode: 'barcode', 'Rent-EAN': 'barcode', Marke: 'brand', Modell: 'model',
    'Rh.-Nr. Seriennr. Schlüsselnr.': 'serial', Farbe: 'color', VP: 'price', AP: 'price',
    Standort: 'standort', Einkaufsort: 'standort',
  },
  bikes_reserved_in_bills: { Kunde: 'person', 'PLZ / Ort': 'zipCity' },
  overview_rechnungen: {
    'Beleg-Nr.': 'docNr', 'Auftr. Nr.': 'docNr', 'Referenz Nr.': 'docNr', 'K-Nr./KKNr.': 'docNr',
    Kunde: 'person', 'PLZ / Ort': 'zipCity',
  },
};

// ── Other legacy responses: URL pattern → function that masks the parsed JSON in place.
// Each must find something to mask, otherwise it throws and the scene fails (a changed
// response must not slip through unmasked).
const MASK_CUSTOM = [
  // Rechnungen: the payment reference ("P-ID: 0000…") inside the Status cell.
  [/AJAX_class\.php\?.*table_id=overview_rechnungen/, (json) => {
    const pid = /(P-ID:(?:\s|<[^>]*>)*)(\d{6,})/g;
    for (const row of json.aaData ?? []) {
      row.forEach((cell, i) => {
        if (typeof cell === 'string') row[i] = cell.replace(pid, (_, label, nr) => label + digits(nr));
      });
    }
  }],
  // Absence calendar month grid (JSON, served as text/html): rows of cells, the first cell
  // of each staff row holds the name; the first two rows are headers (title, weekdays).
  [/\/ajax_master\.php\?.*get=get_month/, (rows) => {
    const staff = rows.slice(2).filter((row) => Array.isArray(row) && row[0] && 'usr_name' in row[0]);
    if (!staff.length) throw new Error('no staff rows (usr_name) in the absence calendar response');
    for (const row of staff) row[0].usr_name = fake('person', String(row[0].usr_name));
  }],
];

/** A blank tab with DOMParser, used to rewrite HTML (cells and whole documents). */
let htmlTab = null;
async function htmlWorker() {
  if (!htmlTab) {
    htmlTab = await ctx.newPage();
    opened.push(htmlTab);
  }
  return htmlTab;
}

/** Replaces the text of HTML snippets (keeps the markup): [[html, fakeText], …] → html[]. */
async function replaceHtmlText(pairs) {
  if (!pairs.length) return [];
  const tab = await htmlWorker();
  return tab.evaluate((pairs) => {
    return pairs.map(([html, text]) => {
      const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
      const nodes = [];
      const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) if (walker.currentNode.textContent.trim()) nodes.push(walker.currentNode);
      if (!nodes.length) return html;
      nodes[0].textContent = text;
      nodes.slice(1).forEach((n) => (n.textContent = ''));
      return doc.body.innerHTML;
    });
  }, pairs);
}

const htmlText = (html) => String(html ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ').trim();

async function maskDataTable(route, json) {
  const tableId = new URL(route.request().url()).searchParams.get('table_id');
  const rules = MASK_DATATABLES[tableId];
  if (!rules || !Array.isArray(json.aaData)) return;
  const titles = await route
    .request()
    .frame()
    .evaluate((id) => {
      const all = window.jQuery?.fn.dataTable?.settings || window.jQuery?.fn.dataTableSettings || [];
      const settings = [...all].find((s) => s.sTableId === id);
      return settings?.aoColumns.map((c) => (c.sTitle || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) ?? null;
    }, tableId)
    .catch(() => null);
  if (!titles) throw new Error(`cannot read the columns of DataTable ${tableId}; refusing to show it unmasked`);
  const jobs = [];
  for (const [title, kind] of Object.entries(rules)) {
    const index = titles.indexOf(title);
    if (index < 0) throw new Error(`DataTable ${tableId} has no column "${title}" any more; update MASK_DATATABLES`);
    for (const row of json.aaData) {
      const text = htmlText(row[index]);
      if (text) jobs.push({ row, index, text: fake(kind, text) });
    }
  }
  // Other columns that repeat a masked value (hidden raw columns, renderers): same fake.
  const ruled = new Set(Object.keys(rules).map((title) => titles.indexOf(title)));
  for (const row of json.aaData) {
    row.forEach((cell, index) => {
      if (ruled.has(index) || typeof cell !== 'string') return;
      const text = htmlText(cell);
      if (text && fakes.has(text)) jobs.push({ row, index, text: fakes.get(text) });
    });
  }
  const masked = await replaceHtmlText(jobs.map((j) => [String(j.row[j.index]), j.text]));
  jobs.forEach((j, i) => (j.row[j.index] = masked[i]));
}

function maskRules(url) {
  return {
    jsonRule: MASK_JSON.find(([prefix]) => url.includes(prefix)),
    isDataTable: url.includes('/office/inc/classes/AJAX_class.php') && url.includes('table_id='),
    custom: MASK_CUSTOM.find(([pattern]) => pattern.test(url)),
  };
}

/** Applies every rule for this request's URL to the parsed response, in place. */
async function maskJson(route, json) {
  const { jsonRule, isDataTable, custom } = maskRules(route.request().url());
  if (jsonRule) for (const [path, kind] of Object.entries(jsonRule[1])) maskPath(json, path.split('.'), kind);
  if (isDataTable) await maskDataTable(route, json);
  if (custom) custom[1](json);
}

const DEMO_LOGO = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="46" viewBox="0 0 140 46">
  <rect x="1" y="1" width="138" height="44" rx="6" fill="#fff" stroke="#8b8b96" stroke-width="2" stroke-dasharray="5 4"/>
  <text x="70" y="30" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#55555f">DEMO</text>
</svg>`;

/** Installs response masking on an ERP tab (GET only; everything else still hits the guard). */
async function installMasking(p) {
  await p.route(`${ERP}/**`, async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') return route.fallback();
    const url = request.url();
    // The company logo (e.g. on the registration page) → a neutral placeholder.
    if (/\/show_image\.php\?.*img=company_image/.test(url)) {
      return route.fulfill({ contentType: 'image/svg+xml', body: DEMO_LOGO });
    }
    const { jsonRule, isDataTable, custom } = maskRules(url);
    if (!jsonRule && !isDataTable && !custom) return route.fallback();
    try {
      const response = await route.fetch();
      const json = JSON.parse(await response.text());
      await maskJson(route, json);
      // Same content type as the original (the calendar's JSON comes as text/html).
      return route.fulfill({ response, body: JSON.stringify(json) });
    } catch (error) {
      blocked.push(`unmaskable ${url}: ${error.message.split('\n')[0]}`);
      leakOriginals.add('\u0000unmaskable'); // makes assertNoLeaks fail the scene
      return route.abort('blockedbyclient');
    }
  });
}

/**
 * The logged-in user's name and e-mail are not in any response (session state), so this one
 * element, found by its stable data-cy hook, gets its text swapped in the DOM.
 */
async function fakeTopbarUser(p) {
  const button = p.locator('[data-cy="dropdown-profile-topbar"]');
  const current = await button
    .evaluate((b) => ({ name: b.querySelector('.name')?.textContent.trim() ?? '', mail: b.querySelector('small')?.textContent.trim() ?? '' }))
    .catch(() => null);
  if (!current || !current.name || current.mail.endsWith('@example.com')) return; // absent, or already faked
  const name = fake('person', current.name);
  fake('email', current.mail); // remembered for the leak check; shown as the fake name's address
  const mail = `${name.toLowerCase().normalize('NFD').replace(/[^\w\s]/g, '').replace(/\s+/g, '.')}@example.com`;
  await button.evaluate(
    (b, { name, mail }) => {
      const n = b.querySelector('.name');
      const m = b.querySelector('small');
      if (n) n.textContent = name;
      if (m) m.textContent = mail;
    },
    { name, mail },
  );
}

/** Where a leaked value sits: frame + element path, so the rule can be fixed without printing it. */
async function whereIs(p, value) {
  for (const frame of p.frames()) {
    const path = await frame
      .evaluate((value) => {
        const describe = (el) => {
          const parts = [];
          for (let e = el; e && e !== document.body && parts.length < 5; e = e.parentElement) {
            parts.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : ''));
          }
          const td = el.closest('td');
          const table = el.closest('table');
          const header = td && table ? table.querySelectorAll('thead th')[td.cellIndex]?.textContent.trim() : null;
          return parts.join(' > ') + (header ? ` [column "${header}"]` : '');
        };
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) if (walker.currentNode.textContent.includes(value)) return describe(walker.currentNode.parentElement);
        const input = [...document.querySelectorAll('input, textarea')].find((i) => i.value.includes(value));
        return input ? describe(input) + ' (value)' : null;
      }, value)
      .catch(() => null);
    if (path) return ` in ${new URL(frame.url()).pathname} ${path}`;
  }
  return '';
}

const NOT_ALNUM = '[^\\p{L}\\p{N}]';
const isVisible = (visible, value) =>
  new RegExp(`(^|${NOT_ALNUM})${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|${NOT_ALNUM})`, 'u').test(visible);
// Phone numbers as people write them: +41 / 0041 / 0xx, with separators (EANs have none).
const PHONE = /(?:\+|\b00)\d{2}[\s/-]\d[\d\s/-]{6,}\d|\b0\d{2}[\s/-]\d{3}[\s/-]\d{2}[\s/-]\d{2}\b/g;

/**
 * Second net: every staff name is a known value, even where no rule masked it yet (a new
 * page, a renamed field). Loaded once with a read-only GET using the tab's session.
 */
let staffLoaded = false;
async function rememberStaff(p) {
  if (staffLoaded) return;
  const response = await p.request.get(`${ERP}/json/v1/user/user/dropdown`);
  if (!response.ok()) throw new Error(`cannot load the staff list for the leak check (HTTP ${response.status()})`);
  const { data } = await response.json();
  for (const { label } of data ?? []) if (typeof label === 'string') fake('person', label);
  staffLoaded = true;
}

/** Fails the scene if a real value we replaced, a staff name, or a foreign e-mail/phone number is visible. */
async function assertNoLeaks(p, { force = false } = {}) {
  if (!force && !p.url().startsWith(ERP)) return;
  await rememberStaff(p);
  await fakeTopbarUser(p);
  if (leakOriginals.has('\u0000unmaskable')) throw new Error('a response could not be masked (see the guard list)');
  const texts = [];
  for (const frame of p.frames()) {
    texts.push(await frame.evaluate(() => document.body?.innerText ?? '').catch(() => ''));
    texts.push(await frame.evaluate(() => [...document.querySelectorAll('input, textarea')].map((i) => i.value).join('\n')).catch(() => ''));
  }
  const visible = texts.join('\n');
  const hint = (v) => `"${v.slice(0, 2)}…" (${v.length} chars${leakSource.has(v) ? ', ' + leakSource.get(v) : ''})`;
  const leak = async (what, v) => { throw new Error(`${what}: ${hint(v)}${await whereIs(p, v)}`); };
  for (const original of leakOriginals) if (isVisible(visible, original)) await leak('personal data still visible', original);
  for (const email of visible.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) {
    if (!email.endsWith('@example.com')) await leak('unmasked e-mail address visible', email);
  }
  for (const phone of visible.match(PHONE) ?? []) {
    if (!phone.startsWith(FAKE_PHONE_PREFIX)) await leak('unmasked phone number visible', phone);
  }
}
