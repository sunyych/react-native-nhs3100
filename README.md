# react-native-nhs3100

React Native library for communicating with NHS3100 temperature logger tags via NFC.

## Overview

This library provides a complete React Native implementation for interacting with NXP NHS3100 temperature logger tags. It includes:

- **NFC Communication**: Full NDEF-based communication with NHS3100 tags
- **Temperature Data**: Read and manage temperature measurements
- **Configuration**: Set measurement intervals, temperature ranges, and other parameters
- **Event Handling**: Monitor device events (alarms, errors, etc.)
- **Data Models**: Complete TypeScript models for all device data structures
- **Async/Await API**: Modern Promise-based API for all operations

## Features

- ✅ NFC tag discovery and connection
- ✅ Read temperature measurements
- ✅ Configure measurement parameters
- ✅ Read device events and status
- ✅ Get device version and NFC ID
- ✅ Full TypeScript support
- ✅ Cross-platform (iOS & Android)
- ✅ Complete TLogger example application
- ✅ Async/await pattern for all operations

## Installation

```sh
npm install react-native-nhs3100 react-native-nfc-manager
```

### iOS Setup

1. Add NFC capability in Xcode:
   - Open `ios/YourProject.xcworkspace`
   - Select your project target
   - Go to "Signing & Capabilities"
   - Add "Near Field Communication Tag Reading"

2. Add to `ios/YourProject/Info.plist`:
```xml
<key>NFCReaderUsageDescription</key>
<string>This app needs NFC access to communicate with NHS3100 temperature logger tags</string>
<key>com.apple.developer.nfc.readersession.formats</key>
<array>
    <string>NDEF</string>
    <string>TAG</string>
</array>
```

### Android Setup

Add to `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.NFC" />
<uses-feature
    android:name="android.hardware.nfc"
    android:required="true" />
```

## Basic Usage

### 1. Initialize the Library

```typescript
import { createNhs3100 } from 'react-native-nhs3100';

const nhs3100 = createNhs3100();

// Initialize NFC
await nhs3100.init();
```

### 2. Wait for Tag Connection

The library uses async/await pattern for all operations. Use `waitForTag()` to wait for a tag to be connected:

```typescript
// Wait for tag connection
const tagInfo = await nhs3100.waitForTag();
console.log('Tag connected:', tagInfo.tagId);
console.log('Is NHS tag:', tagInfo.isNhsTag);
```

### 3. Read Tag Data

The easiest way is to use `readTag()` which handles everything:

```typescript
// This will wait for tag, read config and data, and wait for completion
const tagInfo = await nhs3100.readTag();
console.log('Tag data read complete:', tagInfo.tagId);
```

Or manually control the process:

```typescript
// Wait for tag connection
await nhs3100.waitForTag();

// Read configuration
await nhs3100.getConfig();

// Read data (measurements and events)
await nhs3100.getData();

// Wait for data processing to complete
let dataProcessEvent;
do {
  dataProcessEvent = await nhs3100.waitForDataProcess();
  if (dataProcessEvent.op === 'Retrieval') {
    console.log(`Progress: ${dataProcessEvent.current}/${dataProcessEvent.total}`);
  }
} while (dataProcessEvent.op !== 'End');

console.log('Data retrieval complete');
```

### 4. Monitor Tag Connection Status

```typescript
// Check if tag is currently connected
if (nhs3100.isTagConnected) {
  console.log('Tag is connected');
}

// Check NFC reader status
const status = nhs3100.readerStatus;
console.log('NFC status:', status.reader);
console.log('Write supported:', status.isWriteSupported);
```

### 5. Configure Device

```typescript
const success = await nhs3100.setConfig({
  interval: 60,           // Measurement interval in seconds
  startupDelay: 0,        // Startup delay in seconds
  duration: 3600,         // Measurement duration in seconds
  temperatureMin: 0,      // Minimum valid temperature (°C)
  temperatureMax: 50,     // Maximum valid temperature (°C)
});

if (success) {
  console.log('Configuration saved successfully');
}
```

### 6. Access Data Models

