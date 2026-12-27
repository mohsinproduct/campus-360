import { Camera, Map } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { clamp, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { CAMPUS_STYLE, CampusLayers } from '@/components/campus-layers';
import type { CampusNode } from '@/data/campus';

const WIDTH = 172;
const HEIGHT = 150;
const DRAG_THRESHOLD = 8;

function returnToMap() {
  router.dismissTo('/');
}

export function TourMiniMap({ spot }: { spot: CampusNode }) {
  const insets = useSafeAreaInsets();
  const right = useSharedValue(0);
  const top = useSharedValue(0);
  const maxRight = useSharedValue(0);
  const maxTop = useSharedValue(0);

  // Move the card, not the camera. Only a stationary tap should leave the tour.
  const drag = usePanGesture({
    minDistance: DRAG_THRESHOLD,
    onUpdate: (event) => {
      'worklet';
      right.set(clamp(right.get() - event.changeX, 0, maxRight.get()));
      top.set(clamp(top.get() + event.changeY, 0, maxTop.get()));
    },
  });
  const tap = useTapGesture({
    maxDistance: DRAG_THRESHOLD,
    onActivate: () => {
      'worklet';
      scheduleOnRN(returnToMap);
    },
  });
  const gesture = useCompetingGestures(drag, tap);
  // Move the layout bounds too so Android accessibility follows a dragged card.
  const position = useAnimatedStyle(() => ({ right: right.get(), top: top.get() }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.area, { bottom: insets.bottom + 48 }]}
      onLayout={({ nativeEvent: { layout } }) => {
        const width = Math.max(0, layout.width - WIDTH);
        const height = Math.max(0, layout.height - HEIGHT);
        maxRight.set(width);
        maxTop.set(height);
        right.set((value) => clamp(value, 0, width));
        top.set((value) => clamp(value, 0, height));
      }}>
      <GestureDetector gesture={gesture}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel={`Open campus map at ${spot.name}`}
          accessibilityHint="Tap to return to the map or drag to reposition"
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={returnToMap}
          style={[styles.card, position]}>
          <View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={styles.clip}>
            <Map
              mapStyle={CAMPUS_STYLE}
              androidView="texture"
              compass={false}
              logo={false}
              attribution={false}>
              <Camera center={spot.gps} zoom={15.6} duration={0} />
              <CampusLayers compact />
            </Map>
            <View style={styles.grip} />
            <Text style={styles.expand} allowFontScaling={false}>↗</Text>
            <Text style={styles.credit} allowFontScaling={false}>
              OpenFreeMap · OpenMapTiles · © OSM
            </Text>
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { position: 'absolute', top: 12, left: 12, right: 12 },
  card: {
    position: 'absolute', width: WIDTH, height: HEIGHT,
    padding: 3, borderRadius: 16, backgroundColor: '#fff',
    boxShadow: '0 3px 12px rgba(0, 0, 0, 0.3)',
  },
  clip: { flex: 1, overflow: 'hidden', borderRadius: 13, backgroundColor: '#E2E8F0' },
  grip: {
    position: 'absolute', top: 5, alignSelf: 'center', width: 32, height: 6,
    borderRadius: 3, borderWidth: 1, borderColor: '#fff', backgroundColor: '#475569',
  },
  expand: {
    position: 'absolute', top: 6, right: 6, width: 22, lineHeight: 22,
    textAlign: 'center', backgroundColor: '#FFFFFF', color: '#1E3A8A',
    borderRadius: 6, overflow: 'hidden', fontSize: 16, fontWeight: '700',
  },
  credit: {
    position: 'absolute', bottom: 0, width: '100%', textAlign: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)', color: '#334155', fontSize: 8, lineHeight: 13,
  },
});
