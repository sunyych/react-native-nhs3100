/**
 * Measurement Status Model
 */

export enum Measurement {
  Reset = 'Reset',
  Unknown = 'Unknown',
  NotConfigured = 'NotConfigured',
  Starting = 'Starting',
  Configured = 'Configured',
  Logging = 'Logging',
  Stopped = 'Stopped',
}

export enum Failure {
  Reset = 'Reset',
  Unknown = 'Unknown',
  NoFailure = 'NoFailure',
  Bod = 'Bod',
  Full = 'Full',
  Expired = 'Expired',
}

export interface MeasurementStatus {
  isReset?: boolean;
  isUnknown?: boolean;
  measurement: Measurement;
  failure: Failure;
  configTime: Date;
  startTime: Date;
  runningDuration: number; // seconds
  numberOfMeasurements: number;
}

export class MeasurementStatusModel {
  private _status: MeasurementStatus;

  constructor() {
    this._status = {
      isReset: true,
      measurement: Measurement.Reset,
      failure: Failure.Reset,
      configTime: new Date(0),
      startTime: new Date(0),
      runningDuration: 0,
      numberOfMeasurements: 0,
    };
  }

  get status(): MeasurementStatus {
    return this._status;
  }

  set status(value: MeasurementStatus) {
    this._status = { ...value };
  }

  reset(status?: MeasurementStatus): void {
    this._status =
      status ||
      ({
        isReset: true,
        measurement: Measurement.Reset,
        failure: Failure.Reset,
        configTime: new Date(0),
        startTime: new Date(0),
        runningDuration: 0,
        numberOfMeasurements: 0,
      } as MeasurementStatus);
  }
}
