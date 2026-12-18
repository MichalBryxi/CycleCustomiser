# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

Chrome Manifest V3 extension (WXT + TypeScript) that injects configurable workflow helpers into the ERP at `https://erp.app-room.ch/*`. Each helper is a small feature tied to a specific ERP page that the user can toggle on/off via the extension settings page. The extension has no backend — all state is stored in Chrome local (per-device) storage.

## Commands

```bash
pnpm dev          # Start WXT dev workflow; launches Chromium and opens erp.app-room.ch
pnpm build        # Production build → build/chrome-mv3/
pnpm zip          # Chrome Web Store ZIP
pnpm clean        # Clean build artifacts
pnpm dev:screenshots  # pnpm dev + DevTools port 9240, for the screenshot harness
pnpm screenshots      # Read-only, anonymised feature screenshots → ~/Downloads (see screenshots/README.md)
pnpm release:patch / release:minor / release:major  # Bump version, build, zip, commit, tag, push
```

The release commands are fully automated via npm lifecycle hooks (`version` / `postversion`). The required steps in order:

1. Commit all feature/fix code changes that belong in the release.
2. Add a new `## [X.Y.Z] - YYYY-MM-DD` entry to `CHANGELOG.md` for the version you are about to release (check `package.json` for current version and increment accordingly). **Changelog entries must be written in English.**
3. Commit the changelog: `git add CHANGELOG.md && git commit -m "docs: update changelog for vX.Y.Z"`
4. Run `pnpm release:patch` / `release:minor` / `release:major` — this bumps `package.json`, builds, zips, commits the version bump, tags, and pushes everything

Never run the release command before the changelog entry is committed — the tag will point to a commit without the corresponding changelog entry.

Chromium binary is auto-detected at `/Applications/Chromium.app/Contents/MacOS/Chromium` on macOS. Override: `CHROMIUM_BIN="/path/to/chromium" pnpm dev`.

Load unpacked in `chrome://extensions`: `build/chromium-mv3-dev` for dev, `build/chrome-mv3` for production builds.

**No automated tests.** Validate changes with `pnpm build`.

## Architecture

### Entry points

| File | Role |
|------|------|
| `entrypoints/content.ts` | Content script; registers on all `erp.app-room.ch` URLs; starts `ContentFeatureRuntime` |
| `entrypoints/background.ts` | Service worker; handles print job messages and registration→rental redirect |
| `entrypoints/popup/main.ts` | Compact popup: global on/off toggle + link to settings |
| `entrypoints/options/main.ts` | Full settings page: per-feature toggles + inline config (rental skip pattern, registration field matrix); renders extension version in footer |
| `entrypoints/print/main.ts` | Extension print preview page used by the rental print feature |

### Feature registry pattern

`src/lib/content/feature-runtime.ts` (`ContentFeatureRuntime`) is the core engine:
- Loads settings on startup, re-evaluates on `wxt:locationchange`
- For each feature in `CONTENT_FEATURES`, checks URL conditions and waits for the anchor selector to appear in the DOM
- Mounts/removes features via WXT's `createIntegratedUi`
- Watches per-feature settings: disabling a setting calls the feature's `remove()` and unmounts the UI

`src/lib/content/feature-config.ts` (`CONTENT_FEATURES`) is the central registry. Each entry has:
- `id` — must match a `FeatureId` in `src/lib/types.ts`
- `url` — `{ pathEquals }`, `{ pathStartsWith }`, or `{ pathEquals, searchIncludes }`
- `anchor` — CSS selector or XPath; runtime waits for this element before mounting
- `append` — `'before'` or `'after'` the anchor (defaults to after)
- `mount(wrapper)` / `remove()` callbacks

For behavior-only features (no visible UI), mount a hidden wrapper using the `mountHiddenFeature` helper in feature-config.ts.

**The same `FeatureId` can appear more than once in `CONTENT_FEATURES`** (e.g. to target both the list page and the detail page under one settings toggle). Both entries are mounted/unmounted based on the single shared setting — add the new types/settings entry once, register two `CONTENT_FEATURES` entries.

### Existing features

