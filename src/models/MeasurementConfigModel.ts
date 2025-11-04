/**
 * Measurement Config Model
 */

export interface MeasurementConfig {
  isReset?: boolean;
  isUnknown?: boolean;
  currentTime: Date;
  startupDelay: number; // seconds
  interval: number; // seconds
  duration: number; // seconds
}

export class MeasurementConfigModel {
  private _config: MeasurementConfig;

  constructor() {
    this._config = {
      isReset: true,
      currentTime: new Date(0),
      startupDelay: 0,
      interval: 0,
      duration: 0,
    };
  }

  get config(): MeasurementConfig {
    return this._config;
  }

  set config(value: MeasurementConfig) {
    this._config = { ...value };
  }

  reset(config?: MeasurementConfig): void {
    this._config =
      config ||
      ({
        isReset: true,
        currentTime: new Date(0),
        startupDelay: 0,
        interval: 0,
        duration: 0,
      } as MeasurementConfig);
  }
}
