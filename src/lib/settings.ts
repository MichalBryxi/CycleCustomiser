import { storage } from 'wxt/utils/storage';

import { CHECK_IN_STATUS_COLORS } from './check-in-status-colors';
import { RENTAL_LIST_COLORS } from './rental-list-colors';
import type {
  CustomerRegistrationFieldId,
  CustomerRegistrationFieldLabelSettingId,
  CustomerRegistrationFieldMandatorySettingId,
  CustomerRegistrationFieldMoveSettingId,
  CustomerRegistrationLanguage,
  ExtensionSettings,
  FeatureId,
} from './types';
export type ExtensionSettingId = keyof ExtensionSettings;

export type FeatureDescriptionPart =
  | string
  | {
      text: string;
      backgroundColor: string;
      /** Needed when the background is too dark for the default text colour. */
      color?: string;
    };

type FeatureDefinition = {
  id: FeatureId;
  groupId: FeatureSettingGroupId;
  label: string;
  description: string;
  descriptionParts?: FeatureDescriptionPart[];
};

type CustomerRegistrationFieldDefinition = {
  id: CustomerRegistrationFieldId;
  label: string;
  formControlName: string;
  moveToExtraSetting: CustomerRegistrationFieldMoveSettingId;
  mandatorySetting: CustomerRegistrationFieldMandatorySettingId;
  labelSettings: Record<CustomerRegistrationLanguage, CustomerRegistrationFieldLabelSettingId>;
};

export const CUSTOMER_REGISTRATION_LANGUAGES: Array<{
  id: CustomerRegistrationLanguage;
  label: string;
}> = [
  { id: 'de', label: 'DE' },
  { id: 'en', label: 'EN' },
  { id: 'it', label: 'IT' },
  { id: 'fr', label: 'FR' },
];

export const FEATURE_SETTING_GROUPS = [
  {
    id: 'global',
    breadcrumb: 'Global (alle Seiten)',
  },
  {
    id: 'rental-rent',
    breadcrumb: 'Rental > Vermietungen',
  },
  {
    id: 'rental-fleet',
    breadcrumb: 'Rental > Mietflotte',
  },
  {
    id: 'storage-order',
    breadcrumb: 'Lager > Lagerbestellung > Bleistift',
  },
  {
    id: 'customer-registration',
    breadcrumb: 'Customer Registration > Customer',
  },
  {
    id: 'office-rechnungen',
    breadcrumb: 'Office > Rechnungen',
  },
  {
    id: 'personalplanung',
    breadcrumb: 'Personalplanung > Abwesenheitskalender',
  },
  {
    id: 'lager-fahrzeug',
    breadcrumb: 'Lager > Fahrzeuglager',
  },
  {
    id: 'lager-inventur',
    breadcrumb: 'Lager > Inventur',
  },
  {
    id: 'cups-printing',
    breadcrumb: 'Drucken > CUPS-Netzwerkdrucker',
  },
] as const;

export type FeatureSettingGroupId = (typeof FEATURE_SETTING_GROUPS)[number]['id'];