```typescript
// Measurement configuration
const config = nhs3100.measurementConfig.config;
console.log('Interval:', config.interval);
console.log('Startup delay:', config.startupDelay);

// Measurement status
const status = nhs3100.measurementStatus.status;
console.log('Status:', status.measurement);
console.log('Number of measurements:', status.numberOfMeasurements);

// Temperature data
const tempData = nhs3100.temperatureData.temperatureData;
console.log('Temperature readings:', tempData.data);
console.log('Data ranges:', tempData.rangeList);

// Events
const events = nhs3100.eventData.eventData;
console.log('Events:', events.data);

// Device info
const version = nhs3100.version.version;
console.log('FW version:', version.fwVersion);
console.log('API version:', version.apiVersion);

const tag = nhs3100.tag;
console.log('Tag ID:', tag.tagId);
console.log('Is connected:', tag.isTagConnected);
```

### 7. Cleanup

```typescript
// When done
await nhs3100.deInit();
```

## Complete Example

```typescript
import React, { useEffect, useState } from 'react';
import { View, Text, Button, ActivityIndicator } from 'react-native';
import { createNhs3100 } from 'react-native-nhs3100';

export default function App() {
  const [nhs3100] = useState(() => createNhs3100());
  const [isConnected, setIsConnected] = useState(false);
  const [temperature, setTemperature] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        // Initialize NFC
        await nhs3100.init();

        // Start watching for tags
        watchForTags();
      } catch (error) {
        console.error('Failed to initialize:', error);
      }
    };

    const watchForTags = async () => {
      while (isMounted) {
        try {
          // Wait for tag connection
          const tagInfo = await nhs3100.waitForTag();
          if (!isMounted) return;

          setIsConnected(true);
          console.log('Connected to tag:', tagInfo.tagId);

          // Read tag data
          setIsLoading(true);
          await nhs3100.readTag();
          if (!isMounted) return;

          // Update temperature
          const tempData = nhs3100.temperatureData.temperatureData;
          if (tempData.data.length > 0) {
            const latest = tempData.data[tempData.data.length - 1];
            setTemperature(latest);
          }

          setIsLoading(false);

          // Wait for tag to disconnect
          await nhs3100.waitForTagDisconnected();
          if (!isMounted) return;

          setIsConnected(false);
          setTemperature(null);
        } catch (error) {
          console.error('Error in tag watch loop:', error);
        }
      }
    };

    initialize();

    return () => {
      isMounted = false;
      nhs3100.deInit().catch(console.error);
    };
  }, [nhs3100]);

  const handleSetConfig = async () => {
    if (!nhs3100.isTagConnected) {
      alert('Please connect a tag first');
      return;
    }

    try {
      const success = await nhs3100.setConfig({
        interval: 60,
        startupDelay: 0,
        duration: 3600,
        temperatureMin: 0,
        temperatureMax: 50,
      });
      alert(success ? 'Config saved!' : 'Failed to save config');
    } catch (error) {
      console.error('Failed to set config:', error);
      alert('Failed to save config');
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <Text>NFC Status: {isConnected ? 'Connected' : 'Not Connected'}</Text>
      {isLoading && <ActivityIndicator />}
      {temperature !== null && (
        <Text>Temperature: {temperature.toFixed(1)}°C</Text>
      )}
      {isConnected && (
        <Button title="Set Config" onPress={handleSetConfig} />
      )}
    </View>
  );
}
```

## TLogger Example Application

A complete example application is included in the `example/` directory. It demonstrates:

- **Main Screen**: NFC status, tag connection, device information
- **Config Screen**: Configure measurement parameters and temperature ranges
- **Data Screen**: View temperature data as charts, lists, and events
- **History Screen**: View stored tag data history

### Running the Example

```sh
cd example
npm install

# iOS
npm run ios

# Android
npm run android
```

### Example App Structure

```
example/
├── src/
│   ├── App.tsx              # Main app with navigation
│   ├── screens/
│   │   ├── MainScreen.tsx   # NFC status and device info
│   │   ├── ConfigScreen.tsx # Configuration interface
│   │   ├── DataScreen.tsx   # Temperature data visualization
│   │   └── HistoryScreen.tsx # Historical data
│   └── services/
│       └── DatabaseService.ts # Local data storage
```

