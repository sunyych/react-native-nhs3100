/**
 * React Native NHS3100 Library
 * Main entry point
 */

import { Lib, DataProcessOp } from './msg/Lib';
import type { DataProcessEventArgs, TagConnectedEventArgs } from './msg/Lib';
import type { TagReaderStatus } from './ndef/NdefManager';

export { Lib };
export type { DataProcessEventArgs, TagConnectedEventArgs };
export { DataProcessOp };

// Re-export models and types for convenience
export * from './models/MeasurementConfigModel';
export * from './models/MeasurementStatusModel';
export * from './models/TemperatureConfigModel';
export * from './models/TemperatureStatusModel';
export * from './models/TemperatureDataModel';
export * from './models/EventDataModel';
export * from './models/TagModel';
export * from './models/VersionModel';
export * from './models/NfcIdModel';
export * from './protocol/types';

/**
 * NHS3100 API class
 * Simplified interface for React Native usage with async/await support
 */
export class Nhs3100 {
  private lib: Lib;
  private tagConnectedResolvers: Array<(args: TagConnectedEventArgs) => void> =
    [];
  private tagDisconnectedResolvers: Array<() => void> = [];
  private dataProcessResolvers: Array<(args: DataProcessEventArgs) => void> =
    [];
  private tagReaderStatusResolvers: Array<(status: TagReaderStatus) => void> =
    [];

  constructor() {
    this.lib = new Lib();
    this.setupEventHandlers();
  }

  /**
   * Setup internal event handlers to support Promise-based APIs
   */
  private setupEventHandlers(): void {
    this.lib.onTagConnected = (args) => {
      // Resolve all waiting promises
      this.tagConnectedResolvers.forEach((resolve) => resolve(args));
      this.tagConnectedResolvers = [];
    };

    this.lib.onTagDisconnected = () => {
      this.tagDisconnectedResolvers.forEach((resolve) => resolve());
      this.tagDisconnectedResolvers = [];
    };

    this.lib.onDataProcess = (args) => {
      this.dataProcessResolvers.forEach((resolve) => resolve(args));
      this.dataProcessResolvers = [];
    };

    this.lib.onTagReaderStatusChanged = (status) => {
      this.tagReaderStatusResolvers.forEach((resolve) => resolve(status));
      this.tagReaderStatusResolvers = [];
    };
  }

  /**
   * Initialize NFC reader
   */
  async init(): Promise<void> {
    await this.lib.initAsync();
  }

  /**
   * Deinitialize NFC reader
   */
  async deInit(): Promise<void> {
    await this.lib.deInitAsync();
  }

  /**
   * Wait for a tag to be connected
   * @returns Promise that resolves when a tag is connected
   */
  async waitForTag(): Promise<TagConnectedEventArgs> {
    // If already connected, return immediately
    if (this.lib.tagModel.isTagConnected) {
      return {
        tagId: this.lib.tagModel.tagId,
        isNhsTag: this.lib.tagModel.isNhsTag,
        tagVersion: this.lib.tagModel.tag.tagVersion,
        ndefRecords: [],
      };
    }

    // Wait for next connection
    return new Promise<TagConnectedEventArgs>((resolve) => {
      this.tagConnectedResolvers.push(resolve);
    });
  }

  /**
   * Wait for tag to be disconnected
   * @returns Promise that resolves when tag is disconnected
   */
  async waitForTagDisconnected(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.tagDisconnectedResolvers.push(resolve);
    });
  }

  /**
   * Wait for data process event
   * @returns Promise that resolves when data process event occurs
   */
  async waitForDataProcess(): Promise<DataProcessEventArgs> {
    return new Promise<DataProcessEventArgs>((resolve) => {
      this.dataProcessResolvers.push(resolve);
    });
  }

  /**
   * Wait for tag reader status change
   * @returns Promise that resolves when reader status changes
   */
  async waitForTagReaderStatus(): Promise<{
    reader: 'Available' | 'NotAvailable';
    isWriteSupported: boolean;
    isAutoReadSupported: boolean;
  }> {
    return new Promise((resolve) => {
      this.tagReaderStatusResolvers.push(resolve);
    });
  }

  /**
   * Get configuration from device
   */
  async getConfig(): Promise<void> {
    await this.lib.commandHandler.getConfigAsync();
  }

  /**
   * Get data from device (measurements and events)
   * @returns Promise that resolves when data retrieval is complete
   */
  async getData(): Promise<void> {
    await this.lib.commandHandler.getDataAsync();
  }

  /**
   * Read tag data (config + measurements + events)
   * This is a convenience method that waits for tag connection and reads all data
   * @returns Promise that resolves with tag connection info when complete
   */
  async readTag(): Promise<TagConnectedEventArgs> {
    // Wait for tag if not connected
    if (!this.lib.tagModel.isTagConnected) {
      await this.waitForTag();
    }

    // Read config and data
    await this.getConfig();
    await this.getData();

    // Wait for data process to complete
    let dataProcessEvent: DataProcessEventArgs;
    do {
      dataProcessEvent = await this.waitForDataProcess();
    } while (dataProcessEvent.op !== DataProcessOp.End);

    return {
      tagId: this.lib.tagModel.tagId,
      isNhsTag: this.lib.tagModel.isNhsTag,
      tagVersion: this.lib.tagModel.tag.tagVersion,
      ndefRecords: [],
    };
  }

  /**
   * Set configuration on device
   */
  async setConfig(config: {
    interval: number; // seconds
    startupDelay: number; // seconds
    duration: number; // seconds
    temperatureMin: number;
    temperatureMax: number;
  }): Promise<boolean> {
    return await this.lib.commandHandler.setConfigCmdAsync(
      {
        interval: config.interval,
        startupDelay: config.startupDelay,
        duration: config.duration,
      },
      {
        configuredMin: config.temperatureMin,
        configuredMax: config.temperatureMax,
      }
    );
  }

  /**
   * Get current tag connection status
   */
  get isTagConnected(): boolean {
    return this.lib.tagModel.isTagConnected;
  }

  /**
   * Get current NFC reader status
   */
  get readerStatus(): {
    reader: 'Available' | 'NotAvailable';
    isWriteSupported: boolean;
    isAutoReadSupported: boolean;
  } {
    return this.lib.tagModel.status;
  }

  /**
   * Access to underlying models
   */
  get measurementConfig() {
    return this.lib.measurementConfigModel;
  }

  get measurementStatus() {
    return this.lib.measurementStatusModel;
  }

  get temperatureConfig() {
    return this.lib.temperatureConfigModel;
  }

  get temperatureStatus() {
    return this.lib.temperatureStatusModel;
  }

  get temperatureData() {
    return this.lib.temperatureDataModel;
  }

  get eventData() {
    return this.lib.eventDataModel;
  }

  get tag() {
    return this.lib.tagModel;
  }

  get version() {
    return this.lib.versionModel;
  }

  get nfcId() {
    return this.lib.nfcIdModel;
  }
}

// Export default instance creator
export function createNhs3100(): Nhs3100 {
  return new Nhs3100();
}

// For backward compatibility
// Note: multiply is not exported from NativeNhs3100 as it's only a TurboModule interface
