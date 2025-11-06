/**
 * Config Screen - Configure measurement parameters
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { createNhs3100 } from 'react-native-nhs3100';
import { styles } from '../styles';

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
          <Text style={styles.inputLabel}>Interval (seconds)</Text>
          <TextInput
            style={styles.input}
            value={interval}
            onChangeText={setInterval}
            keyboardType="numeric"
            placeholder="60"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Startup Delay (seconds)</Text>
          <TextInput
            style={styles.input}
            value={startupDelay}
            onChangeText={setStartupDelay}
            keyboardType="numeric"
            placeholder="0"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Duration (seconds)</Text>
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
          <Text style={styles.inputLabel}>Minimum Temperature (°C)</Text>
          <TextInput
            style={styles.input}
            value={tempMin}
            onChangeText={setTempMin}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Maximum Temperature (°C)</Text>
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
