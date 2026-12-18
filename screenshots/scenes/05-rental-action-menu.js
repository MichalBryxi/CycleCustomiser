// Opens the action menu of the first rental row: the blinking "Unterschreiben".
// Nothing in the menu is clicked; the tab is simply closed afterwards.
const p = await newErpPage('/rental/rent');
await waitAny(p, '//table[.//th//span[normalize-space(.) = "Mietende"]]');
const container = await waitAny(p, 'table tbody tr .action-btn-container');
await container.scrollIntoViewIfNeeded();
await container.locator('button').first().click();
await waitAny(p, '[data-cycle-signature-highlight]', 5000).catch(() =>
  log('note: no "Unterschreiben" in the first row\'s menu (already signed?)'),
);
await sleep(900); // let the red blink reach a visible phase
await shot(p, '05-rental-action-menu', {
  mark: ['[data-cycle-signature-highlight]'],
  redact: [{ column: 'Kunde', skipRows: '[data-cycle-demo-row]' }, { column: 'Erfasst durch', skipRows: '[data-cycle-demo-row]' }, { column: 'Bemerkung', skipRows: '[data-cycle-demo-row]' }],
});
