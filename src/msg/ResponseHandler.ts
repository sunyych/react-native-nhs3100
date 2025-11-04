/**
 * Response Handler for parsing NDEF responses
 * Based on C# ResponseHandler.cs
 */

import { TypeNameFormat } from '../ndef/NdefRecord';
import type { NdefRecord } from '../ndef/NdefRecord';
import * as Protocol from '../protocol/Protocol';
import * as types from '../protocol/types';
import { bytesToNumber } from '../utils/bufferUtils';
import { deserializeMimePayloadHeader } from './DataTransform';
import { unixTimestampToDate } from '../utils/timeUtils';
import { Measurement, Failure } from '../models/MeasurementStatusModel';
import { Temperature } from '../models/TemperatureStatusModel';
import { EventId, getEventDescription } from '../models/EventDataModel';
import type { Lib } from './Lib';

export interface ResponseHandlerResult {
  isError: boolean;
  isNoMoreResponse: boolean;
  isEventData: boolean;
  isTemperatureData: boolean;
  isHumidityData: boolean;
  isMoreEventData: boolean;
  lastEventIndex: number;
  numData: number;
  configTimestamp?: Date;
}

export class ResponseHandler {
  private lib: Lib;
  private isParseOnly: boolean;
  public isError: boolean = false;
  public isNoMoreResponse: boolean = false;
  public isEventData: boolean = false;
  public isTemperatureData: boolean = false;
  public isHumidityData: boolean = false;
  public isMoreEventData: boolean = false;
  public lastEventIndex: number = 0;
  public numData: number = 0;
  public configTimestamp?: Date;

  constructor(lib: Lib, ndefRecord: NdefRecord, isParseOnly: boolean = false) {
    this.lib = lib;
    this.isParseOnly = isParseOnly;
    this.processRecord(ndefRecord);
  }

  private processRecord(ndefRecord: NdefRecord): void {
    if (ndefRecord.tnf === TypeNameFormat.Mime) {
      if (!ndefRecord.payload || ndefRecord.payload.length === 0) {
        console.error('Empty MIME data payload');
        this.isError = true;
        return;
      }

      const header = deserializeMimePayloadHeader(
        ndefRecord.payload.slice(0, 2)
      );
      if (header.direction !== types.Direction.Incoming) {
        console.error('NDEF message incoming is not set');
        this.isError = true;
        return;
      }

      const payload = ndefRecord.payload.slice(2);
      this.handleMimeRecord(header.msgId, payload);
    } else if (ndefRecord.tnf === TypeNameFormat.NfcWellKnown) {
      // Handle text and URL records
      const type = new TextDecoder().decode(
        new Uint8Array([ndefRecord.type.charCodeAt(0)])
      );
      if (type === 'T') {
        // Text record
        const langLen = ndefRecord.payload[0];
        if (langLen !== undefined) {
          // Text decoded but not used
          // const text = new TextDecoder().decode(
          //   ndefRecord.payload.slice(langLen + 1)
          // );
        }
        // Handle text record if needed
      } else if (type === 'U') {
        // URL record
        // const url = new TextDecoder().decode(ndefRecord.payload.slice(1));
        // Handle URL record if needed
      }
    }
  }

  private handleMimeRecord(msgId: number, payload: Uint8Array): void {
    switch (msgId) {
      case Protocol.MSG_ID('GETCONFIG'):
        this.handleGetConfigResponse(payload);
        break;
      case Protocol.MSG_ID('GETEVENTS'):
        this.handleGetEventsResponse(payload);
        break;
      case Protocol.MSG_ID('GETMEASUREMENTS'):
        this.handleGetMeasurementsResponse(payload);
        break;
      case Protocol.MSG_ID('SETCONFIG'):
        this.handleSetConfigResponse(payload);
        break;
      case Protocol.MSG_ID('GETVERSION'):
        this.handleGetVersionResponse(payload);
        break;
      case Protocol.MSG_ID('GETNFCUID'):
        this.handleGetNfcIdResponse(payload);
        break;
      case Protocol.MSG_ID('GETRESPONSE'):
        this.handleGetResponseResponse(payload);
        break;
      default:
        console.error(`Unknown NDEF record payload msgId: ${msgId}`);
        this.isError = true;
    }
  }

