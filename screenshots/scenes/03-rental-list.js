// Vermietungen list: Mietende colours, remaining/overdue badges, open amount, reserved+paid.
const p = await newErpPage('/rental/rent');
const table = await waitAny(p, '//table[.//th//span[normalize-space(.) = "Mietende"]]');
const highlighted = await waitAny(p, '[data-cycle-end-highlight], [data-cycle-open-amount], [data-cycle-reserved-paid]', 8000)
  .then(() => true)
  .catch(() => false);
await sleep(800);
const mark = [{ selector: '[data-cycle-end-highlight]', group: true }, { selector: '[data-cycle-open-amount]', group: true }, { selector: '[data-cycle-reserved-paid]', group: true }, '[data-cycle-print-button]'];
const redact = [{ column: 'Kunde', skipRows: '[data-cycle-demo-row]' }, { column: 'Erfasst durch', skipRows: '[data-cycle-demo-row]' }, { column: 'Bemerkung', skipRows: '[data-cycle-demo-row]' }];
await shot(p, '03-rental-list', { mark, redact });
// The table close-up only makes sense when the live list has something highlighted;
// 04-rental-list-demo-table shows every case regardless.
if (highlighted) await shotOf(table, '03-rental-list-table', { mark, redact });
else log('note: nothing highlighted on the live list right now, no table close-up (see 04-rental-list-demo-table)');
