# Changelog

## [0.32.1] - 2026-12-18

### Changes
- The extension is now called **Cycle Customiser** (formerly AppRoom Customiser).
- The homepage and changelog links point to the renamed GitHub repository.

## [0.32.0] - 2026-12-17

### New features
- **Theme**: new "Thema" section at the top of the settings page. Everyone picks a personal theme from a select box; themes are named by an emoji only: 🎵 🚲 🐄 👾 🤡 🐸 🚀 🤖 🎺 💧. A theme is a general personal customisation; for now it sets the success and error sounds of every feature that plays sounds, so people working next to each other can tell their own beeps apart (e.g. 🚲 bike bell and squeaky brake, 🐄 cowbell and "moo", 🤡 clown horn and sad trombone).
- Green "▶ Erfolg" and red "▶ Fehler" buttons next to the select box play the selected theme's sounds.
- Every user gets a random theme when the extension is installed, or on the update to this version. Once a theme is stored, randomly or picked by hand, it is kept.

### Changes
- **Lager — Inventur: Einzelmodus**: the success and error sounds now come from the selected theme. The previous sounds are the 🎵 theme.
- **Lager — Inventur: Einzelmodus**: no status text is shown next to the switches any more, neither after a successful booking nor on an error. The sounds are the only feedback; errors are still logged to the browser console.

## [0.31.0] - 2026-12-17

### New features
- **Lager — Inventur: Einzelmodus**: new "Einzelmodus" switch at the top of the Inventarerfassung page, off by default (the position is remembered). When it is on, every scanned barcode is booked automatically: 250 ms after the last keystroke in the Barcode field the extension leaves the field so the ERP looks the article up, waits for the ERP's answer and then clicks "Einbuchen". The cursor goes back to the Barcode field, ready for the next scan.
- If the ERP finds no article for the barcode (the field turns red), a short low "error" buzz plays, a red message is shown next to the switch and nothing is booked, so no new article is created by accident. The same buzz plays if the ERP does not answer within 8 seconds.
- A second switch, "Ton bei Erfolg" (off by default), plays a short bright chime after each successful booking.
- Can be turned off in settings under "Lager > Inventur".

### Changes
- **Lager — Inventur**: the Einzelmodus switches and the "Artikelreservation laden" button now share one line under the "Inventarerfassung" heading.

## [0.30.0] - 2026-12-14

### New features
- **Office — Rechnungen: download all invoices**: new button "Alle Rechnungen herunterladen", the first button in the Rechnungen toolbar. After a confirmation showing the number of documents, it downloads the PDF of every row (the same file as "Dokument herunterladen"), from page 1 to the last page, respecting the active filter. The documents are fetched in the background, so the list stays on screen.
- All PDFs are saved together as one ZIP file named "YYYY.MM.DD HH:mm - Rechnungen - <Mandant>.zip", where the Mandant is the current location from the top bar (e.g. "1234 _ Muster Filiale _ Muster AG", with characters not allowed in file names replaced by "_"). Each PDF inside is named after its Beleg-Nr.
- While running, a panel pinned to the bottom right of the screen shows the current document and page, a progress bar, saved and failed counts and a "Stopp" button. PDFs collected before a stop or an error are still saved. Afterwards the panel shows the result and the failed documents until it is closed.
- Can be turned off in settings under "Office > Rechnungen".

## [0.29.0] - 2026-12-13

### New features
- **Lager — Inventur: Artikelreservation while scanning**: new button "Artikelreservation laden" on the Inventarerfassung page loads an .xlsx file. The extension looks for the column group "RESERVATION => ÜBERNAHME" and the "Barcode" column and keeps the data in the extension's local storage, so it survives page reloads and browser restarts.
- When a barcode is entered or scanned into the Barcode field, one box per location appears in the Anzahl/Einbuchen panel (e.g. "Thun = 27"): faint grey for 0, blinking bright green for a reservation. A barcode listed on several rows gets one line of boxes per row; an unknown barcode shows a grey "nicht gefunden" box.
- On every scan the new boxes slide in from the left and push the previous ones out to the right, so a new scan is visible even when the values are the same.
- Once a file is loaded, the button becomes "Artikelreservation entfernen" with the file name, number of barcodes and load time. Removing the file clears the boxes and turns the scan lookup off.
- Can be turned off in settings under "Lager > Inventur".

