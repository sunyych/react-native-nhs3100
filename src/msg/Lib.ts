/**
 * Main Library class for NHS3100
 * Based on C# Lib.cs
 */

import { NdefManager } from '../ndef/NdefManager';
import type { TagReaderStatus } from '../ndef/NdefManager';
import { parseNdefRecord, TypeNameFormat } from '../ndef/NdefRecord';
import type { NdefRecord } from '../ndef/NdefRecord';
import { CommandHandler } from './CommandHandler';
import { ResponseHandler } from './ResponseHandler';
import { MeasurementConfigModel } from '../models/MeasurementConfigModel';
import { MeasurementStatusModel } from '../models/MeasurementStatusModel';
import { TemperatureConfigModel } from '../models/TemperatureConfigModel';
import { TemperatureStatusModel } from '../models/TemperatureStatusModel';
import { TemperatureDataModel } from '../models/TemperatureDataModel';
import { EventDataModel } from '../models/EventDataModel';
import { TagModel } from '../models/TagModel';
import { VersionModel } from '../models/VersionModel';
import { NfcIdModel } from '../models/NfcIdModel';

export enum DataProcessOp {
  Begin = 'Begin',
  Retrieval = 'Retrieval',
  End = 'End',
  RefreshDataFromCache = 'RefreshDataFromCache',
  NonNhsTag = 'NonNhsTag',
  TextRecords = 'TextRecords',
  UrlRecords = 'UrlRecords',
}

export interface DataProcessEventArgs {
  op: DataProcessOp;
  current: number;
  total: number;
  text?: string;
  url?: string;
}

export interface TagConnectedEventArgs {
  tagId: string;
  isNhsTag: boolean;
  tagVersion: number[];
  ndefRecords: NdefRecord[];
}

export class Lib {
  public readonly ndefManager: NdefManager;
  public readonly commandHandler: CommandHandler;
  public readonly measurementConfigModel: MeasurementConfigModel;
  public readonly measurementStatusModel: MeasurementStatusModel;
  public readonly temperatureConfigModel: TemperatureConfigModel;
  public readonly temperatureStatusModel: TemperatureStatusModel;
  public readonly temperatureDataModel: TemperatureDataModel;
  public readonly eventDataModel: EventDataModel;
  public readonly tagModel: TagModel;
  public readonly versionModel: VersionModel;
  public readonly nfcIdModel: NfcIdModel;

  private isDataProcess: boolean = false;
  public static isConfiguringTag: boolean = false;

  // Events
  public onDataProcess?: (args: DataProcessEventArgs) => void;
  public onTagConnected?: (args: TagConnectedEventArgs) => void;
  public onTagDisconnected?: () => void;
  public onTagReaderStatusChanged?: (status: TagReaderStatus) => void;

  constructor() {
    this.ndefManager = new NdefManager();
    this.commandHandler = new CommandHandler(this, this.ndefManager);

    // Initialize models
    this.measurementConfigModel = new MeasurementConfigModel();
    this.measurementStatusModel = new MeasurementStatusModel();
    this.temperatureConfigModel = new TemperatureConfigModel();
    this.temperatureStatusModel = new TemperatureStatusModel();
    this.temperatureDataModel = new TemperatureDataModel();
    this.eventDataModel = new EventDataModel();
    this.tagModel = new TagModel();
    this.versionModel = new VersionModel();
    this.nfcIdModel = new NfcIdModel();

    // Set up temperature data change handler
    this.temperatureDataModel.setOnDataChanged(() => {
      this.notifyDataProcess({
        op: DataProcessOp.Retrieval,
        current: this.temperatureDataModel.temperatureData.numData,
        total: Math.max(
          this.measurementStatusModel.status.numberOfMeasurements,
          this.temperatureDataModel.temperatureData.data.length
        ),
      });
    });

    // Set up NDEF event handlers
    this.ndefManager.setOnTagConnected(async (tag) => {
      await this.handleTagConnected(tag);
    });

    this.ndefManager.setOnTagDisconnected(() => {
      this.handleTagDisconnected();
    });
  }

  /**
   * Initialize the library
   */
  async initAsync(): Promise<void> {
    await this.ndefManager.deInitTagReader();
    await this.ndefManager.initTagReader((status) => {
      this.tagModel.status = {
        reader: status.reader,
        isWriteSupported: status.isWriteSupported,
        isAutoReadSupported: status.isAutoReadSupported,
      };
      if (this.onTagReaderStatusChanged) {
        this.onTagReaderStatusChanged(status);
      }
    });
  }