| `FeatureId` | ERP URL | Anchor selector | What it does |
|---|---|---|---|
| `rentalPrintButton` | `/rental/rent` | XPath: button "Zeitachse" | Adds "Drücken" to row action menus; opens print preview with row data |
| `unterschriftHighlight` | `/rental/rent` | XPath: button "Zeitachse" | On dropdown open in the action column, blinks "Unterschreiben" button red |
| `unterschriftHighlight` | `/rental/rent/:id` | XPath: button "Unterschrift" | Blinks the "Unterschrift" button red on the rental detail page |
| `rentalHideRechnungButton` | `/rental/rent/:id` | XPath: button "Rechnung" | Hides the "Rechnung" button |
| `rentalSignatureNamePrefill` | `/rental/rent/:id` | XPath: button "Unterschrift" | Pre-fills the name field in the signature dialog |
| `rentalSignatureSaveButton` | `/rental/rent/:id` | XPath: button "Unterschrift" | Styles the signature dialog save button green |
| `rentalErfasstDurchFilter` | `/rental/rent/new` | `input[name="rental.rent.form.user"]` | Filters "Erfasst durch" dropdown by regex |
| `rentalListOnTime` | `/rental/rent` | XPath: table with a "Mietende" header | Colors the "Mietende" cell of "Vermietet" rows green while the end is still ahead — full green from 3.5 h left, fading to near-white at the Mietende |
| `rentalListOverdue` / `…30` / `…60` | same | same | Colors the "Mietende" cell of "Vermietet" rows yellow / orange / red by how long ago it passed |
| `rentalListOverdueBadge` | same | same | Adds a badge with the remaining ("-2 Std.", black on white) or overdue ("+45 Min.", white on black) duration to the "Mietende" cell |
| `rentalListOpenAmount` | same | same | Colors the "Offener Betrag" cell red when the amount is > 0 |
| `rentalListReservedPaid` | same | same | Colors the "Status" cell red for "Reserviert" rows whose "Offener Betrag" is 0 |
| `rentalListDemoRows` | same | same | Off by default; injects display-only demo rows covering every colouring case |
| `checkInQuantityWarning` | `/start.php?men_link=storage` | `#bestell_artikel` | Color-highlights rows by check-in status |
| `printLabelsByCheckInQuantity` | same | `#etiketten_button` | Auto-fills label-print quantities from check-in amounts |
| `customerRegistrationFields` | `/customer_registration/customer` | `app-registration form button[type="submit"]` | Per-field: move to Extra, mark mandatory, override multilingual labels; sets default language |
| `registrationToRental` | same | same | Adds a second submit button that opens a new rental pre-filled with the customer |
| `fahrzeuglagerShopSync` | `/start.php?men_tool=fahrzeuglager` | `#list_button_primary` (button) + `body` (resume) | For every green-basket row: clicks the pencil, then "In Shop aktualisieren" on the edit page, returns to the list, pages through; progress in `local:` storage, results panel with CSV download |
| `inventurReservation` | `/start.php?men_tool=inventur` (iframe) | XPath: h2 "Inventarerfassung" | "Artikelreservation laden" button reads an .xlsx (own reader in `src/lib/xlsx.ts`, no library) into `local:inventurReservationData`; on `#art_ean` Enter/change shows one box per "RESERVATION => ÜBERNAHME" column (grey 0 / blinking green); new boxes slide in from the left and push the old ones out to the right |
| `inventurEinzelmodus` | same | same | "Einzelmodus" switch (off by default, state in `local:inventurEinzelmodusActive`): 250 ms after the last `#art_ean` input it focuses `#btn_einbuchen` (a programmatic `click()` moves no focus, so focusing is what blurs `#art_ean` and makes the ERP run its lookup), waits via `PerformanceObserver` (resource timing, registered *before* the action — the ERP's lookup is a synchronous XHR that is already done when `focus()` returns) until a request has finished plus 200 ms network quiet; if the hidden `#art_id` is empty (not found — never check the field's colour) it plays the theme's error sound and stops, otherwise it clicks `#btn_einbuchen`, waits again and refocuses `#art_ean`. A second switch "Ton bei Erfolg" (off by default, `local:inventurEinzelmodusSuccessSound`) plays the theme's success sound after a successful Einbuchen |
| `rechnungenDownloadAll` | `/start.php?men_tool=rechnungen` | `#overview_rechnungen` (button moved into `#hbreadcrumb`) | "Alle Rechnungen herunterladen": for every row POSTs `file_id`+`button=doc` via fetch, follows the "Dokument herunterladen" link and adds the PDF as `<Beleg-Nr>.pdf` to one ZIP (own writer in `src/lib/zip-writer.ts`) saved as `YYYY.MM.DD HH:mm - Rechnungen - <Mandant>.zip`, Mandant read from the top frame's `topbar-location-switch`; pages through with "Nächste" from page 1; progress/result panel pinned bottom right in the top ERP page (`rechnungen-download-panel.ts`) |
| `rechnungenMitarbeiterPreis` | `/start.php?men_tool=rechnungen` | `#positionen` | Adds EP+N% button per invoice line; only shown when Kundentyp matches a regex |

