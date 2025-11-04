/**
 * Protocol definitions for NHS3100
 * Based on C# Protocol.cs
 */

// Protocol definitions

// Command ID mappings
const DEFAULT_IDS: Record<string, number> = {
  GETRESPONSE: 0x01,
  GETVERSION: 0x02,
  RESET: 0x03,
  READREGISTER: 0x04,
  WRITEREGISTER: 0x05,
  READMEMORY: 0x06,
  WRITEMEMORY: 0x07,
  PREPAREDEBUG: 0x08,
  GETUID: 0x09,
  GETNFCUID: 0x0a,
  GETDIAGDATA: 0x3e,
};

const TLOGGER_IDS: Record<string, number> = {
  GETMEASUREMENTS: 0x46,
  GETCONFIG: 0x48,
  SETCONFIG: 0x49,
  MEASURETEMPERATURE: 0x50,
  START: 0x5a,
  GETEVENTS: 0x5b,
  GETPERIODICDATA: 0x5e,
};

const ACCELERATION_IDS: Record<string, number> = {
  GETACCELCONFIG: 0x5c,
  SETACCELCONFIG: 0x5d,
};

const HUMIDITY_IDS: Record<string, number> = {
  GETHUMIDITYCONFIG: 0x5f,
  SETHUMIDITYCONFIG: 0x60,
};

export const MIME_TYPE = 'n/p';

export function MSG_ID(msg: string): number {
  if (DEFAULT_IDS[msg] !== undefined) {
    return DEFAULT_IDS[msg];
  }
  if (TLOGGER_IDS[msg] !== undefined) {
    return TLOGGER_IDS[msg];
  }
  if (ACCELERATION_IDS[msg] !== undefined) {
    return ACCELERATION_IDS[msg];
  }
  if (HUMIDITY_IDS[msg] !== undefined) {
    return HUMIDITY_IDS[msg];
  }
  return 0;
}

// Re-export all types
export * from './types';