  private handleGetConfigResponse(payload: Uint8Array): void {
    // Parse TLOGGER_MSG_RESPONSE_GETCONFIG
    const r = this.deserializeGetConfig(payload);
    if (r.result !== types.MSG_ERR.MSG_OK) {
      this.isError = true;
      return;
    }

    // Determine measurement status
    let measurement: Measurement = Measurement.Unknown;
    // eslint-disable-next-line no-bitwise
    if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_STOPPED) {
      measurement = Measurement.Stopped;
      // eslint-disable-next-line no-bitwise
    } else if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_LOGGING) {
      measurement = Measurement.Logging;
      // eslint-disable-next-line no-bitwise
    } else if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_STARTING) {
      measurement = Measurement.Starting;
      // eslint-disable-next-line no-bitwise
    } else if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_CONFIGURED) {
      measurement = Measurement.Configured;
      // eslint-disable-next-line no-bitwise
    } else if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_PRISTINE) {
      measurement = Measurement.NotConfigured;
    }

    // Determine failure status
    let failure: Failure = Failure.NoFailure;
    // eslint-disable-next-line no-bitwise
    if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_BOD) {
      failure = Failure.Bod;
      // eslint-disable-next-line no-bitwise
    } else if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_EXPIRED) {
      failure = Failure.Expired;
      // eslint-disable-next-line no-bitwise
    } else if (r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_FULL) {
      failure = Failure.Full;
    }

    // Timestamps
    this.configTimestamp = unixTimestampToDate(r.configTime);
    const startTime = unixTimestampToDate(r.startTime);
    const currentTime = unixTimestampToDate(r.currentTime);

    // Update measurement config and status
    if (
      r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_LOGGING ||
      r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_STARTING ||
      r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_CONFIGURED ||
      r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_STOPPED
    ) {
      if (!this.isParseOnly) {
        this.lib.measurementConfigModel.config = {
          currentTime: this.configTimestamp,
          startupDelay: r.startDelay,
          interval: r.interval,
          duration: r.runningTime,
        };

        let runningDuration = 0;
        if (currentTime > startTime) {
          runningDuration =
            (currentTime.getTime() - startTime.getTime()) / 1000;
        } else {
          runningDuration = r.count * r.interval;
        }

        this.lib.measurementStatusModel.status = {
          measurement,
          failure,
          configTime: this.configTimestamp,
          startTime,
          runningDuration,
          numberOfMeasurements: r.count,
        };

        // Update temperature config
        this.lib.temperatureConfigModel.config = {
          isConfigured: true,
          configuredMin: r.validMinimum / 10,
          configuredMax: r.validMaximum / 10,
        };

        // Update temperature status
        let tempStatus: Temperature = Temperature.Unknown;

        if (
          !(r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_LOW)
        ) {
          if (
            !(r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_HIGH)
          ) {
            tempStatus = Temperature.Normal;
          } else {
            tempStatus = Temperature.High;
          }
        } else {
          if (
            !(r.status & types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_HIGH)
          ) {
            tempStatus = Temperature.Low;
          } else {
            tempStatus = Temperature.Both;
          }
        }

        this.lib.temperatureStatusModel.status = {
          temperature: tempStatus,
          isRecorded: r.count !== 0,
          recordedMin: r.attainedMinimum / 10,
          recordedMax: r.attainedMaximum / 10,
        };
      }
    }
  }

  private handleGetEventsResponse(payload: Uint8Array): void {
    const r = this.deserializeGetEvents(payload);

    this.isMoreEventData =
      (r.info & types.EVENT_INFO.EVENT_INFO_MORE) ===
      types.EVENT_INFO.EVENT_INFO_MORE;
    this.numData = r.count;

    const events: Array<{
      id: EventId;
      timestamp: Date;
      description: string;
    }> = [];

    let offset = 6; // Size of fixed part
    for (let i = 0; i < r.count; i++) {
      const event: any = {};
      // eslint-disable-next-line no-bitwise
      if (r.info & types.EVENT_INFO.EVENT_INFO_INDEX) {
        this.lastEventIndex = bytesToNumber(payload, offset, 2, false);
        offset += 2;
      }
      // eslint-disable-next-line no-bitwise
      if (r.info & types.EVENT_INFO.EVENT_INFO_TIMESTAMP) {
        event.timestamp = unixTimestampToDate(
          bytesToNumber(payload, offset, 4, false)
        );
        offset += 4;
      }
      // eslint-disable-next-line no-bitwise
      if (r.info & types.EVENT_INFO.EVENT_INFO_ENUM) {
        const eventEnum = payload[offset];
        offset += 1;
        if (eventEnum !== undefined) {
          // eslint-disable-next-line no-bitwise
          event.id = this.mapEventEnumToId(1 << eventEnum);
        }
        event.description = getEventDescription(event.id);
      }
      // eslint-disable-next-line no-bitwise
      if (r.info & types.EVENT_INFO.EVENT_INFO_DATA) {
        // Handle data field if needed
        offset += 4;
      }
      events.push(event);
    }

    if (!this.isParseOnly) {
      this.lib.eventDataModel.eventDataIn = {
        data: events,
      };
    }

    this.isEventData = true;
  }

  private handleGetMeasurementsResponse(payload: Uint8Array): void {
    const r = this.deserializeGetMeasurements(payload);
    if (r.result !== types.MSG_ERR.MSG_OK) {
      this.isError = true;
      return;
    }

    if (r.data && r.data.length > 0) {
      const count = r.data.length / 2;
      const temperatureData: number[] = [];
      for (let i = 0; i < count; i++) {
        const temp = bytesToNumber(r.data, i * 2, 2, true) / 10.0;
        temperatureData.push(temp);
      }

      if (!this.isParseOnly) {
        this.lib.temperatureDataModel.temperatureDataIn = {
          offset: r.offset,
          data: temperatureData,
        };
      }
    }

    this.isTemperatureData = true;
    this.numData = r.count;
  }

  private handleSetConfigResponse(payload: Uint8Array): void {
    const result = bytesToNumber(payload, 0, 4, false);
    this.isError = result !== types.MSG_ERR.MSG_OK;
  }

  private handleGetVersionResponse(payload: Uint8Array): void {
    const r = this.deserializeGetVersion(payload);
    if (!this.isParseOnly) {
      this.lib.versionModel.version = {
        fwVersion: `${r.swMajorVersion}.${r.swMinorVersion}`,
        apiVersion: `${r.apiMajorVersion}.${r.apiMinorVersion}`,
      };
    }
  }

  private handleGetNfcIdResponse(payload: Uint8Array): void {
    const r = this.deserializeGetNfcId(payload);
    if (!this.isParseOnly) {
      this.lib.nfcIdModel.nfcId = new Uint8Array([
        r.nfcuid1,
        r.nfcuid2,
        r.nfcuid3,
        r.nfcuid5,
        r.nfcuid6,
        r.nfcuid7,
        r.nfcuid8,
      ]);
    }
  }

  private handleGetResponseResponse(payload: Uint8Array): void {
    const result = bytesToNumber(payload, 0, 4, false);
    this.isNoMoreResponse = result === types.MSG_ERR.MSG_ERR_NO_RESPONSE;
  }

  // Helper deserialization methods
  private deserializeGetConfig(
    payload: Uint8Array
  ): types.TLOGGER_MSG_RESPONSE_GETCONFIG {
    return {
      result: bytesToNumber(payload, 0, 4, false),
      configTime: bytesToNumber(payload, 4, 4, false),
      interval: bytesToNumber(payload, 8, 2, false),
      startDelay: bytesToNumber(payload, 10, 4, false),
      runningTime: bytesToNumber(payload, 14, 4, false),
      validMinimum: bytesToNumber(payload, 18, 2, true),
      validMaximum: bytesToNumber(payload, 20, 2, true),
      attainedMinimum: bytesToNumber(payload, 22, 2, true),
      attainedMaximum: bytesToNumber(payload, 24, 2, true),
      count: bytesToNumber(payload, 26, 2, false),
      status: bytesToNumber(payload, 28, 4, false),
      startTime: bytesToNumber(payload, 32, 4, false),
      currentTime: bytesToNumber(payload, 36, 4, false),
    };
  }

  private deserializeGetEvents(
    payload: Uint8Array
  ): types.APP_MSG_RESPONSE_GETEVENTS {
    return {
      index: bytesToNumber(payload, 0, 2, false),
      eventMask: bytesToNumber(payload, 2, 4, false),
      info: payload[6] ?? 0,
      count: bytesToNumber(payload, 7, 2, false),
      data: payload.slice(9),
    };
  }

  private deserializeGetMeasurements(
    payload: Uint8Array
  ): types.TLOGGER_MSG_RESPONSE_GETMEASUREMENTS {
    const count = payload[10] ?? 0;
    return {
      result: bytesToNumber(payload, 0, 4, false),
      offset: bytesToNumber(payload, 4, 2, false),
      count,
      zero1: payload[7] ?? 0,
      zero2: payload[8] ?? 0,
      zero3: payload[9] ?? 0,
      data: payload.slice(12),
    };
  }

  private deserializeGetVersion(
    payload: Uint8Array
  ): types.MSG_RESPONSE_GETVERSION {
    return {
      reserved: bytesToNumber(payload, 0, 2, false),
      swMajorVersion: bytesToNumber(payload, 2, 2, false),
      swMinorVersion: bytesToNumber(payload, 4, 2, false),
      apiMajorVersion: bytesToNumber(payload, 6, 2, false),
      apiMinorVersion: bytesToNumber(payload, 8, 2, false),
      deviceId: bytesToNumber(payload, 10, 4, false),
    };
  }

  private deserializeGetNfcId(
    payload: Uint8Array
  ): types.MSG_RESPONSE_GETNFCID {
    return {
      nfcuid1: payload[0] ?? 0,
      nfcuid2: payload[1] ?? 0,
      nfcuid3: payload[2] ?? 0,
      nfcuid4: payload[3] ?? 0,
      nfcuid5: payload[4] ?? 0,
      nfcuid6: payload[5] ?? 0,
      nfcuid7: payload[6] ?? 0,
      nfcuid8: payload[7] ?? 0,
    };
  }

  private mapEventEnumToId(eventEnum: number): EventId {
    const mapping: Record<number, EventId> = {
      [types.APP_MSG_EVENT.APP_MSG_EVENT_PRISTINE]: EventId.MeasurementPristine,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_CONFIGURED]:
        EventId.MeasurementConfigured,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_STARTING]: EventId.MeasurementStarting,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_LOGGING]: EventId.MeasurementLogging,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_STOPPED]: EventId.MeasurementStopped,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_HIGH]:
        EventId.TemperatureTooHigh,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_LOW]:
        EventId.TemperatureTooLow,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_BOD]: EventId.BatteryBod,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_FULL]: EventId.StorageFull,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_EXPIRED]: EventId.DemoExpired,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_I2C_ERROR]: EventId.I2cError,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_SPI_ERROR]: EventId.SpiError,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_SHOCK]: EventId.AccelerometerShock,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_SHAKE]: EventId.AccelerometerShake,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_VIBRATION]:
        EventId.AccelerometerVibration,
      [types.APP_MSG_EVENT.APP_MSG_EVENT_TILT]: EventId.AccelerometerTilt,
    };
    return mapping[eventEnum] || EventId.NoEvent;
  }
}