export const CUSTOMER_REGISTRATION_FIELD_DEFINITIONS: CustomerRegistrationFieldDefinition[] = [
  {
    id: 'salutation',
    label: 'Anrede',
    formControlName: 'sal_id',
    moveToExtraSetting: 'customerRegistrationField.salutation.moveToExtra',
    mandatorySetting: 'customerRegistrationField.salutation.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.salutation.label.de',
      en: 'customerRegistrationField.salutation.label.en',
      it: 'customerRegistrationField.salutation.label.it',
      fr: 'customerRegistrationField.salutation.label.fr',
    },
  },
  {
    id: 'firstname',
    label: 'Vorname',
    formControlName: 'firstname',
    moveToExtraSetting: 'customerRegistrationField.firstname.moveToExtra',
    mandatorySetting: 'customerRegistrationField.firstname.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.firstname.label.de',
      en: 'customerRegistrationField.firstname.label.en',
      it: 'customerRegistrationField.firstname.label.it',
      fr: 'customerRegistrationField.firstname.label.fr',
    },
  },
  {
    id: 'lastname',
    label: 'Name',
    formControlName: 'lastname',
    moveToExtraSetting: 'customerRegistrationField.lastname.moveToExtra',
    mandatorySetting: 'customerRegistrationField.lastname.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.lastname.label.de',
      en: 'customerRegistrationField.lastname.label.en',
      it: 'customerRegistrationField.lastname.label.it',
      fr: 'customerRegistrationField.lastname.label.fr',
    },
  },
  {
    id: 'street',
    label: 'Strasse',
    formControlName: 'street',
    moveToExtraSetting: 'customerRegistrationField.street.moveToExtra',
    mandatorySetting: 'customerRegistrationField.street.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.street.label.de',
      en: 'customerRegistrationField.street.label.en',
      it: 'customerRegistrationField.street.label.it',
      fr: 'customerRegistrationField.street.label.fr',
    },
  },
  {
    id: 'zip',
    label: 'PLZ',
    formControlName: 'zip',
    moveToExtraSetting: 'customerRegistrationField.zip.moveToExtra',
    mandatorySetting: 'customerRegistrationField.zip.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.zip.label.de',
      en: 'customerRegistrationField.zip.label.en',
      it: 'customerRegistrationField.zip.label.it',
      fr: 'customerRegistrationField.zip.label.fr',
    },
  },
  {
    id: 'city',
    label: 'Ort',
    formControlName: 'city',
    moveToExtraSetting: 'customerRegistrationField.city.moveToExtra',
    mandatorySetting: 'customerRegistrationField.city.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.city.label.de',
      en: 'customerRegistrationField.city.label.en',
      it: 'customerRegistrationField.city.label.it',
      fr: 'customerRegistrationField.city.label.fr',
    },
  },
  {
    id: 'mobile',
    label: 'Tel. Mobile',
    formControlName: 'mobile',
    moveToExtraSetting: 'customerRegistrationField.mobile.moveToExtra',
    mandatorySetting: 'customerRegistrationField.mobile.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.mobile.label.de',
      en: 'customerRegistrationField.mobile.label.en',
      it: 'customerRegistrationField.mobile.label.it',
      fr: 'customerRegistrationField.mobile.label.fr',
    },
  },
  {
    id: 'mail',
    label: 'E-Mail Adresse',
    formControlName: 'mail',
    moveToExtraSetting: 'customerRegistrationField.mail.moveToExtra',
    mandatorySetting: 'customerRegistrationField.mail.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.mail.label.de',
      en: 'customerRegistrationField.mail.label.en',
      it: 'customerRegistrationField.mail.label.it',
      fr: 'customerRegistrationField.mail.label.fr',
    },
  },
  {
    id: 'phone_private',
    label: 'Tel. Privat',
    formControlName: 'phone_private',
    moveToExtraSetting: 'customerRegistrationField.phone_private.moveToExtra',
    mandatorySetting: 'customerRegistrationField.phone_private.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.phone_private.label.de',
      en: 'customerRegistrationField.phone_private.label.en',
      it: 'customerRegistrationField.phone_private.label.it',
      fr: 'customerRegistrationField.phone_private.label.fr',
    },
  },
  {
    id: 'phone_work',
    label: 'Tel. Geschäft',
    formControlName: 'phone_work',
    moveToExtraSetting: 'customerRegistrationField.phone_work.moveToExtra',
    mandatorySetting: 'customerRegistrationField.phone_work.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.phone_work.label.de',
      en: 'customerRegistrationField.phone_work.label.en',
      it: 'customerRegistrationField.phone_work.label.it',
      fr: 'customerRegistrationField.phone_work.label.fr',
    },
  },
  {
    id: 'website',
    label: 'Website',
    formControlName: 'website',
    moveToExtraSetting: 'customerRegistrationField.website.moveToExtra',
    mandatorySetting: 'customerRegistrationField.website.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.website.label.de',
      en: 'customerRegistrationField.website.label.en',
      it: 'customerRegistrationField.website.label.it',
      fr: 'customerRegistrationField.website.label.fr',
    },
  },
  {
    id: 'birthday',
    label: 'Geburtstag',
    formControlName: 'birthday',
    moveToExtraSetting: 'customerRegistrationField.birthday.moveToExtra',
    mandatorySetting: 'customerRegistrationField.birthday.mandatory',
    labelSettings: {
      de: 'customerRegistrationField.birthday.label.de',
      en: 'customerRegistrationField.birthday.label.en',
      it: 'customerRegistrationField.birthday.label.it',
      fr: 'customerRegistrationField.birthday.label.fr',
    },
  },
];

