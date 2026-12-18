// Abwesenheitskalender with the export button (not clicked).
const p = await newErpPage('/org/personalplanung/cal_ferien');
await waitAny(p, '#list_button_primary');
await sleep(1200);
await shot(p, '13-absence-calendar', {
  mark: ['//button[normalize-space(.) = "CSV exportieren"]', '//button[normalize-space(.) = "Alle Mandanten exportieren"]'],
});

// The CSV "CSV exportieren" generates (this Mandant only; "Alle Mandanten" switches the
// Mandant and is never clicked). The file is caught in memory, not saved to Downloads.
const downloads = await catchDownloads(p);
await (await waitAny(p, '//button[normalize-space(.) = "CSV exportieren"]')).click();
const [csv] = await downloads.take();
await shotCsv(csv, '13-absence-calendar-csv');
