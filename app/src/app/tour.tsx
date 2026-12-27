import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { WebView } from 'react-native-webview';

import { TourMiniMap } from '@/components/tour-mini-map';
import { useCampus } from '@/data/campus';

const BUNDLED_VIEWER = require('@/assets/viewer/index.html');

export default function TourScreen() {
  const { node } = useLocalSearchParams<{ node?: string }>();
  const nodes = useCampus((s) => s.nodes);
  const activeNodeId = useCampus((s) => s.activeNodeId);
  const setActiveNodeId = useCampus((s) => s.setActiveNodeId);
  const [webViewKey, setWebViewKey] = useState(0);
  const [viewerHtml, setViewerHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorMessage, setLoadErrorMessage] = useState('Check your connection and try again.');

  const startNodeId = nodes.some((spot) => spot.id === node) ? node! : nodes[0]?.id;
  // A new tour starts at the selected spot, not the previous tour's last stop.
  useLayoutEffect(() => {
    if (startNodeId) setActiveNodeId(startNodeId);
  }, [startNodeId, setActiveNodeId]);

  const spot = nodes.find((candidate) => candidate.id === (activeNodeId ?? startNodeId));
  const injectedStartNode = useMemo(
    () => `window.__CAMPUS_START_NODE__ = ${JSON.stringify(startNodeId ?? '')}; true;`,
    [startNodeId],
  );
  const viewerDocument = useMemo(() => {
    if (!viewerHtml) return null;
    const bootstrap = `<script>${injectedStartNode}</script>`;
    return viewerHtml.replace('<head>', `<head>${bootstrap}`);
  }, [viewerHtml, injectedStartNode]);

  useEffect(() => {
    let mounted = true;
    Asset.fromModule(BUNDLED_VIEWER)
      .downloadAsync()
      .then((asset) => {
        if (!asset.localUri) throw new Error('Bundled viewer has no local file URI.');
        return FileSystem.readAsStringAsync(asset.localUri);
      })
      .then((html) => {
        if (mounted) setViewerHtml(html);
      })
      .catch((error) => {
        console.warn('Bundled 360 viewer failed to prepare:', error);
        if (mounted) setLoadError(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleViewerMessage = useCallback(
    (message: { nativeEvent: { data: string } }) => {
      try {
        const event = JSON.parse(message.nativeEvent.data) as {
          type?: string;
          nodeId?: string;
          message?: string;
        };
        if (event.type === 'viewer-error') {
          console.warn('Bundled 360 viewer error:', event.message);
          setLoadErrorMessage(event.message || 'The bundled viewer could not render.');
          setLoadError(true);
          return;
        }
        if (event.type !== 'node-changed' || !event.nodeId) return;
        if (nodes.some((candidate) => candidate.id === event.nodeId)) {
          setActiveNodeId(event.nodeId);
        }
      } catch {
        // Ignore messages that are not part of the viewer bridge protocol.
      }
    },
    [nodes, setActiveNodeId],
  );

  return (
    <GestureHandlerRootView style={styles.container}>
      <Stack.Screen options={{ title: spot?.name ?? 'Tour' }} />
      {!loadError && viewerDocument ? (
        <WebView
          key={webViewKey}
          source={{ html: viewerDocument, baseUrl: 'http://localhost:5173/' }}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          onMessage={handleViewerMessage}
          onLoad={() => {
            setLoadError(false);
            setLoadErrorMessage('Check your connection and try again.');
          }}
          onError={({ nativeEvent }) => {
            console.warn('360 viewer failed to load:', nativeEvent.description, 'bundled viewer');
            setLoadErrorMessage(nativeEvent.description || 'Unable to reach the 360 viewer.');
            setLoadError(true);
          }}
          onHttpError={({ nativeEvent }) => {
            console.warn('360 viewer HTTP error:', nativeEvent.statusCode, 'bundled viewer');
            setLoadErrorMessage(`Viewer returned HTTP ${nativeEvent.statusCode}.`);
            setLoadError(true);
          }}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator color="#2563EB" />
              <Text style={styles.loadingText}>Loading 360 view…</Text>
            </View>
          )}
          allowsFullscreenVideo
          cacheEnabled
          cacheMode="LOAD_DEFAULT"
          style={styles.webView}
        />
      ) : !loadError ? (
        <View style={styles.loading}>
          <ActivityIndicator color="#2563EB" />
          <Text style={styles.loadingText}>Preparing 360 view…</Text>
        </View>
      ) : (
        <View style={styles.errorState}>
          <Text style={styles.errorTitle}>Couldn’t load the 360 view</Text>
          <Text style={styles.errorMessage}>{loadErrorMessage}</Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLoadError(false);
                setWebViewKey((key) => key + 1);
              }}
              style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Retry</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Back</Text>
            </Pressable>
          </View>
        </View>
      )}
      {spot && !loadError && <TourMiniMap spot={spot} />}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  webView: { flex: 1, backgroundColor: '#000' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#fff' },
  loadingText: { color: '#374151', fontSize: 15 },
  errorState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  errorTitle: { color: '#111827', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  errorMessage: { color: '#6B7280', fontSize: 15, marginTop: 8, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  primaryButton: { backgroundColor: '#2563EB', borderRadius: 10, paddingHorizontal: 22, paddingVertical: 12 },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  secondaryButton: { borderColor: '#D1D5DB', borderWidth: 1, borderRadius: 10, paddingHorizontal: 22, paddingVertical: 12 },
  secondaryButtonText: { color: '#374151', fontWeight: '700' },
});
