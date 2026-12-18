// Vermietungen list with only the extension's display-only demo rows. The live list's GET
// response is rewritten in the browser (nothing is sent anywhere): the demo rows are cloned
// from a real row, so one row is kept as their template with every personal field replaced.
// Result: every colour case is visible and there is no customer data to hide.
// The demo-rows setting is restored afterwards, whatever happens.
const store = await extStorage();
const before = (await store.get('rentalListDemoRows')).rentalListDemoRows;
await store.set({ rentalListDemoRows: true });
try {
  // Wide enough that Offener Betrag and Status (marked too) are on screen.
  const p = await newErpPage('/rental/rent', { width: 2100, height: 1000 }, {
    setup: (p) =>
      rewriteJson(p, '**/json/v1/rental/rent/DataTableData*', (json) => {
        const template = json.data.data[0];
        json.data.data = template
          ? [{ ...template, customer: 'DEMO', userInserted: '', comment: '', rentean: '', rentArticle: '' }]
          : [];
        json.data.totalCount = json.data.data.length;
      }),
  });
  await waitAny(p, '[data-cycle-demo-row]');
  // The kept (anonymised) real row's action menu, with the blinking "Unterschreiben".
  // The row is moved to the top first (on screen only) so the menu opens downward over
  // rows without marks instead of upward over the marked "Reserviert" status.
  // Nothing in the menu is clicked; the tab is simply closed afterwards.
  await p.evaluate(() => {
    const row = document.querySelector('table tbody tr:not([data-cycle-demo-row])');
    row?.parentElement.prepend(row);
  });
  const container = await waitAny(p, 'table tbody tr:not([data-cycle-demo-row]) .action-btn-container');
  await container.scrollIntoViewIfNeeded();
  await container.locator('button').first().click();
  await waitAny(p, '[data-cycle-signature-highlight]', 5000).catch(() =>
    log('note: no "Unterschreiben" in the row menu (already signed?)'),
  );
  await sleep(900); // let the red blink reach a visible phase
  await shot(p, '04-rental-list-demo', {
    mark: [
      { selector: '[data-cycle-end-highlight]', group: true },
      { selector: '[data-cycle-open-amount]', group: true },
      { selector: '[data-cycle-reserved-paid]', group: true },
      '[data-cycle-print-button]',
      '[data-cycle-signature-highlight]',
    ],
  });
} finally {
  if (before === undefined) await store.remove('rentalListDemoRows');
  else await store.set({ rentalListDemoRows: before });
}