  /**
   * Deinitialize the library
   */
  async deInitAsync(): Promise<void> {
    await this.ndefManager.deInitTagReader();
  }

  /**
   * Handle tag connected
   */
  private async handleTagConnected(tag: any): Promise<void> {
    try {
      // Extract NDEF records from tag event or read them
      let ndefRecords: NdefRecord[] = [];

      if (tag && tag.ndefMessage && tag.ndefMessage.length > 0) {
        // Parse from tag event
        ndefRecords = tag.ndefMessage.map(parseNdefRecord);
      } else {
        // Read NDEF message
        const readResult = await this.ndefManager.read();
        if (
          readResult.status === 0 &&
          readResult.rdNdefRecords &&
          readResult.rdNdefRecords.length > 0
        ) {
          ndefRecords = readResult.rdNdefRecords.map(parseNdefRecord);
        } else {
          return;
        }
      }

      if (ndefRecords.length === 0) {
        return;
      }

      // Extract NFC ID from NDEF records
      let tagId = '';
      let isNhsTag = false;
      for (const record of ndefRecords) {
        if (
          record.tnf === TypeNameFormat.Mime &&
          record.payload &&
          record.payload.length >= 10 &&
          record.payload[0] === 0x0a && // GETNFCUID message id
          record.payload[1] === 1 // Incoming direction
        ) {
          tagId = Array.from(record.payload.slice(2, 9))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
          isNhsTag = true;
          break;
        }
      }

      this.tagModel.tagId = tagId;
      this.tagModel.isNhsTag = isNhsTag;
      this.tagModel.isTagConnected = true;

      // Process initial NDEF records
      for (const record of ndefRecords) {
        // eslint-disable-next-line no-new
        new ResponseHandler(this, record);
      }

      // Start data retrieval
      this.isDataProcess = true;
      const configLen = this.measurementStatusModel.status.numberOfMeasurements;
      const temperatureLen =
        this.temperatureDataModel.temperatureData.data.length;
      const total = Math.max(configLen, temperatureLen);
      const current = this.temperatureDataModel.temperatureData.numData;

      this.notifyDataProcess({
        op: DataProcessOp.Begin,
        current,
        total,
      });

      // Get config and data
      if (this.tagModel.status.isWriteSupported && !Lib.isConfiguringTag) {
        await this.commandHandler.getConfigAsync();
        await this.commandHandler.getDataAsync();
      }

      // Notify tag connected
      if (this.onTagConnected) {
        this.onTagConnected({
          tagId,
          isNhsTag,
          tagVersion: [0, 0], // Default version
          ndefRecords,
        });
      }

      // End data process
      if (this.isDataProcess) {
        this.isDataProcess = false;
        this.notifyDataProcess({
          op: DataProcessOp.End,
          current: this.temperatureDataModel.temperatureData.numData,
          total: Math.max(
            this.measurementStatusModel.status.numberOfMeasurements,
            this.temperatureDataModel.temperatureData.data.length
          ),
        });
      }
    } catch (error) {
      console.error('Error handling tag connected:', error);
    }
  }

  /**
   * Handle tag disconnected
   */
  private handleTagDisconnected(): void {
    this.tagModel.isTagConnected = false;

    if (this.isDataProcess) {
      this.isDataProcess = false;
      this.notifyDataProcess({
        op: DataProcessOp.End,
        current: this.temperatureDataModel.temperatureData.numData,
        total: Math.max(
          this.measurementStatusModel.status.numberOfMeasurements,
          this.temperatureDataModel.temperatureData.data.length
        ),
      });
    }

    if (this.onTagDisconnected) {
      this.onTagDisconnected();
    }
  }

  /**
   * Notify data process event
   */
  private notifyDataProcess(args: DataProcessEventArgs): void {
    if (this.onDataProcess) {
      this.onDataProcess(args);
    }
  }

  /**
   * Reset all models
   */
  resetModels(_isInvokePropertyChange: boolean = false): void {
    this.measurementConfigModel.reset();
    this.measurementStatusModel.reset();
    this.temperatureConfigModel.reset();
    this.temperatureStatusModel.reset();
    this.temperatureDataModel.reset();
    this.eventDataModel.reset();
    this.tagModel.reset();
    this.versionModel.reset();
    this.nfcIdModel.reset();
  }

  /**
   * Get tag model (for compatibility)
   */
  get tag(): TagModel {
    return this.tagModel;
  }
}