export const DEFAULT_SETTINGS: ExtensionSettings = {
  extensionEnabled: true,
  sidebarNoCollapse: false,
  rentalPrintButton: true,
  rentalPrintSkipMietobjektPattern: '.*Helm.*',
  rentalFleetPrintButton: true,
  checkInQuantityWarning: true,
  printLabelsByCheckInQuantity: true,
  customerRegistrationFields: true,
  registrationToRental: true,
  unterschriftHighlight: true,
  rentalHideRechnungButton: true,
  rentalSignatureNamePrefill: true,
  rentalSignatureSaveButton: true,
  rechnungenMitarbeiterPreis: true,
  rechnungenMitarbeiterPreisProzent: 12,
  rechnungenMitarbeiterPreisKundentypPattern: '.*Mitarbeiter.*',
  rechnungenDownloadAll: true,
  rentalErfasstDurchFilter: true,
  rentalErfasstDurchFilterPattern: '',
  rentalListOpenAmount: true,
  rentalListOnTime: true,
  rentalListOverdue: true,
  rentalListOverdue30: true,
  rentalListOverdue60: true,
  rentalListOverdueBadge: true,
  rentalListReservedPaid: true,
  rentalListDemoRows: false,
  absenceCalendarExport: true,
  absenceCalendarExportMarkActive: true,
  absenceCalendarExportMandantPattern: '.*',
  fahrzeuglagerStickerPrint: true,
  fahrzeuglagerShopSync: true,
  fahrzeuglagerShopSyncConsoleLog: false,
  inventurReservation: true,
  inventurEinzelmodus: true,
  cupsPrint: false,
  cupsServerUrl: 'http://192.168.1.12:631',
  cupsPrintEtikettePrinterName: 'Zebra_GK420t',
  cupsPrintAuftragPrinterName: 'pr-1039',
  customerRegistrationDefaultLanguage: 'en',
  theme: 'music',
  'customerRegistrationField.salutation.moveToExtra': true,
  'customerRegistrationField.firstname.moveToExtra': false,
  'customerRegistrationField.lastname.moveToExtra': false,
  'customerRegistrationField.street.moveToExtra': false,
  'customerRegistrationField.zip.moveToExtra': true,
  'customerRegistrationField.city.moveToExtra': true,
  'customerRegistrationField.mobile.moveToExtra': false,
  'customerRegistrationField.mail.moveToExtra': false,
  'customerRegistrationField.phone_private.moveToExtra': true,
  'customerRegistrationField.phone_work.moveToExtra': true,
  'customerRegistrationField.website.moveToExtra': true,
  'customerRegistrationField.birthday.moveToExtra': true,
  'customerRegistrationField.salutation.mandatory': false,
  'customerRegistrationField.firstname.mandatory': true,
  'customerRegistrationField.lastname.mandatory': true,
  'customerRegistrationField.street.mandatory': false,
  'customerRegistrationField.zip.mandatory': false,
  'customerRegistrationField.city.mandatory': false,
  'customerRegistrationField.mobile.mandatory': true,
  'customerRegistrationField.mail.mandatory': true,
  'customerRegistrationField.phone_private.mandatory': false,
  'customerRegistrationField.phone_work.mandatory': false,
  'customerRegistrationField.website.mandatory': false,
  'customerRegistrationField.birthday.mandatory': false,
  'customerRegistrationField.salutation.label.de': '',
  'customerRegistrationField.salutation.label.en': '',
  'customerRegistrationField.salutation.label.it': '',
  'customerRegistrationField.salutation.label.fr': '',
  'customerRegistrationField.firstname.label.de': '',
  'customerRegistrationField.firstname.label.en': '',
  'customerRegistrationField.firstname.label.it': '',
  'customerRegistrationField.firstname.label.fr': '',
  'customerRegistrationField.lastname.label.de': '',
  'customerRegistrationField.lastname.label.en': '',
  'customerRegistrationField.lastname.label.it': '',
  'customerRegistrationField.lastname.label.fr': '',
  'customerRegistrationField.street.label.de': 'Hotelname & Adresse',
  'customerRegistrationField.street.label.en': 'Hotel name & address',
  'customerRegistrationField.street.label.it': "Nome e indirizzo dell'hotel",
  'customerRegistrationField.street.label.fr': "Nom et adresse de l'hôtel",
  'customerRegistrationField.zip.label.de': '',
  'customerRegistrationField.zip.label.en': '',
  'customerRegistrationField.zip.label.it': '',
  'customerRegistrationField.zip.label.fr': '',
  'customerRegistrationField.city.label.de': '',
  'customerRegistrationField.city.label.en': '',
  'customerRegistrationField.city.label.it': '',
  'customerRegistrationField.city.label.fr': '',
  'customerRegistrationField.mobile.label.de': '',
  'customerRegistrationField.mobile.label.en': '',
  'customerRegistrationField.mobile.label.it': '',
  'customerRegistrationField.mobile.label.fr': '',
  'customerRegistrationField.mail.label.de': '',
  'customerRegistrationField.mail.label.en': '',
  'customerRegistrationField.mail.label.it': '',
  'customerRegistrationField.mail.label.fr': '',
  'customerRegistrationField.phone_private.label.de': '',
  'customerRegistrationField.phone_private.label.en': '',
  'customerRegistrationField.phone_private.label.it': '',
  'customerRegistrationField.phone_private.label.fr': '',
  'customerRegistrationField.phone_work.label.de': '',
  'customerRegistrationField.phone_work.label.en': '',
  'customerRegistrationField.phone_work.label.it': '',
  'customerRegistrationField.phone_work.label.fr': '',
  'customerRegistrationField.website.label.de': '',
  'customerRegistrationField.website.label.en': '',
  'customerRegistrationField.website.label.it': '',
  'customerRegistrationField.website.label.fr': '',
  'customerRegistrationField.birthday.label.de': '',
  'customerRegistrationField.birthday.label.en': '',
  'customerRegistrationField.birthday.label.it': '',
  'customerRegistrationField.birthday.label.fr': '',
};

