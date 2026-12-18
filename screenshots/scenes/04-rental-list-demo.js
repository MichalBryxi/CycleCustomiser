// Same list with the display-only demo rows switched on, so every colour case is visible.
// The setting is restored afterwards, whatever happens.
const store = await extStorage();
const before = (await store.get('rentalListDemoRows')).rentalListDemoRows;
await store.set({ rentalListDemoRows: true });
try {
  const p = await newErpPage('/rental/rent');
  await waitAny(p, '[data-cycle-demo-row]');
  await sleep(800);
  const table = await waitAny(p, '//table[.//th//span[normalize-space(.) = "Mietende"]]');
  const mark = [{ selector: '[data-cycle-end-highlight]', group: true }, { selector: '[data-cycle-open-amount]', group: true }, { selector: '[data-cycle-reserved-paid]', group: true }, '[data-cycle-print-button]'];
  const redact = [{ column: 'Kunde', skipRows: '[data-cycle-demo-row]' }, { column: 'Erfasst durch', skipRows: '[data-cycle-demo-row]' }, { column: 'Bemerkung', skipRows: '[data-cycle-demo-row]' }];
  await shot(p, '04-rental-list-demo', { mark, redact });
  await shotOf(table, '04-rental-list-demo-table', { mark, redact });
} finally {
  if (before === undefined) await store.remove('rentalListDemoRows');
  else await store.set({ rentalListDemoRows: before });
}
