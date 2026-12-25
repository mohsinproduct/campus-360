import { Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { useCampus } from '@/data/campus';

export default function TourScreen() {
  const { node } = useLocalSearchParams<{ node?: string }>();
  const spot = useCampus((s) => s.nodes.find((n) => n.id === node));

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Stack.Screen options={{ title: spot?.name ?? 'Tour' }} />
      <Text>360 view for {node}</Text>
    </View>
  );
}