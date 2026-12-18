# Screenshot harness

Takes screenshots of every **read-only** Cycle Customiser feature in the real ERP, using the
dev browser (logged-in profile in `.wxt/chrome-data`, dev build of the extension).

```bash
pnpm dev:screenshots     # terminal 1: pnpm dev + DevTools port 9240; log into the ERP if asked
pnpm screenshots         # terminal 2: all scenes → docs/screenshots/ (committed; the main README shows them)
pnpm screenshots 03 06   # only scenes whose file name starts with 03 or 06
```

Optional: `cp screenshots/config.env.example screenshots/config.env` and set a rental,
a Lagerbestellung and an invoice to photograph.

Requires the Homebrew `playwright-cli` and `jq`.

## What keeps it read-only

- **Inventur is never opened.** Its URL is refused before navigation and blocked in the network.
- **Network guard.** Every ERP tab the harness opens aborts all non-GET requests
  (POST/PUT/PATCH/DELETE). Even a click that misfires cannot save, book or sign anything.
  The guard also blocks the PDF URLs that trigger CUPS direct printing, and it closes any new tab
  or popup (print preview, downloads) at once. Blocked requests are printed per scene.
- **Nothing that acts gets clicked.** The harness only clicks things that open UI: a row's
  action menu, the signature dialog (closed again with Escape/Abbrechen), the "Erfasst durch"
  dropdown, and "Bearbeiten" to open a rental. "Drücken", shop sync, sticker print,
  export, download-all and EP+N% are photographed, never clicked.
- **Preflight.** Shop sync, the absence export and registration → rental resume from
  extension storage on page load. The harness refuses to start while any of that state exists.
- **ERP modals are never dismissed through the ERP.** Closing the "Dublettenprüfung" modal,
  even with Escape, sends `PUT …/keepnewcontact`. The harness only hides it in the DOM, and it
  never presses Escape anywhere.
- **Own tabs.** Each scene works in a new tab and closes it. Your open tabs are not touched.
  The only setting it changes is `rentalListDemoRows` (scene 04, display-only demo rows),
  and it restores it afterwards.

## Health checks

The dev extension is loaded over the DevTools pipe (Chrome no longer accepts `--load-extension`),
and it can disappear from a running dev browser (`chrome://extensions` is then empty). So:

- before every scene, the harness checks that the extension still answers, and stops with
  "EXTENSION GONE … run `pnpm dev:screenshots` again" if it doesn't;
- every ERP tab waits for the extension's content script to start in the page; if it doesn't
  start, the tab is reloaded once and the scene then fails with a clear message.

## Marks

Every screenshot gets a cute purple "look here" mark around what the extension changed:
a wavy outline with a soft shadow. It's an overlay drawn just before the screenshot
and removed right after. A scene passes `mark: [...]` to `shot()` / `shotOf()`: CSS or XPath
selectors, or `{ selector, group: true }` for one outline around all matches.

## Anonymisation

No black boxes: personal data is replaced **in the ERP's responses**, before the page renders
it, with fakes that can't be mistaken for real data: "John Doe", "Jane Test",
"Test Street 3", "9994 Demo City", `john.doe@example.com`, "+1 555-0142" (the range reserved
for fiction), "Test comment (demo data)", "Demo Branch C", "Demo AG"; inventory as "Test Marke 1",
"Test Modell 2", "Test Farbe 3" and numbers as 12345… (article numbers, EANs, serials,
prices like 1234.00). The same real value
always gets the same fake, so the list, the detail page and the signature greeting agree.
Everything lives in `anonymise.js`:

- `MASK_JSON`: JSON API fields by endpoint and key path (rental list and detail, contact,
  signature greeting, staff dropdown, Mandant/company info for the top bar);
- `MASK_DATATABLES`: legacy DataTables (`AJAX_class.php`) columns by title, read from the
  page's own DataTables settings (Fahrzeuglager: Art. Nr., Barcode, Rent-EAN, Marke, Modell,
  serial numbers, Farbe, VP, AP, Standort, Einkaufsort; Rechnungen: Kunde, PLZ / Ort);
- `MASK_CUSTOM`: anything else, as a function (the absence calendar's staff names);
- the logged-in user's name in the top bar is not in any response, so that one element
  (`data-cy="dropdown-profile-topbar"`) gets its text swapped in the DOM.

The scene 04 rental list goes further: it is answered with only the extension's DEMO rows.
The options page's Erfasst-durch regex shows a placeholder (on screen only, not saved).

**Leak check** before every ERP screenshot: the scene fails (and its screenshots are
trashed) if any real value that was replaced, any staff name (the staff list is loaded once,
read-only), or any e-mail/phone number that is not one of the fakes is visible anywhere on
the page, inputs and iframes included. The error says where (frame, element, column) without
printing the value. A rule that finds nothing to mask (renamed column, changed response)
also fails the scene instead of passing silently.
Before a scene runs, its old screenshots are trashed; a failed scene trashes what it saved.

## Scenes

| Scene | Shows |
|---|---|
| 01-options | Settings page |
| 02-popup | Toolbar popup |
| 04-rental-list-demo | Rental list with only the demo rows (plus one faked real row): every colour, badge, open amount, reserved+paid, "Drucken", and a row menu with the blinking "Unterschreiben" |
| 05-rental-print | What "Drucken" prints (list cut to 3 rentals, demo rows off for the run) |
| 06-rental-detail, 06-signature-dialog | Blinking "Unterschrift", hidden "Rechnung"; signature dialog with the conditions switch on (on screen only): pre-filled name and green save |
| 08-rental-new-erfasst-durch | "Erfasst durch" dropdown filtered to "^Jane " (pattern set for the run, then restored; form never submitted) |
| 09-customer-registration | Rearranged registration form, second submit button |
| 10-rental-fleet, 10-rental-fleet-print | Mietflotte print button; the labels it prints |
| 11-storage-order | Check-in colours (needs `STORAGE_ORDER_URL`) |
| 12-fahrzeuglager, 12-fahrzeuglager-stickers-print | Sticker print + shop sync buttons; the stickers it prints (list cut to 3 bikes) |
| 13-absence-calendar, 13-absence-calendar-csv | Export buttons; the CSV "CSV exportieren" generates |
| 14-rechnungen | "Alle Rechnungen herunterladen" |
| 15-rechnung-detail | EP+N% buttons (needs `RECHNUNG_URL`) |

**Prints** (`capturePrint`): the guard lets the extension's blank print window through; its
HTML is read over CDP while Chrome's print preview holds it, copied into an offline tab
rendered as print media (label prints as upright cards), leak-checked and screenshotted. The
print window is then closed, which cancels the print: nothing reaches a printer.
**Downloads** (`catchDownloads` + `shotCsv`): the extension's Blob download is caught in its
own script world and rendered as a table; nothing is saved to `~/Downloads`.

Not covered on purpose: Inventur (Reservation, Einzelmodus), the shop sync, "Alle Mandanten
exportieren" (switches the Mandant), "Alle Rechnungen herunterladen" (POSTs; the PDFs are
rendered by the server and can't be faked), direct CUPS printing, anything that saves.

A scene is `prelude.js` + `anonymise.js` + one `scenes/NN-name.js`, wrapped by `run.sh` into a
`playwright-cli run-code` function. To add one, copy a scene and use `newErpPage()`, `waitAny()`,
`shot()` / `shotOf()` with a `mark`, `capturePrint()`, `catchDownloads()`.
