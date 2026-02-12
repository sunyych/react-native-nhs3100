/**
 * Unit tests for DataTransform (encode/decode)
 */

import {
  serializeMimePayloadHeader,
  deserializeMimePayloadHeader,
  combine,
} from '../msg/DataTransform';
import { Direction } from '../protocol/types';

describe('DataTransform', () => {
  describe('serializeMimePayloadHeader', () => {
    it('encodes msgId and direction', () => {
      const header = {
        msgId: 0x48,
        direction: Direction.Outgoing,
      };
      const bytes = serializeMimePayloadHeader(header);
      expect(bytes.length).toBe(2);
      expect(bytes[0]).toBe(0x48);
      expect(bytes[1]).toBe(Direction.Outgoing);
    });

    it('encodes incoming direction', () => {
      const header = {
        msgId: 0x0a,
        direction: Direction.Incoming,
      };
      const bytes = serializeMimePayloadHeader(header);
      expect(bytes[1]).toBe(Direction.Incoming);
    });
  });

  describe('deserializeMimePayloadHeader', () => {
    it('decodes msgId and direction', () => {
      const bytes = new Uint8Array([0x48, 0x01]);
      const header = deserializeMimePayloadHeader(bytes);
      expect(header.msgId).toBe(0x48);
      expect(header.direction).toBe(0x01);
    });

    it('round-trips with serializeMimePayloadHeader', () => {
      const original = {
        msgId: 0x5b,
        direction: Direction.Incoming,
      };
      const bytes = serializeMimePayloadHeader(original);
      const decoded = deserializeMimePayloadHeader(bytes);
      expect(decoded.msgId).toBe(original.msgId);
      expect(decoded.direction).toBe(original.direction);
    });
  });

  describe('combine', () => {
    it('concatenates multiple Uint8Arrays', () => {
      const a = new Uint8Array([1, 2]);
      const b = new Uint8Array([3, 4, 5]);
      const c = new Uint8Array([]);
      const result = combine(a, b, c);
      expect(result.length).toBe(5);
      expect(Array.from(result)).toEqual([1, 2, 3, 4, 5]);
    });

    it('handles single array', () => {
      const a = new Uint8Array([0x48, 0x00]);
      expect(combine(a)).toEqual(a);
    });

    it('handles empty arrays', () => {
      expect(combine()).toEqual(new Uint8Array(0));
      expect(combine(new Uint8Array(0))).toEqual(new Uint8Array(0));
    });
  });
});
