// Rechnungen list with "Alle Rechnungen herunterladen" in the toolbar (not clicked).
const p = await newErpPage('/org/office/rechnungen');
await waitAny(p, '#overview_rechnungen');
await sleep(1200);
await shot(p, '14-rechnungen', {
  mark: ['[data-rechnungen-download-all]'],
  redact: [{ column: 'Kunde' }, { column: 'PLZ / Ort' }],
});
