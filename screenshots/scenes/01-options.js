// Settings page, full length.
const p = await newPage({ width: 1280, height: 900 });
await openExtensionPage(p, 'options.html');
await p.waitForLoadState('networkidle');
await sleep(500);
// The Erfasst-durch filter regex may list staff names.
const redact = ['#rentalErfasstDurchFilterPattern, [name="rentalErfasstDurchFilterPattern"]'];
await shot(p, '01-options', { redact });
await shot(p, '01-options-full', { fullPage: true, redact });
