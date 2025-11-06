/**
 * NFC Manager for NDEF operations
 * Wraps react-native-nfc-manager
 */

import { Platform } from 'react-native';
import NfcManager, { NfcTech, Ndef, NfcEvents } from 'react-native-nfc-manager';
import type { TagEvent } from 'react-native-nfc-manager';
import { parseNdefRecord } from './NdefRecord';
import type { NdefRecord } from './NdefRecord';

export enum Status {
  OK = 0,
  TagReaderNotAvailable = 1,
  TagReadFailed = 2,
  TagWriteFailed = 3,
  TagNotConnected = 4,
  TagNotSupported = 5,
}

export interface TagReaderStatus {
  reader: 'Available' | 'NotAvailable';
  isWriteSupported: boolean;
  isAutoReadSupported: boolean;
}

export class NdefManager {
  private isInitialized: boolean = false;
  private tagConnectedListener: ((tag: TagEvent) => void) | null = null;
  private tagDisconnectedListener: (() => void) | null = null;
  private onTagReaderStatusChanged: ((status: TagReaderStatus) => void) | null =
    null;

  /**
   * Initialize NFC manager
   */
  async initTagReader(
    onTagReaderStatusChanged?: (status: TagReaderStatus) => void
  ): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    this.onTagReaderStatusChanged = onTagReaderStatusChanged || null;

