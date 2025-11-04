/**
 * Main Screen - NFC status, tag connection, device info
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { createNhs3100 } from 'react-native-nhs3100';
import { DatabaseService } from '../services/DatabaseService';

export default function MainScreen() {
  const [nhs3100] = useState(() => createNhs3100());
  const [databaseService] = useState(() => new DatabaseService());
  const [nfcStatus, setNfcStatus] = useState<'Available' | 'NotAvailable'>(
    'NotAvailable'
  );
  const [isTagConnected, setIsTagConnected] = useState(false);
  const [tagId, setTagId] = useState('');
  const [fwVersion, setFwVersion] = useState('');
  const [measurementStatus, setMeasurementStatus] = useState('');
  const [dataProgress, setDataProgress] = useState({ current: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let tagWatchInterval: NodeJS.Timeout | null = null;

    const initialize = async () => {
      try {
        await nhs3100.init();
        if (!isMounted) return;

        // Check initial status
        const status = nhs3100.readerStatus;
        setNfcStatus(status.reader);

        // Start watching for tag connection
        watchForTag();
      } catch (error) {
        console.error('Failed to initialize NFC:', error);
        if (isMounted) {
          Alert.alert('Error', 'Failed to initialize NFC');
        }
      }
    };

    const watchForTag = async () => {
      while (isMounted) {
        try {
          // Wait for tag connection
          const tagInfo = await nhs3100.waitForTag();
          if (!isMounted) return;

          setIsTagConnected(true);
          setTagId(tagInfo.tagId);
          Alert.alert('Tag Connected', `Tag ID: ${tagInfo.tagId}`);

          // Read tag data
          await readTagData();

          // Wait for tag disconnection
          await nhs3100.waitForTagDisconnected();
          if (!isMounted) return;

          setIsTagConnected(false);
          setTagId('');
        } catch (error) {
          console.error('Error in tag watch loop:', error);
          // Continue watching
        }
      }
    };

    const readTagData = async () => {
      try {
        setIsLoading(true);

        // Read config and data
        await nhs3100.getConfig();
        await nhs3100.getData();

        // Wait for data processing to complete
        let dataProcessEvent;
        do {
          dataProcessEvent = await nhs3100.waitForDataProcess();
          if (dataProcessEvent.op === 'Retrieval') {
            setDataProgress({
              current: dataProcessEvent.current,
              total: dataProcessEvent.total,
            });
          }
        } while (dataProcessEvent.op !== 'End');

        // Update status
        const status = nhs3100.measurementStatus.status;
        setMeasurementStatus(status.measurement);
        const version = nhs3100.version.version;
        setFwVersion(version.fwVersion);

        // Save to database
        try {
          await databaseService.saveTagData({
            id: `${Date.now()}-${tagId}`,
            tagId: tagId,
            timestamp: Date.now(),
            measurementConfig: nhs3100.measurementConfig.config,
            measurementStatus: nhs3100.measurementStatus.status,
            temperatureData: nhs3100.temperatureData.temperatureData,
            eventData: nhs3100.eventData.eventData,
            version: nhs3100.version.version,
          });
        } catch (error) {
          console.error('Failed to save data:', error);
        }
      } catch (error) {
        console.error('Failed to read tag data:', error);
        Alert.alert('Error', 'Failed to read tag data');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initialize();

    // Watch for reader status changes
    const watchReaderStatus = async () => {
      while (isMounted) {
        try {
          const status = await nhs3100.waitForTagReaderStatus();
          if (isMounted) {
            setNfcStatus(status.reader);
          }
        } catch (error) {
          console.error('Error watching reader status:', error);
        }
      }
    };
    watchReaderStatus();

    return () => {
      isMounted = false;
      if (tagWatchInterval) {
        clearInterval(tagWatchInterval);
      }
      nhs3100.deInit().catch(console.error);
    };
  }, [nhs3100, databaseService, tagId]);

  const handleRefresh = async () => {
    if (!isTagConnected) {
      Alert.alert('Error', 'Please connect a tag first');
      return;
    }

    try {
      setIsLoading(true);
      await nhs3100.getConfig();
      await nhs3100.getData();

      // Wait for completion
      let dataProcessEvent;
      do {
        dataProcessEvent = await nhs3100.waitForDataProcess();
        if (dataProcessEvent.op === 'Retrieval') {
          setDataProgress({
            current: dataProcessEvent.current,
            total: dataProcessEvent.total,
          });
        }
      } while (dataProcessEvent.op !== 'End');

      // Update status
      const status = nhs3100.measurementStatus.status;
      setMeasurementStatus(status.measurement);
      const version = nhs3100.version.version;
      setFwVersion(version.fwVersion);
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh data');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>NFC Status</Text>
        <View style={styles.statusRow}>
          <Text style={styles.label}>Reader:</Text>
          <Text
            style={[
              styles.value,
              nfcStatus === 'Available' ? styles.available : styles.unavailable,
            ]}
          >
            {nfcStatus}
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.label}>Tag Connected:</Text>
          <Text
            style={[
              styles.value,
              isTagConnected ? styles.available : styles.unavailable,
            ]}
          >
            {isTagConnected ? 'Yes' : 'No'}
          </Text>
        </View>
      </View>

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Reading tag data...</Text>
        </View>
      )}

      {isTagConnected && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Device Info</Text>
            <View style={styles.statusRow}>
              <Text style={styles.label}>Tag ID:</Text>
              <Text style={styles.value}>{tagId || 'N/A'}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.label}>FW Version:</Text>
              <Text style={styles.value}>{fwVersion || 'N/A'}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.label}>Status:</Text>
              <Text style={styles.value}>{measurementStatus || 'N/A'}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Data Progress</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      dataProgress.total > 0
                        ? (dataProgress.current / dataProgress.total) * 100
                        : 0
                    }%`,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {dataProgress.current} / {dataProgress.total}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleRefresh}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>Refresh Data</Text>
          </TouchableOpacity>
        </>
      )}

      {!isTagConnected && (
        <View style={styles.section}>
          <Text style={styles.instruction}>
            Please tap an NHS3100 tag to connect
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  section: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  label: {
    fontSize: 16,
    color: '#666',
  },
  value: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  available: {
    color: '#34C759',
  },
  unavailable: {
    color: '#FF3B30',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  progressText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#007AFF',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#C0C0C0',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  instruction: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    padding: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
});
