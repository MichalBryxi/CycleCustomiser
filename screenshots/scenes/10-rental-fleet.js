// Mietflotte list with the added print button (not clicked).
const p = await newErpPage('/rental/rental-fleet/object_item');
await waitAny(p, '[data-cycle-fleet-print-button]');
await sleep(500);
await shot(p, '10-rental-fleet', { mark: ['[data-cycle-fleet-print-button]'] });

// What the print button prints (labels for the listed items); captured, never printed.
await capturePrint(p, p.locator('[data-cycle-fleet-print-button]').first(), '10-rental-fleet-print', { width: 1100, height: 600, labels: '.label' });