## API Reference

### Nhs3100 Class

#### Methods

##### `init(): Promise<void>`
Initialize NFC reader. Must be called before using other methods.

##### `deInit(): Promise<void>`
Deinitialize NFC reader. Call when done using the library.

##### `waitForTag(): Promise<TagConnectedEventArgs>`
Wait for a tag to be connected. Returns a Promise that resolves when a tag is connected.

**Returns:** `Promise<TagConnectedEventArgs>` - Tag connection information

##### `waitForTagDisconnected(): Promise<void>`
Wait for the currently connected tag to be disconnected.

##### `waitForDataProcess(): Promise<DataProcessEventArgs>`
Wait for a data process event. Useful for monitoring data retrieval progress.

**Returns:** `Promise<DataProcessEventArgs>` - Data process event information

##### `waitForTagReaderStatus(): Promise<TagReaderStatus>`
Wait for NFC reader status to change.

**Returns:** `Promise<TagReaderStatus>` - Reader status information

##### `readTag(): Promise<TagConnectedEventArgs>`
Convenience method that waits for tag connection, reads all data (config + measurements + events), and waits for completion.

**Returns:** `Promise<TagConnectedEventArgs>` - Tag connection information when complete

##### `getConfig(): Promise<void>`
Read configuration from the connected tag. Requires tag to be connected.

##### `getData(): Promise<void>`
Read measurement data and events from the connected tag. Requires tag to be connected.

##### `setConfig(config): Promise<boolean>`
Set configuration on the connected tag. Requires tag to be connected.

**Parameters:**
- `config.interval` (number): Measurement interval in seconds
- `config.startupDelay` (number): Startup delay in seconds
- `config.duration` (number): Measurement duration in seconds
- `config.temperatureMin` (number): Minimum valid temperature (°C)
- `config.temperatureMax` (number): Maximum valid temperature (°C)

**Returns:** `Promise<boolean>` - `true` if successful

#### Properties

##### `isTagConnected: boolean`
Get current tag connection status (read-only).

##### `readerStatus: TagReaderStatus`
Get current NFC reader status (read-only).

#### Data Access Properties

All properties return the corresponding model instance:

- `measurementConfig`: MeasurementConfigModel
- `measurementStatus`: MeasurementStatusModel
- `temperatureConfig`: TemperatureConfigModel
- `temperatureStatus`: TemperatureStatusModel
- `temperatureData`: TemperatureDataModel
- `eventData`: EventDataModel
- `tag`: TagModel
- `version`: VersionModel
- `nfcId`: NfcIdModel

### Data Models

#### MeasurementConfigModel
```typescript
interface MeasurementConfig {
  currentTime: Date;
  startupDelay: number;  // seconds
  interval: number;      // seconds
  duration: number;      // seconds
}
```

#### MeasurementStatusModel
```typescript
enum Measurement {
  Reset = 'Reset',
  Unknown = 'Unknown',
  NotConfigured = 'NotConfigured',
  Starting = 'Starting',
  Configured = 'Configured',
  Logging = 'Logging',
  Stopped = 'Stopped',
}

interface MeasurementStatus {
  measurement: Measurement;
  failure: Failure;
  configTime: Date;
  startTime: Date;
  runningDuration: number;  // seconds
  numberOfMeasurements: number;
}
```

#### TemperatureDataModel
```typescript
interface DataOut {
  rangeList: Range[];
  data: number[];  // Temperature values in °C
  numData: number;
}

interface Range {
  begin: number;
  end: number;
}
```

#### EventDataModel
```typescript
enum EventId {
  MeasurementPristine,
  MeasurementConfigured,
  MeasurementStarting,
  MeasurementLogging,
  MeasurementStopped,
  TemperatureTooHigh,
  TemperatureTooLow,
  // ... more events
}

interface Event {
  id: EventId;
  timestamp: Date;
  description: string;
}
```

## Protocol Details

### Command IDs

The library uses the following command IDs (from Protocol.ts):

