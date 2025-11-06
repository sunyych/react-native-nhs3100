/**
 * Data Screen - Temperature data list, chart, and events
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { createNhs3100 } from 'react-native-nhs3100';
import { styles, colors } from '../styles';

export default function DataScreen() {
  const [nhs3100] = useState(() => createNhs3100());
  const [temperatureData, setTemperatureData] = useState<number[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<'chart' | 'list' | 'events'>(
    'chart'
  );

  useEffect(() => {
    // Update data when it changes
    const updateData = () => {
      const data = nhs3100.temperatureData.temperatureData;
      setTemperatureData([...data.data]);
      const eventData = nhs3100.eventData.eventData;
      setEvents([...eventData.data]);
    };

    updateData();

    // Set up periodic updates
    const interval = setInterval(updateData, 1000);
    return () => clearInterval(interval);
  }, [nhs3100]);

  const chartData = temperatureData.map((temp, index) => ({
    value: temp,
    label: index.toString(),
    labelTextStyle: { color: 'gray', fontSize: 10 },
  }));

  const renderTemperatureItem = ({
    item,
    index,
  }: {
    item: number;
    index: number;
  }) => (
    <View style={styles.dataRow}>
      <Text style={styles.dataIndex}>#{index}</Text>
      <Text style={styles.dataValue}>{item.toFixed(1)}°C</Text>
    </View>
  );

  const renderEventItem = ({ item }: { item: any }) => (
    <View style={styles.eventRow}>
      <Text style={styles.eventTime}>
        {item.timestamp ? new Date(item.timestamp).toLocaleString() : 'N/A'}
      </Text>
      <Text style={styles.eventDescription}>
        {item.description || 'Unknown'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'chart' && styles.tabActive]}
          onPress={() => setSelectedTab('chart')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'chart' && styles.tabTextActive,
            ]}
          >
            Chart
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'list' && styles.tabActive]}
          onPress={() => setSelectedTab('list')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'list' && styles.tabTextActive,
            ]}
          >
            List
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'events' && styles.tabActive]}
          onPress={() => setSelectedTab('events')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'events' && styles.tabTextActive,
            ]}
          >
            Events
          </Text>
        </TouchableOpacity>
      </View>

      {selectedTab === 'chart' && (
        <ScrollView style={styles.content}>
          <View style={styles.chartContainer}>
            {chartData.length > 0 ? (
              <LineChart
                data={chartData}
                width={300}
                height={220}
                color={colors.primary}
                thickness={2}
                hideRules
                yAxisColor={colors.border}
                xAxisColor={colors.border}
                yAxisTextStyle={styles.yAxisText}
                curved
                areaChart
                startFillColor={`${colors.primary}4D`}
                endFillColor={`${colors.primary}1A`}
              />
            ) : (
              <Text style={styles.emptyText}>No data available</Text>
            )}
          </View>
        </ScrollView>
      )}

      {selectedTab === 'list' && (
        <FlatList
          data={temperatureData}
          renderItem={renderTemperatureItem}
          keyExtractor={(_item, index) => index.toString()}
          style={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No temperature data available</Text>
          }
        />
      )}

      {selectedTab === 'events' && (
        <FlatList
          data={events}
          renderItem={renderEventItem}
          keyExtractor={(_item, index) => index.toString()}
          style={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No events available</Text>
          }
        />
      )}
    </View>
  );
}