## [0.28.2] - 2026-12-09

### Fixes
- **Fahrzeuglager — "In Shop aktualisieren"**: the result of each save is now taken from the ERP's own success/error messages (toastr), so a save the ERP rejected is reported as failed instead of updated. All ERP messages are listed as the reason in the panel and the CSV.
- If the ERP returns the vehicle list after the save, the result is read there instead of being reported as "Detailseite wurde nicht geöffnet". A pencil click that does not open the edit page now has its own message.
- The run waits until the table has finished redrawing before choosing the next row, so bikes are no longer missed after a list reload.
- The results panel now stays fixed in the bottom-right corner of the screen instead of appearing at the bottom of the long list frame.
- A run can no longer start twice on the same page.

## [0.28.1] - 2026-12-09

### Changes
- **Fahrzeuglager — "In Shop aktualisieren"**: the confirmation now states the maximum number of bikes that can be updated (remaining pages × rows per page) instead of an estimate based on the basket colours of the current page.

## [0.28.0] - 2026-12-09

### New features
- **Fahrzeuglager — "In Shop aktualisieren" for every bike**: new toolbar button "In Shop aktualisieren". After a confirmation showing roughly how many bikes the current filter covers, it works through the list like a user would: for every row with a green basket it clicks the pencil, clicks "In Shop aktualisieren" on the edit page and returns to the list, then continues with "Nächste" until the last page. Rows with any other basket colour are left alone; if the edit page has no "In Shop aktualisieren" button, the bike is skipped.
- Before every click the extension checks that it is exactly the intended element: the row's own edit form, the single "In Shop aktualisieren" button (never "Aus Shop entfernen") and the table's own "Nächste" link. If the edit form fails the browser's field validation (e.g. an invalid net price), nothing is clicked and the bike is reported as failed with the reason.
- A panel in the bottom-right corner shows progress with a "Stopp" button, then the result per bike in collapsible sections (failed, updated, skipped). It stays open until closed with its ×, and the full log can be downloaded as CSV (time, result, reason, Art. Nr., Marke, Modell).
- Optional console logging can be enabled in settings under "Lager > Fahrzeuglager".

## [0.27.0] - 2026-10-07

### New features
- **Rental list — reserved rentals with nothing left to pay**: for rows with status "Reserviert" whose "Offener Betrag" is 0, the "Status" cell is now coloured red. Nothing is coloured when the "Offener Betrag" column is hidden. Separate toggle in settings under "Rental > Vermietungen", on by default.

### Changes
- **Rental list — demo rows**: two "Reserviert" rows added, one with nothing left to pay (red "Status") and one with an open amount (no colouring). Eleven demo rows in total.

## [0.26.2] - 2026-10-05

### Fixes
- **Fahrzeuglager — Etiketten drucken**: after filtering the list by bike type, the button reported "Keine Zeilen gefunden." It now also finds the rows of the filtered table, including when its column headers sit in a separate header table or the size column is not called "RH / Form".

## [0.26.1] - 2026-08-20

### Fixes
- **Registration — empty email address**: submitting with the email field empty showed the "Bitte E-Mail-Adresse eingeben." message but left the field looking normal. It is now framed in red like every other missing field. The same applied the other way round: correcting a malformed address made the red frame disappear while the message was still there.

### Changes
- **Registration — email field**: the "john.doe" and "example.com" placeholders are gone; both halves start empty.
- **Registration — email field**: the arrow keys now cross the "@". Right arrow at the end of the first half jumps to the start of the second, left arrow at the start of the second jumps back — so it types like a single field.

## [0.26.0] - 2026-08-20

