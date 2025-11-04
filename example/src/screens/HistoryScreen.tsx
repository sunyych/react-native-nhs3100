/**
 * History Screen - View stored tag data history
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { DatabaseService } from '../services/DatabaseService';
import type { TagData } from '../services/DatabaseService';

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  item: {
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
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemTagId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  itemTime: {
    fontSize: 12,
    color: '#999',
  },
  itemStatus: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  itemData: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});
