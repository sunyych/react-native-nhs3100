/**
 * Config Screen - Configure measurement parameters
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { createNhs3100 } from 'react-native-nhs3100';

export default function ConfigScreen() {
  const [nhs3100] = useState(() => createNhs3100());
  const [interval, setInterval] = useState('60');
  const [startupDelay, setStartupDelay] = useState('0');
  const [duration, setDuration] = useState('3600');
  const [tempMin, setTempMin] = useState('0');
  const [tempMax, setTempMax] = useState('50');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Load current config
    const config = nhs3100.measurementConfig.config;
    if (config && !config.isUnknown) {
      setInterval(config.interval.toString());
      setStartupDelay(config.startupDelay.toString());
      setDuration(config.duration.toString());
    }

    const tempConfig = nhs3100.temperatureConfig.config;
    if (tempConfig && tempConfig.isConfigured) {
      setTempMin(tempConfig.configuredMin.toString());
      setTempMax(tempConfig.configuredMax.toString());
    }
  }, [nhs3100]);

  const handleSave = async () => {
    if (!nhs3100.isTagConnected) {
      Alert.alert('Error', 'Please connect a tag first');
      return;
    }

    setIsSaving(true);
    try {
      const success = await nhs3100.setConfig({
        interval: parseInt(interval, 10),
        startupDelay: parseInt(startupDelay, 10),
        duration: parseInt(duration, 10),
        temperatureMin: parseFloat(tempMin),
        temperatureMax: parseFloat(tempMax),
      });

      if (success) {
        Alert.alert('Success', 'Configuration saved successfully');
      } else {
        Alert.alert('Error', 'Failed to save configuration');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save configuration');
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Measurement Configuration</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Interval (seconds)</Text>
          <TextInput
            style={styles.input}
            value={interval}
            onChangeText={setInterval}
            keyboardType="numeric"
            placeholder="60"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Startup Delay (seconds)</Text>
          <TextInput
            style={styles.input}
            value={startupDelay}
            onChangeText={setStartupDelay}
            keyboardType="numeric"
            placeholder="0"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Duration (seconds)</Text>
          <TextInput
            style={styles.input}
            value={duration}
            onChangeText={setDuration}
            keyboardType="numeric"
            placeholder="3600"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Temperature Range</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Minimum Temperature (°C)</Text>
          <TextInput
            style={styles.input}
            value={tempMin}
            onChangeText={setTempMin}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Maximum Temperature (°C)</Text>
          <TextInput
            style={styles.input}
            value={tempMax}
            onChangeText={setTempMax}
            keyboardType="decimal-pad"
            placeholder="50"
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.button, isSaving && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={isSaving}
      >
        <Text style={styles.buttonText}>
          {isSaving ? 'Saving...' : 'Save Configuration'}
        </Text>
      </TouchableOpacity>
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
    marginBottom: 16,
    color: '#333',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    color: '#666',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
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
});
