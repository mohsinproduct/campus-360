import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Campus 360' }} />
      <Stack.Screen name="tour" options={{ title: 'Tour' }} />
    </Stack>
  );
}