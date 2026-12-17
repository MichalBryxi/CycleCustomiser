export type FeatureId =
  | 'sidebarNoCollapse'
  | 'rentalPrintButton'
  | 'rentalFleetPrintButton'
  | 'checkInQuantityWarning'
  | 'printLabelsByCheckInQuantity'
  | 'customerRegistrationFields'
  | 'registrationToRental'
  | 'unterschriftHighlight'
  | 'rentalHideRechnungButton'
  | 'rentalSignatureNamePrefill'
  | 'rentalSignatureSaveButton'
  | 'rechnungenMitarbeiterPreis'
  | 'rechnungenDownloadAll'
  | 'rentalErfasstDurchFilter'
  | 'rentalListOpenAmount'
  | 'rentalListOnTime'
  | 'rentalListOverdue'
  | 'rentalListOverdue30'
  | 'rentalListOverdue60'
  | 'rentalListOverdueBadge'
  | 'rentalListReservedPaid'
  | 'rentalListDemoRows'
  | 'absenceCalendarExport'
  | 'fahrzeuglagerStickerPrint'
  | 'fahrzeuglagerShopSync'
  | 'inventurReservation'
  | 'inventurEinzelmodus'
  | 'cupsPrint';

export type CustomerRegistrationFieldId =
  | 'salutation'
  | 'firstname'
  | 'lastname'
  | 'street'
  | 'zip'
  | 'city'
  | 'mobile'
  | 'mail'
  | 'phone_private'
  | 'phone_work'
  | 'website'
  | 'birthday';

export type CustomerRegistrationFieldMoveSettingId =
  `customerRegistrationField.${CustomerRegistrationFieldId}.moveToExtra`;

export type CustomerRegistrationFieldMandatorySettingId =
  `customerRegistrationField.${CustomerRegistrationFieldId}.mandatory`;

export type CustomerRegistrationLanguage = 'de' | 'en' | 'fr' | 'it';

export type ThemeId =
  | 'music'
  | 'bike'
  | 'cow'
  | 'alien'
  | 'clown'
  | 'frog'
  | 'rocket'
  | 'robot'
  | 'fanfare'
  | 'drop';

export type CustomerRegistrationFieldLabelSettingId =
  `customerRegistrationField.${CustomerRegistrationFieldId}.label.${CustomerRegistrationLanguage}`;

export type RentalFleetRow = {
  rentEan: string;
  groesse: string;
  mietart: string;
  produkt: string;
  mietobjekt: string;
  artNr: string;
  modell: string;
  marke: string;
  farbe: string;
  rahmennummer: string;
  jahrgang: string;
};

export type ExtensionSettings = {
  extensionEnabled: boolean;
  sidebarNoCollapse: boolean;
  rentalPrintButton: boolean;
  rentalFleetPrintButton: boolean;
  rentalPrintSkipMietobjektPattern: string;
  checkInQuantityWarning: boolean;
  printLabelsByCheckInQuantity: boolean;
  customerRegistrationFields: boolean;
  registrationToRental: boolean;
  unterschriftHighlight: boolean;
  rentalHideRechnungButton: boolean;
  rentalSignatureNamePrefill: boolean;
  rentalSignatureSaveButton: boolean;
  rechnungenMitarbeiterPreis: boolean;
  rechnungenMitarbeiterPreisProzent: number;
  rechnungenMitarbeiterPreisKundentypPattern: string;
  rechnungenDownloadAll: boolean;
  rentalErfasstDurchFilter: boolean;
  rentalErfasstDurchFilterPattern: string;
  rentalListOpenAmount: boolean;
  rentalListOnTime: boolean;
  rentalListOverdue: boolean;
  rentalListOverdue30: boolean;
  rentalListOverdue60: boolean;
  rentalListOverdueBadge: boolean;
  rentalListReservedPaid: boolean;
  rentalListDemoRows: boolean;
  absenceCalendarExport: boolean;
  absenceCalendarExportMarkActive: boolean;
  absenceCalendarExportMandantPattern: string;
  fahrzeuglagerStickerPrint: boolean;
  fahrzeuglagerShopSync: boolean;
  fahrzeuglagerShopSyncConsoleLog: boolean;
  inventurReservation: boolean;
  inventurEinzelmodus: boolean;
  cupsPrint: boolean;
  cupsServerUrl: string;
  cupsPrintEtikettePrinterName: string;
  cupsPrintAuftragPrinterName: string;
  customerRegistrationDefaultLanguage: CustomerRegistrationLanguage;
  /** Personal theme (sounds etc.) for all features. Assigned randomly on install (see background.ts). */
  theme: ThemeId;
} & Record<CustomerRegistrationFieldMoveSettingId, boolean> &
  Record<CustomerRegistrationFieldMandatorySettingId, boolean> &
  Record<CustomerRegistrationFieldLabelSettingId, string>;

export type PrintJobEntry = {
  key: string;
  value: string;
  subValue?: string;
};

export type PrintRow = PrintJobEntry[];

export type PrintJob = {
  sourceUrl: string;
  createdAt: string;
  entries: PrintJobEntry[];
};
