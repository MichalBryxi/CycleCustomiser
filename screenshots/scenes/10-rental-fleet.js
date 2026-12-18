// Mietflotte list with the added print button (not clicked).
const p = await newErpPage('/rental/rental-fleet/object_item');
await waitAny(p, '[data-cycle-fleet-print-button]');
await sleep(500);
await shot(p, '10-rental-fleet', { mark: ['[data-cycle-fleet-print-button]'] });
