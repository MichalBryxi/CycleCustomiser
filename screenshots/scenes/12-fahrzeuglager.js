// Fahrzeuglager list with the sticker-print and "In Shop aktualisieren" buttons.
// Buttons are only photographed — never clicked (shop sync writes to the shop).
const p = await newErpPage('/org/storage/fahrzeuglager');
await waitAny(p, '#list_button_primary');
await sleep(1200);
await shot(p, '12-fahrzeuglager', { mark: [{ selector: '[data-fahrzeuglager-sticker-print], [data-fahrzeuglager-shop-sync]', group: true }],
  redact: [{ column: 'Standort' }], // holds renter names ("…_RENT <name>")
});
