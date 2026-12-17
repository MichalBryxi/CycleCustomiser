import { AbsenceCalendarExportController } from './absence-calendar-export-controller';
import { FahrzeuglagerShopSyncController } from './fahrzeuglager-shop-sync-controller';
import { FahrzeuglagerStickerPrintController } from './fahrzeuglager-sticker-print-controller';
import { InventurEinzelmodusController } from './inventur-einzelmodus-controller';
import { InventurReservationController } from './inventur-reservation-controller';
import { CustomerRegistrationFieldsController } from './customer-registration-fields-controller';
import type { ContentFeatureDefinition } from './feature-runtime';
import { RechnungenDownloadAllController } from './rechnungen-download-all-controller';
import { RechnungenMitarbeiterController } from './rechnungen-mitarbeiter-controller';
import { RentalErfasstDurchFilterController } from './rental-erfasst-durch-filter-controller';
import { RentalListDemoRowsController } from './rental-list-demo-rows-controller';
import { RentalListHighlightController } from './rental-list-highlight-controller';
import { RentalListSignatureHighlightController } from './rental-list-signature-highlight-controller';
import { RentalFleetPrintController } from './rental-fleet-print-controller';
import { RentalPrintFeature } from './rental-print-feature';
import { RentalSignatureNameController } from './rental-signature-name-controller';
import { RentalSignatureSaveButtonController } from './rental-signature-save-button-controller';
import { SidebarNoCollapseController } from './sidebar-no-collapse-controller';
import { StorageOrderLabelPrintController } from './storage-order-label-print-controller';
import { StorageOrderWarningController } from './storage-order-warning-controller';
import { UnterschriftHighlightController } from './unterschrift-highlight-controller';

const sidebarNoCollapseController = new SidebarNoCollapseController();
const rentalPrintFeature = new RentalPrintFeature();
const rentalFleetPrintController = new RentalFleetPrintController();
const storageOrderWarningController = new StorageOrderWarningController();
const storageOrderLabelPrintController = new StorageOrderLabelPrintController();
const customerRegistrationFieldsController = new CustomerRegistrationFieldsController();
const unterschriftHighlightController = new UnterschriftHighlightController();
const rechnungenMitarbeiterController = new RechnungenMitarbeiterController();
const rechnungenDownloadAllController = new RechnungenDownloadAllController();
const rentalErfasstDurchFilterController = new RentalErfasstDurchFilterController();
const rentalListSignatureHighlightController = new RentalListSignatureHighlightController();
const rentalListHighlightController = new RentalListHighlightController();
const rentalListDemoRowsController = new RentalListDemoRowsController();
const rentalSignatureNameController = new RentalSignatureNameController();
const rentalSignatureSaveButtonController = new RentalSignatureSaveButtonController();
const absenceCalendarExportController = new AbsenceCalendarExportController();
const fahrzeuglagerStickerPrintController = new FahrzeuglagerStickerPrintController();
const fahrzeuglagerShopSyncController = new FahrzeuglagerShopSyncController();
const inventurReservationController = new InventurReservationController();
const inventurEinzelmodusController = new InventurEinzelmodusController();

const rentalTimelineButtonAnchor = '//button[contains(normalize-space(.), "Zeitachse")]';
// The rental list table; anchored via a header column that cannot be hidden.
const rentalListTableAnchor = '//table[.//th//span[normalize-space(.) = "Mietende"]]';
const currentOrderHeadingAnchor = '#panel_current_order_step2';
const storageOrderFrameUrl = {
  pathEquals: '/start.php',
  searchIncludes: 'men_link=storage',
};

function mountHiddenFeature(wrapper: HTMLElement, onMount: () => void) {
  wrapper.hidden = true;
  onMount();
}

