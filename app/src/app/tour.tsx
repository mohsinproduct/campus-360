import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { useCampus } from '@/data/campus';

// A physical Android device can reach the host through adb reverse on localhost.
// Emulators should override this with EXPO_PUBLIC_VIEWER_URL=http://10.0.2.2:5173.
const DEFAULT_VIEWER_URL = Platform.select({ android: 'http://127.0.0.1:5173', default: 'http://localhost:5173' });
const VIEWER_URL = process.env.EXPO_PUBLIC_VIEWER_URL ?? DEFAULT_VIEWER_URL;

export default function TourScreen() {
  const { node } = useLocalSearchParams<{ node?: string }>();
  const nodes = useCampus((s) => s.nodes);
  const activeNodeId = useCampus((s) => s.activeNodeId);
  const setActiveNodeId = useCampus((s) => s.setActiveNodeId);
  const [webViewKey, setWebViewKey] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorMessage, setLoadErrorMessage] = useState('Check your connection and try again.');

  const startNodeId = nodes.some((spot) => spot.id === node) ? node! : nodes[0]?.id;
  const spot = nodes.find((candidate) => candidate.id === (activeNodeId ?? startNodeId));
  const viewerSource = useMemo(
    () => ({ uri: `${VIEWER_URL}/?node=${encodeURIComponent(startNodeId ?? '')}` }),
    [startNodeId],
  );

  const handleViewerMessage = useCallback(
    (message: { nativeEvent: { data: string } }) => {
      try {
        const event = JSON.parse(message.nativeEvent.data) as {
          type?: string;
          nodeId?: string;
        };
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
    <View style={styles.container}>
      <Stack.Screen options={{ title: spot?.name ?? 'Tour' }} />
      {!loadError ? (
        <WebView
          key={webViewKey}
          source={viewerSource}
          onMessage={handleViewerMessage}
          onLoad={() => {
            setLoadError(false);
            setLoadErrorMessage('Check your connection and try again.');
          }}
          onError={({ nativeEvent }) => {
            console.warn('360 viewer failed to load:', nativeEvent.description, viewerSource.uri);
            setLoadErrorMessage(nativeEvent.description || 'Unable to reach the 360 viewer.');
            setLoadError(true);
          }}
          onHttpError={({ nativeEvent }) => {
            console.warn('360 viewer HTTP error:', nativeEvent.statusCode, viewerSource.uri);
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
    </View>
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
