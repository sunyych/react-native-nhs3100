/**
 * TypeScript type definitions for NHS3100 protocol
 * Based on C# Protocol.cs
 */

/* eslint-disable no-bitwise */
export enum Direction {
  Outgoing = 0,
  Incoming = 1,
}

export enum MSG_ERR {
  MSG_OK = 0,
  MSG_ERR_UNKNOWN_COMMAND = 0x10007,
  MSG_ERR_NO_RESPONSE = 0x1000b,
  MSG_ERR_INVALID_COMMAND_SIZE = 0x1000d,
  MSG_ERR_INVALID_PARAMETER = 0x1000e,
  MSG_ERR_INVALID_PRECONDITION = 0x1000f,
}

export enum DEVICE_ID {
  NHS3100_DEVICE = 0x4e310020,
  NHS3152_DEVICE = 0x4e315220,
}

export enum APP_MSG_EVENT {
  APP_MSG_EVENT_PRISTINE = 1 << 0,
  APP_MSG_EVENT_CONFIGURED = 1 << 1,
  APP_MSG_EVENT_STARTING = 1 << 2,
  APP_MSG_EVENT_LOGGING = 1 << 3,
  APP_MSG_EVENT_STOPPED = 1 << 4,
  APP_MSG_EVENT_TEMPERATURE_TOO_HIGH = 1 << 5,
  APP_MSG_EVENT_TEMPERATURE_TOO_LOW = 1 << 6,
  APP_MSG_EVENT_BOD = 1 << 7,
  APP_MSG_EVENT_FULL = 1 << 8,
  APP_MSG_EVENT_EXPIRED = 1 << 9,
  APP_MSG_EVENT_I2C_ERROR = 1 << 10,
  APP_MSG_EVENT_SPI_ERROR = 1 << 11,
  APP_MSG_EVENT_SHOCK = 1 << 12,
  APP_MSG_EVENT_SHAKE = 1 << 13,
  APP_MSG_EVENT_VIBRATION = 1 << 14,
  APP_MSG_EVENT_TILT = 1 << 15,
  APP_MSG_EVENT_SHOCK_CONFIGURED = 1 << 16,
  APP_MSG_EVENT_SHAKE_CONFIGURED = 1 << 17,
  APP_MSG_EVENT_VIBRATION_CONFIGURED = 1 << 18,
  APP_MSG_EVENT_TILT_CONFIGURED = 1 << 19,
  APP_MSG_EVENT_HUMIDITY_CONFIGURED = 1 << 20,
  APP_MSG_EVENT_HUMIDITY_TOO_HIGH = 1 << 21,
  APP_MSG_EVENT_HUMIDITY_TOO_LOW = 1 << 22,
  APP_MSG_EVENT_COUNT = 23,
  APP_MSG_EVENT_ALL = (1 << 23) - 1,
}

export enum EVENT_INFO {
  EVENT_INFO_INDEX = 1 << 0,
  EVENT_INFO_TIMESTAMP = 1 << 1,
  EVENT_INFO_ENUM = 1 << 2,
  EVENT_INFO_DATA = 1 << 3,
  EVENT_INFO_COUNT = 4,
  EVENT_INFO_NONE = 0,
  EVENT_INFO_ALL = EVENT_INFO_INDEX |
    EVENT_INFO_TIMESTAMP |
    EVENT_INFO_ENUM |
    EVENT_INFO_DATA,
  EVENT_INFO_MORE = 1 << 7,
}

export enum APP_MSG_TSEN_RESOLUTION {
  APP_MSG_TSEN_RESOLUTION_7BITS = 2,
  APP_MSG_TSEN_RESOLUTION_8BITS = 3,
  APP_MSG_TSEN_RESOLUTION_9BITS = 4,
  APP_MSG_TSEN_RESOLUTION_10BITS = 5,
  APP_MSG_TSEN_RESOLUTION_11BITS = 6,
  APP_MSG_TSEN_RESOLUTION_12BITS = 7,
}

export enum APP_MSG_PERIODICDATA_TYPE {
  APP_MSG_PERIODICDATA_TYPE_TEMPERATURE = 0x01,
  APP_MSG_PERIODICDATA_TYPE_HUMIDITY = 0x02,
  APP_MSG_PERIODICDATA_TYPE_ALL = 0x03,
}