export const CONTENT_FEATURES: ContentFeatureDefinition[] = [
  {
    id: 'sidebarNoCollapse',
    label: 'Seitenleiste nicht einklappen',
    url: {}, // matches all pages
    anchor: 'body',
    mount: (wrapper) => mountHiddenFeature(wrapper, () => sidebarNoCollapseController.mount()),
  },
  {
    id: 'rentalFleetPrintButton',
    label: 'Mietflotte-Druckbutton',
    url: { pathEquals: '/rental/rental-fleet/object_item' },
    anchor: 'button[data-button-index="0"]',
    append: 'before',
    mount: (wrapper) => rentalFleetPrintController.mount(wrapper),
  },
  {
    id: 'rentalPrintButton',
    label: 'Rental-Druckbutton',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalTimelineButtonAnchor,
    append: 'before',
    mount: (wrapper) => rentalPrintFeature.mount(wrapper),
  },
  {
    id: 'unterschriftHighlight',
    label: 'Unterschrift-Button hervorheben (Liste)',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalTimelineButtonAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListSignatureHighlightController.mount()),
  },
  {
    id: 'rentalListDemoRows',
    label: 'Demo-Zeilen in der Mietliste',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListDemoRowsController.mount()),
  },
  {
    id: 'rentalListOpenAmount',
    label: 'Offener Betrag: Zelle rot',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('openAmount')),
  },
  {
    id: 'rentalListOnTime',
    label: 'Mietende noch nicht erreicht: Zelle grün',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('onTime')),
  },
  {
    id: 'rentalListOverdue',
    label: 'Mietende überschritten: Zelle gelb',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('overdue')),
  },
  {
    id: 'rentalListOverdue30',
    label: 'Mietende 30 Minuten überschritten: Zelle orange',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('overdue30')),
  },
  {
    id: 'rentalListOverdue60',
    label: 'Mietende 60 Minuten überschritten: Zelle rot',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('overdue60')),
  },
  {
    id: 'rentalListOverdueBadge',
    label: 'Mietende überschritten: Dauer als Badge',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('overdueBadge')),
  },
  {
    id: 'rentalListReservedPaid',
    label: 'Reserviert ohne offenen Betrag: Status rot',
    url: { pathEquals: '/rental/rent' },
    anchor: rentalListTableAnchor,
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalListHighlightController.mount('reservedPaid')),
  },
  {
    id: 'checkInQuantityWarning',
    label: 'Warnung bei zu kleiner Einbuchmenge',
    url: storageOrderFrameUrl,
    anchor: '#bestell_artikel',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => storageOrderWarningController.sync(true)),
  },
  {
    id: 'printLabelsByCheckInQuantity',
    label: 'Etiketten nach Einbuchmenge drucken',
    url: storageOrderFrameUrl,
    anchor: '#etiketten_button',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => storageOrderLabelPrintController.sync(true)),
  },
  {
    id: 'customerRegistrationFields',
    label: 'Registrierungsfelder',
    url: { pathEquals: '/customer_registration/customer' },
    anchor: 'app-registration form button[type="submit"]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => customerRegistrationFieldsController.sync(true)),
  },
  {
    id: 'unterschriftHighlight',
    label: 'Unterschrift-Button hervorheben',
    url: { pathStartsWith: '/rental/rent/' },
    anchor: '//button[contains(normalize-space(.), "Unterschrift")]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () =>
        unterschriftHighlightController.apply(wrapper.nextElementSibling as HTMLButtonElement | null),
      ),
  },
  {
    id: 'rentalSignatureNamePrefill',
    label: '"Unterschrift"-Dialog: Name vorausfüllen',
    url: { pathStartsWith: '/rental/rent/' },
    anchor: '//button[contains(normalize-space(.), "Unterschrift")]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalSignatureNameController.mount()),
  },
  {
    id: 'rentalSignatureSaveButton',
    label: '"Unterschrift"-Dialog: Speichern-Button grün',
    url: { pathStartsWith: '/rental/rent/' },
    anchor: '//button[contains(normalize-space(.), "Unterschrift")]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalSignatureSaveButtonController.mount()),
  },
  {
    id: 'rentalHideRechnungButton',
    label: '"Rechnung"-Button ausblenden',
    url: { pathStartsWith: '/rental/rent/' },
    anchor: '//button[normalize-space(.) = "Rechnung"]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => {
        const btn = wrapper.nextElementSibling as HTMLElement | null;
        if (btn) btn.hidden = true;
      }),
  },
  {
    id: 'rentalErfasstDurchFilter',
    label: '"Erfasst durch" filtern',
    url: { pathEquals: '/rental/rent/new' },
    anchor: 'input[name="rental.rent.form.user"]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => rentalErfasstDurchFilterController.mount()),
  },
  {
    id: 'registrationToRental',
    label: 'Anmelden & Vermietung offen',
    url: { pathEquals: '/customer_registration/customer' },
    anchor: 'app-registration form button[type="submit"]',
    append: 'before',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => customerRegistrationFieldsController.syncRentalButtons(true)),
  },
  {
    id: 'fahrzeuglagerStickerPrint',
    label: 'Fahrzeuglager Etiketten drucken',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=fahrzeuglager' },
    anchor: '#list_button_primary',
    append: 'before',
    mount: (wrapper) => fahrzeuglagerStickerPrintController.mount(wrapper),
  },
  {
    id: 'fahrzeuglagerShopSync',
    label: 'In Shop aktualisieren',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=fahrzeuglager' },
    anchor: '#list_button_primary',
    append: 'before',
    mount: (wrapper) => fahrzeuglagerShopSyncController.mount(wrapper),
  },
  {
    // Continues an active run after each page load (list, edit page, page after the update).
    id: 'fahrzeuglagerShopSync',
    label: 'In Shop aktualisieren (Fortsetzung)',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=fahrzeuglager' },
    anchor: 'body',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () => void fahrzeuglagerShopSyncController.resume()),
  },
  {
    // Only reacts once the "Inventarerfassung" heading is rendered in the inventur iframe.
    id: 'inventurReservation',
    label: 'Artikelreservation beim Scannen anzeigen',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=inventur' },
    anchor: '//h2[normalize-space(.) = "Inventarerfassung"]',
    append: 'after',
    tag: 'div',
    mount: (wrapper) => inventurReservationController.mount(wrapper),
  },
  {
    id: 'inventurEinzelmodus',
    label: 'Einzelmodus in der Inventarerfassung',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=inventur' },
    anchor: '//h2[normalize-space(.) = "Inventarerfassung"]',
    append: 'after',
    tag: 'div',
    mount: (wrapper) => inventurEinzelmodusController.mount(wrapper),
  },
  {
    id: 'absenceCalendarExport',
    label: 'Abwesenheitskalender CSV-Export',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=cal_ferien' },
    anchor: '#list_button_primary',
    append: 'before',
    mount: (wrapper) => absenceCalendarExportController.mount(wrapper),
  },
  {
    // Anchored on the list table (not #list_button_primary) so it only appears on the
    // invoice list; the controller moves the button into the #hbreadcrumb toolbar.
    id: 'rechnungenDownloadAll',
    label: 'Alle Rechnungen herunterladen',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=rechnungen' },
    anchor: '#overview_rechnungen',
    append: 'before',
    tag: 'div',
    mount: (wrapper) => rechnungenDownloadAllController.mount(wrapper),
  },
  {
    id: 'rechnungenMitarbeiterPreis',
    label: 'Mitarbeiterpreis-Button',
    url: { pathEquals: '/start.php', searchIncludes: 'men_tool=rechnungen' },
    anchor: '#positionen',
    append: 'before',
    // tbody is required: a <span> before a <tbody> is invalid HTML and browsers
    // move it outside the table, breaking wrapper.nextElementSibling.
    tag: 'tbody',
    mount: (wrapper) =>
      mountHiddenFeature(wrapper, () =>
        rechnungenMitarbeiterController.mount(wrapper.nextElementSibling as HTMLElement),
      ),
  },
];