### Themes

A theme is a general, per-user customisation, not a sound setting and not owned by one feature. `src/lib/themes.ts` lists the themes (`THEMES`, named by emoji only, no descriptions); the choice is the `theme` setting, picked on the options page in the "Thema" section (a select box plus ▶ Erfolg / ▶ Fehler preview buttons). `background.ts` assigns a random theme on `onInstalled` when none is stored yet (new install, or the update that introduced themes), so people working side by side differ; a stored theme is never overwritten. Controllers read it once at mount (`getSettings()`); changing it reloads ERP tabs like any setting.

Today a theme picks the feedback sounds: `src/lib/sounds.ts` has one synthesised `success` and `error` sound per theme (Web Audio, no files) and `SoundPlayer` (one `AudioContext`; call `unlock()` from a user gesture). To make a feature beep, use a `SoundPlayer` — don't write oscillator code in a controller.

### Settings model

- `src/lib/types.ts` — `FeatureId` union; `ExtensionSettings` interface (add every new setting here)
- `src/lib/settings.ts` — `DEFAULT_SETTINGS`, `FEATURE_DEFINITIONS` (German labels/descriptions), `FEATURE_SETTING_GROUPS` (breadcrumbs for the options page)
- Storage keys: `local:<settingId>`, managed via WXT storage API (intentionally non-synced — settings are per-device)
- `getSettings()` passes `{ fallback: DEFAULT_SETTINGS[key] }` for every key — missing storage entries transparently return the default. Do not add an `ensureDefaultSettings()`-style pre-population step; the fallback makes it redundant.

The `customerRegistrationFields` feature uses a flat key pattern for per-field settings:
`customerRegistrationField.<fieldId>.moveToExtra`, `.mandatory`, `.label.<lang>` (lang: `de | en | it | fr`).

## Adding or changing a feature

1. Add the typed setting to `src/lib/types.ts` (`FeatureId` union + `ExtensionSettings` field)
2. Add default value to `DEFAULT_SETTINGS` and German label/description to `FEATURE_DEFINITIONS` in `src/lib/settings.ts`
3. Create a controller class under `src/lib/content/`
4. Register it in `src/lib/content/feature-config.ts` with the correct URL condition and anchor selector

## DOM observation and polling rules

MutationObservers are fine — the problem is feedback loops and active polling, not observers themselves.

- **No active polling**: never use `while`-loops or `setInterval` to check `location.pathname` or DOM state. One-shot async waits (e.g. `waitForElement` using `setTimeout`) that resolve once and stop are acceptable.
- **URL changes**: prefer `wxt:locationchange` over writing a custom URL-watching MutationObserver. `wxt:locationchange` is also called by the feature runtime on every navigation, so `handleNavigation()` / `sync()` re-runs automatically.
- **Anchor timing matters**: use the most specific anchor that is only in the DOM once the relevant content is fully rendered. For example, `app-registration form button[type="submit"]` guarantees all form inputs exist, whereas `app-registration form` appears before Angular has rendered the inputs.
- **Idempotency is mandatory for any observer callback**: a function called by a MutationObserver must be a no-op when the DOM is already in the desired state. Setting `element.textContent = value` always replaces the text node even when the string is identical — use the `setText()` helper (which checks before mutating) instead. Non-idempotent mutations inside an observer callback cause infinite loops: observer fires → mutation → observer fires → …
- **Disconnect before applying, reconnect after**: when an observer callback makes multiple DOM mutations (e.g. applies several field customisations), disconnect the observer at the start of the callback and reconnect in a `finally` block. This prevents any mutation made during the callback from re-triggering the observer. The `this.applying` reentrancy flag is NOT sufficient — MutationObserver callbacks are asynchronous (queued and fired when the call stack is empty), so the flag is cleared before queued mutations fire. See `applyFieldCustomisations` in `customer-registration-fields-controller.ts`.
- **Cross-frame / cross-page state**: use WXT's `storage` API (`storage.getItem` / `storage.setItem`) instead of `sessionStorage` or `localStorage`. Use the `local:` prefix — **do not use `session:`**. `chrome.storage.session` throws "Access to storage is not allowed from this context" in content scripts running inside subframes (e.g. the customer registration page when embedded in the ERP). `chrome.storage.local` works reliably in all content-script contexts. Always call `clearState()` explicitly after use so `local:` state does not linger across browser restarts.

