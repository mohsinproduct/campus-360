import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { Action, colors, Control, Icon, Loader, shadow } from '@/components/campus-ui';
import { TourMiniMap } from '@/components/tour-mini-map';
import { useCampus } from '@/data/campus';

const BUNDLED_VIEWER = require('@/assets/viewer/index.html');
const origins = ['*'];

// Only the viewer code is packaged. The WebView owns all remote panorama requests.
let shell: Promise<string> | undefined;
function readShell() {
  shell ??= Asset.fromModule(BUNDLED_VIEWER).downloadAsync().then((asset) => {
    if (!asset.localUri) throw new Error('Viewer shell unavailable');
    return FileSystem.readAsStringAsync(asset.localUri);
  }).catch((error) => {
    shell = undefined;
    throw error;
  });
  return shell;
}

export default function TourScreen() {
  const { node } = useLocalSearchParams<{ node?: string }>();
  const nodes = useCampus((s) => s.nodes);
  const startNodeId = nodes.find((spot) => spot.id === node)?.id ?? nodes[0]?.id;
  return <TourSession key={startNodeId} startNodeId={startNodeId} />;
}

function TourSession({ startNodeId }: { startNodeId: string }) {
  const insets = useSafeAreaInsets();
  const nodes = useCampus((s) => s.nodes);
  const activeNodeId = useCampus((s) => s.activeNodeId);
  const setActiveNodeId = useCampus((s) => s.setActiveNodeId);
  const webView = useRef<WebView<unknown>>(null);
  const heading = useSharedValue(0);
  const [attempt, setAttempt] = useState(0);
  const [html, setHtml] = useState<string>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<'viewer' | 'panorama' | null>(null);

  useLayoutEffect(() => {
    if (startNodeId) setActiveNodeId(startNodeId);
  }, [startNodeId, setActiveNodeId]);

  const spot = nodes.find((candidate) => candidate.id === (activeNodeId ?? startNodeId));
  // Don't rebuild the HTML or change source when the bridge reports movement.
  const source = useMemo(() => {
    if (!html) return null;
    const bootstrap = `<script>window.__CAMPUS_START_NODE__=${JSON.stringify(startNodeId)};</script>`;
    return { html: html.replace('<head>', '<head>' + bootstrap), baseUrl: 'http://localhost:5173/' };
  }, [html, startNodeId]);

  useEffect(() => {
    let mounted = true;
    readShell().then((document) => {
      if (mounted) setHtml(document);
    }).catch(() => {
      if (mounted) setError('viewer');
    });
    return () => { mounted = false; };
  }, [attempt]);

  const handleMessage = useCallback(({ nativeEvent }: WebViewMessageEvent) => {
    try {
      const event = JSON.parse(nativeEvent.data);
      if (event.type === 'heading' && Number.isFinite(event.degrees)) {
        // Keep camera motion off React's render path.
        heading.set(event.degrees);
      } else if (event.type === 'node-changed' && nodes.some((n) => n.id === event.nodeId)) {
        setActiveNodeId(event.nodeId);
        setError(null);
        setReady(true);
      } else if (event.type === 'panorama-error' || event.type === 'viewer-error') {
        setError(event.type === 'panorama-error' ? 'panorama' : 'viewer');
      }
    } catch {
      // Ignore messages outside the viewer protocol.
    }
  }, [heading, nodes, setActiveNodeId]);

  function retry() {
    setError(null);
    if (error === 'panorama' && webView.current) {
      webView.current.injectJavaScript('window.campusTour.retry(); true;');
    } else {
      setReady(false);
      setAttempt((value) => value + 1);
    }
  }

  return (
    <GestureHandlerRootView style={styles.screen}>
      {source && (
        <WebView<unknown> ref={webView} key={attempt} source={source} originWhitelist={origins}
          onMessage={handleMessage} onError={() => setError('viewer')}
          onHttpError={() => setError('viewer')}
          onRenderProcessGone={() => setError('viewer')}
          onContentProcessDidTerminate={() => setError('viewer')}
          cacheEnabled cacheMode="LOAD_DEFAULT" javaScriptEnabled domStorageEnabled
          allowsFullscreenVideo style={styles.screen} />
      )}
      {!ready && !error && (
        <Animated.View exiting={FadeOut.duration(320)} style={styles.cover}>
          <Loader label="Opening 360° view…" />
        </Animated.View>
      )}
      {error && (
        <View style={styles.error}>
          <Text style={styles.title}>Couldn’t open this view</Text>
          <Text style={styles.message}>Check your connection and try again.</Text>
          <Action label="Try again" icon="retry" onPress={retry} />
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Back to campus map"
        onPress={() => router.dismissTo('/')}
        style={({ pressed }) => [styles.back, { top: insets.top + 12, opacity: pressed ? 0.7 : 1 }]}>
        <Icon name="back" color={colors.paper} size={19} />
        <Text style={styles.backLabel}>Map</Text>
      </Pressable>
      {spot && ready && !error && (
        <>
          <TourMiniMap spot={spot} heading={heading} />
          <Animated.View entering={FadeIn.duration(240)} style={[styles.bar, { bottom: insets.bottom + 14 }]}>
            <View style={styles.caption}>
              <Text style={styles.kicker}>360° TOUR</Text>
              <Text style={styles.title} numberOfLines={2} accessibilityLiveRegion="polite">{spot.name}</Text>
            </View>
            <Control dark label="Face north" icon="direction"
              onPress={() => webView.current?.injectJavaScript('window.campusTour.north(); true;')} />
            {spot.links.length > 0 && (
              <View style={styles.route}>
                <Control dark label="Face next path" icon="route"
                  onPress={() => webView.current?.injectJavaScript('window.campusTour.facePath(); true;')} />
              </View>
            )}
          </Animated.View>
        </>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink },
  error: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  message: { color: colors.mist, textAlign: 'center', marginBottom: 8 },
  back: { position: 'absolute', left: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.glass, borderRadius: 25, paddingHorizontal: 16, minHeight: 46, boxShadow: shadow },
  backLabel: { color: colors.paper, fontWeight: '700', fontSize: 15 },
  bar: { position: 'absolute', alignSelf: 'center', width: '92%', maxWidth: 500, backgroundColor: colors.glass, borderRadius: 23, padding: 14, paddingLeft: 20, flexDirection: 'row', alignItems: 'center', boxShadow: shadow },
  caption: { flex: 1, gap: 4 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: colors.mint },
  title: { fontSize: 18, fontWeight: '700', color: colors.paper, letterSpacing: -0.3 },
  route: { backgroundColor: '#19554F', borderRadius: 16 },
});
