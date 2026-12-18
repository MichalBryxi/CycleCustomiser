// Toolbar popup (rendered in a tab at popup size; toggles are not touched).
const p = await newPage({ width: 360, height: 420 });
await openExtensionPage(p, 'popup.html');
await sleep(500);
await shotOf(p.locator('body'), '02-popup');