// CUPS direct-print (Kassenbon/Auftrag) is confirmed working. Klebetiketten
// (Zebra label) printing is disabled separately — see CUPS_PRINT_JOBS in
// cups-print-jobs.ts and the etikette field toggle in options/main.ts.
const CUPS_PRINT_FEATURE_ENABLED = true;

export const FEATURE_DEFINITIONS: FeatureDefinition[] = [
  {
    id: 'sidebarNoCollapse',
    groupId: 'global',
    label: 'Seitenleiste nicht einklappen',
    description:
      'Hält die Seitenleiste immer offen — auch wenn der ERP-Schalter sie einzuklappen versucht.',
  },
  {
    id: 'rentalFleetPrintButton',
    groupId: 'rental-fleet',
    label: 'Mietflotte-Druckbutton',
    description:
      'Fügt in der Mietflotte-Übersicht einen „Drucken"-Button hinzu. Beim Klick öffnet sich eine druckfertige Seite mit einer Etikette pro Zeile — die letzten vier Stellen der Rent-EAN sowie die Grösse in einem Kreis. Druckereinstellungen: Seitenformat 60 × 35 mm (2.36″ × 1.38″), Rand 1.5 mm. Der PDF verwendet intern einen Seitenrand von 4 mm (1.5 mm Druckertoleranz + 2.5 mm optischer Abstand) — diese Werte sind im Code festgelegt und müssen nicht am Drucker eingestellt werden.',
  },
  {
    id: 'rentalPrintButton',
    groupId: 'rental-rent',
    label: 'Rental-Druckbutton',
    description:
      'Fügt in der Mietliste einen „Drücken"-Button hinzu. Beim Klick öffnet sich eine Druckansicht mit allen sichtbaren Reservierungen — pro Position eine Zeile mit Kundenname, Mietartikel, Mietzeiten sowie Name und Körpermasse. Vormittagsbuchungen sind am gestrichelten, Nachmittagsbuchungen am durchgehenden farbigen Balken erkennbar.',
  },
  {
    id: 'checkInQuantityWarning',
    groupId: 'storage-order',
    label: 'Warnung bei zu kleiner Einbuchmenge',
    description:
      'Färbt Zeilen ein, sobald die eingebuchte Menge nicht mit der bestellten Menge übereinstimmt. Vollständig abgearbeitete Zeilen bleiben unmarkiert.',
    descriptionParts: [
      'Färbt Zeilen ein, sobald die eingebuchte Menge nicht mit der bestellten Menge übereinstimmt: ',
      {
        text: 'Eingebucht + Einbuchen < Bestellt',
        backgroundColor: CHECK_IN_STATUS_COLORS.warning,
      },
      ', oder ',
      {
        text: 'Eingebucht + Einbuchen = Bestellt',
        backgroundColor: CHECK_IN_STATUS_COLORS.complete,
      },
      '. Vollständig abgearbeitete Zeilen bleiben unmarkiert.',
    ],
  },
  {
    id: 'printLabelsByCheckInQuantity',
    groupId: 'storage-order',
    label: 'Etiketten nach Einbuchmenge drucken',
    description:
      'Füllt beim Öffnen des Etikettendrucks die Druckmengen automatisch mit den aktuellen Einbuchmengen aus.',
  },
  {
    id: 'customerRegistrationFields',
    groupId: 'customer-registration',
    label: 'Registrierungsfelder',
    description:
      'Erlaubt es, einzelne Felder des Registrierungsformulars als Pflichtfeld zu markieren, in den Extra-Bereich zu verschieben oder mit einer eigenen Beschriftung zu versehen. E-Mail- und Telefonfelder werden zudem automatisch in Teilfelder mit fixem @- bzw. +-Zeichen aufgeteilt, inklusive Prüfung des E-Mail-Formats.',
  },
  {
    id: 'registrationToRental',
    groupId: 'customer-registration',
    label: 'Anmelden & Vermietung offen',
    description:
      'Fügt neben „Anmelden" einen zweiten Button hinzu, der nach der Registrierung direkt eine neue Vermietung für diesen Kunden öffnet.',
  },
  {
    id: 'unterschriftHighlight',
    groupId: 'rental-rent',
    label: 'Nicht unterschriebene Vermietungen markieren',
    description:
      'Lässt den „Unterschreiben"-Button rot aufblinken — in der Liste beim Öffnen des Aktionsmenüs und auf der Detailseite — damit keine Unterschrift vergessen geht.',
  },
  {
    id: 'rentalHideRechnungButton',
    groupId: 'rental-rent',
    label: '"Rechnung"-Button ausblenden',
    description: 'Blendet den „Rechnung"-Button auf der Mietdetailseite aus.',
  },
  {
    id: 'rentalSignatureNamePrefill',
    groupId: 'rental-rent',
    label: '"Unterschrift"-Dialog: Name vorausfüllen',
    description:
      'Füllt das Namensfeld im Unterschrift-Dialog automatisch mit dem Kundennamen aus.',
  },
  {
    id: 'rentalSignatureSaveButton',
    groupId: 'rental-rent',
    label: '"Unterschrift"-Dialog: Speichern-Button grün',
    description: 'Hebt den Speichern-Button im Unterschrift-Dialog grün hervor, damit er besser sichtbar ist.',
  },
  {
    id: 'rechnungenMitarbeiterPreis',
    groupId: 'office-rechnungen',
    label: 'Mitarbeiterpreis-Button',
    description:
      'Fügt pro Rechnungsposition einen Button hinzu, der den Einzelpreis auf den Einkaufspreis plus konfigurierten Aufschlag setzt.',
  },
  {
    id: 'rechnungenDownloadAll',
    groupId: 'office-rechnungen',
    label: '„Alle Rechnungen herunterladen"',
    description:
      'Fügt in der Rechnungsliste als ersten Button „Alle Rechnungen herunterladen" hinzu. Nach einer Bestätigung wird für jede Zeile der Tabelle das PDF (wie über „Dokument herunterladen") heruntergeladen, von Seite 1 bis zur letzten Seite und unter Beachtung des aktiven Filters. Alle PDFs werden in einer ZIP-Datei „JJJJ.MM.TT HH:mm - Rechnungen - <Mandant>.zip" gespeichert; die PDFs darin heissen nach der Beleg-Nr. (z. B. R-3491-17898.pdf). Während des Downloads zeigt ein Fenster unten rechts den Fortschritt (Beleg, Seite, Fortschrittsbalken, Fehler) mit einem Stopp-Button; die bis dahin geladenen PDFs werden auch nach einem Stopp gespeichert. Danach zeigt das Fenster, wie viele PDFs gespeichert wurden und welche fehlgeschlagen sind.',
  },
  {
    id: 'rentalErfasstDurchFilter',
    groupId: 'rental-rent',
    label: '"Erfasst durch" filtern',
    description:
      'Filtert das „Erfasst durch"-Dropdown so, dass nur bestimmte Mitarbeiter zur Auswahl stehen.',
  },
  {
    id: 'rentalListOpenAmount',
    groupId: 'rental-rent',
    label: 'Offener Betrag: Zelle rot',
    description:
      'Färbt in der Mietliste bei Zeilen mit Status „Vermietet" und einem offenen Betrag grösser als 0 die Zelle „Offener Betrag" rot — im selben Rot wie ein um mehr als 60 Minuten überschrittenes Mietende. Gefärbt wird nur diese Zelle, nicht die ganze Zeile.',
    descriptionParts: [
      'Färbt in der Mietliste bei Zeilen mit Status „Vermietet" und einem offenen Betrag grösser als 0 die Zelle ',
      { text: 'Offener Betrag', backgroundColor: RENTAL_LIST_COLORS.openAmount },
      ' rot — im selben Rot wie ein um mehr als 60 Minuten überschrittenes Mietende. Gefärbt wird nur diese Zelle, nicht die ganze Zeile.',
    ],
  },
  {
    id: 'rentalListOnTime',
    groupId: 'rental-rent',
    label: 'Mietende noch nicht erreicht: Zelle grün',
    description:
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" grün, solange das Mietende noch nicht erreicht ist. Die Farbe zeigt, wie viel Zeit bleibt: kräftiges Grün ab 3 Std. 30 Min. Restzeit, danach wird es Minute für Minute blasser, bis es beim Mietende fast weiss ist. Der Verlauf läuft automatisch weiter, ohne die Seite neu zu laden; ist das Mietende erreicht, gelten die Mietende-Farben.',
    descriptionParts: [
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" grün, solange das Mietende noch nicht erreicht ist. Die Farbe zeigt, wie viel Zeit bleibt: ',
      { text: 'ab 3 Std. 30 Min.', backgroundColor: RENTAL_LIST_COLORS.onTimeVivid },
      ' kräftiges Grün, danach Minute für Minute blasser bis ',
      { text: 'kurz vor Mietende', backgroundColor: RENTAL_LIST_COLORS.onTimeFaint },
      '. Der Verlauf läuft automatisch weiter, ohne die Seite neu zu laden; ist das Mietende erreicht, gelten die Mietende-Farben.',
    ],
  },
  {
    id: 'rentalListOverdue',
    groupId: 'rental-rent',
    label: 'Mietende überschritten: Zelle gelb',
    description:
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" gelb, sobald das Mietende erreicht ist. Gefärbt wird nur diese Zelle, nicht die ganze Zeile; die Farbe erscheint automatisch, ohne die Seite neu zu laden. Sind mehrere Mietende-Farben eingeschaltet, gilt immer die stärkste zutreffende.',
    descriptionParts: [
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" ',
      { text: 'gelb', backgroundColor: RENTAL_LIST_COLORS.overdue },
      ', sobald das Mietende erreicht ist. Gefärbt wird nur diese Zelle, nicht die ganze Zeile; die Farbe erscheint automatisch, ohne die Seite neu zu laden. Sind mehrere Mietende-Farben eingeschaltet, gilt immer die stärkste zutreffende.',
    ],
  },
  {
    id: 'rentalListOverdue30',
    groupId: 'rental-rent',
    label: 'Mietende 30 Minuten überschritten: Zelle orange',
    description:
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" orange, sobald das Mietende 30 Minuten oder länger zurückliegt. Gefärbt wird nur diese Zelle, nicht die ganze Zeile; die Farbe wechselt automatisch, ohne die Seite neu zu laden. Sind mehrere Mietende-Farben eingeschaltet, gilt immer die stärkste zutreffende.',
    descriptionParts: [
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" ',
      { text: 'orange', backgroundColor: RENTAL_LIST_COLORS.overdue30 },
      ', sobald das Mietende 30 Minuten oder länger zurückliegt. Gefärbt wird nur diese Zelle, nicht die ganze Zeile; die Farbe wechselt automatisch, ohne die Seite neu zu laden. Sind mehrere Mietende-Farben eingeschaltet, gilt immer die stärkste zutreffende.',
    ],
  },
  {
    id: 'rentalListOverdue60',
    groupId: 'rental-rent',
    label: 'Mietende 60 Minuten überschritten: Zelle rot',
    description:
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" rot, sobald das Mietende 60 Minuten oder länger zurückliegt. Gefärbt wird nur diese Zelle, nicht die ganze Zeile; die Farbe wechselt automatisch, ohne die Seite neu zu laden. Sind mehrere Mietende-Farben eingeschaltet, gilt immer die stärkste zutreffende.',
    descriptionParts: [
      'Färbt bei Zeilen mit Status „Vermietet" die Zelle „Mietende" ',
      { text: 'rot', backgroundColor: RENTAL_LIST_COLORS.overdue60 },
      ', sobald das Mietende 60 Minuten oder länger zurückliegt. Gefärbt wird nur diese Zelle, nicht die ganze Zeile; die Farbe wechselt automatisch, ohne die Seite neu zu laden. Sind mehrere Mietende-Farben eingeschaltet, gilt immer die stärkste zutreffende.',
    ],
  },
  {
    id: 'rentalListOverdueBadge',
    groupId: 'rental-rent',
    label: 'Restzeit / überschrittene Zeit als Badge',
    description:
      'Zeigt bei Zeilen mit Status „Vermietet" in der Zelle „Mietende" ein Badge mit der Zeitspanne bis zum bzw. seit dem Mietende an. Vor dem Mietende ist es weiss mit schwarzer Schrift und zählt herunter („-2 Std. 15 Min."), danach schwarz mit weisser Schrift und zählt herauf („+45 Min."). Der Wert ändert sich minütlich, ohne die Seite neu zu laden, und ist unabhängig von den Mietende-Farben ein- und ausschaltbar.',
    descriptionParts: [
      'Zeigt bei Zeilen mit Status „Vermietet" in der Zelle „Mietende" ein Badge an: vor dem Mietende ',
      { text: '-2 Std. 15 Min.', backgroundColor: '#fff', color: '#000' },
      ' herunterzählend, danach ',
      { text: '+45 Min.', backgroundColor: '#000', color: '#fff' },
      ' heraufzählend. Der Wert ändert sich minütlich, ohne die Seite neu zu laden.',
    ],
  },
  {
    id: 'rentalListReservedPaid',
    groupId: 'rental-rent',
    label: 'Reserviert ohne offenen Betrag: Status rot',
    description:
      'Färbt in der Mietliste bei Zeilen mit Status „Reserviert" und einem offenen Betrag von 0 die Zelle „Status" rot. Gefärbt wird nur diese Zelle, nicht die ganze Zeile. Ist die Spalte „Offener Betrag" ausgeblendet, wird nichts gefärbt.',
    descriptionParts: [
      'Färbt in der Mietliste bei Zeilen mit Status „Reserviert" und einem offenen Betrag von 0 die Zelle ',
      { text: 'Status', backgroundColor: RENTAL_LIST_COLORS.reservedPaid },
      ' rot. Gefärbt wird nur diese Zelle, nicht die ganze Zeile. Ist die Spalte „Offener Betrag" ausgeblendet, wird nichts gefärbt.',
    ],
  },
  {
    id: 'rentalListDemoRows',
    groupId: 'rental-rent',
    label: 'Demo-Zeilen in der Mietliste',
    description:
      'Zum Vorführen und Prüfen der Einfärbungen: fügt der Mietliste erfundene Zeilen hinzu, die alle Fälle abdecken — vom kräftigen bis zum blassen Grün vor dem Mietende, jede überfällige Zeile genau eine Minute nach ihrer Schwelle, eine Zeile, die nach rund 30 Sekunden von Gelb auf Orange wechselt, sowie zwei „Reserviert"-Zeilen mit und ohne offenen Betrag. In der Spalte „Bemerkung" steht jeweils, wie die Zeile aussehen soll. Diese Zeilen existieren nur in der Anzeige, werden nirgends gespeichert und verschwinden beim Ausschalten dieser Option.',
  },
  {
    id: 'fahrzeuglagerStickerPrint',
    groupId: 'lager-fahrzeug',
    label: 'Etiketten drucken',
    description:
      'Fügt im Fahrzeuglager einen „Etiketten drucken"-Button hinzu. Beim Klick öffnet sich eine druckfertige Seite mit einer Etikette pro sichtbarer Zeile — Marke, Modell, Rahmenhöhe (groß), QR-Code (Rahmennummer) und Rahmennummer. Druckereinstellungen: Seitenformat 100 × 35 mm (Querformat).',
  },
  {
    id: 'fahrzeuglagerShopSync',
    groupId: 'lager-fahrzeug',
    label: '„In Shop aktualisieren" für alle Fahrzeuge',
    description:
      'Fügt im Fahrzeuglager einen Button „In Shop aktualisieren" hinzu. Nach einer Bestätigung mit der ungefähren Anzahl betroffener Fahrzeuge klickt er für jede Zeile mit grünem Warenkorb den Bleistift, auf der Detailseite „In Shop aktualisieren" und kehrt zur Liste zurück — ab der aktuellen Seite bis zur letzten, unter Beachtung des aktiven Filters. Fehlt der Button auf der Detailseite, wird das Fahrzeug übersprungen. Unten rechts zeigt ein Fenster den Fortschritt mit einem Stopp-Button und danach das Ergebnis je Fahrzeug, als CSV herunterladbar. Vor jedem Klick wird geprüft, dass genau das erwartete Element angeklickt wird; sonst wird nicht geklickt.',
  },
  {
    id: 'inventurReservation',
    groupId: 'lager-inventur',
    label: 'Artikelreservation beim Scannen anzeigen',
    description:
      'Fügt in der Inventarerfassung einen Button „Artikelreservation laden" hinzu, mit dem eine .xlsx-Datei geladen wird. Sie wird in der Erweiterung gespeichert und bleibt nach dem Neuladen der Seite erhalten, bis eine neue Datei geladen oder sie mit „Artikelreservation entfernen" gelöscht wird. Ohne geladene Datei werden keine Kästchen angezeigt. Gesucht wird die Spaltengruppe „RESERVATION => ÜBERNAHME" und die Spalte „Barcode". Wird ein Barcode ins Barcode-Feld eingegeben oder gescannt, erscheint pro Standort ein Kästchen, z. B. „Thun = 27": grau bei 0, grün blinkend bei einer Reservation. Beim nächsten Barcode schieben sich die neuen Kästchen von links herein und die alten nach rechts hinaus, auch wenn die Werte gleich sind.',
  },
  {
    id: 'inventurEinzelmodus',
    groupId: 'lager-inventur',
    label: 'Einzelmodus in der Inventarerfassung',
    description:
      'Fügt in der Inventarerfassung oben einen Schalter „Einzelmodus" hinzu (standardmässig aus; die Stellung bleibt nach dem Neuladen erhalten). Ist er eingeschaltet, wird 250 ms nach dem Scannen eines Barcodes der Button „Einbuchen" fokussiert; dadurch verlässt der Cursor das Barcode-Feld und das ERP sucht den Artikel. Wird kein Artikel gefunden (Barcode-Feld rot), ertönt der Fehlerton und es wird nicht eingebucht. Sonst wird „Einbuchen" geklickt und der Cursor wieder ins Barcode-Feld gesetzt. Ein zweiter Schalter „Ton bei Erfolg" (standardmässig aus) spielt dann zusätzlich einen kurzen Bestätigungston. Welche Töne erklingen, hängt vom oben gewählten Thema ab.',
  },
  {
    id: 'absenceCalendarExport',
    groupId: 'personalplanung',
    label: 'Abwesenheitskalender als CSV exportieren',
    description:
      'Fügt im Abwesenheitskalender einen „CSV exportieren"-Button hinzu. Beim Klick wird der aktuell angezeigte Monat als CSV-Datei heruntergeladen.',
  },
  ...(CUPS_PRINT_FEATURE_ENABLED
    ? [
        {
          id: 'cupsPrint' as const,
          groupId: 'cups-printing' as const,
          label: 'Direktdruck über lokalen CUPS-Server',
          description:
            'Sendet Kassenbon-/Auftrags-PDFs beim Öffnen zusätzlich per Direktdruck an einen lokalen CUPS-Server — ein direkter Zugriff auf den lokalen Druckserver neben der normalen ERP-Anzeige, nicht als Ersatz dafür. Unten einen Druckernamen eintragen; bleibt das Feld leer, wird kein Direktdruck ausgelöst. (Klebetiketten-Direktdruck ist vorübergehend deaktiviert.)',
        },
      ]
    : []),
];

