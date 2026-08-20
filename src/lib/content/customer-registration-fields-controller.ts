import {
  CUSTOMER_REGISTRATION_FIELD_DEFINITIONS,
  DEFAULT_SETTINGS,
  getSettings,
} from '../settings';
import type {
  CustomerRegistrationFieldId,
  ExtensionSettings,
} from '../types';
import { normalizeText } from '../text';
import { getLanguage, t } from '../i18n';
import type { RentalDuration } from './registration-to-rental-automation';
import { triggerRegistrationToRental } from './registration-to-rental-controller';
import { setInputValue } from './dom';
import { injectStyle } from './inject-style';

const MANAGED_ATTRIBUTE = 'data-cycle-customer-registration-fields';
const RENTAL_BUTTON_ATTRIBUTE = 'data-cycle-rental-buttons';
const RENTAL_DURATIONS: RentalDuration[] = ['halbtag', '1_tag', '2_tage'];
const EXTRA_SECTION_ATTRIBUTE = 'data-cycle-customer-registration-extra';
const EXTRA_SECTION_CONTENT_ATTRIBUTE = 'data-cycle-customer-registration-extra-content';
const REQUIRED_FEEDBACK_ATTRIBUTE = 'data-cycle-required-feedback';
const REQUIRED_STAR_ATTRIBUTE = 'data-cycle-required-star';
const EMAIL_SPLIT_ATTRIBUTE = 'data-cycle-email-split';
const PHONE_SPLIT_ATTRIBUTE = 'data-cycle-phone-split';
const SPLIT_LABEL_BOUND_ATTRIBUTE = 'data-cycle-split-label-bound';
const EMAIL_FORMAT_FEEDBACK_ATTRIBUTE = 'data-cycle-email-format-feedback';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NON_MANDATORY_FIELD_DEFAULTS = new Map<CustomerRegistrationFieldId, string>([
  ['zip', '3818'],
  ['city', 'Grindelwald'],
]);
const PHONE_PREFIX = '+';
const PHONE_FIELDS: CustomerRegistrationFieldId[] = ['mobile', 'phone_private', 'phone_work'];
const SPLIT_STYLE_ID = 'cycle-split-input-styles';
const EMAIL_GROUP_CLASS = 'cycle-email-group';
const PHONE_GROUP_CLASS = 'cycle-phone-group';
/**
 * Custom properties the email group is styled through. They are filled in at mount
 * time from the ERP's own input styling (see `syncEmailGroupVariables`), so the
 * faked single input matches the theme; the fallbacks in the stylesheet are stock
 * Bootstrap values used when probing fails.
 */
