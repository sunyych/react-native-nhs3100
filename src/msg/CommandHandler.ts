/**
 * Command Handler for sending commands to NHS3100
 * Based on C# CommandHandler.cs
 * Uses bitwise | for protocol event masks.
 */
/* eslint-disable no-bitwise */

import { NdefManager, Status as NdefStatus } from '../ndef/NdefManager';
import { createMimeRecord } from '../ndef/NdefRecord';
import type { NdefRecord } from '../ndef/NdefRecord';
import * as Protocol from '../protocol/Protocol';
import * as types from '../protocol/types';
import { serializeMimePayloadHeader, combine } from './DataTransform';
import { ResponseHandler } from './ResponseHandler';
import { dateToUnixTimestamp } from '../utils/timeUtils';
import type { Lib } from './Lib';

const MAX_NUM_TRY = 100;

export class CommandHandler {
  private lib: Lib;
  private ndefManager: NdefManager;

  constructor(lib: Lib, ndefManager: NdefManager) {
    this.lib = lib;
    this.ndefManager = ndefManager;
  }

  /**
   * Send command and get response with retry mechanism
   */
  async sendMsgGetResponseRetry(cmdList: NdefRecord[]): Promise<{
    isOk: boolean;
    numData: number;
    isMoreEventData: boolean;
    lastEventIndex: number;
  }> {
    let isOk = false;
    let numData = 0;
    let isMoreEventData = false;
    let lastEventIndex = 0;

    for (let i = 0; i < MAX_NUM_TRY; i++) {
      try {
        // Write and read
        const result = await this.ndefManager.writeRead(cmdList);
        if (result.status === NdefStatus.OK && result.rdNdefRecords) {
          const response = this.checkResponses(result.rdNdefRecords);
          if (response.isOk) {
            isOk = true;
            numData = response.numData;
            isMoreEventData = response.isMoreEventData;
            lastEventIndex = response.lastEventIndex;
            break;
          }
        }

        // If write failed, try read only
        if (!isOk) {
          await new Promise((resolve) => setTimeout(resolve, 10));
          const readResult = await this.ndefManager.read();
          if (readResult.status === NdefStatus.OK && readResult.rdNdefRecords) {
            const response = this.checkResponses(readResult.rdNdefRecords);
            if (response.isOk) {
              isOk = true;
              numData = response.numData;
              isMoreEventData = response.isMoreEventData;
              lastEventIndex = response.lastEventIndex;
              break;
            }
          }
        }
      } catch (error) {
        console.error(`Command attempt ${i + 1} failed:`, error);
      }
    }

    return { isOk, numData, isMoreEventData, lastEventIndex };
  }

  /**
   * Check responses and process them
   */
  private checkResponses(records: NdefRecord[]): {
    isOk: boolean;
    numData: number;
    isMoreEventData: boolean;
    lastEventIndex: number;
  } {
    let isOk = false;
    let numData = 0;
    let isMoreEventData = false;
    let lastEventIndex = 0;

    for (const record of records) {
      // Check if it's a MIME type record with incoming direction
      if (
        (record.tnf === 2 || record.type === 'n/p') && // MIME type
        record.payload &&
        record.payload.length > 1 &&
        record.payload[1] === 1 // Incoming direction
      ) {
        const handler = new ResponseHandler(this.lib, record);
        isOk = !handler.isError;
        numData = handler.numData;
        isMoreEventData = handler.isMoreEventData;
        lastEventIndex = handler.lastEventIndex;
        break;
      }
    }

    return { isOk, numData, isMoreEventData, lastEventIndex };
  }

  /**
   * Get configuration
   */
  async getConfigAsync(): Promise<void> {
    await this.noParameterCmdAsync(Protocol.MSG_ID('GETCONFIG'));
  }

