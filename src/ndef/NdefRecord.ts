/**
 * NDEF Record handling
 */

export enum TypeNameFormat {
  Empty = 0x00,
  NfcWellKnown = 0x01,
  Media = 0x02,
  AbsoluteUri = 0x03,
  NfcExternal = 0x04,
  Unknown = 0x05,
  Unchanged = 0x06,
  Mime = 0x02, // Same as Media
}

export interface NdefRecord {
  tnf: TypeNameFormat;
  type: string;
  id?: string;
  payload: Uint8Array;
}

/**
 * Create an NDEF record
 */
export function createNdefRecord(
  tnf: TypeNameFormat,
  type: string,
  payload: Uint8Array,
  id?: string
): NdefRecord {
  return {
    tnf,
    type,
    payload,
    id,
  };
}

/**
 * Create a MIME type NDEF record
 */
export function createMimeRecord(
  mimeType: string,
  payload: Uint8Array
): NdefRecord {
  return createNdefRecord(TypeNameFormat.Mime, mimeType, payload);
}

/**
 * Create a text NDEF record
 */
export function createTextRecord(
  text: string,
  language: string = 'en'
): NdefRecord {
  const textBytes = new TextEncoder().encode(text);
  const langBytes = new TextEncoder().encode(language);
  const payload = new Uint8Array(1 + langBytes.length + textBytes.length);
  payload[0] = langBytes.length;
  payload.set(langBytes, 1);
  payload.set(textBytes, 1 + langBytes.length);
  return createNdefRecord(TypeNameFormat.NfcWellKnown, 'T', payload);
}

/**
 * Create a URI NDEF record
 */
export function createUriRecord(uri: string): NdefRecord {
  const uriBytes = new TextEncoder().encode(uri);
  const payload = new Uint8Array(1 + uriBytes.length);
  payload[0] = 0x00; // No prefix
  payload.set(uriBytes, 1);
  return createNdefRecord(TypeNameFormat.NfcWellKnown, 'U', payload);
}

/**
 * Parse NDEF record from react-native-nfc-manager format
 */
export function parseNdefRecord(record: any): NdefRecord {
  let type = '';
  let payload: Uint8Array = new Uint8Array(0);

  if (record.type) {
    if (typeof record.type === 'string') {
      type = record.type;
    } else if (record.type instanceof Uint8Array) {
      type = new TextDecoder().decode(record.type);
    } else if (Array.isArray(record.type)) {
      type = new TextDecoder().decode(new Uint8Array(record.type));
    }
  }

  if (record.payload) {
    if (record.payload instanceof Uint8Array) {
      payload = record.payload;
    } else if (Array.isArray(record.payload)) {
      payload = new Uint8Array(record.payload);
    } else if (typeof record.payload === 'string') {
      // Handle base64 encoded payload
      try {
        payload = new Uint8Array(
          atob(record.payload)
            .split('')
            .map((c) => c.charCodeAt(0))
        );
      } catch (e) {
        // If not base64, treat as regular string
        payload = new TextEncoder().encode(record.payload);
      }
    }
  }

  let id: string | undefined;
  if (record.id) {
    if (typeof record.id === 'string') {
      id = record.id;
    } else if (record.id instanceof Uint8Array) {
      id = new TextDecoder().decode(record.id);
    } else if (Array.isArray(record.id)) {
      id = new TextDecoder().decode(new Uint8Array(record.id));
    }
  }

  return {
    tnf: record.tnf || TypeNameFormat.Unknown,
    type: type,
    id: id,
    payload: payload,
  };
}