    try {
      // Start NFC manager first - this is required before checking support/enabled status
      // On Android, start() initializes the native module and may need to be called first
      try {
        await NfcManager.start();
        this.isInitialized = true;
      } catch (startError) {
        console.warn('NfcManager.start() failed:', startError);
        this.isInitialized = false;
        this.notifyTagReaderStatus({
          reader: 'NotAvailable',
          isWriteSupported: false,
          isAutoReadSupported: false,
        });
        return;
      }

      // After start(), check if NFC is supported
      // On Android, isSupported() may return false if NFC adapter is null
      // So we'll also check isEnabled() to get a better status
      let isSupported = false;
      try {
        isSupported = await NfcManager.isSupported();
      } catch (e) {
        // Continue anyway, as we can still check isEnabled
      }

      // Check if NFC is enabled - this is more reliable on Android
      let isEnabled = false;
      try {
        isEnabled = await NfcManager.isEnabled();
      } catch (e) {
        // If both checks fail, assume not available
        if (!isSupported) {
          this.isInitialized = false;
          this.notifyTagReaderStatus({
            reader: 'NotAvailable',
            isWriteSupported: false,
            isAutoReadSupported: false,
          });
          return;
        }
      }

      // Determine final status
      // On Android, prioritize isEnabled over isSupported
      // If isEnabled is true, NFC is available (even if isSupported is false)
      const finalStatus = isEnabled ? 'Available' : 'NotAvailable';

      this.notifyTagReaderStatus({
        reader: finalStatus,
        isWriteSupported: isSupported || isEnabled, // If either is true, assume write support
        isAutoReadSupported: isSupported || isEnabled,
      });

      // Set up tag discovery for Android
      if (Platform.OS === 'android') {
        await this.setupAndroidTagDiscovery();
      }
    } catch (error) {
      console.error('Failed to initialize NFC:', error);
      this.isInitialized = false;
      this.notifyTagReaderStatus({
        reader: 'NotAvailable',
        isWriteSupported: false,
        isAutoReadSupported: false,
      });
      // Don't throw error, just log it - allow app to continue running
      // The app can still work, just without NFC functionality
    }
  }

  /**
   * Deinitialize NFC manager
   */
  async deInitTagReader(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    try {
      // Remove listeners
      if (this.tagConnectedListener) {
        NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
        this.tagConnectedListener = null;
      }

      if (this.tagDisconnectedListener) {
        NfcManager.setEventListener(NfcEvents.SessionClosed, null);
        this.tagDisconnectedListener = null;
      }

      // Cancel request for Android
      if (Platform.OS === 'android') {
        await NfcManager.cancelTechnologyRequest().catch(() => {});
      }

      this.isInitialized = false;
      this.notifyTagReaderStatus({
        reader: 'NotAvailable',
        isWriteSupported: false,
        isAutoReadSupported: false,
      });
    } catch (error) {
      console.error('Failed to deinitialize NFC:', error);
    }
  }

  /**
   * Setup tag discovery for Android
   */
  private async setupAndroidTagDiscovery(): Promise<void> {
    try {
      // For Android, we'll wait for tag discovery through events
      // The actual tag discovery happens when user taps a tag
    } catch (error) {
      // NFC might not be available or tag not detected yet
    }
  }

  /**
   * Notify tag reader status change
   */
  private notifyTagReaderStatus(status: TagReaderStatus): void {
    if (this.onTagReaderStatusChanged) {
      this.onTagReaderStatusChanged(status);
    }
  }

  /**
   * Write NDEF records and read response
   */
  async writeRead(wrNdefRecords: NdefRecord[]): Promise<{
    status: Status;
    rdNdefRecords: NdefRecord[] | null;
  }> {
    try {
      // Request NFC technology
      await NfcManager.requestTechnology(NfcTech.Ndef);

      // Convert records to NDEF message
      const ndefMessage = this.recordsToNdefMessage(wrNdefRecords);

      // Write NDEF message
      await NfcManager.ndefHandler.writeNdefMessage(ndefMessage, {
        reconnectAfterWrite: true,
      });

      // Read response - wait a bit for response
      await new Promise((resolve) => setTimeout(resolve, 100));

      const tag = await NfcManager.getTag();
      if (tag && tag.ndefMessage && tag.ndefMessage.length > 0) {
        const rdNdefRecords = tag.ndefMessage.map(parseNdefRecord);
        return {
          status: Status.OK,
          rdNdefRecords,
        };
      }

      // Try reading again if no immediate response
      const readResult = await this.read();
      if (readResult.status === Status.OK) {
        return readResult;
      }

      return {
        status: Status.TagReadFailed,
        rdNdefRecords: null,
      };
    } catch (error) {
      console.error('WriteRead failed:', error);
      return {
        status: Status.TagWriteFailed,
        rdNdefRecords: null,
      };
    }
  }

  /**
   * Read NDEF records
   */
  async read(): Promise<{
    status: Status;
    rdNdefRecords: NdefRecord[] | null;
  }> {
    try {
      // Request NFC technology
      await NfcManager.requestTechnology(NfcTech.Ndef);

      // Read NDEF message
      const tag = await NfcManager.getTag();
      if (tag && tag.ndefMessage && tag.ndefMessage.length > 0) {
        const rdNdefRecords = tag.ndefMessage.map(parseNdefRecord);
        return {
          status: Status.OK,
          rdNdefRecords,
        };
      }

      // Try explicit read using tag
      try {
        const tag3 = await NfcManager.getTag();
        const bytes = tag3?.ndefMessage;
        if (bytes && bytes.length > 0) {
          // Parse bytes - this would need NDEF message parsing
          // For now, try to get tag again
          const tag4 = await NfcManager.getTag();
          if (tag4 && tag4.ndefMessage && tag4.ndefMessage.length > 0) {
            const rdNdefRecords = tag4.ndefMessage.map(parseNdefRecord);
            return {
              status: Status.OK,
              rdNdefRecords,
            };
          }
        }
      } catch (readError) {
        // Ignore read errors
      }

      return {
        status: Status.TagReadFailed,
        rdNdefRecords: null,
      };
    } catch (error) {
      console.error('Read failed:', error);
      return {
        status: Status.TagReadFailed,
        rdNdefRecords: null,
      };
    }
  }

  /**
   * Write NDEF records
   */
  async write(wrNdefRecords: NdefRecord[]): Promise<Status> {
    try {
      // Request NFC technology
      await NfcManager.requestTechnology(NfcTech.Ndef);

      // Convert records to NDEF message
      const ndefMessage = this.recordsToNdefMessage(wrNdefRecords);

      // Write NDEF message
      await NfcManager.ndefHandler.writeNdefMessage(ndefMessage);

      return Status.OK;
    } catch (error) {
      console.error('Write failed:', error);
      return Status.TagWriteFailed;
    }
  }

  /**
   * Convert NdefRecord array to react-native-nfc-manager format
   */
  private recordsToNdefMessage(records: NdefRecord[]): any[] {
    return records.map((record) => {
      const typeStr = record.type;
      const idStr = record.id || '';

      return Ndef.record(
        record.tnf,
        typeStr,
        idStr,
        Array.from(record.payload)
      );
    });
  }

  /**
   * Set tag connected event handler
   */
  setOnTagConnected(handler: (tag: TagEvent) => void): void {
    this.tagConnectedListener = handler;
    NfcManager.setEventListener(
      NfcEvents.DiscoverTag,
      async (tag: TagEvent) => {
        try {
          // Request technology and read tag
          await NfcManager.requestTechnology(NfcTech.Ndef);
          handler(tag);
        } catch (error) {
          console.error('Error handling tag discovery:', error);
        }
      }
    );
  }

  /**
   * Set tag disconnected event handler
   */
  setOnTagDisconnected(handler: () => void): void {
    this.tagDisconnectedListener = handler;
    NfcManager.setEventListener(NfcEvents.SessionClosed, () => {
      handler();
      // Cancel technology request
      NfcManager.cancelTechnologyRequest().catch(() => {});
    });
  }
}
