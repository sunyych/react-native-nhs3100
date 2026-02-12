/**
 * Unit tests for command encoding (build payloads for each command)
 */

import * as Protocol from '../protocol/Protocol';
import { createMimeRecord } from '../ndef/NdefRecord';
import { serializeMimePayloadHeader, combine } from '../msg/DataTransform';
import { Direction } from '../protocol/types';
import { numberToBytes } from '../utils/bufferUtils';

describe('Command encoding', () => {
  describe('no-parameter commands (GETCONFIG, GETVERSION)', () => {
    it('GETCONFIG produces MIME record with msgId 0x48 and outgoing direction', () => {
      const header = {
        msgId: Protocol.MSG_ID('GETCONFIG'),
        direction: Direction.Outgoing,
      };
      const headerBytes = serializeMimePayloadHeader(header);
      const record = createMimeRecord(Protocol.MIME_TYPE, headerBytes);
      expect(record.type).toBe('n/p');
      expect(record.tnf).toBe(2); // Mime
      expect(record.payload.length).toBe(2);
      expect(record.payload[0]).toBe(0x48);
      expect(record.payload[1]).toBe(Direction.Outgoing);
    });

    it('GETVERSION produces MIME record with msgId 0x02', () => {
      const header = {
        msgId: Protocol.MSG_ID('GETVERSION'),
        direction: Direction.Outgoing,
      };
      const headerBytes = serializeMimePayloadHeader(header);
      const record = createMimeRecord(Protocol.MIME_TYPE, headerBytes);
      expect(record.payload[0]).toBe(0x02);
    });
  });

  describe('SETCONFIG payload encoding', () => {
    it('encodes SETCONFIG payload layout: currentTime(4), interval(2), startDelay(4), runningTime(4), validMin(2), validMax(2)', () => {
      const currentTime = 1700000000;
      const interval = 60;
      const startDelay = 0;
      const runningTime = 3600;
      const validMin = 0; // 0.0 °C
      const validMax = 500; // 50.0 °C
      const header = {
        msgId: Protocol.MSG_ID('SETCONFIG'),
        direction: Direction.Outgoing,
      };
      const headerBytes = serializeMimePayloadHeader(header);
      const payloadBytes = new Uint8Array(18);
      payloadBytes.set(numberToBytes(currentTime, 4), 0);
      payloadBytes.set(numberToBytes(interval, 2), 4);
      payloadBytes.set(numberToBytes(startDelay, 4), 6);
      payloadBytes.set(numberToBytes(runningTime, 4), 10);
      payloadBytes.set(numberToBytes(validMin, 2), 14);
      payloadBytes.set(numberToBytes(validMax, 2), 16);
      const mimePayload = combine(headerBytes, payloadBytes);
      const record = createMimeRecord(Protocol.MIME_TYPE, mimePayload);
      expect(record.payload.length).toBe(20);
      expect(record.payload[0]).toBe(0x49); // SETCONFIG
      expect(record.payload[1]).toBe(Direction.Outgoing);
    });
  });

  describe('GETMEASUREMENTS payload encoding', () => {
    it('encodes GETMEASUREMENTS with offset', () => {
      const header = {
        msgId: Protocol.MSG_ID('GETMEASUREMENTS'),
        direction: Direction.Outgoing,
      };
      const headerBytes = serializeMimePayloadHeader(header);
      const offset = 0;
      const payloadBytes = numberToBytes(offset, 2);
      const mimePayload = combine(headerBytes, payloadBytes);
      const record = createMimeRecord(Protocol.MIME_TYPE, mimePayload);
      expect(record.payload.length).toBe(4); // 2 header + 2 offset
      expect(record.payload[0]).toBe(0x46);
      expect(record.payload[2]).toBe(0);
      expect(record.payload[3]).toBe(0);
    });
  });

  describe('GETEVENTS payload encoding', () => {
    it('encodes GETEVENTS with index, eventMask, info', () => {
      const header = {
        msgId: Protocol.MSG_ID('GETEVENTS'),
        direction: Direction.Outgoing,
      };
      const headerBytes = serializeMimePayloadHeader(header);
      const index = 0;
      const eventMask = 0xffff;
      const info = 0x06; // INDEX | TIMESTAMP | ENUM
      const payloadBytes = new Uint8Array(7);
      payloadBytes.set(numberToBytes(index, 2), 0);
      payloadBytes.set(numberToBytes(eventMask, 4), 2);
      payloadBytes[6] = info;
      const mimePayload = combine(headerBytes, payloadBytes);
      const record = createMimeRecord(Protocol.MIME_TYPE, mimePayload);
      expect(record.payload[0]).toBe(0x5b); // GETEVENTS
      expect(record.payload.length).toBe(9);
    });
  });
});
