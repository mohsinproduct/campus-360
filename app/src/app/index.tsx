import { Camera, Map, type CameraRef, type LngLatBounds, type MapRef } from '@maplibre/maplibre-react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CampusLayers, CAMPUS_STYLE } from '@/components/campus-layers';
import { Action, colors, Control, Icon, Loader, pin, shadow } from '@/components/campus-ui';
import { universityName, useCampus } from '@/data/campus';
import { boundsOf } from '@/data/geojson';

const BOUNDS: LngLatBounds = [73.0645, 31.4275, 73.0715, 31.4335];

function enterTour(node: string) {
  router.push({ pathname: '/tour', params: { node } });
}

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const nodes = useCampus((s) => s.nodes);
  const camera = useRef<CameraRef>(null);
  const map = useRef<MapRef>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const spot = nodes[index];
  const bounds = useMemo(() => boundsOf(nodes), [nodes]);
  const bottom = insets.bottom + 12;
  const top = insets.top + 10;
  const padding = useMemo(() => ({
    top: top + 88, right: 58, bottom: bottom + 181, left: 58,
  }), [top, bottom]);

  // Use the latest bridge position even if this screen was frozen during the walk.
  useFocusEffect(useCallback(() => {
    if (status !== 'ready') return;
    const { activeNodeId } = useCampus.getState();
    const current = nodes.findIndex((node) => node.id === activeNodeId);
    if (current >= 0) {
      setIndex(current);
      camera.current?.jumpTo({ center: nodes[current].gps, zoom: 17.5, padding });
    }
  }, [status, nodes, padding]));

  function browse(offset: number) {
    const next = (index + offset + nodes.length) % nodes.length;
    setIndex(next);
    camera.current?.easeTo({ center: nodes[next].gps, zoom: 18, duration: 400, padding });
  }

  async function zoom(delta: number) {
    const current = await map.current?.getZoom();
    if (current !== undefined) camera.current?.zoomTo(current + delta, { duration: 250 });
  }

  return (
    <View style={styles.screen}>
      <Map key={attempt} ref={map} style={styles.map} mapStyle={CAMPUS_STYLE}
        onDidFinishLoadingStyle={() => setStatus('ready')}
        onDidFailLoadingMap={() => setStatus('error')}
        compassPosition={{ top: top + 82, left: 16 }}
        logoPosition={{ bottom: bottom + 165, left: 42 }}
        attribution attributionPosition={{ bottom: bottom + 165, left: 12 }}>
        <Camera ref={camera} initialViewState={{ bounds, padding }}
          maxBounds={BOUNDS} minZoom={15.5} maxZoom={20} />
        <CampusLayers previewId={spot?.id} onSelect={enterTour} />
      </Map>

      <View style={[styles.header, { top }]}>
        <View style={styles.logo}><Image source={pin} style={styles.pin} /></View>
        <View style={styles.copy}>
          <Text style={styles.brand}>Campus <Text style={styles.accent}>360°</Text></Text>
          <Text style={styles.subtitle} numberOfLines={2}>{universityName}</Text>
        </View>
      </View>

      {status === 'loading' && <Loader label="Loading campus map…" />}
      {status === 'error' && (
        <View style={styles.error}>
          <Text style={styles.title}>Map unavailable</Text>
          <Action label="Reload map" icon="retry" onPress={() => {
            setStatus('loading');
            setAttempt((value) => value + 1);
          }} />
        </View>
      )}
      {spot && (
        <View pointerEvents="box-none" style={[styles.dock, { bottom }]}>
          {status === 'ready' && (
            <Animated.View entering={FadeIn.duration(250)} style={styles.controls}>
              {height > 630 && (
                <View style={styles.group}>
                  <Control icon="plus" label="Zoom in" onPress={() => zoom(1)} />
                  <View style={styles.divider} />
                  <Control icon="minus" label="Zoom out" onPress={() => zoom(-1)} />
                </View>
              )}
              <View style={styles.group}>
                <Control icon="fit" label="Show entire campus route"
                  onPress={() => camera.current?.fitBounds(bounds, { padding, bearing: 0, pitch: 0, duration: 450 })} />
                <View style={styles.divider} />
                <Control icon="locate" label={`Center on ${spot.name}`} onPress={() => browse(0)} />
              </View>
            </Animated.View>
          )}
          <Animated.View entering={FadeInDown.duration(320)} style={styles.preview}>
            <View style={styles.row}>
              <View style={styles.badge}>
                <Icon name={spot.type === 'main' ? 'building' : 'walk'} color={colors.teal} />
              </View>
              <Animated.View entering={FadeIn.duration(200)} key={spot.id} style={styles.copy}>
                <Text style={styles.kicker}>{spot.type === 'main' ? 'LANDMARK' : 'WALKWAY'} · {index + 1} / {nodes.length}</Text>
                <Text accessibilityLiveRegion="polite" style={styles.title} numberOfLines={2}>{spot.name}</Text>
              </Animated.View>
              <Control label="Previous stop" icon="previous" onPress={() => browse(-1)} />
              <Control label="Next stop" icon="next" onPress={() => browse(1)} />
            </View>
            <Action label="Enter 360° tour" icon="tour" onPress={() => enterTour(spot.id)} />
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mist },
  map: { ...StyleSheet.absoluteFill },
  header: { position: 'absolute', width: '92%', maxWidth: 500, backgroundColor: colors.paper, flexDirection: 'row', alignItems: 'center', padding: 11, borderRadius: 22, boxShadow: shadow, gap: 12 },
  logo: { backgroundColor: colors.ink, padding: 7, borderRadius: 14 },
  pin: { width: 32, height: 32 },
  copy: { flex: 1, gap: 3 },
  brand: { fontSize: 22, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  accent: { color: colors.teal },
  subtitle: { fontSize: 12, color: colors.muted },
  error: { backgroundColor: colors.paper, boxShadow: shadow, borderRadius: 22, padding: 22, gap: 16 },
  dock: { position: 'absolute', width: '92%', maxWidth: 500, gap: 14 },
  controls: { alignSelf: 'flex-end', gap: 10 },
  group: { backgroundColor: colors.paper, boxShadow: shadow, borderRadius: 18 },
  divider: { height: 1, marginHorizontal: 10, backgroundColor: '#DFEBE9' },
  preview: { backgroundColor: colors.paper, padding: 15, borderRadius: 24, gap: 14, boxShadow: shadow },
  row: { flexDirection: 'row', alignItems: 'center', marginRight: -8, minHeight: 50 },
  badge: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mist, borderRadius: 14, marginRight: 10 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1, color: colors.teal },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: -0.4, color: colors.ink },
});