- **Reacting to ERP page navigation from the background**: `wxt:locationchange` in content scripts does not fire for the Angular SPA at `customer_registration/` (the SPA's pushState is not intercepted by WXT after `document_idle`). Use `chrome.webNavigation.onCompleted` (full HTTP loads) **and** `chrome.webNavigation.onHistoryStateUpdated` (SPA pushState navigations) in `background.ts` to reliably detect navigation to a specific URL. Requires `webNavigation` in `permissions`. Use `chrome.tabs.update(tabId, { url })` to redirect — no `tabs` permission needed when the target URL matches `host_permissions`. See `handleResultPage` in `background.ts`.

- **Language selector on `/customer_registration/customer`**: the `ng-select` at `ng-select.language-select` does **not** mutate the `lang` attribute on the existing `<span lang="...">` when the user picks a language — it **replaces** the span with a new element. Observing `span[lang]` for `attributeFilter: ['lang']` does not fire. Instead observe the parent `.ng-value-container` for `{ childList: true, subtree: true }`. See `bindLanguageObserver()` in `customer-registration-fields-controller.ts`.

## Settings changes reload the page — no teardown needed

When any setting is saved from the options page or popup, **all open ERP tabs are reloaded** via `reloadErpTabs()` (see `src/lib/extension-tabs.ts`). The content script then reinitialises from scratch with the new settings.

Consequences:
- **Do not implement `remove:` callbacks** in `feature-config.ts`. They are never called for settings changes.
- **Do not restore DOM state** on disable (original button text, removed elements, cleared classes). The page reload provides a clean slate.
- **Do not add `watchSetting` watchers** inside controllers. Per-feature setting reactions are handled by reload; `feature-runtime.ts` no longer sets up per-feature watchers either.
- For **SPA navigation** (URL changes within the ERP), the feature runtime calls `ui.remove()` and `definition.remove?.()`, but since the SPA replaces the DOM, any zombie observers or event listeners on disconnected elements are harmless and will be GC'd.
- Keep only **setup code** in controllers (`sync(true)`, `apply`, `mount`). The `sync(false)` / disabled branch can be a no-op.
- **Observer disconnect on form rebind** is still valid (same-session, same-page): when `bindCurrentForm()` finds a new form element it calls `detachForm()`, which disconnects the old `formObserver` and removes stale event listeners before attaching to the new element.

## Conventions

- All user-facing text (options page, popup labels, descriptions) must be in **German**
- The options page at `entrypoints/options/` is German-only
- Use stable ERP DOM selectors: element IDs, `formcontrolname` attributes, known table IDs — not fragile class names
- When writing to Angular-backed inputs: set the DOM `.value` and dispatch bubbling `input` and `change` events so Angular's form state stays in sync
- Avoid broad refactors and unrelated formatting changes — the repo is intentionally small and feature-focused
- **Code identifiers must be in English** (class names, method names, variable names, data-attribute values). User-facing strings — settings labels, descriptions, UI button text matches — stay in German.

## WXT-specific gotchas

- **`world: 'MAIN'` content scripts are not auto-registered in the manifest.** WXT 0.20.x builds them as "unlisted scripts" (output appears in `build/` but has no `content_scripts` entry). To run code in the page's JS context, inject it programmatically via `chrome.scripting.executeScript` (requires `scripting` permission) or via a `<script>` tag from an isolated-world content script. For most ERP features, a direct `fetch()` from the isolated world (sharing the page's session cookies) is simpler and avoids MAIN-world complexity entirely.

- **Detecting Vue dropdown open state**: The ERP inserts dropdown content dynamically as a child of the trigger container (e.g. `.action-btn-container`) — it is not pre-rendered and hidden. The correct pattern: on `document` `click`, verify the click landed inside the relevant container, then try to find the target element immediately. If it is not there yet, attach a `MutationObserver` to the trigger container with `{ childList: true, subtree: true }` and disconnect as soon as the target is found. No timeout, no attempt counter, no `requestAnimationFrame` loop — the observer is purely event-driven and costs nothing while idle; once the SPA navigates away the detached container is GC'd. **Do not use `requestAnimationFrame`** — it races with Vue's async DOM insertion and will lose. **Do not check `element.offsetParent !== null`** to test visibility at insertion time — the element may not be painted yet. **Do not observe `document.body`** — unnecessarily broad for a container-scoped insertion. Use `element.textContent?.trim().includes(…)` for text matching. See `rental-list-signature-highlight-controller.ts`.
