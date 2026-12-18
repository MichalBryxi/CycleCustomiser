// What the "Drucken" button on the rental list prints (pick-up list per reservation), with
// faked data. The extension opens each listed rental's edit page to read its positions, so
// the list is cut to 3 rows (response rewritten in the browser) to keep it short, and the
// display-only demo rows are switched off (they have no edit page); the setting is restored
// afterwards. The print window is captured and closed: nothing is printed.
const store = await extStorage();
const before = (await store.get('rentalListDemoRows')).rentalListDemoRows;
await store.set({ rentalListDemoRows: false });
try {
  const p = await newErpPage('/rental/rent', { width: 1600, height: 1000 }, {
    setup: (p) =>
      rewriteJson(p, '**/json/v1/rental/rent/DataTableData*', (json) => {
        json.data.data = json.data.data.slice(0, 3);
        json.data.totalCount = json.data.data.length;
      }),
  });
  const button = await waitAny(p, '[data-cycle-print-button]');
  await waitAny(p, 'table tbody tr .action-btn-container');
  await sleep(800);
  await capturePrint(p, button, '05-rental-print', { timeout: 120000 });
} finally {
  if (before === undefined) await store.remove('rentalListDemoRows');
  else await store.set({ rentalListDemoRows: before });
}
