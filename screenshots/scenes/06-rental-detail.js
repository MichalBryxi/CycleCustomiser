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
  const container = await waitAny(p, 'table tbody tr:not([data-cycle-demo-row]) .action-btn-container');
  await container.locator('button').first().click();
  const edit = p.locator('button:visible').filter({ hasText: 'Bearbeiten' }).first();
  await edit.click({ timeout: 5000 });
  await p.waitForURL(/\/rental\/rent\/[^/]+$/, { timeout: CFG.timeout });
  log('opened', p.url(), '(set RENTAL_ID in screenshots/config.env to pick a specific rental)');
}
const signButton = await waitAny(p, '//button[contains(normalize-space(.), "Unterschrift")]');
await hideErpModals(p); // the ERP's own load-time modal (Dublettenprüfung), if any
await waitAny(p, '[data-cycle-signature-highlight]', 5000).catch(() => log('note: Unterschrift is not highlighted (already signed?)'));
await sleep(900);
// Personal data on the form is faked in the responses (anonymise.js).
await shot(p, '06-rental-detail', { mark: ['[data-cycle-signature-highlight]'] });

await signButton.click();
const dialog = p.locator('.modal.show:visible, [role="dialog"]:visible').first();
await dialog.waitFor({ state: 'visible', timeout: 5000 });
await sleep(600);
// The extension's parts (name pre-filled from the "Hi …" greeting, green save button) only
// appear once the conditions switch is on. Flipping it only changes the dialog; nothing is
// saved (the save button is never clicked, and the guard blocks any write anyway).
await dialog.getByText('Ich habe die Bedingungen gelesen', { exact: false }).first().click();
await waitAny(p, 'input[name="rental.rent.modal.signature.name"]', 5000);
await sleep(800);
await shot(p, '06-signature-dialog', {
  mark: ['input[name="rental.rent.modal.signature.name"]', '[role="dialog"] button.btn-success:has(.fa-save)'],
});
