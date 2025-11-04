/**
 * Event Data Model
 */

export enum EventId {
  NoEvent = 0,
  MeasurementPristine = 1,
  MeasurementConfigured = 2,
  MeasurementStarting = 3,
  MeasurementLogging = 4,
  MeasurementStopped = 5,
  TemperatureTooHigh = 6,
  TemperatureTooLow = 7,
  BatteryBod = 8,
  StorageFull = 9,
  DemoExpired = 10,
  I2cError = 11,
  SpiError = 12,
  AccelerometerShock = 13,
  AccelerometerShake = 14,
  AccelerometerVibration = 15,
  AccelerometerTilt = 16,
  AccelerometerShockConfigured = 17,
  AccelerometerShakeConfigured = 18,
  AccelerometerVibrationConfigured = 19,
  AccelerometerTiltConfigured = 20,
  HumidityConfigured = 21,
  HumidityTooHigh = 22,
  HumidityTooLow = 23,
  TemperatureOk = 24,
  HumidityOk = 25,
}

export interface Event {
  id: EventId;
  timestamp: Date;
  description: string;
}

export interface EventDataIn {
  data: Event[];
}

export interface EventDataOut {
  data: Event[];
}

const EVENT_DESCRIPTIONS: Record<EventId, string> = {
  [EventId.NoEvent]: 'No Event',
  [EventId.MeasurementPristine]: 'Measurement Pristine',
  [EventId.MeasurementConfigured]: 'Measurement Configured',
  [EventId.MeasurementStarting]: 'Measurement Starting',
  [EventId.MeasurementLogging]: 'Measurement Logging',
  [EventId.MeasurementStopped]: 'Measurement Stopped',
  [EventId.TemperatureTooHigh]: 'Temperature Too High',
  [EventId.TemperatureTooLow]: 'Temperature Too Low',
  [EventId.BatteryBod]: 'Battery BOD',
  [EventId.StorageFull]: 'Storage Full',
  [EventId.DemoExpired]: 'Demo Expired',
  [EventId.I2cError]: 'I2C Error',
  [EventId.SpiError]: 'SPI Error',
  [EventId.AccelerometerShock]: 'Accelerometer Shock',
  [EventId.AccelerometerShake]: 'Accelerometer Shake',
  [EventId.AccelerometerVibration]: 'Accelerometer Vibration',
  [EventId.AccelerometerTilt]: 'Accelerometer Tilt',
  [EventId.AccelerometerShockConfigured]: 'Accelerometer Shock Configured',
  [EventId.AccelerometerShakeConfigured]: 'Accelerometer Shake Configured',
  [EventId.AccelerometerVibrationConfigured]:
    'Accelerometer Vibration Configured',
  [EventId.AccelerometerTiltConfigured]: 'Accelerometer Tilt Configured',
  [EventId.HumidityConfigured]: 'Humidity Configured',
  [EventId.HumidityTooHigh]: 'Humidity Too High',
  [EventId.HumidityTooLow]: 'Humidity Too Low',
  [EventId.TemperatureOk]: 'Temperature OK',
  [EventId.HumidityOk]: 'Humidity OK',
};

export function getEventDescription(eventId: EventId): string {
  return EVENT_DESCRIPTIONS[eventId] || 'Unknown Event';
}

export class EventDataModel {
  private _dataIn: EventDataIn;
  private _dataOut: EventDataOut;

  constructor() {
    this._dataIn = {
      data: [],
    };
    this._dataOut = {
      data: [],
    };
  }

  get eventDataIn(): EventDataIn {
    return this._dataIn;
  }

  set eventDataIn(value: EventDataIn) {
    if (value.data.length !== 0) {
      this._dataIn = { ...value };
      this.processDataInToOut();
    }
  }

  get eventData(): EventDataOut {
    return this._dataOut;
  }

  set eventData(value: EventDataOut) {
    this._dataOut = { ...value };
  }

  private processDataInToOut(): void {
    // Process and merge events
    const events = [...this._dataOut.data, ...this._dataIn.data];
    // Sort by timestamp
    events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    this._dataOut = {
      data: events,
    };
  }

  reset(dataIn?: EventDataIn, dataOut?: EventDataOut): void {
    this._dataIn =
      dataIn ||
      ({
        data: [],
      } as EventDataIn);
    this._dataOut =
      dataOut ||
      ({
        data: [],
      } as EventDataOut);
  }
}
