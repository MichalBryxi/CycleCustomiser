// New-rental form with the "Erfasst durch" dropdown opened (filtered list).
// The form is never submitted; the tab is closed without saving.
const p = await newErpPage('/rental/rent/new');
const input = await waitAny(p, 'input[name="rental.rent.form.user"]');
// The <input> itself is zero-width; vue-multiselect opens on a click on its wrapper.
const select = input.locator('xpath=ancestor::div[contains(@class, "multiselect")][1]');
await select.click();
await sleep(800);
await shot(p, '08-rental-new-erfasst-durch', {
  mark: [{ selector: 'div.multiselect--active', group: true }],
  redact: ['div.multiselect--active .multiselect__element .multiselect__option span', 'div.multiselect--active .multiselect__single'],
});
