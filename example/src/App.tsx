/**
 * TLogger Example App
 * Main application entry point
 */

import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text, StyleSheet } from 'react-native';
import MainScreen from './screens/MainScreen';
import ConfigScreen from './screens/ConfigScreen';
import DataScreen from './screens/DataScreen';
import HistoryScreen from './screens/HistoryScreen';

const Tab = createBottomTabNavigator();

// Simple icon component using text/emoji
const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => {
  const icons: Record<string, string> = {
    Main: '📡',
    Config: '⚙️',
    Data: '📊',
    History: '📜',
  };
  return (
    <Text
      style={[
        styles.tabIcon,
        focused ? styles.tabIconActive : styles.tabIconInactive,
      ]}
    >
      {icons[name] || '•'}
    </Text>
  );
};

// Helper function to create tab icon
const createTabIcon = (name: string) => {
  return ({ focused }: { focused: boolean }) => (
    <TabIcon name={name} focused={focused} />
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={{
            headerShown: true,
            tabBarActiveTintColor: '#007AFF',
            tabBarInactiveTintColor: '#8E8E93',
          }}
        >
          <Tab.Screen
            name="Main"
            component={MainScreen}
            options={{
              title: 'NHS3100',
              tabBarLabel: 'Status',
              tabBarIcon: createTabIcon('Main'),
            }}
          />
          <Tab.Screen
            name="Config"
            component={ConfigScreen}
            options={{
              title: 'Configuration',
              tabBarLabel: 'Config',
              tabBarIcon: createTabIcon('Config'),
            }}
          />
          <Tab.Screen
            name="Data"
            component={DataScreen}
            options={{
              title: 'Temperature Data',
              tabBarLabel: 'Data',
              tabBarIcon: createTabIcon('Data'),
            }}
          />
          <Tab.Screen
            name="History"
            component={HistoryScreen}
            options={{
              title: 'History',
              tabBarLabel: 'History',
              tabBarIcon: createTabIcon('History'),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    fontSize: 24,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabIconInactive: {
    opacity: 0.6,
  },
});
