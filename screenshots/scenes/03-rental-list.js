// Vermietungen list: Mietende colours, remaining/overdue badges, open amount, reserved+paid.
const p = await newErpPage('/rental/rent');
const table = await waitAny(p, '//table[.//th//span[normalize-space(.) = "Mietende"]]');
await waitAny(p, '[data-cycle-end-highlight], [data-cycle-open-amount], [data-cycle-overdue-badge]', 8000).catch(() =>
  log('note: no highlighted cell on the current list (nothing rented / overdue right now?) — see 04-rental-list-demo'),
);
await sleep(800);
const mark = [{ selector: '[data-cycle-end-highlight]', group: true }, { selector: '[data-cycle-open-amount]', group: true }, { selector: '[data-cycle-reserved-paid]', group: true }, '[data-cycle-print-button]'];
const redact = [{ column: 'Kunde', skipRows: '[data-cycle-demo-row]' }, { column: 'Erfasst durch', skipRows: '[data-cycle-demo-row]' }, { column: 'Bemerkung', skipRows: '[data-cycle-demo-row]' }];
await shot(p, '03-rental-list', { mark, redact });
await shotOf(table, '03-rental-list-table', { mark, redact });
