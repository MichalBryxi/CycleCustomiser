# Cycle Customiser

A Chrome/Edge extension that adds configurable workflow helpers to the [ERP](https://erp.app-room.ch). Each helper targets a specific bottleneck in the daily rental and check-in workflow and can be toggled individually from the settings page.

## Features

- [Settings and popup](#settings-and-popup)
- [Rental list: colours, badges, demo rows](#rental-list-colours-badges-demo-rows)
- [Rental list: print](#rental-list-print)
- [Unterschrift reminder](#unterschrift-reminder)
- [Rental detail: hide "Rechnung"](#rental-detail-hide-rechnung)
- [Signature dialog: name pre-fill and green save](#signature-dialog-name-pre-fill-and-green-save)
- ["Erfasst durch" filter](#erfasst-durch-filter)
- [Customer registration](#customer-registration)
- [Mietflotte: print labels](#mietflotte-print-labels)
- [Fahrzeuglager: print bike stickers](#fahrzeuglager-print-bike-stickers)
- [Fahrzeuglager: "In Shop aktualisieren" for all bikes](#fahrzeuglager-in-shop-aktualisieren-for-all-bikes)
- [Absence calendar: CSV export](#absence-calendar-csv-export)
- [Rechnungen: download all invoices as one ZIP](#rechnungen-download-all-invoices-as-one-zip)
- [Rechnungen: employee price button](#rechnungen-employee-price-button)
- [Storage order: check-in warning and label quantities](#storage-order-check-in-warning-and-label-quantities)
- [Inventur: Einzelmodus and reservations](#inventur-einzelmodus-and-reservations)
- [Sidebar stays open](#sidebar-stays-open)
- [Theme](#theme)
- [Direct printing via CUPS](#direct-printing-via-cups)

### Settings and popup

Every feature can be switched on or off on the settings page, many with their own options
(regex patterns, markup percentage, registration field matrix). The toolbar popup has a global
on/off switch and a link to the settings. Settings are stored per device and never synced.

![Settings page](docs/screenshots/01-options.png)

![Toolbar popup](docs/screenshots/02-popup.png)

### Rental list: colours, badges, demo rows

On *Rental → Vermietung* the "Mietende" cell of rented items is coloured by how much time is
left: green while the end is ahead (full green from 3.5 h left, fading towards the end), then
yellow, orange and red once it is 0, 30 and 60 minutes overdue. A badge shows the remaining or
overdue time ("-1 Std. 45 Min.", "+31 Min."). "Offener Betrag" turns red when something is still
to be paid, and the "Status" of a reservation that is already fully paid turns red too.

The optional demo rows (off by default) add display-only rows that show every one of these
cases, which is what the screenshot uses.

![Rental list with demo rows](docs/screenshots/04-rental-list-demo.png)

### Rental list: print

A "Drucken" button next to "Zeitachse" collects the positions of every listed rental (customer,
article, size, body measurements) and prints them as one pick-up list, coloured per rental,
with morning bookings dashed and afternoon bookings solid. Mietobjekte matching a regex (e.g.
helmets) can be skipped.

![Rental print](docs/screenshots/05-rental-print.png)

### Unterschrift reminder

Rentals that are not signed yet are hard to miss: "Unterschreiben" blinks red in the row's action
menu on the list (see above) and "Unterschrift" blinks on the rental detail page.

![Rental detail with blinking Unterschrift](docs/screenshots/06-rental-detail.png)

### Rental detail: hide "Rechnung"

Hides the "Rechnung" button on the rental detail page (the screenshot above shows the button
row without it).

### Signature dialog: name pre-fill and green save

When the customer accepts the conditions in the signature dialog, the Name field is filled with
the name from the dialog's greeting ("Hi Erika" → "Erika"), and the save button turns green so it
is easy to find.

![Signature dialog](docs/screenshots/06-signature-dialog.png)

### "Erfasst durch" filter

Hides employees in the "Buchung erfasst durch" dropdown of a new rental whose name does not match
a regex from the settings, so the list only shows the people working at this location. The
screenshot uses the pattern `^Jane `.

![Erfasst durch filter](docs/screenshots/08-rental-new-erfasst-durch.png)

### Customer registration

The registration form can be rearranged per field: move fields into a collapsible "Extra"
section, make them mandatory, override the label in German, English, Italian and French, and
set the default language. A second submit button registers the customer and opens a new rental
with the customer selected and the chosen duration (half day, 1 day, 2 days) set.

![Customer registration](docs/screenshots/09-customer-registration.png)

### Mietflotte: print labels

A print button on *Rental → Mietflotte → Mietartikel* prints a size label (number and frame size
in a circle) for every listed item.

![Mietflotte with print button](docs/screenshots/10-rental-fleet.png)

![Printed labels](docs/screenshots/10-rental-fleet-print.png)

### Fahrzeuglager: print bike stickers

"Etiketten drucken" in the Fahrzeuglager toolbar prints one sticker per listed bike for
150 × 52 mm label stock: brand, model, frame size in large type, a QR code and the frame number,
rotated to read along a vertical frame tube. The QR codes are generated in the browser.

![Fahrzeuglager toolbar](docs/screenshots/12-fahrzeuglager.png)

![Printed stickers](docs/screenshots/12-fahrzeuglager-stickers-print.png)

### Fahrzeuglager: "In Shop aktualisieren" for all bikes

Next to the sticker button (marked in the screenshot above): runs "In Shop aktualisieren" for
every bike that is in the shop, page by page, and shows the results in a panel with a CSV
download. No screenshot of the run: it writes to the web shop.

### Absence calendar: CSV export

*Personalplanung → Abwesenheitskalender* gets "CSV exportieren" (the month as shown) and "Alle
Mandanten exportieren" (the same month for every location, one after another).

![Absence calendar](docs/screenshots/13-absence-calendar.png)

![Exported CSV](docs/screenshots/13-absence-calendar-csv.png)

### Rechnungen: download all invoices as one ZIP

"Alle Rechnungen herunterladen" in *Office → Aufträge & Rechnungen* downloads the PDF of every
document in the list, all pages and respecting the active filter, as one ZIP
("YYYY.MM.DD HH:mm - Rechnungen - <location>.zip", each PDF named after its Beleg-Nr.). A panel
shows progress and failures and can stop the run. The ZIP is built in the browser.

![Rechnungen](docs/screenshots/14-rechnungen.png)

### Rechnungen: employee price button

On an invoice, an "EP+N%" button next to each line's unit price fills in the employee price
(purchase price plus a configurable markup), only for customers whose Kundentyp matches a regex.
It disables itself when the price is already right.

### Storage order: check-in warning and label quantities

On a storage order, rows are coloured by check-in status so too small check-in quantities stand
out before the order is confirmed, and the label print dialog is pre-filled with the check-in
quantities.

### Inventur: Einzelmodus and reservations

In the Inventarerfassung, "Einzelmodus" books every scanned barcode automatically and returns to
the Barcode field, with an error sound when an article is not found (and an optional success
chime). "Artikelreservation laden" reads an .xlsx of reservations and shows, per scanned
article, where it is reserved. No screenshots: the harness never opens the Inventur.

### Sidebar stays open

Keeps the ERP's sidebar expanded, even when the ERP tries to collapse it.

### Theme

Everyone picks a personal theme (shown as an emoji) on the settings page. Today it sets the
success and error sounds, so people scanning next to each other can tell their beeps apart.

### Direct printing via CUPS

Optionally sends ERP print jobs straight to a local CUPS server instead of the print dialog.

---

## Development

```bash
pnpm install
pnpm dev          # Launches Chromium at erp.app-room.ch
pnpm build        # Production build → build/chrome-mv3/
pnpm zip          # Chrome Web Store ZIP
```

Chromium is auto-detected at `/Applications/Chromium.app/Contents/MacOS/Chromium` on macOS.  
Override: `CHROMIUM_BIN="/path/to/chromium" pnpm dev`

Load unpacked in `chrome://extensions`:
- Dev: `build/chromium-mv3-dev`
- Production: `build/chrome-mv3`

See [CLAUDE.md](CLAUDE.md) for architecture notes and contribution guidelines.

## Publishing

```bash
pnpm zip                  # builds the submission archive
pnpm submit:init          # one-time: configure Chrome Web Store API credentials
pnpm submit               # upload to Chrome Web Store (and Edge Add-ons if configured)
```

Store listing copy, screenshots, and privacy policy are in [store/](store/).

→ [Store listing copy](store/listing.md)

## Screenshots

All screenshots above are generated by the [screenshot harness](screenshots/README.md) against
the live ERP, read-only, with every personal or business value replaced by test data
(John Doe, Test Marke 1, 12345…) before the page renders it. The purple squiggle marks what the
extension adds or changes.