const EMAIL_VARS = {
  border: '--cycle-email-border',
  borderColor: '--cycle-email-border-color',
  radius: '--cycle-email-radius',
} as const;
// Focus and validation colours are stock Bootstrap literals rather than probed
// values: they can only be read off an element that is actually focused or flagged,
// and a probe that guesses wrong silently overrides styling the page already gets
// right. Only the resting metrics above are safe to measure.
const BORDER_COLOR = '#ced4da';
const FOCUS_BORDER_COLOR = '#80bdff';
const FOCUS_SHADOW = '0 0 0 0.2rem rgba(0, 123, 255, 0.25)';
const INVALID_BORDER_COLOR = '#dc3545';
const INVALID_FOCUS_SHADOW = '0 0 0 0.2rem rgba(220, 53, 69, 0.25)';
const RESTING_BORDER = `var(${EMAIL_VARS.border}, 1px solid ${BORDER_COLOR})`;
const INPUT_PADDING_VARIABLE = '--cycle-input-padding-right';
const SPLIT_STYLE = `
/* No validation icon on any field: an invalid input is communicated by the red
   border and the red message underneath, nothing else. Dropping the icon also frees
   the right-hand padding Bootstrap reserves for it. Keep this rule first — the email
   group below re-tightens the same padding and has to win on source order. */
.form-control.is-invalid,
.custom-select.is-invalid,
.was-validated .form-control:invalid,
.was-validated .custom-select:invalid {
  background-image: none;
  padding-right: var(${INPUT_PADDING_VARIABLE}, 0.75rem);
}

.${EMAIL_GROUP_CLASS} .input-group-text,
.${PHONE_GROUP_CLASS} .input-group-text {
  background: transparent;
  border: 0;
  color: inherit;
}

/* The "@" segment carries the input's own top/bottom border, and the two inputs
   drop their facing borders, so the pair reads as a single continuous field.
   ${EMAIL_VARS.border} is set from the real input's computed border at mount
   time; the fallback matches stock Bootstrap. */
.${EMAIL_GROUP_CLASS} .input-group-text {
  padding-left: 0.15rem;
  padding-right: 0.15rem;
  border-top: ${RESTING_BORDER};
  border-bottom: ${RESTING_BORDER};
}

/* Tight padding on the borderless facing edges keeps both halves hugging the "@";
   the outer edges keep the theme's normal input padding. */
.${EMAIL_GROUP_CLASS} input:first-child {
  text-align: right;
  border-right: 0;
  padding-right: 0.1rem;
}

.${EMAIL_GROUP_CLASS} input:last-child {
  border-left: 0;
  padding-left: 0.1rem;
}

/* An invalid email frames the whole pseudo-input. The two inputs keep the page's own
   "is-invalid" border — only the "@" segment needs teaching, so the red runs above
   and below it instead of stopping at the two inputs. */
.${EMAIL_GROUP_CLASS}:has(input.is-invalid) .input-group-text {
  border-color: ${INVALID_BORDER_COLOR};
}

/* The focus ring belongs to the whole "name @ domain" pseudo-input, not to either
   half, so neither input paints its own; the group draws it on :focus-within.
   The second selector has to out-specify ".form-control.is-invalid:focus". */
.${EMAIL_GROUP_CLASS} input:focus,
.${EMAIL_GROUP_CLASS} input.is-invalid:focus {
  box-shadow: none;
}

/* Only for a valid field: an invalid one must keep its red border while focused. */
.${EMAIL_GROUP_CLASS} input:focus:not(.is-invalid) {
  border-color: var(${EMAIL_VARS.borderColor}, ${BORDER_COLOR});
}

.${EMAIL_GROUP_CLASS}:focus-within {
  border-radius: var(${EMAIL_VARS.radius}, 0.25rem);
  box-shadow: ${FOCUS_SHADOW};
}

.${EMAIL_GROUP_CLASS}:focus-within:not(:has(input.is-invalid)) input,
.${EMAIL_GROUP_CLASS}:focus-within:not(:has(input.is-invalid)) .input-group-text {
  border-color: ${FOCUS_BORDER_COLOR};
}

.${EMAIL_GROUP_CLASS}:focus-within:has(input.is-invalid) {
  box-shadow: ${INVALID_FOCUS_SHADOW};
}

.${PHONE_GROUP_CLASS} {
  position: relative;
}

.${PHONE_GROUP_CLASS} .input-group-prepend {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 4;
  pointer-events: none;
}

.${PHONE_GROUP_CLASS} .input-group-text {
  padding-left: 0.75rem;
  padding-right: 0;
}

.${PHONE_GROUP_CLASS} input {
  padding-left: 1.5rem;
}
`;
const FORM_OBSERVER_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
};



type CustomerRegistrationFieldDefinition =
  (typeof CUSTOMER_REGISTRATION_FIELD_DEFINITIONS)[number];

type OriginalPosition = {
  parent: HTMLElement;
  index: number;
};

function setText(element: HTMLElement, text: string) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function applyLabelContent(element: HTMLElement, text: string, mandatory: boolean) {
  const textNode = element.firstChild?.nodeType === Node.TEXT_NODE ? element.firstChild : null;
  const existingStar = element.querySelector(`[${REQUIRED_STAR_ATTRIBUTE}]`);

  if (textNode?.textContent === text && !!existingStar === mandatory) {
    return;
  }

  element.textContent = text;
  if (mandatory) {
    const star = document.createElement('span');
    star.setAttribute(REQUIRED_STAR_ATTRIBUTE, 'true');
    star.style.color = 'red';
    star.textContent = ' *';
    element.append(star);
  }
}


function getFieldDefinition(id: CustomerRegistrationFieldId) {
  return CUSTOMER_REGISTRATION_FIELD_DEFINITIONS.find((field) => field.id === id) ?? null;
}

function getControlInputs(field: CustomerRegistrationFieldDefinition) {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(
      `input[formcontrolname="${field.formControlName}"]`,
    ),
  );
}

function getPrimaryInput(field: CustomerRegistrationFieldDefinition) {
  return getControlInputs(field)[0] ?? null;
}

