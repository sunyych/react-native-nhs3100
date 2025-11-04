/**
 * TLogger Example App
 * Main application entry point
 */

import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MainScreen from './screens/MainScreen';
import ConfigScreen from './screens/ConfigScreen';
import DataScreen from './screens/DataScreen';
import HistoryScreen from './screens/HistoryScreen';

const Tab = createBottomTabNavigator();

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
            }}
          />
          <Tab.Screen
            name="Config"
            component={ConfigScreen}
            options={{
              title: 'Configuration',
              tabBarLabel: 'Config',
            }}
          />
          <Tab.Screen
            name="Data"
            component={DataScreen}
            options={{
              title: 'Temperature Data',
              tabBarLabel: 'Data',
            }}
          />
          <Tab.Screen
            name="History"
            component={HistoryScreen}
            options={{
              title: 'History',
              tabBarLabel: 'History',
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
