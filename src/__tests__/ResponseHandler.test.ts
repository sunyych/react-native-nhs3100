/**
 * Unit tests for ResponseHandler with mock NDEF payloads
 */

import { ResponseHandler } from '../msg/ResponseHandler';
import type { Lib } from '../msg/Lib';
import { createMimeRecord } from '../ndef/NdefRecord';
import { TypeNameFormat } from '../ndef/NdefRecord';
import { MeasurementConfigModel } from '../models/MeasurementConfigModel';
import { MeasurementStatusModel } from '../models/MeasurementStatusModel';
import { TemperatureConfigModel } from '../models/TemperatureConfigModel';
import { TemperatureStatusModel } from '../models/TemperatureStatusModel';
import { TemperatureDataModel } from '../models/TemperatureDataModel';
import { EventDataModel } from '../models/EventDataModel';
import { VersionModel } from '../models/VersionModel';
import { NfcIdModel } from '../models/NfcIdModel';
import { TagModel } from '../models/TagModel';
import { MSG_ERR, APP_MSG_EVENT, Direction } from '../protocol/types';
import { numberToBytes } from '../utils/bufferUtils';

function createMockLib(): Lib {
  const lib = {
    measurementConfigModel: new MeasurementConfigModel(),
    measurementStatusModel: new MeasurementStatusModel(),
    temperatureConfigModel: new TemperatureConfigModel(),
    temperatureStatusModel: new TemperatureStatusModel(),
    temperatureDataModel: new TemperatureDataModel(),
    eventDataModel: new EventDataModel(),
    versionModel: new VersionModel(),
    nfcIdModel: new NfcIdModel(),
    tagModel: new TagModel(),
  } as unknown as Lib;
  (lib.tagModel as TagModel).isTagConnected = true;
  return lib;
}

/** Build GETNFCUID response: header [0x0a, 1] + 8 bytes UID */
function mockNdefGetNfcUid(uid: number[]): {
  type: string;
  tnf: number;
  payload: Uint8Array;
} {
  const payload = new Uint8Array(2 + 8);
  payload[0] = 0x0a;
  payload[1] = Direction.Incoming;
  payload.set(new Uint8Array(uid), 2);
  return {
    type: 'n/p',
    tnf: TypeNameFormat.Mime,
    payload,
  };
}

/** Build GETVERSION response: header + reserved(2), swMajor(2), swMinor(2), apiMajor(2), apiMinor(2), deviceId(4) */
function mockNdefGetVersion(
  swMajor: number,
  swMinor: number,
  apiMajor: number,
  apiMinor: number
): { type: string; tnf: number; payload: Uint8Array } {
  // Body: reserved(2) + swMajor(2) + swMinor(2) + apiMajor(2) + apiMinor(2) + deviceId(4) = 14 bytes
  const payload = new Uint8Array(2 + 14);
  payload[0] = 0x02; // GETVERSION
  payload[1] = Direction.Incoming;
  payload.set(numberToBytes(0, 2), 2);
  payload.set(numberToBytes(swMajor, 2), 4);
  payload.set(numberToBytes(swMinor, 2), 6);
  payload.set(numberToBytes(apiMajor, 2), 8);
  payload.set(numberToBytes(apiMinor, 2), 10);
  payload.set(numberToBytes(0x4e310020, 4), 12);
  return { type: 'n/p', tnf: TypeNameFormat.Mime, payload };
}

/** Build SETCONFIG response: header + result(4) */
function mockNdefSetConfigResponse(ok: boolean): {
  type: string;
  tnf: number;
  payload: Uint8Array;
} {
  const payload = new Uint8Array(2 + 4);
  payload[0] = 0x49; // SETCONFIG
  payload[1] = Direction.Incoming;
  const result = ok ? MSG_ERR.MSG_OK : 0x10007;
  payload.set(numberToBytes(result, 4), 2);
  return { type: 'n/p', tnf: TypeNameFormat.Mime, payload };
}

