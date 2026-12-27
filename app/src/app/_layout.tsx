import { Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { colors, LaunchScreen } from '@/components/campus-ui';

// Keep the map behind the tour even when opened via a deep link.
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const [launching, setLaunching] = useState(true);
  const finish = useCallback(() => setLaunching(false), []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ink } }}>
        <Stack.Screen name="index" options={{ title: 'Campus 360', statusBarStyle: launching ? 'light' : 'dark' }} />
        <Stack.Screen name="tour" options={{ title: 'Tour', statusBarStyle: 'light', animation: 'fade' }} />
      </Stack>
      {launching && <LaunchScreen onFinish={finish} />}
    </View>
  );
}
