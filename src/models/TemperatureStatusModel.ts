/**
 * Temperature Status Model
 */

export enum Temperature {
  Reset = 'Reset',
  Unknown = 'Unknown',
  Normal = 'Normal',
  Low = 'Low',
  High = 'High',
  Both = 'Both',
}

export interface TemperatureStatus {
  isReset?: boolean;
  isUnknown?: boolean;
  temperature: Temperature;
  isRecorded: boolean;
  recordedMin: number;
  recordedMax: number;
}

export class TemperatureStatusModel {
  private _status: TemperatureStatus;

  constructor() {
    this._status = {
      isReset: true,
      temperature: Temperature.Reset,
      isRecorded: false,
      recordedMin: 0,
      recordedMax: 0,
    };
  }

  get status(): TemperatureStatus {
    return this._status;
  }

  set status(value: TemperatureStatus) {
    this._status = { ...value };
  }

  reset(status?: TemperatureStatus): void {
    this._status =
      status ||
      ({
        isReset: true,
        temperature: Temperature.Reset,
        isRecorded: false,
        recordedMin: 0,
        recordedMax: 0,
      } as TemperatureStatus);
  }
}
