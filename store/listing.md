# Chrome / Edge Web Store Listing

## Name
Cycle Customiser

## Short description (≤132 characters)
Adds configurable workflow helpers to the ERP: print buttons, signature automation, registration helpers and more.

## Detailed description

Cycle Customiser extends the ERP (erp.app-room.ch) with a set of configurable workflow helpers that reduce repetitive clicks and manual data entry. Every feature can be toggled individually from the extension settings page.

**Rental — print current view**
Adds a "Print" action to each rental row. Opens a clean print preview with the visible row details — no need to navigate away or copy data manually.

**Rental — Unterschrift reminder**
Highlights the signature button with a pulsing red animation so it is never overlooked during a rental handover.

**Rental — Unterschrift dialog: name pre-fill**
When the signature dialog opens, automatically fills the Name field with the customer's name from the greeting text.

**Customer registration → open rental**
Adds duration buttons (Half day / 1 day / 2 days) next to the registration submit button. After the customer is registered, the extension automatically navigates to a new rental, pre-selects the customer, and sets the chosen duration.

**Check-in quantity warning**
Colour-codes storage order rows based on check-in status so shortfalls are visible at a glance before confirming the order.

**Label printing by check-in quantity**
Pre-fills the label print dialog with the current check-in quantities, removing the need to enter them manually.

**Registration field customisation**
A per-field matrix lets you move fields into a collapsible "Extra" section, mark fields as mandatory, and override field labels in German, English, Italian and French.

**Rental — "Erfasst durch" filtern**
Hides entries in the "Buchung erfasst durch" employee dropdown that do not match a configurable regex pattern. Useful for limiting the visible list to relevant staff. Empty pattern (default) shows all entries.

**Rechnungen — Mitarbeiterpreis**
Adds an "EP+N%" button next to the unit price field on each invoice line. One click calculates the employee price (purchase price plus a configurable markup percentage) and fills it in. The button disables itself when the field already holds the correct value. The markup percentage is configurable in extension settings.

**Rechnungen — download all invoices as one ZIP**
Adds an "Alle Rechnungen herunterladen" button as the first button of the Rechnungen toolbar. It downloads the PDF of every document in the list, from page 1 to the last page and respecting the active filter, and saves them together as one ZIP file named "YYYY.MM.DD HH:mm - Rechnungen - <location>.zip", with each PDF named after its Beleg-Nr. A panel pinned to the bottom right shows progress and failures and has a stop button; PDFs collected before a stop are still saved. The ZIP is built entirely in the browser.

**Inventur — Einzelmodus (book every scan automatically)**
Adds an "Einzelmodus" switch to the Inventarerfassung page. When it is on, each scanned barcode is looked up and booked with "Einbuchen" automatically, and the cursor returns to the Barcode field for the next scan. If the ERP does not find the article, a short error sound plays and nothing is booked. An optional second switch, "Ton bei Erfolg", plays a short chime after every successful booking.

**Theme (your own sounds)**
On the settings page, under "Thema", everyone picks a personal theme, shown as an emoji (🎵 🚲 🐄 👾 🤡 🐸 🚀 🤖 🎺 💧). Today a theme sets the success and error sounds of every feature that plays sounds, such as the Inventur Einzelmodus, so people scanning next to each other can tell their own beeps apart. "▶ Erfolg" and "▶ Fehler" buttons play the selected theme's sounds. A random theme is assigned on installation; a theme you pick is kept.

**Fahrzeuglager — print bike stickers**
Adds a "Etiketten drucken" button to the Fahrzeuglager toolbar. Clicking it opens a print-ready page with one sticker per visible bike, sized for 150 × 52 mm label stock. Each sticker shows the brand, model, frame size in large type, a scannable QR code with the frame number, and the frame number in bold. Content is rotated 90° so the label reads naturally on a vertical frame tube. QR codes are generated entirely in the browser — no network requests.

---

All settings are stored locally in your browser and are not synced across devices. Each machine keeps its own configuration. No data is collected, transmitted, or shared.

## Category
Productivity

## Language
English

