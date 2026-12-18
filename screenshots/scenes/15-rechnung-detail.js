// One invoice with the EP+N% Mitarbeiterpreis buttons (not clicked; only shown for
// matching Kundentyp). Needs RECHNUNG_URL in screenshots/config.env.
if (!CFG.rechnungUrl) {
  log('skipped: set RECHNUNG_URL in screenshots/config.env');
} else {
  const p = await newErpPage(CFG.rechnungUrl);
  await waitAny(p, '#positionen');
  await waitAny(p, '[data-cycle-ma-btn]', 5000).catch(() => log('note: no EP+N% buttons (Kundentyp does not match?)'));
  await sleep(600);
  await shot(p, '15-rechnung-detail', { mark: ['[data-cycle-ma-btn]'] });
}