### Changes
- **Registration — phone fields**: the "+" in front of the number now sits inside the input instead of in a grey box beside it. No border, no background, and clicking it puts the cursor in the field.
- **Registration — email field**: the "@" between the two halves is no longer a separate box either. It keeps only the line above and below, the two inputs drop their facing borders, and the local part is right-aligned, so "name@domain" reads as a single field. Focus ring and the red border for an invalid address now frame that whole field rather than one half of it.
- **Registration — invalid fields**: the warning icon inside the input is gone on every field. An invalid entry is shown by the red border and the red message underneath.

## [0.25.0] - 2026-08-15

### Changes
- **Rental list — demo rows**: the three green rows now walk the whole colour ramp — one minute below the 3 hours 30 minutes cap, at the halfway point, and in the last minute before the "Mietende". The separate row that demonstrated the switch from green to yellow has been dropped; the one-minute row shows the same thing. Nine demo rows in total.

## [0.24.0] - 2026-08-15

### New features
- **Rental list — rentals still on time**: for rows with status "Vermietet" whose "Mietende" has not been reached yet, that cell is now coloured green. The shade says how much time is left: full green from 3 hours 30 minutes onwards, then one step paler every minute until it is almost white at the "Mietende". From there the existing yellow/orange/red colouring takes over. Separate toggle in settings under "Rental > Vermietungen", on by default.

### Changes
- **Rental list — the duration badge now also counts down**: before the "Mietende" it is white with black text and shows the remaining time ("-2 Std. 15 Min."); afterwards it stays black with white text and counts up as before ("+45 Min."). Same single toggle as before, now named "Restzeit / überschrittene Zeit als Badge".
- **Rental list — demo rows**: extended to ten rows so the green range is covered too (full green, half faded, almost white), including one row that switches from the palest green to yellow after about a minute.

## [0.23.1] - 2026-08-15

