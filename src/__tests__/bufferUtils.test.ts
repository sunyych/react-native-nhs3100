/**
 * Unit tests for bufferUtils (encode/decode numbers)
 */

import { numberToBytes, bytesToNumber } from '../utils/bufferUtils';

describe('bufferUtils', () => {
  describe('numberToBytes', () => {
    it('encodes 1-byte values', () => {
      expect(Array.from(numberToBytes(0, 1))).toEqual([0]);
      expect(Array.from(numberToBytes(255, 1))).toEqual([255]);
    });

    it('encodes 2-byte little-endian', () => {
      expect(Array.from(numberToBytes(0x1234, 2))).toEqual([0x34, 0x12]);
      expect(Array.from(numberToBytes(60, 2))).toEqual([60, 0]);
    });

    it('encodes 4-byte little-endian', () => {
      expect(Array.from(numberToBytes(0x12345678, 4))).toEqual([
        0x78, 0x56, 0x34, 0x12,
      ]);
    });
  });

  describe('bytesToNumber', () => {
    it('decodes 1-byte unsigned', () => {
      expect(bytesToNumber(new Uint8Array([255]), 0, 1, false)).toBe(255);
    });

    it('decodes 2-byte little-endian unsigned', () => {
      expect(bytesToNumber(new Uint8Array([0x34, 0x12]), 0, 2, false)).toBe(
        0x1234
      );
    });

    it('decodes 2-byte signed', () => {
      // -100 in int16 = 0xff9c
      expect(bytesToNumber(new Uint8Array([0x9c, 0xff]), 0, 2, true)).toBe(
        -100
      );
    });

    it('decodes 4-byte unsigned', () => {
      const bytes = new Uint8Array([0x78, 0x56, 0x34, 0x12]);
      expect(bytesToNumber(bytes, 0, 4, false)).toBe(0x12345678);
    });
  });

  describe('round-trip', () => {
    it('numberToBytes then bytesToNumber (unsigned)', () => {
      const values = [0, 1, 255, 0x1234, 0x12345678];
      for (const v of values) {
        const len = v <= 0xff ? 1 : v <= 0xffff ? 2 : 4;
        const bytes = numberToBytes(v, len);
        expect(bytesToNumber(bytes, 0, len, false)).toBe(v);
      }
    });

    it('numberToBytes then bytesToNumber (signed int16)', () => {
      const view = new DataView(new ArrayBuffer(2));
      const values = [-100, 0, 100, 235, 182];
      for (const v of values) {
        view.setInt16(0, v, true);
        const bytes = new Uint8Array(view.buffer);
        expect(bytesToNumber(bytes, 0, 2, true)).toBe(v);
      }
    });
  });
});
