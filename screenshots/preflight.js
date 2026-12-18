// Finds the dev extension among the browser's service workers and refuses to run
// when the extension holds state that would make an ERP page *do* something on load.
const RESUMABLE_STATE = {
  fahrzeuglagerShopSyncState: 'Fahrzeuglager shop sync run in progress (would resume on the Fahrzeuglager page)',
  absenceExportState: 'Abwesenheitskalender export in progress (would resume on page load)',
  'cycle-reg-to-rental': 'registration → rental hand-over pending (would pre-fill a new rental)',
};
let extensionId = null;
for (const id of CFG.candidateIds) {
  const p = await newPage({ width: 400, height: 300 });
  try {
    await p.goto(`chrome-extension://${id}/manifest.json`);
    const manifest = JSON.parse(await p.locator('body').innerText());
    if (manifest.name === 'Cycle Customiser') extensionId = id;
  } catch {}
  if (extensionId) break;
}
const result = { extensionId, problems: [], notes: [] };
if (extensionId) {
  CFG.extensionId = extensionId;
  const store = await extStorage();
  const state = await store.get(null);
  for (const [key, why] of Object.entries(RESUMABLE_STATE)) {
    if (state[key] != null) result.problems.push(`${key}: ${why}`);
  }
  if (state.extensionEnabled === false) result.problems.push('the extension is switched off in its popup');
  const off = Object.entries(state).filter(([k, v]) => v === false && !k.includes('.')).map(([k]) => k);
  if (off.length) result.notes.push(`switched off (their screenshots will lack the feature): ${off.join(', ')}`);
}
await cleanup();
return JSON.stringify(result);