const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS) as ExtensionSettingId[];

const SETTING_STORAGE_KEYS = SETTINGS_KEYS.reduce(
  (acc, key) => ({
    ...acc,
    [key]: `local:${key}` as const,
  }),
  {} as Record<ExtensionSettingId, `local:${ExtensionSettingId}`>,
);

export async function getSettings(): Promise<ExtensionSettings> {
  const entries = await Promise.all(
    SETTINGS_KEYS.map(async (key) => [
      key,
      await storage.getItem(SETTING_STORAGE_KEYS[key], {
        fallback: DEFAULT_SETTINGS[key],
      }),
    ]),
  );

  return Object.fromEntries(entries) as ExtensionSettings;
}

export async function updateSetting<TSettingId extends ExtensionSettingId>(
  settingId: TSettingId,
  value: ExtensionSettings[TSettingId],
) {
  await storage.setItem(SETTING_STORAGE_KEYS[settingId], value);
}

export function watchSetting<TSettingId extends ExtensionSettingId>(
  settingId: TSettingId,
  callback: (
    newValue: ExtensionSettings[TSettingId],
    oldValue: ExtensionSettings[TSettingId],
  ) => void,
) {
  return storage.watch<ExtensionSettings[TSettingId]>(
    SETTING_STORAGE_KEYS[settingId],
    (newValue, oldValue) => {
    callback(
      newValue ?? DEFAULT_SETTINGS[settingId],
      oldValue ?? DEFAULT_SETTINGS[settingId],
    );
    },
  );
}
