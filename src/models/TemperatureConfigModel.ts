/**
 * Temperature Config Model
 */

export interface TemperatureConfig {
  isConfigured: boolean;
  configuredMin: number;
  configuredMax: number;
}

export class TemperatureConfigModel {
  private _config: TemperatureConfig;

  constructor() {
    this._config = {
      isConfigured: false,
      configuredMin: 0,
      configuredMax: 0,
    };
  }

  get config(): TemperatureConfig {
    return this._config;
  }

  set config(value: TemperatureConfig) {
    this._config = { ...value };
  }

  reset(config?: TemperatureConfig): void {
    this._config =
      config ||
      ({
        isConfigured: false,
        configuredMin: 0,
        configuredMax: 0,
      } as TemperatureConfig);
  }
}
