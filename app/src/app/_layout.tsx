import { Stack } from 'expo-router';

// Keep the map behind the tour even when opened via a deep link.
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Campus 360' }} />
      <Stack.Screen name="tour" options={{ title: 'Tour' }} />
    </Stack>
  );
}
