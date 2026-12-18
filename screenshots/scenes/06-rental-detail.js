// Rental detail page: blinking "Unterschrift", hidden "Rechnung". Then the signature
// dialog (pre-filled name, green save button). Nothing is saved: no key is pressed to
// close anything — the tab is just closed (Escape on ERP modals sends writes!).
let p;
if (CFG.rentalId) {
  p = await newErpPage(`/rental/rent/${CFG.rentalId}`);
} else {
  // Same path the print feature takes: first row → action menu → "Bearbeiten" (opens the rental).
  p = await newErpPage('/rental/rent');
  await waitAny(p, '//table[.//th//span[normalize-space(.) = "Mietende"]]');
  const container = await waitAny(p, 'table tbody tr .action-btn-container');
  await container.locator('button').first().click();
  const edit = await waitAny(p, '//button[contains(normalize-space(.), "Bearbeiten")]', 5000);
  await edit.click();
  await p.waitForURL(/\/rental\/rent\/[^/]+$/, { timeout: CFG.timeout });
  log('opened', p.url(), '(set RENTAL_ID in screenshots/config.env to pick a specific rental)');
}
const signButton = await waitAny(p, '//button[contains(normalize-space(.), "Unterschrift")]');
await hideErpModals(p); // the ERP's own load-time modal (Dublettenprüfung), if any
await waitAny(p, '[data-cycle-signature-highlight]', 5000).catch(() => log('note: Unterschrift is not highlighted (already signed?)'));
await sleep(900);
// Personal data on the rental form: the Kunde field and the address/contact lines below it,
// the ID number and the free-text Kommentar (customers put phone numbers there).
// A field = its label's nearest wrapper that also holds the input (labels sit outside <fieldset>).
const field = (label, inner) =>
  `//*[normalize-space(text()) = "${label}"]/ancestor::*[.//fieldset][1]${inner}`;
const customer = [
  field('Kunde', '//span[contains(@class, "multiselect__single")]'),
  field('Buchung erfasst durch', '//span[contains(@class, "multiselect__single")]'),
  'div.row > div > div.overflow-ellipsis > span.medium-text',
  field('Sicherheits informationen (Ausweis Nr.)', '//input'),
  field('Kommentar', '//textarea'),
];
await shot(p, '06-rental-detail', { mark: ['[data-cycle-signature-highlight]'], redact: customer });

await signButton.click();
const dialog = p.locator('.modal.show:visible, [role="dialog"]:visible').first();
await dialog.waitFor({ state: 'visible', timeout: 5000 });
await sleep(600);
await shot(p, '06-signature-dialog', {
  mark: ['input[name="rental.rent.modal.signature.name"]', '.modal.show .btn-success'],
  redact: [
    ...customer,
    { firstLine: '[role="dialog"] .ql-editor' }, // "Hi <first name>"
    'input[name="rental.rent.modal.signature.name"]',
    'input[name="E-Mail Adresse"]',
  ],
});
