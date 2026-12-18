// Lagerbestellung (pencil view): check-in status colours and the label-print helper.
// Needs STORAGE_ORDER_URL in screenshots/config.env (the order's start.php?men_link=storage… URL).
if (!CFG.storageOrderUrl) {
  log('skipped: set STORAGE_ORDER_URL in screenshots/config.env');
} else {
  const p = await newErpPage(CFG.storageOrderUrl);
  await waitAny(p, '#bestell_artikel');
  await sleep(800);
  await shot(p, '11-storage-order', {
    mark: [{ selector: '[data-cycle-check-in-warning]', group: true }, { selector: '[data-cycle-check-in-complete]', group: true }],
  });
}