  /**
   * Get data (measurements and events)
   */
  async getDataAsync(): Promise<void> {
    await this.getEventDataAsync();

    // Get measurements
    const configLen =
      this.lib.measurementStatusModel.status.numberOfMeasurements;
    const temperatureLen =
      this.lib.temperatureDataModel.temperatureData.data.length;
    const numMeasurements = Math.max(configLen, temperatureLen);

    const rangeList = this.lib.temperatureDataModel.temperatureData.rangeList;
    const lastDataBegin =
      rangeList.length === 0
        ? 0
        : (rangeList[rangeList.length - 1]?.end ?? 0) + 1;

    if (numMeasurements > lastDataBegin) {
      await this.getMeasurementCmdAsync(lastDataBegin);
    }

    // Get missing chunks
    let begin = 0;
    for (const range of rangeList) {
      if (begin < range.begin) {
        await this.getMeasurementCmdAsync(begin, range.begin - 1);
      }
      begin = range.end + 1;
    }
  }

  /**
   * Set configuration
   */
  async setConfigCmdAsync(
    measurementConfig: {
      interval: number; // seconds
      startupDelay: number; // seconds
      duration: number; // seconds
    },
    temperatureConfig: {
      configuredMin: number;
      configuredMax: number;
    }
  ): Promise<boolean> {
    const mimeHdr: types.MimePayloadHeader = {
      msgId: Protocol.MSG_ID('SETCONFIG'),
      direction: types.Direction.Outgoing,
    };

    const payload: types.TLOGGER_MSG_CMD_SETCONFIG = {
      currentTime: dateToUnixTimestamp(new Date()),
      interval: measurementConfig.interval,
      startDelay: measurementConfig.startupDelay,
      runningTime: measurementConfig.duration,
      validMinimum: Math.round(temperatureConfig.configuredMin * 10),
      validMaximum: Math.round(temperatureConfig.configuredMax * 10),
    };

    const headerBytes = serializeMimePayloadHeader(mimeHdr);
    const payloadBytes = this.serializeSetConfig(payload);
    const mimePayload = combine(headerBytes, payloadBytes);

    const mimeRecord = createMimeRecord(Protocol.MIME_TYPE, mimePayload);
    const cmdList = [mimeRecord];

    const result = await this.sendMsgGetResponseRetry(cmdList);
    return result.isOk;
  }

  /**
   * Get measurement data
   */
  private async getMeasurementCmdAsync(
    beginOffset: number,
    endOffset: number = 0
  ): Promise<boolean> {
    const mimeHdr: types.MimePayloadHeader = {
      msgId: Protocol.MSG_ID('GETMEASUREMENTS'),
      direction: types.Direction.Outgoing,
    };

    let offset = beginOffset;
    let count = 0;

    while (this.lib.tagModel.isTagConnected) {
      const payload: types.TLOGGER_MSG_CMD_GETMEASUREMENTS = {
        offset: offset,
      };

      const headerBytes = serializeMimePayloadHeader(mimeHdr);
      const payloadBytes = this.serializeGetMeasurements(payload);
      const mimePayload = combine(headerBytes, payloadBytes);

      const mimeRecord = createMimeRecord(Protocol.MIME_TYPE, mimePayload);
      const cmdList = [mimeRecord];

      const result = await this.sendMsgGetResponseRetry(cmdList);
      if (!result.isOk) {
        console.error(`GetMeasurement error at count ${count}`);
        return false;
      }

      offset += result.numData;
      if (result.numData === 0 || (endOffset !== 0 && offset >= endOffset)) {
        return true;
      }

      count++;
    }

    return false;
  }

  /**
   * Get event data
   */
  private async getEventDataAsync(): Promise<boolean> {
    const eventMask =
      types.APP_MSG_EVENT.APP_MSG_EVENT_PRISTINE |
      types.APP_MSG_EVENT.APP_MSG_EVENT_CONFIGURED |
      types.APP_MSG_EVENT.APP_MSG_EVENT_STARTING |
      types.APP_MSG_EVENT.APP_MSG_EVENT_LOGGING |
      types.APP_MSG_EVENT.APP_MSG_EVENT_STOPPED |
      types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_HIGH |
      types.APP_MSG_EVENT.APP_MSG_EVENT_TEMPERATURE_TOO_LOW |
      types.APP_MSG_EVENT.APP_MSG_EVENT_BOD |
      types.APP_MSG_EVENT.APP_MSG_EVENT_FULL |
      types.APP_MSG_EVENT.APP_MSG_EVENT_EXPIRED |
      types.APP_MSG_EVENT.APP_MSG_EVENT_I2C_ERROR |
      types.APP_MSG_EVENT.APP_MSG_EVENT_SPI_ERROR;

    const info =
      types.EVENT_INFO.EVENT_INFO_TIMESTAMP | types.EVENT_INFO.EVENT_INFO_ENUM;

    return await this.getEventDataCmdAsync(eventMask, info, 0);
  }

