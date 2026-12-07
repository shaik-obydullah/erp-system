/**
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ConfigProvider } from './src/context/ConfigContext';
import AppNavigator from './src/navigation/AppNavigator';

function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ConfigProvider>
          <StatusBar barStyle="light-content" backgroundColor="#4f46e5" />
          <AppNavigator />
        </ConfigProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
