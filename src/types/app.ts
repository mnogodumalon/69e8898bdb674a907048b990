// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kuenstler {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kuenstler_name?: string;
    genre?: LookupValue;
    herkunftsland?: string;
    gruendungsjahr?: number;
    webseite?: string;
    beschreibung?: string;
    bild?: string;
  };
}

export interface CdKatalog {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    cd_titel?: string;
    kuenstler_ref?: string; // applookup -> URL zu 'Kuenstler' Record
    erscheinungsjahr?: number;
    label?: string;
    cd_genre?: LookupValue;
    anzahl_tracks?: number;
    laufzeit?: string;
    zustand?: LookupValue;
    kaufdatum?: string; // Format: YYYY-MM-DD oder ISO String
    kaufpreis?: number;
    barcode?: string;
    cover?: string;
    kommentar?: string;
  };
}

export interface Titelliste {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    cd_ref?: string; // applookup -> URL zu 'CdKatalog' Record
    tracknummer?: number;
    track_titel?: string;
    dauer?: string;
    komponist?: string;
    texter?: string;
    track_kommentar?: string;
  };
}

export const APP_IDS = {
  KUENSTLER: '69e88971f7e38233ae3158da',
  CD_KATALOG: '69e88975a10bc7d3dc08a8e5',
  TITELLISTE: '69e88976a82fe5690592689e',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kuenstler': {
    genre: [{ key: "rock", label: "Rock" }, { key: "pop", label: "Pop" }, { key: "jazz", label: "Jazz" }, { key: "klassik", label: "Klassik" }, { key: "hip_hop", label: "Hip-Hop" }, { key: "electronic", label: "Electronic" }, { key: "metal", label: "Metal" }, { key: "blues", label: "Blues" }, { key: "country", label: "Country" }, { key: "rnb_soul", label: "R&B / Soul" }, { key: "reggae", label: "Reggae" }, { key: "folk", label: "Folk" }, { key: "sonstiges", label: "Sonstiges" }],
  },
  'cd_katalog': {
    cd_genre: [{ key: "rock", label: "Rock" }, { key: "pop", label: "Pop" }, { key: "jazz", label: "Jazz" }, { key: "klassik", label: "Klassik" }, { key: "hip_hop", label: "Hip-Hop" }, { key: "electronic", label: "Electronic" }, { key: "metal", label: "Metal" }, { key: "blues", label: "Blues" }, { key: "country", label: "Country" }, { key: "rnb_soul", label: "R&B / Soul" }, { key: "reggae", label: "Reggae" }, { key: "folk", label: "Folk" }, { key: "sonstiges", label: "Sonstiges" }],
    zustand: [{ key: "neu", label: "Neu" }, { key: "sehr_gut", label: "Sehr gut" }, { key: "gut", label: "Gut" }, { key: "akzeptabel", label: "Akzeptabel" }, { key: "beschaedigt", label: "Beschädigt" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kuenstler': {
    'kuenstler_name': 'string/text',
    'genre': 'lookup/select',
    'herkunftsland': 'string/text',
    'gruendungsjahr': 'number',
    'webseite': 'string/url',
    'beschreibung': 'string/textarea',
    'bild': 'file',
  },
  'cd_katalog': {
    'cd_titel': 'string/text',
    'kuenstler_ref': 'applookup/select',
    'erscheinungsjahr': 'number',
    'label': 'string/text',
    'cd_genre': 'lookup/select',
    'anzahl_tracks': 'number',
    'laufzeit': 'string/text',
    'zustand': 'lookup/radio',
    'kaufdatum': 'date/date',
    'kaufpreis': 'number',
    'barcode': 'string/text',
    'cover': 'file',
    'kommentar': 'string/textarea',
  },
  'titelliste': {
    'cd_ref': 'applookup/select',
    'tracknummer': 'number',
    'track_titel': 'string/text',
    'dauer': 'string/text',
    'komponist': 'string/text',
    'texter': 'string/text',
    'track_kommentar': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKuenstler = StripLookup<Kuenstler['fields']>;
export type CreateCdKatalog = StripLookup<CdKatalog['fields']>;
export type CreateTitelliste = StripLookup<Titelliste['fields']>;