function getFieldGroup(field: CustomerRegistrationFieldDefinition) {
  return getPrimaryInput(field)?.closest<HTMLElement>('.form-group') ?? null;
}

function getLabel(input: HTMLInputElement | null) {
  const id = input?.id;
  if (!id) {
    return null;
  }

  return document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`);
}

function ensureLabel(input: HTMLInputElement, text: string, mandatory: boolean) {
  const existingLabel = getLabel(input);
  if (existingLabel) {
    applyLabelContent(existingLabel, text, mandatory);
    return existingLabel;
  }

  const label = document.createElement('label');
  label.className = 'mb-1';
  label.htmlFor = input.id;
  applyLabelContent(label, text, mandatory);
  input.before(label);
  return label;
}

function isRadioField(field: CustomerRegistrationFieldDefinition) {
  return getPrimaryInput(field)?.type === 'radio';
}

function splitEmail(value: string): [string, string] {
  const atIndex = value.indexOf('@');
  return atIndex === -1 ? [value, ''] : [value.slice(0, atIndex), value.slice(atIndex + 1)];
}

function isValidEmailFormat(value: string) {
  return value === '' || EMAIL_PATTERN.test(value);
}

/**
 * Builds one of the visible inputs that stand in for a hidden ERP input, inheriting
 * its classes so the theme styles the replacement exactly like the original.
 */
function createProxyInput(original: HTMLInputElement, type: string) {
  const proxy = document.createElement('input');
  proxy.type = type;
  proxy.className = original.className;
  proxy.autocomplete = 'off';
  return proxy;
}

function createInputGroupAddon(text: string, wrapperClassName: 'input-group-prepend' | 'input-group-append') {
  const wrapper = document.createElement('div');
  wrapper.className = wrapperClassName;

  const addon = document.createElement('span');
  addon.className = 'input-group-text';
  addon.textContent = text;

  wrapper.append(addon);
  return wrapper;
}

/**
 * Copies the ERP's own resting input metrics — border, corner radius, right padding —
 * onto the email group, so the "@" segment draws the same line as the two inputs it
 * sits between and the icon-free padding reset lands on the theme's real value.
 *
 * Deliberately measures the resting state only. Focus and validation styling live on
 * states that cannot be read without focusing or flagging an element, and a wrong
 * guess there would override styling the page already applies correctly.
 * Must run once the group is in the document, otherwise nothing is computed yet.
 *
 * `original` is the ERP's own (now hidden) input, deliberately not one of the two we
 * built: it still resolves the theme's styling but carries none of the group's
 * overrides, which would otherwise feed our own tightened padding back to ourselves.
 */
function syncEmailGroupVariables(wrapper: HTMLElement, original: HTMLInputElement) {
  const { borderTopWidth, borderTopStyle, borderTopColor, borderTopLeftRadius, paddingRight } =
    getComputedStyle(original);

  // Published on the root, not the group: the icon-free padding reset applies to
  // every field on the form, not just the email one.
  document.documentElement.style.setProperty(INPUT_PADDING_VARIABLE, paddingRight);

  if (borderTopStyle === 'none' || borderTopWidth === '0px') {
    return;
  }

  wrapper.style.setProperty(
    EMAIL_VARS.border,
    `${borderTopWidth} ${borderTopStyle} ${borderTopColor}`,
  );
  wrapper.style.setProperty(EMAIL_VARS.borderColor, borderTopColor);
  wrapper.style.setProperty(EMAIL_VARS.radius, borderTopLeftRadius);
}

/**
 * Lets the caret cross the "@" as if the two halves were one field: ArrowRight at the
 * end of the local part continues into the domain, ArrowLeft at the start of the
 * domain goes back to the end of the local part.
 *
 * Shift-arrow is left alone — a selection cannot span two inputs, so extending one is
 * better handled by the browser's own behaviour of stopping at the edge.
 */
function bindEmailCaretBridging(localInput: HTMLInputElement, domainInput: HTMLInputElement) {
  const caretIsAt = (input: HTMLInputElement, position: number) =>
    input.selectionStart === position && input.selectionEnd === position;

  const jumpTo = (event: KeyboardEvent, target: HTMLInputElement, position: number) => {
    event.preventDefault();
    target.focus();
    target.setSelectionRange(position, position);
  };

  localInput.addEventListener('keydown', (event) => {
    if (
      event.key === 'ArrowRight' &&
      !event.shiftKey &&
      caretIsAt(localInput, localInput.value.length)
    ) {
      jumpTo(event, domainInput, 0);
    }
  });

  domainInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' && !event.shiftKey && caretIsAt(domainInput, 0)) {
      jumpTo(event, localInput, localInput.value.length);
    }
  });
}

function bindSplitLabelFocus(label: HTMLLabelElement | null, target: HTMLInputElement) {
  if (!label || label.hasAttribute(SPLIT_LABEL_BOUND_ATTRIBUTE)) {
    return;
  }

  label.setAttribute(SPLIT_LABEL_BOUND_ATTRIBUTE, 'true');
  label.addEventListener('click', (event) => {
    event.preventDefault();
    target.focus();
  });
}

function getFieldValue(field: CustomerRegistrationFieldDefinition) {
  const inputs = getControlInputs(field);
  if (inputs[0]?.type === 'radio') {
    return inputs.find((input) => input.checked)?.value ?? '';
  }

  return inputs[0]?.value ?? '';
}

export class CustomerRegistrationFieldsController {
  private active = false;

  private rentalButtonsEnabled = false;

  private form: HTMLFormElement | null = null;

  private emailLocalInput: HTMLInputElement | null = null;

  private emailDomainInput: HTMLInputElement | null = null;

  private splitFocusTargets = new Map<CustomerRegistrationFieldId, HTMLInputElement>();

  private originalPositions = new Map<HTMLElement, OriginalPosition>();

  private observedRequiredInputs = new Set<HTMLInputElement>();

  private settings: ExtensionSettings = DEFAULT_SETTINGS;

  private languageObserver: MutationObserver | null = null;

  private formObserver: MutationObserver | null = null;

  sync(enabled: boolean) {
    if (!enabled) {
      return;
    }

    if (this.active) {
      this.bindLanguageObserver();
      this.bindCurrentForm();
      this.applyFieldCustomisations();
      return;
    }

    this.active = true;
    void this.initialize();
  }

  syncRentalButtons(enabled: boolean) {
    this.rentalButtonsEnabled = enabled;
    if (this.active) {
      this.applyFieldCustomisations();
    }
  }

  private async initialize() {
    this.settings = await getSettings();
    this.bindLanguageObserver();
    this.bindCurrentForm();
    this.applyFieldCustomisations();
    this.applyDefaultLanguage();
    this.form?.querySelector<HTMLInputElement>('input[formcontrolname="firstname"]')?.focus();
  }

  private applyDefaultLanguage() {
    const targetLang = this.settings.customerRegistrationDefaultLanguage;
    const ngSelect = document.querySelector<HTMLElement>('ng-select.language-select');
    if (!ngSelect) return;

    const currentLang = ngSelect
      .querySelector<HTMLElement>('.ng-value-container .ng-value span[lang]')
      ?.getAttribute('lang');
    if (currentLang === targetLang) return;

    // ng-select opens on mousedown on the container div. A subsequent bubbling click
    // would reach ng-select's document outside-click handler and immediately close it
    // again, so we dispatch only mousedown.
    const container = ngSelect.querySelector<HTMLElement>('.ng-select-container');
    if (!container) return;

    // Watch for the dropdown panel to appear, then select the target option.
    const observer = new MutationObserver(() => {
      const option = ngSelect
        .querySelector<HTMLElement>(`.ng-dropdown-panel .ng-option span[lang="${targetLang}"]`)
        ?.closest<HTMLElement>('.ng-option');
      if (!option) return;
      observer.disconnect();
      option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
      option.click();
    });
    observer.observe(ngSelect, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 2000);

    setTimeout(() => {
      container.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
    }, 100);
  }

  private bindLanguageObserver() {
    if (this.languageObserver) {
      return;
    }

    // Observe the .ng-value-container — Angular replaces the child span[lang] on language
    // change rather than mutating its lang attribute, so childList on the parent is the
    // correct trigger.
    const ngValueContainer = document.querySelector<HTMLElement>(
      'ng-select.language-select .ng-value-container',
    );
    if (!ngValueContainer) {
      return;
    }

    this.languageObserver = new MutationObserver(() => {
      this.bindCurrentForm();
      this.applyFieldCustomisations();
    });
    this.languageObserver.observe(ngValueContainer, { childList: true, subtree: true });
  }

  private bindCurrentForm() {
    const form = document.querySelector<HTMLFormElement>('app-registration form');
    if (!form || form === this.form) {
      return;
    }
    this.bindForm(form);
  }

  private bindForm(form: HTMLFormElement) {
    this.detachForm();
    this.form = form;
    this.form.addEventListener('submit', this.handleSubmit, true);
    this.formObserver = new MutationObserver(() => {
      this.applyFieldCustomisations();
    });
    this.formObserver.observe(form, FORM_OBSERVER_OPTIONS);
  }

  private detachForm() {
    this.formObserver?.disconnect();
    this.formObserver = null;
    if (this.form) {
      this.form.removeEventListener('submit', this.handleSubmit, true);
      this.form = null;
    }
    for (const input of this.observedRequiredInputs) {
      input.removeEventListener('input', this.handleRequiredInput);
      input.removeEventListener('change', this.handleRequiredInput);
    }
    this.observedRequiredInputs.clear();
    this.originalPositions.clear();
    this.splitFocusTargets.clear();
    this.emailLocalInput = null;
    this.emailDomainInput = null;
  }

  private applyFieldCustomisations() {
    if (!this.form) {
      return;
    }

    // Disconnect while applying so our own DOM mutations don't re-trigger the observer.
    // Each sub-method is idempotent, so the one extra call that may fire after reconnect
    // (Angular finishing its change-detection cycle) is a safe no-op.
    this.formObserver?.disconnect();
    try {
      this.moveConfiguredExtraFields();
      this.configureLabels();
      this.configureRequiredFields();
      this.applyNonMandatoryDefaults();
      this.applyEmailSplit();
      this.applyPhoneSplit();
      this.ensureRentalButtons();
    } finally {
      if (this.form) {
        this.formObserver?.observe(this.form, FORM_OBSERVER_OPTIONS);
      }
    }
  }

  private ensureRentalButtons() {
    if (!this.form) {
      return;
    }

    const submitButton = this.form.querySelector<HTMLButtonElement>('button[type="submit"]');

    if (!this.rentalButtonsEnabled) {
      return;
    }

    if (!submitButton) {
      return;
    }

    let container = this.form.querySelector<HTMLElement>(`[${RENTAL_BUTTON_ATTRIBUTE}]`);

    if (!container) {
      container = document.createElement('span');
      container.setAttribute(RENTAL_BUTTON_ATTRIBUTE, 'true');
      container.style.marginRight = '0.5rem';
      container.style.display = 'flex';
      container.style.gap = '0.5rem';
      container.style.float = 'right';

      for (const duration of RENTAL_DURATIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = submitButton.className
          .replace('btn-primary', 'btn-success')
          .replace('float-right', '')
          .trim();
        btn.addEventListener('click', () => {
          void triggerRegistrationToRental(submitButton, duration);
        });
        container.append(btn);
      }

      submitButton.after(container);
    }

    const msgs = t(this.getLanguage());
    setText(submitButton, msgs.submitOnly);
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
    RENTAL_DURATIONS.forEach((duration, i) => {
      const btn = buttons[i];
      if (btn) {
        setText(btn, msgs.duration[duration]);
      }
    });
  }

  /**
   * Hides the ERP's own input, puts `wrapper` in its place and points everything that
   * targets the field — the label, the focus-on-error handling — at `focusTarget`.
   * Shared by the email and phone splits, which differ only in what they build.
   */
  private mountSplitField(
    original: HTMLInputElement,
    fieldId: CustomerRegistrationFieldId,
    wrapper: HTMLElement,
    focusTarget: HTMLInputElement,
  ) {
    original.style.display = 'none';
    original.tabIndex = -1;
    original.setAttribute('aria-hidden', 'true');
    original.after(wrapper);

    this.splitFocusTargets.set(fieldId, focusTarget);
    bindSplitLabelFocus(getLabel(original), focusTarget);
  }

  private applyEmailSplit() {
    const field = getFieldDefinition('mail');
    const input = field && getPrimaryInput(field);
    if (!input || input.hasAttribute(EMAIL_SPLIT_ATTRIBUTE)) {
      return;
    }

    injectStyle(SPLIT_STYLE_ID, SPLIT_STYLE);
    input.setAttribute(EMAIL_SPLIT_ATTRIBUTE, 'true');

    const wrapper = document.createElement('div');
    wrapper.className = `input-group ${EMAIL_GROUP_CLASS}`;

    const localInput = createProxyInput(input, 'text');
    const domainInput = createProxyInput(input, 'text');

    const [local, domain] = splitEmail(input.value);
    localInput.value = local;
    domainInput.value = domain;

    const sync = () => {
      const combined =
        localInput.value === '' && domainInput.value === ''
          ? ''
          : `${localInput.value}@${domainInput.value}`;
      setInputValue(input, combined);
      this.validateEmailFormat(false);
    };
    localInput.addEventListener('input', sync);
    domainInput.addEventListener('input', sync);
    bindEmailCaretBridging(localInput, domainInput);

    wrapper.append(localInput, createInputGroupAddon('@', 'input-group-append'), domainInput);

    this.mountSplitField(input, 'mail', wrapper, localInput);
    syncEmailGroupVariables(wrapper, input);

    this.emailLocalInput = localInput;
    this.emailDomainInput = domainInput;
  }

  private applyPhoneSplit() {
    injectStyle(SPLIT_STYLE_ID, SPLIT_STYLE);

    for (const fieldId of PHONE_FIELDS) {
      const field = getFieldDefinition(fieldId);
      const input = field && getPrimaryInput(field);
      if (!input || input.hasAttribute(PHONE_SPLIT_ATTRIBUTE)) {
        continue;
      }

      input.setAttribute(PHONE_SPLIT_ATTRIBUTE, 'true');

      const wrapper = document.createElement('div');
      wrapper.className = PHONE_GROUP_CLASS;

      const visibleInput = createProxyInput(input, 'tel');
      visibleInput.value = input.value.startsWith(PHONE_PREFIX)
        ? input.value.slice(PHONE_PREFIX.length)
        : input.value;

      visibleInput.addEventListener('input', () => {
        const combined = visibleInput.value === '' ? '' : `${PHONE_PREFIX}${visibleInput.value}`;
        setInputValue(input, combined);
      });

      wrapper.append(createInputGroupAddon(PHONE_PREFIX, 'input-group-prepend'), visibleInput);

      this.mountSplitField(input, fieldId, wrapper, visibleInput);
    }
  }

  private getLanguage() {
    return getLanguage();
  }

  private getFieldLabel(field: CustomerRegistrationFieldDefinition) {
    const language = this.getLanguage();
    const override = normalizeText(this.settings[field.labelSettings[language]]);

    return override || t(language).fields[field.id];
  }

  private configureLabels() {
    for (const field of CUSTOMER_REGISTRATION_FIELD_DEFINITIONS) {
      const input = getPrimaryInput(field);
      if (!input) {
        continue;
      }

      const fieldsetLegend = input.closest('fieldset')?.querySelector<HTMLElement>('legend');
      const labelText = this.getFieldLabel(field);
      const mandatory = this.settings[field.mandatorySetting];

      if (fieldsetLegend) {
        applyLabelContent(fieldsetLegend, labelText, mandatory);
        continue;
      }

      ensureLabel(input, labelText, mandatory);
    }

    this.updateExtraSectionSummary();
  }

  private getExtraSection() {
    return document.querySelector<HTMLDetailsElement>(`details[${EXTRA_SECTION_ATTRIBUTE}]`);
  }

  private ensureExtraSection() {
    const existingSection = this.getExtraSection();
    const existingContent = existingSection?.querySelector<HTMLElement>(
      `[${EXTRA_SECTION_CONTENT_ATTRIBUTE}]`,
    );
    if (existingSection && existingContent) {
      return existingContent;
    }

    const section = document.createElement('details');
    section.className = 'form-group col-md-12';
    section.setAttribute(EXTRA_SECTION_ATTRIBUTE, 'true');
    section.setAttribute(MANAGED_ATTRIBUTE, 'true');

    const summary = document.createElement('summary');
    summary.style.cursor = 'pointer';

    const content = document.createElement('div');
    content.className = 'form-row mt-3';
    content.setAttribute(EXTRA_SECTION_CONTENT_ATTRIBUTE, 'true');

    section.append(summary, content);
    const anchor = this.getExtraSectionAnchor();
    if (anchor) {
      anchor.after(section);
    } else {
      this.form?.append(section);
    }

    this.updateExtraSectionSummary();
    return content;
  }

  private updateExtraSectionSummary() {
    const summary = this.getExtraSection()?.querySelector<HTMLElement>('summary');
    if (summary) {
      setText(summary, t(this.getLanguage()).extra_section);
    }

  }

  private getExtraSectionAnchor() {
    const mailField = getFieldDefinition('mail');
    const mobileField = getFieldDefinition('mobile');
    return (mailField && getFieldGroup(mailField)) ?? (mobileField && getFieldGroup(mobileField));
  }

  private moveConfiguredExtraFields() {
    const fieldsToMove = CUSTOMER_REGISTRATION_FIELD_DEFINITIONS.filter(
      (field) => this.settings[field.moveToExtraSetting],
    );
    const desiredGroups = new Set<HTMLElement>();
    const content = fieldsToMove.length > 0 ? this.ensureExtraSection() : null;

    for (const field of fieldsToMove) {
      const group = getFieldGroup(field);
      if (!group || !content) {
        continue;
      }

      desiredGroups.add(group);

      if (!this.originalPositions.has(group)) {
        const parent = group.parentElement;
        if (parent) {
          this.originalPositions.set(group, {
            parent,
            index: Array.from(parent.children).indexOf(group),
          });
        }
      }

      if (group.parentElement !== content) {
        content.append(group);
      }

      group.style.display = '';
      group.setAttribute(MANAGED_ATTRIBUTE, 'true');
    }

    for (const [group, position] of Array.from(this.originalPositions.entries())) {
      if (!desiredGroups.has(group)) {
        this.restoreFieldGroup(group, position);
        this.originalPositions.delete(group);
      }
    }

    if (this.originalPositions.size === 0) {
      this.getExtraSection()?.remove();
    }
  }

  private restoreFieldGroup(group: HTMLElement, position: OriginalPosition) {
    const currentChildren = Array.from(position.parent.children);
    const referenceElement = currentChildren[position.index] ?? null;
    position.parent.insertBefore(group, referenceElement);
    group.style.display = '';
    group.removeAttribute(MANAGED_ATTRIBUTE);
  }

  private configureRequiredFields() {
    const configuredInputs = new Set<HTMLInputElement>();

    for (const field of CUSTOMER_REGISTRATION_FIELD_DEFINITIONS) {
      const inputs = getControlInputs(field);
      const mandatory = this.settings[field.mandatorySetting];

      for (const input of inputs) {
        input.required = mandatory;
        input.toggleAttribute('aria-required', mandatory);
        configuredInputs.add(input);

        if (!this.observedRequiredInputs.has(input)) {
          this.observedRequiredInputs.add(input);
          input.addEventListener('input', this.handleRequiredInput);
          input.addEventListener('change', this.handleRequiredInput);
        }

        if (!mandatory) {
          this.clearRequiredError(field.id, input);
        }
      }
    }

    for (const input of Array.from(this.observedRequiredInputs)) {
      if (configuredInputs.has(input)) {
        continue;
      }

      input.removeEventListener('input', this.handleRequiredInput);
      input.removeEventListener('change', this.handleRequiredInput);
      this.observedRequiredInputs.delete(input);
    }
  }

  private applyNonMandatoryDefaults() {
    for (const field of CUSTOMER_REGISTRATION_FIELD_DEFINITIONS) {
      const defaultValue = NON_MANDATORY_FIELD_DEFAULTS.get(field.id);
      const input = getPrimaryInput(field);
      if (defaultValue && input && normalizeText(input.value) === '') {
        setInputValue(input, defaultValue);
      }
    }
  }

  private getRequiredFeedback(fieldName: CustomerRegistrationFieldId) {
    return document.querySelector<HTMLElement>(
      `[${REQUIRED_FEEDBACK_ATTRIBUTE}="${CSS.escape(fieldName)}"]`,
    );
  }

  private showRequiredError(field: CustomerRegistrationFieldDefinition) {
    const input = getPrimaryInput(field);
    if (!input) {
      return;
    }

    const message = t(this.getLanguage()).required[field.id];
    getControlInputs(field).forEach((fieldInput) => {
      fieldInput.setCustomValidity(message);
      fieldInput.classList.add('is-invalid');
    });
    this.getSplitVisibleInputs(field.id).forEach((visibleInput) =>
      visibleInput.classList.add('is-invalid'),
    );

    const group = getFieldGroup(field);
    if (!group || this.getRequiredFeedback(field.id)) {
      return;
    }

    const feedback = document.createElement('div');
    feedback.className = 'invalid-feedback d-block';
    feedback.setAttribute(REQUIRED_FEEDBACK_ATTRIBUTE, field.id);
    feedback.textContent = message;
    group.append(feedback);
  }

  private clearRequiredError(
    fieldName: CustomerRegistrationFieldId,
    input: HTMLInputElement | null = null,
  ) {
    if (input) {
      input.setCustomValidity('');
      input.classList.remove('is-invalid');
    }

    this.getRequiredFeedback(fieldName)?.remove();

    if (fieldName === 'mail') {
      this.syncEmailInvalidState();
      return;
    }

    this.getSplitVisibleInputs(fieldName).forEach((visibleInput) =>
      visibleInput.classList.remove('is-invalid'),
    );
  }

  /**
   * The "missing value" and "malformed address" errors both mark the email inputs with
   * a single "is-invalid" class, so neither may clear it on its own — an empty field
   * counts as format-valid, and clearing that error used to wipe the red border the
   * required error had just put there. Derives the flag from the messages on screen.
   * Call after adding or removing either feedback element.
   */
  private syncEmailInvalidState() {
    const invalid = Boolean(this.getRequiredFeedback('mail') ?? this.getEmailFormatFeedback());
    for (const visibleInput of this.getSplitVisibleInputs('mail')) {
      visibleInput.classList.toggle('is-invalid', invalid);
    }
  }

  private getSplitVisibleInputs(fieldId: CustomerRegistrationFieldId): HTMLInputElement[] {
    if (fieldId === 'mail') {
      return [this.emailLocalInput, this.emailDomainInput].filter(
        (visibleInput): visibleInput is HTMLInputElement => visibleInput !== null,
      );
    }

    const target = this.splitFocusTargets.get(fieldId);
    return target ? [target] : [];
  }

  private getEmailFormatFeedback() {
    return document.querySelector<HTMLElement>(`[${EMAIL_FORMAT_FEEDBACK_ATTRIBUTE}]`);
  }

  private showEmailFormatError(field: CustomerRegistrationFieldDefinition) {
    const message = t(this.getLanguage()).invalidEmail;
    this.emailLocalInput?.classList.add('is-invalid');
    this.emailDomainInput?.classList.add('is-invalid');

    const group = getFieldGroup(field);
    if (!group || this.getEmailFormatFeedback()) {
      return;
    }

    const feedback = document.createElement('div');
    feedback.className = 'invalid-feedback d-block';
    feedback.setAttribute(EMAIL_FORMAT_FEEDBACK_ATTRIBUTE, 'true');
    feedback.textContent = message;
    group.append(feedback);
  }

  private clearEmailFormatError() {
    this.getEmailFormatFeedback()?.remove();
    this.syncEmailInvalidState();
  }

  private validateEmailFormat(showErrorIfInvalid: boolean): boolean {
    const field = getFieldDefinition('mail');
    const input = field && getPrimaryInput(field);
    if (!field || !input) {
      return true;
    }

    if (isValidEmailFormat(input.value)) {
      this.clearEmailFormatError();
      return true;
    }

    if (showErrorIfInvalid) {
      this.showEmailFormatError(field);
    }

    return false;
  }

  private readonly handleRequiredInput = (event: Event) => {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const field = CUSTOMER_REGISTRATION_FIELD_DEFINITIONS.find((definition) =>
      getControlInputs(definition).includes(input),
    );
    if (!field || this.isFieldMissing(field)) {
      return;
    }

    getControlInputs(field).forEach((fieldInput) =>
      this.clearRequiredError(field.id, fieldInput),
    );
  };

  private isFieldMissing(field: CustomerRegistrationFieldDefinition) {
    if (!this.settings[field.mandatorySetting]) {
      return false;
    }

    const value = normalizeText(getFieldValue(field));
    return isRadioField(field) ? value === '' : value === '';
  }

  private readonly handleSubmit = (event: SubmitEvent) => {
    this.applyFieldCustomisations();

    let firstInvalidInput: HTMLInputElement | null = null;

    for (const field of CUSTOMER_REGISTRATION_FIELD_DEFINITIONS) {
      if (!this.isFieldMissing(field)) {
        getControlInputs(field).forEach((input) => this.clearRequiredError(field.id, input));
        continue;
      }

      this.showRequiredError(field);
      firstInvalidInput ??= this.splitFocusTargets.get(field.id) ?? getPrimaryInput(field);
    }

    if (!this.validateEmailFormat(true)) {
      firstInvalidInput ??= this.emailLocalInput;
    }

    if (!firstInvalidInput) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    firstInvalidInput.focus();
  };
}