  /**
   * Get event data command
   */
  private async getEventDataCmdAsync(
    eventMask: number,
    info: number,
    beginOffset: number,
    endOffset: number = 0
  ): Promise<boolean> {
    const mimeHdr: types.MimePayloadHeader = {
      msgId: Protocol.MSG_ID('GETEVENTS'),
      direction: types.Direction.Outgoing,
    };

    let offset = beginOffset;
    let count = 0;

    while (this.lib.tagModel.isTagConnected) {
      const payload: types.APP_MSG_CMD_GETEVENTS = {
        index: offset,
        eventMask: eventMask,
        info: info,
      };

      const headerBytes = serializeMimePayloadHeader(mimeHdr);
      const payloadBytes = this.serializeGetEvents(payload);
      const mimePayload = combine(headerBytes, payloadBytes);

      const mimeRecord = createMimeRecord(Protocol.MIME_TYPE, mimePayload);
      const cmdList = [mimeRecord];

      const result = await this.sendMsgGetResponseRetry(cmdList);
      if (!result.isOk) {
        console.error(`GetEventData error at count ${count}`);
        return false;
      }

      offset += result.numData;
      if (
        result.numData === 0 ||
        !result.isMoreEventData ||
        (endOffset !== 0 && offset >= endOffset)
      ) {
        return true;
      }

      if (result.isMoreEventData) {
        offset = result.lastEventIndex;
      }

      count++;
    }

    return false;
  }

  /**
   * No parameter command
   */
  private async noParameterCmdAsync(msgId: number): Promise<boolean> {
    const mimeHdr: types.MimePayloadHeader = {
      msgId: msgId,
      direction: types.Direction.Outgoing,
    };

    const headerBytes = serializeMimePayloadHeader(mimeHdr);
    const mimeRecord = createMimeRecord(Protocol.MIME_TYPE, headerBytes);
    const cmdList = [mimeRecord];

    const result = await this.sendMsgGetResponseRetry(cmdList);
    return result.isOk;
  }

  // Serialization helpers
  private serializeSetConfig(
    payload: types.TLOGGER_MSG_CMD_SETCONFIG
  ): Uint8Array {
    const buffer = new ArrayBuffer(20);
    const view = new DataView(buffer);
    let offset = 0;
    view.setUint32(offset, payload.currentTime, true);
    offset += 4;
    view.setUint16(offset, payload.interval, true);
    offset += 2;
    view.setUint32(offset, payload.startDelay, true);
    offset += 4;
    view.setUint32(offset, payload.runningTime, true);
    offset += 4;
    view.setInt16(offset, payload.validMinimum, true);
    offset += 2;
    view.setInt16(offset, payload.validMaximum, true);
    // Total: 4 + 2 + 4 + 4 + 2 + 2 = 18 bytes
    return new Uint8Array(buffer, 0, 18);
  }

  private serializeGetMeasurements(
    payload: types.TLOGGER_MSG_CMD_GETMEASUREMENTS
  ): Uint8Array {
    const buffer = new ArrayBuffer(2);
    const view = new DataView(buffer);
    view.setUint16(0, payload.offset, true);
    return new Uint8Array(buffer);
  }

  private serializeGetEvents(payload: types.APP_MSG_CMD_GETEVENTS): Uint8Array {
    const buffer = new ArrayBuffer(7);
    const view = new DataView(buffer);
    view.setUint16(0, payload.index, true);
    view.setUint32(2, payload.eventMask, true);
    view.setUint8(6, payload.info);
    return new Uint8Array(buffer);
  }
}