### Changes
- **Rental list — demo rows**: the expectation of each demo row ("Keine Markierung.", "Mietende gelb + Badge „+1 Min."", …) now sits in the "Bemerkung" column instead of being appended to "Kunde". Because the demo rows are clones of a real rental row, the Bemerkung cell previously showed that rental's remark; it is now overwritten. "Kunde" shows only the demo label.

## [0.23.0] - 2026-08-15

### New features
- **Rental list — overdue rentals**: for rows with status "Vermietet", the "Mietende" cell is now coloured by how long ago that time passed — yellow once it is reached, orange from 30 minutes, red from 60 minutes. Each threshold has its own toggle in settings under "Rental > Vermietungen"; when several are on, the most severe applies. The colour changes on its own while the list stays open, without a page reload.
- **Rental list — overdue duration**: the same cell gets a black badge with white text showing how far past the "Mietende" a rental is ("+45 Min.", "+2 Std. 15 Min."), counting up every minute. Separate toggle in settings.
- **Rental list — open amount**: for rows with status "Vermietet" and an "Offener Betrag" greater than 0, that single cell is now coloured red — the same red as a Mietende more than 60 minutes overdue. Separate toggle in settings.
- **Rental list — demo rows**: an optional toggle (off by default) that adds seven made-up "Vermietet" rows to the list covering every colouring case, including one that switches from yellow to orange after about 30 seconds. The Kunde column of each row states what it should look like. The rows are display-only and disappear when the toggle is switched off.

### Fixes
- **CUPS direct print now also works for the Kassenbon** (`Kassenbon.php`). Two things were wrong. First, that URL was never listed among the direct-print rules — only the Auftrag view was, so opening a Kassenbon triggered nothing at all. Second, printing was started only from the `webNavigation.onCompleted` event: the Auftrag URL answers with an HTML page and reaches it, but the Kassenbon URL answers with the PDF itself, which Chrome hands to its built-in PDF viewer without reliably getting there. Printing is now also started from `onCommitted`, with the same URL ignored for 5 seconds afterwards so the overlapping events cannot print twice. Kassenbon goes to the printer configured under "Kassenbon-/Auftragsdrucker", the same one as the Auftrag.
- **CUPS direct print — better diagnosis when nothing prints**: PDFs delivered inside an HTML page are now found in any embedded `iframe`/`embed`/`object` instead of only `#pdf-iframe`, and the background console states why a print was skipped (extension off, direct print off, no printer name configured) rather than staying silent.

## [0.22.4] - 2026-08-07

### Changes
- Removed the on-screen status toast that appeared in the ERP tab after a CUPS direct print. Print failures are now only reported in the extension's background console.
- Removed the `scripting` permission from the manifest again — the status toast was its only consumer.

## [0.22.3] - 2026-08-04

### New features
- **Direktdruck über lokalen CUPS-Server**: Kassenbon-/Auftrags-PDFs can now be sent directly to a local CUPS network printer when opened, bypassing the normal browser print dialog — configurable in settings under "Drucken > CUPS-Netzwerkdrucker" (off by default). Klebetiketten (Zebra label) direct printing is not yet available — its output came out blank/oversized in testing and is disabled pending further investigation.

## [0.22.2] - 2026-08-04

### Changes
- Removed the `scripting` permission from the manifest — it was only used by the (currently disabled) CUPS direct-print status toast, so declaring it served no purpose in this release.

## [0.22.1] - 2026-08-04

### Changes
- Added groundwork for direct PDF printing (Klebetiketten/Kassenbon) to a local CUPS network printer, bypassing the normal browser print dialog. Currently disabled by default and not shown in settings — the CUPS queue printed blank labels in testing and the root cause is still being investigated — so this release has no user-facing change from it yet.

## [0.22.0] - 2026-07-11

### New features
- **Customer registration — email address**: the field is now split into a local-part / `@` / domain layout (with `john.doe` / `example.com` placeholders) instead of one free-text input, so the `@` no longer needs to be typed manually. The combined address is validated against a basic email format on submit.
- **Customer registration — phone numbers**: the leading `+` is now a fixed, non-editable prefix shown next to the field instead of a pre-filled character the visitor could accidentally delete.

### Changes
- **Customer registration**: removed the separate on-screen `@`/`+` keyboard button row — both characters are now fixed parts of the email/phone fields and no longer need to be typed.

### Fixes
- **Anmelden & Vermietung offen**: selecting the newly registered customer in the new rental's "Kunde" picker could silently fail for customers with a multi-word first or last name (e.g. "Jean Pierre" or "von Allmen"), because the ERP's search returned no results for the full concatenated name. The search now falls back through progressively narrower terms (lastname, firstname, individual words, postcode, city) and disambiguates multiple matches using name and address together.
- **Anmelden & Vermietung offen**: the registration form could silently fail to submit if the extension's storage was temporarily unavailable (e.g. the extension was reloaded while the tab stayed open) — the form now always submits regardless.

## [0.21.0] - 2026-06-10

### New features
- **Fahrzeuglager — Etiketten drucken**: adds an "Etiketten drucken" button to the Fahrzeuglager toolbar. Clicking it opens a print-ready page with one sticker per visible bike — sized for 150 × 52 mm label stock. Each sticker shows the brand, model, frame size in large type, a scannable QR code with the frame number, and the frame number in bold text. The content is rotated 90° so the label reads naturally when stuck on a vertical frame tube. QR codes are generated entirely in the browser with no network requests.

## [0.20.0] - 2026-06-05

### Changes
- **Rental — Drucken**: morning bookings (before 12:00) now show a solid colour bar; afternoon bookings (12:00 and later) show a dashed bar.

## [0.19.0] - 2026-06-03

### Changes
- **Lagerbestellung — Etiketten drucken**: "Anzahl auf Einbuchmenge setzen" is now a manual button next to the "Drucken" heading (with calculator icon) instead of applying automatically when the modal opens. Each `print_count` input shows the target quantity from the check-in snapshot as a small `→ N` hint below it. The button is disabled when all values already match the snapshot.

## [0.17.1] - 2026-05-29

### Fixes
- **Mietflotte-Etiketten**: label layout overhauled — circle now uses `@page` margin as the single source of truth for edge clearance (1.5 mm non-printable zone + 2.5 mm visual margin), so the circle no longer overflows; `aspect-ratio: 1` keeps it square without hardcoded dimensions; font scales down automatically to fit any size string inside the circle. Label page size updated to 60 × 35 mm. Content rotated 90° to print portrait on the landscape stock.
- **Sidebar collapse**: also forces `padding-inline: 0` on `.sidebar-menu.collapsed .content`, preventing the ERP from applying a 14 px inline padding that shifted content even when the width override was already in effect.

## [0.17.0] - 2026-05-29

### New features
- **Mietflotte print button**: new "Drucken" button on the Rental > Mietflotte > Mietobjekte page. Reads all visible rows from the table and opens a print-ready page — one 55 × 30 mm label per row — containing the Rent-EAN in large text, a Code128 barcode, and the Grösse in large text. The barcode is generated inline with no external dependencies. Appears under a new "Rental > Mietflotte" section in the settings page.

## [0.16.2] - 2026-05-28

### Fixes
- **Prevent sidebar collapse**: top and bottom parts of the sidebar are now always fully visible when the feature is on — previously they only expanded on hover.

## [0.16.1] - 2026-05-28

### Fixes
- **Prevent sidebar collapse**: also keeps the main content area in place when the sidebar collapses — without this the content shifted left even though the sidebar stayed open.

## [0.16.0] - 2026-05-28

### New features
- **Prevent sidebar collapse**: new global setting (enabled by default) that injects a CSS override on all ERP pages, keeping the sidebar at its configured width (`--sidebar-width`, default 248 px) and preventing it from collapsing to 0. Appears under a new "Global (alle Seiten)" section in the settings page.

## [0.15.0] - 2026-05-28

### Improvements
- **Rental print button — rental period and time-of-day indicator**: the print table now shows Mietbeginn and Mietende from the overview list for each position — inline, in smaller text, next to the rental article name. Bookings starting before 12:00 get a **dashed** coloured top bar (morning); from 12:00 onwards a **solid** bar (afternoon/evening). This makes it easy to distinguish morning and afternoon groups at a glance on the printout.

## [0.18.0] - 2026-06-03

### New features
- **Abwesenheitskalender — Alle Mandanten exportieren**: new "Alle Mandanten exportieren" button appears next to "CSV exportieren" when a mandant regex is configured. Iterates through all matching mandants (including the currently active one, which is not listed in the dropdown), harvests each month's data, and downloads a single combined CSV with a leading "Mandant" column. Progress is persisted in local storage so page reloads between mandant switches don't lose data.

### Changes
- **Abwesenheitskalender — CSV**: the "Wochentag" row is now included only once in combined exports, directly below the date header row.
- **Abwesenheitskalender — CSV**: buttons are correctly restored after a multi-mandant export completes.

## [0.15.0] - 2026-06-02

### New features
- **Abwesenheitskalender — CSV-Export**: adds a "CSV exportieren" button next to "Feiertagsverwaltung" in the absence calendar header. Exports the currently displayed month as a semicolon-delimited CSV with UTF-8 BOM (Excel-compatible). Column headers are formatted as `DD.MM.YYYY`. Optional sub-setting "Nicht-Arbeitstage mit „-" markieren" fills grey (non-working) cells with `-` instead of leaving them blank.

## [0.14.0] - 2026-05-23

### New features
- **Einstellungen — Changelog-Link**: the version number in the settings footer is now a link to the changelog on GitHub.

## [0.13.1] - 2026-05-23

### Changes
- **Unterschrift-Button hervorheben (Liste)**: replaced rAF retry loop with a container-scoped `MutationObserver` — purely event-driven, no artificial attempt cap or timeout.

## [0.13.0] - 2026-05-23

### New features
- **Unterschrift-Button hervorheben (Liste)**: the existing "Unterschrift-Button hervorheben" toggle now also pulses the "Unterschreiben" button red in the action dropdown on the rental list page. A container-scoped `MutationObserver` detects the dynamically-inserted dropdown content with no polling and no timeout.
- **Einstellungen — Untergeordnete Optionen**: feature toggles that have sub-settings are now wrapped in a collapsible `<details>` block. Sub-settings are visually greyed out and non-interactive while the parent feature is disabled.

## [0.12.0] - 2026-05-21

### New features
- **Einstellungen — Versionsanzeige**: the extension version is now displayed in the footer of the settings page.

### Changes
- **Release-Automatisierung**: `pnpm release:patch/minor/major` now fully automates the release — bumps `package.json`, builds, zips, and pushes the commit + tag to GitHub. Update `CHANGELOG.md` before running.

## [0.11.0] - 2026-05-21

### New features
- **Rechnungen — Mitarbeiterpreis: Kundentyp-Filter**: the EP+N% button is now only shown when the selected "Kundentyp" tags match a configurable regex pattern. Default: `.*Mitarbeiter.*`. Empty pattern disables the filter (button always shown).

## [0.10.0] - 2026-05-16

### New features
- **Kundenregistrierung — Standardsprache**: configurable default language for the registration form. On every page load the extension automatically selects the configured language in the "Sprachauswahl" dropdown. Default: English.

## [0.9.1] - 2026-05-16

### Changes
- **Rechnungen — Mitarbeiterpreis**: button now sits in the "Preis" column and writes `(EP+N%) × Menge` directly to the total price field. Button disabled state uses exact comparison.
- Removed stale `submit:init` script (command no longer exists in current WXT).

## [0.9.0] - 2026-05-16

### Changes
- Settings are now stored in `local` (non-synced) storage. Each device keeps its own configuration. Existing synced settings are not migrated — defaults apply on first run.

## [0.8.2] - 2026-05-15

### Improvements
- Extracted shared `setInputValue` and `getColumnIndex` DOM utilities, replacing identical copies in three controllers.
- Removed all debug `console.log` and `logErpDebug` calls from content scripts and background.

## [0.8.1] - 2026-05-15

### Improvements
- Extracted shared `injectStyle` utility used by three controllers.
- Options page: extracted `createNestedField` helper and replaced per-feature `if` dispatch chain with a data-driven lookup map.

## [0.8.0] - 2026-05-15

### New features
- **Rental — "Erfasst durch" filtern**: hides entries in the "Buchung erfasst durch" dropdown that do not match a configurable regex pattern. Empty pattern (default) shows all entries.

## [0.7.0] - 2026-05-15

### New features
- **Office > Rechnungen — Mitarbeiterpreis-Button**: adds an "EP+N%" button next to the unit price field on each invoice line. Clicking it calculates `EP × (1 + N%)` and fills in the price. The button disables itself when the current price already matches. N is configurable in extension settings (default: 12).

## [0.6.0] - 2026-05-12

### Removed
- **Barcode check-in**: feature removed entirely.

## [0.5.0] - 2026-05-09

### New features
- **Rental — "Rechnung"-Button ausblenden**: hides the "Rechnung" button on individual rental pages (toggleable).
- **Rental — Unterschrift-Dialog: Name vorausfüllen**: when the Unterschrift dialog opens, caches the customer name from the greeting text ("Hi …") and pre-fills the Name field once the checkbox is accepted and the field appears.
- **Rental — Unterschrift-Dialog: Speichern-Button grün**: styles the save button in the signature dialog with a green background to match other positive actions.

### Improvements
- **Anrede hidden by default**: the Anrede field is now moved to the Extra section by default (was: visible).
- **Observer feedback-loop fix**: `applyFieldCustomisations` now disconnects the form MutationObserver before applying DOM changes and reconnects in a `finally` block, eliminating the class of infinite-loop bugs where dispatched events triggered the observer again.

### Bug fixes
- Fixed infinite MutationObserver loop on the registration form: clicking a duration button (Halbtag / 1 Tag / 2 Tage) caused the page spinner to hang indefinitely because `applyNonMandatoryDefaults` re-applied `setInputValue` on every observer fire, dispatching events that re-triggered Angular, which re-triggered the observer.

## [0.4.0] - 2025-12-01

- Initial Chrome / Edge Web Store release candidate.
- Unterschrift-Button pulsing red highlight.
- Registration → rental automation with Halbtag / 1 Tag / 2 Tage duration buttons.
- Registration field customisation (Extra section, mandatory fields, multilingual labels).
- Barcode check-in, check-in quantity warning, label printing by check-in quantity.
- Rental print button.
