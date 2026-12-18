// Abwesenheitskalender with the export button (not clicked).
const p = await newErpPage('/org/personalplanung/cal_ferien');
await waitAny(p, '#list_button_primary');
await sleep(1200);
await shot(p, '13-absence-calendar', {
  mark: ['//button[normalize-space(.) = "CSV exportieren"]', '//button[normalize-space(.) = "Alle Mandanten exportieren"]'],
  redact: [{ column: 'P-Nr. / Mitarbeiter' }],
});
