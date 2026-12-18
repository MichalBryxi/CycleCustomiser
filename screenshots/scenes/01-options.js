// Settings page, full length.
const p = await newPage({ width: 1280, height: 900 });
await openExtensionPage(p, 'options.html');
await p.waitForLoadState('networkidle');
await sleep(500);
// The Erfasst-durch filter regex may list staff names: show a placeholder instead. Only the
// on-screen value changes (no input/change event), so nothing is saved.
await p.evaluate(() => {
  for (const input of document.querySelectorAll('#rentalErfasstDurchFilterPattern, [name="rentalErfasstDurchFilterPattern"]'))
    input.value = '^Jane '; // the same pattern scene 08 uses
});
await shot(p, '01-options');
await shot(p, '01-options-full', { fullPage: true });
