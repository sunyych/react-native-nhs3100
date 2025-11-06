/**
 * History Screen - View stored tag data history
 */

import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert } from 'react-native';
import { DatabaseService } from '../services/DatabaseService';
import type { TagData } from '../services/DatabaseService';
import { styles } from '../styles';

export default function HistoryScreen() {
  const [databaseService] = useState(() => new DatabaseService());
  const [history, setHistory] = useState<TagData[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const data = await databaseService.getAllTagData();
      setHistory(data);
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  }, [databaseService]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (id: string) => {
    Alert.alert('Delete', 'Are you sure you want to delete this entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await databaseService.deleteTagData(id);
            await loadHistory();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete entry');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: TagData }) => (
    <TouchableOpacity
      style={styles.item}
      onLongPress={() => handleDelete(item.id)}
    >
      <View style={styles.itemHeader}>
        <Text style={styles.itemTagId}>{item.tagId}</Text>
        <Text style={styles.itemTime}>
          {new Date(item.timestamp).toLocaleString()}
        </Text>
      </View>
      {item.measurementStatus && (
        <Text style={styles.itemStatus}>
          Status: {item.measurementStatus.measurement}
        </Text>
      )}
      {item.temperatureData && (
        <Text style={styles.itemData}>
          {item.temperatureData.data?.length || 0} measurements
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={history}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No history available</Text>
            <Text style={styles.emptySubtext}>
              Connect a tag and read data to see history here
            </Text>
          </View>
        }
      />
    </View>
  );
}
