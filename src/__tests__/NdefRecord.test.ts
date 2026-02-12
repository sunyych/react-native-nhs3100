/**
 * Unit tests for NdefRecord (parse and create)
 */

import {
  parseNdefRecord,
  createMimeRecord,
  createTextRecord,
  createUriRecord,
  TypeNameFormat,
} from '../ndef/NdefRecord';

describe('NdefRecord', () => {
  describe('parseNdefRecord', () => {
    it('parses MIME record with Uint8Array payload', () => {
      const record = {
        tnf: TypeNameFormat.Mime,
        type: 'n/p',
        payload: new Uint8Array([
          0x0a, 0x01, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77,
        ]),
      };
      const parsed = parseNdefRecord(record);
      expect(parsed.tnf).toBe(TypeNameFormat.Mime);
      expect(parsed.type).toBe('n/p');
      expect(parsed.payload).toBeDefined();
      expect(Array.from(parsed.payload!)).toEqual([
        0x0a, 0x01, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77,
      ]);
    });

    it('parses MIME record with array payload', () => {
      const record = {
        tnf: 2,
        type: [110, 47, 112], // 'n/p'
        payload: [0x48, 0x01],
      };
      const parsed = parseNdefRecord(record);
      expect(parsed.type).toBe('n/p');
      expect(Array.from(parsed.payload!)).toEqual([0x48, 0x01]);
    });

    it('parses record with base64 payload', () => {
      const record = {
        tnf: TypeNameFormat.Mime,
        type: 'n/p',
        payload: Buffer.from([0x0a, 0x01]).toString('base64'),
      };
      const parsed = parseNdefRecord(record);
      expect(parsed.payload).toBeDefined();
      expect(parsed.payload!.length).toBe(2);
      expect(parsed.payload![0]).toBe(0x0a);
      expect(parsed.payload![1]).toBe(0x01);
    });
  });

  describe('createMimeRecord', () => {
    it('creates record with correct tnf and type', () => {
      const payload = new Uint8Array([0x48, 0x00]);
      const record = createMimeRecord('n/p', payload);
      expect(record.tnf).toBe(TypeNameFormat.Mime);
      expect(record.type).toBe('n/p');
      expect(record.payload).toEqual(payload);
    });
  });

  describe('createTextRecord', () => {
    it('creates well-known text record', () => {
      const record = createTextRecord('Hello', 'en');
      expect(record.tnf).toBe(TypeNameFormat.NfcWellKnown);
      expect(record.type).toBe('T');
      expect(record.payload[0]).toBe(2); // 'en' length
      expect(new TextDecoder().decode(record.payload.slice(1, 3))).toBe('en');
      expect(new TextDecoder().decode(record.payload.slice(3))).toBe('Hello');
    });
  });

  describe('createUriRecord', () => {
    it('creates well-known URI record', () => {
      const record = createUriRecord('https://example.com');
      expect(record.tnf).toBe(TypeNameFormat.NfcWellKnown);
      expect(record.type).toBe('U');
      expect(record.payload[0]).toBe(0x00);
      expect(new TextDecoder().decode(record.payload.slice(1))).toBe(
        'https://example.com'
      );
    });
  });
});
