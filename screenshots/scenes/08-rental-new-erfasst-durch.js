// New-rental form with the "Erfasst durch" dropdown opened: the extension hides every
// employee whose name does not match the regex from the settings. For the screenshot the
// pattern is set to "^Jane " (the staff names are fakes, see anonymise.js), so the list
// visibly shrinks to a few people; the setting is restored afterwards, whatever happens.
// The form is never submitted; the tab is closed without saving.
const store = await extStorage();
const before = await store.get(['rentalErfasstDurchFilter', 'rentalErfasstDurchFilterPattern']);
await store.set({ rentalErfasstDurchFilter: true, rentalErfasstDurchFilterPattern: '^Jane ' });
try {
  const p = await newErpPage('/rental/rent/new');
  const input = await waitAny(p, 'input[name="rental.rent.form.user"]');
  // The <input> itself is zero-width; vue-multiselect opens on a click on its wrapper.
  const select = input.locator('xpath=ancestor::div[contains(@class, "multiselect")][1]');
  await select.click();
  await sleep(800);
  const shown = await p.locator('div.multiselect--active li.multiselect__element:visible').count();
  const all = await p.locator('div.multiselect--active li.multiselect__element').count();
  log(`Erfasst durch: ${shown} of ${all} employees shown`);
  if (!shown || shown === all) throw new Error('the filter did not narrow the list; check the pattern against the fake names');
  await shot(p, '08-rental-new-erfasst-durch', {
    mark: [{ selector: 'div.multiselect--active, div.multiselect--active .multiselect__content-wrapper', group: true }],
  });
} finally {
  for (const key of ['rentalErfasstDurchFilter', 'rentalErfasstDurchFilterPattern']) {
    if (before[key] === undefined) await store.remove(key);
    else await store.set({ [key]: before[key] });
  }
}
