// Fahrzeuglager list with the sticker-print and "In Shop aktualisieren" buttons.
// Buttons are only photographed — never clicked (shop sync writes to the shop).
// The list is cut to 3 bikes (response rewritten in the browser) so the sticker print stays short.
const p = await newErpPage('/org/storage/fahrzeuglager', undefined, {
  setup: (p) =>
    rewriteJson(p, /\/office\/inc\/classes\/AJAX_class\.php\?.*table_id=lagerliste_table/, (json) => {
      json.aaData = json.aaData.slice(0, 3);
      json.iTotalRecords = json.iTotalDisplayRecords = json.aaData.length;
    }),
});
await waitAny(p, '#list_button_primary');
await sleep(1200);
await shot(p, '12-fahrzeuglager', { mark: [{ selector: '[data-fahrzeuglager-sticker-print], [data-fahrzeuglager-shop-sync]', group: true }], // holds renter names ("…_RENT <name>")
});

// What "Etiketten drucken" prints (stickers for the listed bikes); captured, never printed.
await capturePrint(p, await waitAny(p, '[data-fahrzeuglager-sticker-print]'), '12-fahrzeuglager-stickers-print', { width: 1100, height: 600, labels: '.label' });