/** Build GETMEASUREMENTS response: header + result(4), offset(2), zero(4), count(1) at slice index 10, then data (count*2) from slice index 12 */
function mockNdefGetMeasurements(
  offset: number,
  temperaturesCents: number[]
): { type: string; tnf: number; payload: Uint8Array } {
  const dataLen = temperaturesCents.length * 2;
  const payload = new Uint8Array(2 + 12 + dataLen);
  payload[0] = 0x46; // GETMEASUREMENTS
  payload[1] = Direction.Incoming;
  payload.set(numberToBytes(MSG_ERR.MSG_OK, 4), 2);
  payload.set(numberToBytes(offset, 2), 6);
  payload[10] = 0;
  payload[11] = 0;
  payload[12] = temperaturesCents.length; // count at slice index 10
  for (let i = 0; i < temperaturesCents.length; i++) {
    // 16-bit unsigned clamp for temperature value
    const raw = temperaturesCents[i] ?? 0;
    const v = raw >= 0 ? raw % 0x10000 : ((raw % 0x10000) + 0x10000) % 0x10000;
    payload.set(numberToBytes(v, 2), 14 + i * 2);
  }
  return { type: 'n/p', tnf: TypeNameFormat.Mime, payload };
}

describe('ResponseHandler', () => {
  describe('GETNFCUID response', () => {
    it('decodes and sets nfcId on lib', () => {
      const lib = createMockLib();
      const mock = mockNdefGetNfcUid([
        0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88,
      ]);
      const record = createMimeRecord(mock.type, mock.payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(false);
      // Handler omits nfcuid4 (7 bytes: nfcuid1,2,3,5,6,7,8)
      expect(Array.from(lib.nfcIdModel.nfcId)).toEqual([
        0x11, 0x22, 0x33, 0x55, 0x66, 0x77, 0x88,
      ]);
    });
  });

  describe('GETVERSION response', () => {
    it('decodes and sets version on lib', () => {
      const lib = createMockLib();
      const mock = mockNdefGetVersion(1, 2, 3, 4);
      const record = createMimeRecord(mock.type, mock.payload);
      const _handler = new ResponseHandler(lib, record);
      expect(_handler).toBeDefined();
      expect(lib.versionModel.version.fwVersion).toBe('1.2');
      expect(lib.versionModel.version.apiVersion).toBe('3.4');
    });
  });

  describe('SETCONFIG response', () => {
    it('sets isError false when result is MSG_OK', () => {
      const lib = createMockLib();
      const mock = mockNdefSetConfigResponse(true);
      const record = createMimeRecord(mock.type, mock.payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(false);
    });

    it('sets isError true when result is not OK', () => {
      const lib = createMockLib();
      const mock = mockNdefSetConfigResponse(false);
      const record = createMimeRecord(mock.type, mock.payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(true);
    });
  });

  describe('GETMEASUREMENTS response', () => {
    it('decodes temperature data and updates model', () => {
      const lib = createMockLib();
      // 235 = 23.5°C (value * 10), 182 = 18.2°C (signed: 0x00b6 = 182 -> 18.2)
      const mock = mockNdefGetMeasurements(0, [235, 182]);
      const record = createMimeRecord(mock.type, mock.payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(false);
      expect(handler.isTemperatureData).toBe(true);
      expect(handler.numData).toBe(2);
      const data = lib.temperatureDataModel.temperatureData.data;
      expect(data.length).toBe(2);
      expect(data[0]).toBeCloseTo(23.5);
      expect(data[1]).toBeCloseTo(18.2);
    });
  });

  describe('GETCONFIG response', () => {
    it('decodes config and updates measurement/temperature models', () => {
      const lib = createMockLib();
      // 40 bytes after header: result(4), configTime(4), interval(2), startDelay(4), runningTime(4),
      // validMin(2), validMax(2), attainedMin(2), attainedMax(2), count(2), status(4), startTime(4), currentTime(4)
      const payload = new Uint8Array(2 + 40);
      payload[0] = 0x48; // GETCONFIG
      payload[1] = Direction.Incoming;
      payload.set(numberToBytes(MSG_ERR.MSG_OK, 4), 2);
      payload.set(numberToBytes(1700000000, 4), 6); // configTime
      payload.set(numberToBytes(60, 2), 10); // interval
      payload.set(numberToBytes(0, 4), 12); // startDelay
      payload.set(numberToBytes(3600, 4), 16); // runningTime
      payload.set(numberToBytes(0, 2), 20); // validMin
      payload.set(numberToBytes(500, 2), 22); // validMax 50.0
      payload.set(numberToBytes(100, 2), 24); // attainedMin 10.0
      payload.set(numberToBytes(400, 2), 26); // attainedMax 40.0
      payload.set(numberToBytes(10, 2), 28); // count
      payload.set(numberToBytes(APP_MSG_EVENT.APP_MSG_EVENT_LOGGING, 4), 30); // status
      payload.set(numberToBytes(1700000000, 4), 34); // startTime
      payload.set(numberToBytes(1700003600, 4), 38); // currentTime
      const record = createMimeRecord('n/p', payload);
      const _handler = new ResponseHandler(lib, record);
      expect(_handler).toBeDefined();
      expect(lib.measurementConfigModel.config.interval).toBe(60);
      expect(lib.measurementConfigModel.config.duration).toBe(3600);
      expect(lib.measurementStatusModel.status.numberOfMeasurements).toBe(10);
      expect(lib.temperatureConfigModel.config.configuredMin).toBe(0);
      expect(lib.temperatureConfigModel.config.configuredMax).toBe(50);
      expect(lib.temperatureStatusModel.status.recordedMin).toBe(10);
      expect(lib.temperatureStatusModel.status.recordedMax).toBe(40);
    });
  });

  describe('GETEVENTS response', () => {
    it('decodes event list and sets isEventData', () => {
      const lib = createMockLib();
      // info 0x06 = EVENT_INFO_TIMESTAMP | EVENT_INFO_ENUM only (no INDEX) -> handler reads TIMESTAMP at 9-12, ENUM at 13
      // Body: index(2), eventMask(4), info(1), count(2) = 9; then event: TIMESTAMP(4), ENUM(1)
      const body = new Uint8Array(14);
      body.set(numberToBytes(0, 2), 0);
      body.set(numberToBytes(0xffff, 4), 2);
      body[6] = 0x06; // TIMESTAMP | ENUM
      body[7] = 1;
      body[8] = 0; // count = 1
      body.set(numberToBytes(1700000000, 4), 9); // TIMESTAMP at 9-12
      body[13] = 3; // ENUM at 13 -> 1<<3 = LOGGING -> EventId.MeasurementLogging (4)
      const payload = new Uint8Array(2 + body.length);
      payload[0] = 0x5b;
      payload[1] = Direction.Incoming;
      payload.set(body, 2);
      const record = createMimeRecord('n/p', payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(false);
      expect(handler.isEventData).toBe(true);
      expect(handler.numData).toBe(1);
      expect(lib.eventDataModel.eventData.data.length).toBe(1);
      expect(lib.eventDataModel.eventData.data[0]?.id).toBe(4); // EventId.MeasurementLogging
    });
  });

  describe('invalid or wrong direction', () => {
    it('sets isError for outgoing direction', () => {
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const lib = createMockLib();
      const payload = new Uint8Array([
        0x0a,
        Direction.Outgoing,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
      ]);
      const record = createMimeRecord('n/p', payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(true);
      errSpy.mockRestore();
    });

    it('sets isError for unknown msgId', () => {
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const lib = createMockLib();
      const payload = new Uint8Array([0xff, Direction.Incoming, 0, 0, 0, 0]);
      const record = createMimeRecord('n/p', payload);
      const handler = new ResponseHandler(lib, record);
      expect(handler.isError).toBe(true);
      errSpy.mockRestore();
    });
  });
});
