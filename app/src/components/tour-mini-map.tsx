import { Camera, Map } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { clamp, FadeIn, type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { CAMPUS_STYLE, CampusLayers } from '@/components/campus-layers';
import { colors, Icon, shadow } from '@/components/campus-ui';
import type { CampusNode } from '@/data/campus';

const DRAG_THRESHOLD = 8;

function returnToMap() {
  router.dismissTo('/');
}

export function TourMiniMap({ spot, heading }: { spot: CampusNode; heading: SharedValue<number> }) {
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const cardWidth = Math.min(190, Math.round(screen.width * 0.46));
  const cardHeight = Math.min(158, Math.round(screen.height * 0.20));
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
  const facing = useAnimatedStyle(() => ({ transform: [{ rotate: heading.get() + 'deg' }] }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.area, { top: insets.top + 68, bottom: insets.bottom + 106 }]}
      onLayout={({ nativeEvent: { layout } }) => {
        const width = Math.max(0, layout.width - cardWidth);
        const height = Math.max(0, layout.height - cardHeight);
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
          entering={FadeIn.duration(300)}
          style={[styles.card, { width: cardWidth, height: cardHeight }, position]}>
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
              <Camera center={spot.gps} zoom={16.6} bearing={0} duration={0} />
              <CampusLayers compact />
            </Map>
            {/* The non-interactive, north-up camera always centers on the active node. */}
            <View style={styles.center}>
              <Animated.View style={[styles.bearing, facing]}>
                <View style={styles.pointer} />
              </Animated.View>
              <Image source={require('@/assets/brand/walker.png')} style={styles.walker} />
            </View>
            <View style={styles.grip} />
            <View style={styles.expand}><Icon name="expand" size={16} color={colors.paper} /></View>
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
  area: { position: 'absolute', left: 14, right: 14 },
  card: {
    position: 'absolute', padding: 3, borderRadius: 20, backgroundColor: colors.paper,
    boxShadow: shadow,
  },
  clip: { flex: 1, overflow: 'hidden', borderRadius: 17, backgroundColor: colors.mist },
  center: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' },
  bearing: { position: 'absolute', width: 48, height: 48, alignItems: 'center' },
  pointer: {
    width: 17, height: 17, backgroundColor: colors.ink, borderColor: colors.paper,
    borderWidth: 1.5, borderRadius: 3, transform: [{ rotate: '45deg' }],
  },
  walker: { width: 35, height: 35 },
  grip: {
    position: 'absolute', top: 5, alignSelf: 'center', width: 32, height: 6,
    borderRadius: 3, borderWidth: 1, borderColor: colors.paper, backgroundColor: colors.ink,
  },
  expand: {
    position: 'absolute', top: 6, right: 6, width: 26, height: 26,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glass, borderRadius: 13,
  },
  credit: {
    position: 'absolute', bottom: 0, width: '100%', textAlign: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)', color: '#334155', fontSize: 8, lineHeight: 13,
  },
});
