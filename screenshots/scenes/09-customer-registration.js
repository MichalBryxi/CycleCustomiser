// Customer registration form: moved/mandatory fields, Extra section, second submit button.
// Nothing is typed or submitted.
const p = await newErpPage('/customer_registration/customer');
await waitAny(p, 'app-registration form button[type="submit"]');
await waitAny(p, '[data-cycle-customer-registration-fields], [data-cycle-rental-buttons]', 8000).catch(() => {});
await sleep(800);
const mark = [
  { selector: '[data-cycle-rental-buttons]', group: true },
  '[data-cycle-customer-registration-extra]',
  '[data-cycle-required-star]',
  '[data-cycle-email-split], [data-cycle-phone-split]',
];
await shot(p, '09-customer-registration', { mark });
await shot(p, '09-customer-registration-full', { fullPage: true, mark });
