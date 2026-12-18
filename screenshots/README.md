# Screenshot harness

Takes screenshots of every **read-only** Cycle Customiser feature in the real ERP, using the
dev browser (logged-in profile in `.wxt/chrome-data`, dev build of the extension).

```bash
pnpm dev:screenshots     # terminal 1: pnpm dev + DevTools port 9240; log into the ERP if asked
pnpm screenshots         # terminal 2: all scenes → ~/Downloads/cycle-customiser-screenshots/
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

Personal data is covered with solid black boxes, drawn like the marks (overlay, removed after):

- every ERP shot: the Mandant switcher and the logged-in user (top bar);
- per scene (`redact: [...]`): customer/staff names, addresses, phone numbers, e-mails,
  ID numbers and free-text comments: e.g. the Kunde / Erfasst durch / Bemerkung columns
  (DEMO rows stay visible: generated data), the customer block on a rental, the signature
  dialog's greeting and e-mail, the Mitarbeiter column, Standort (holds renter names).

Specs are selectors, `{ column: 'Header text' }` or `{ firstLine: selector }`; see
`redactionBoxes()` in `prelude.js`. Boxes are clipped to what is visible and cut around open
dialogs. A spec that matches nothing prints a note, so a renamed column can't leak silently.
Before a scene runs, its old screenshots are trashed; a failed scene trashes what it saved.

## Scenes

| Scene | Shows |
|---|---|
| 01-options | Settings page (viewport + full length) |
| 02-popup | Toolbar popup |
| 03-rental-list | Mietende colours, badges, open amount, reserved+paid on live data |
| 04-rental-list-demo | Same with demo rows: every colour case |
| 05-rental-action-menu | Row menu with "Drücken" and blinking "Unterschreiben" |
| 06-rental-detail, 06-signature-dialog | Blinking "Unterschrift", hidden "Rechnung"; signature dialog with pre-filled name and green save |
| 08-rental-new-erfasst-durch | Filtered "Erfasst durch" dropdown (form never submitted) |
| 09-customer-registration | Rearranged registration form, second submit button |
| 10-rental-fleet | Mietflotte print button |
| 11-storage-order | Check-in colours (needs `STORAGE_ORDER_URL`) |
| 12-fahrzeuglager | Sticker print + shop sync buttons |
| 13-absence-calendar | Export button |
| 14-rechnungen | "Alle Rechnungen herunterladen" |
| 15-rechnung-detail | EP+N% buttons (needs `RECHNUNG_URL`) |

Not covered on purpose: Inventur (Reservation, Einzelmodus), anything that prints, downloads,
syncs or saves.

A scene is `prelude.js` + one `scenes/NN-name.js`, wrapped by `run.sh` into a
`playwright-cli run-code` function. To add one, copy a scene and use `newErpPage()`, `waitAny()`,
`shot()` / `shotOf()` with a `mark`.

Screenshots of live data show real customers. Use the demo-row shots for anything public.