**Default Commands:**
- `GETRESPONSE` (0x01)
- `GETVERSION` (0x02)
- `RESET` (0x03)
- `GETNFCUID` (0x0A) - **Used for getting NFC ID**

**TLogger Commands:**
- `GETMEASUREMENTS` (0x46)
- `GETCONFIG` (0x48)
- `SETCONFIG` (0x49)
- `MEASURETEMPERATURE` (0x50)
- `START` (0x5A)
- `GETEVENTS` (0x5B)
- `GETPERIODICDATA` (0x5E)

### Message Format

All commands are sent as NDEF MIME records with:
- MIME Type: `"n/p"`
- Payload: `[msgId, direction, ...data]`
  - `msgId`: Command ID (1 byte)
  - `direction`: 0 = Outgoing, 1 = Incoming (1 byte)
  - `data`: Command-specific data

### Response Handling

Responses are automatically parsed by `ResponseHandler` and update the corresponding data models. The library handles:
- Automatic retry on communication failure
- Chunked data retrieval for large datasets
- Event parsing and timestamp conversion
- Error code interpretation

## Platform Requirements

### iOS
- iOS 13.0 or later
- Device with NFC capability (iPhone 7 or later)
- NFC Tag Reading capability enabled in Xcode

### Android
- Android 5.0 (API 21) or later
- Device with NFC hardware
- NFC permission in AndroidManifest.xml

## Troubleshooting

### NFC Not Working

1. **Check NFC is enabled**: Ensure NFC is enabled in device settings
2. **Check permissions**: Verify Info.plist/AndroidManifest.xml configuration
3. **Check capability**: Ensure device has NFC hardware
4. **iOS specific**: Check Xcode capability settings

### Tag Not Connecting

1. **Check tag type**: Ensure it's an NHS3100 compatible tag
2. **Check distance**: Keep tag close to device (within 1-2cm)
3. **Check tag state**: Tag should be in active state
4. **Try manual trigger**: Some Android devices require manual NFC trigger

### Data Not Retrieving

1. **Check tag connection**: Ensure tag is connected before reading
2. **Check configuration**: Tag must be configured before measurements
3. **Check progress**: Use `waitForDataProcess()` to monitor retrieval progress
4. **Retry**: Try disconnecting and reconnecting the tag

### Configuration Not Saving

1. **Check write support**: Verify `readerStatus.isWriteSupported` is true
2. **Check connection**: Ensure tag is still connected
3. **Check parameters**: Verify all parameters are within valid ranges
4. **Check response**: Monitor return value from `setConfig()`

## Architecture

### Data Flow Overview

From app init through tag discovery to data read and save:

```mermaid
sequenceDiagram
  participant App
  participant Nhs3100
  participant Lib
  participant NdefManager
  participant NFC as NFC Tag

  App->>Nhs3100: init()
  Nhs3100->>Lib: initAsync()
  Lib->>NdefManager: initTagReader(), setOnTagConnected

  Note over App,NFC: User taps tag
  NFC->>NdefManager: DiscoverTag (event)
  NdefManager->>Lib: handleTagConnected(tag)
  Lib->>Lib: parse NDEF, detect NHS (GETNFCUID), ResponseHandler
  Lib->>Lib: getConfigAsync(), getDataAsync()
  Lib->>NdefManager: writeRead() per command
  NdefManager->>NFC: write/read NDEF
  NFC->>NdefManager: response
  NdefManager->>Lib: rdNdefRecords
  Lib->>Nhs3100: onTagConnected, onDataProcess
  App->>App: saveTagData (DatabaseService)
```

### Directory Structure

The library is organized into several layers:

```
src/
├── protocol/          # Protocol definitions and types
├── utils/            # Utility functions (buffer, time)
├── ndef/             # NDEF record handling
├── msg/              # Message handling (commands, responses)
├── models/           # Data models
└── index.tsx         # Public API
```

### Key Components

- **NdefManager**: Handles low-level NFC operations
- **CommandHandler**: Manages command sending and retry logic
- **ResponseHandler**: Parses NDEF responses and updates models
- **Lib**: Main library class that orchestrates all components

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## License

MIT

---

Made with [create-react-native-library](https://github.com/callstack/react-native-builder-bob)