export enum APP_MSG_PERIODICDATA_FORMAT {
  APP_MSG_PERIODICDATA_FORMAT_FULL = 0,
  APP_MSG_PERIODICDATA_FORMAT_RAW = 1,
}

// Protocol structures
export interface MimePayloadHeader {
  msgId: number;
  direction: Direction;
}

export interface MSG_RESPONSE_RESULTONLY {
  result: MSG_ERR;
}

export interface MSG_RESPONSE_GETVERSION {
  reserved: number;
  swMajorVersion: number;
  swMinorVersion: number;
  apiMajorVersion: number;
  apiMinorVersion: number;
  deviceId: DEVICE_ID;
}

export interface TLOGGER_MSG_RESPONSE_GETCONFIG {
  result: number;
  configTime: number;
  interval: number;
  startDelay: number;
  runningTime: number;
  validMinimum: number;
  validMaximum: number;
  attainedMinimum: number;
  attainedMaximum: number;
  count: number;
  status: number;
  startTime: number;
  currentTime: number;
}

export interface TLOGGER_MSG_CMD_GETMEASUREMENTS {
  offset: number;
}

export interface TLOGGER_MSG_CMD_SETCONFIG {
  currentTime: number;
  interval: number;
  startDelay: number;
  runningTime: number;
  validMinimum: number;
  validMaximum: number;
}

export interface TLOGGER_MSG_CMD_MEASURETEMPERATURE {
  resolution: APP_MSG_TSEN_RESOLUTION;
}

export interface APP_MSG_CMD_GETEVENTS {
  index: number;
  eventMask: number;
  info: number;
}

export interface APP_MSG_RESPONSE_GETEVENTS {
  index: number;
  eventMask: number;
  info: number;
  count: number;
  data?: Uint8Array;
}

export interface TLOGGER_MSG_RESPONSE_GETMEASUREMENTS {
  result: number;
  offset: number;
  count: number;
  zero1: number;
  zero2: number;
  zero3: number;
  data?: Uint8Array;
}

export interface MSG_RESPONSE_GETUID {
  uid1: number;
  uid2: number;
  uid3: number;
  uid4: number;
}

export interface MSG_RESPONSE_GETNFCID {
  nfcuid1: number;
  nfcuid2: number;
  nfcuid3: number;
  nfcuid4: number;
  nfcuid5: number;
  nfcuid6: number;
  nfcuid7: number;
  nfcuid8: number;
}

export interface ACCEL_SHOCK_PARAMS {
  amplitude: number;
  waitTime: number;
  ringingAmplitude: number;
  ringingCount: number;
  ringingDuration: number;
}

export interface ACCEL_SHAKE_PARAMS {
  amplitude: number;
  count: number;
  duration: number;
}

export interface ACCEL_VIBRATION_PARAMS {
  amplitude: number;
  frequency: number;
  duration: number;
}

export interface ACCEL_TILT_PARAMS {
  waitTime: number;
}

export interface APP_MSG_CMD_SETACCELCONFIG {
  shock: ACCEL_SHOCK_PARAMS;
  shake: ACCEL_SHAKE_PARAMS;
  vibration: ACCEL_VIBRATION_PARAMS;
  tilt: ACCEL_TILT_PARAMS;
}

export interface APP_MSG_RESPONSE_GETACCELCONFIG {
  result: number;
  shock: ACCEL_SHOCK_PARAMS;
  shake: ACCEL_SHAKE_PARAMS;
  vibration: ACCEL_VIBRATION_PARAMS;
  tilt: ACCEL_TILT_PARAMS;
  shockEventCount: number;
  vibrationEventCount: number;
  shakeEventCount: number;
  tiltEventCount: number;
}

export interface APP_MSG_CMD_GETPERIODICDATA {
  which: APP_MSG_PERIODICDATA_TYPE;
  format: APP_MSG_PERIODICDATA_FORMAT;
  offset: number;
}

export interface APP_MSG_RESPONSE_GETPERIODICDATA {
  result: number;
  which: APP_MSG_PERIODICDATA_TYPE;
  format: APP_MSG_PERIODICDATA_FORMAT;
  offset: number;
  data?: Uint8Array;
}

export interface APP_MSG_CMD_SETHUMIDITYCONFIG {
  validMinimum: number;
  validMaximum: number;
}

export interface APP_MSG_RESPONSE_GETHUMIDITYCONFIG {
  result: number;
  validMinimum: number;
  validMaximum: number;
  attainedMinimum: number;
  attainedMaximum: number;
}
