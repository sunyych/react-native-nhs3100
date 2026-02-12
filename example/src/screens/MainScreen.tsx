/**
 * Main Screen - NFC status, tag connection, device info
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { createNhs3100 } from 'react-native-nhs3100';
import { DatabaseService } from '../services/DatabaseService';
import { styles, colors } from '../styles';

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

        // Only start watching for tags if NFC is available
        if (status.reader === 'Available') {
          // Start watching for tag connection
          watchForTag();
        }
      } catch (error) {
        if (isMounted) {
          setNfcStatus('NotAvailable');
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

        // Save to database (use nhs3100.tag.tagId to avoid stale state from closure)
        try {
          const currentTagId = nhs3100.tag.tagId;
          await databaseService.saveTagData({
            id: `${Date.now()}-${currentTagId}`,
            tagId: currentTagId,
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
          <ActivityIndicator size="large" color={colors.primary} />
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
