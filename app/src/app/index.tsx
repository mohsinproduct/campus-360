import {
  Camera,
  Map,
  type CameraRef,
  type LngLatBounds,
} from "@maplibre/maplibre-react-native";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CampusLayers, CAMPUS_STYLE } from "@/components/campus-layers";
import { useCampus } from "@/data/campus";
import { boundsOf } from "@/data/geojson";

const BOUNDS: LngLatBounds = [73.0645, 31.4275, 73.0715, 31.4335]; // [west, south, east, north]

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const nodes = useCampus((s) => s.nodes);
  const camera = useRef<CameraRef>(null);
  const [mapReady, setMapReady] = useState(false);

  // Read the latest bridge update on return, even if the map was frozen offscreen.
  useFocusEffect(
    useCallback(() => {
      if (!mapReady) return;
      const { activeNodeId } = useCampus.getState();
      const spot = nodes.find((node) => node.id === activeNodeId);
      if (spot) camera.current?.jumpTo({ center: spot.gps, zoom: 17.5 });
    }, [mapReady, nodes]),
  );

  return (
    <Map
      style={styles.map}
      mapStyle={CAMPUS_STYLE}
      onDidFinishLoadingStyle={() => setMapReady(true)}
      attribution
      attributionPosition={{ bottom: insets.bottom + 8, right: 8 }}
    >
      <Camera
        ref={camera}
        initialViewState={{
          bounds: boundsOf(nodes),
          padding: { top: 48, right: 48, bottom: 48, left: 48 },
        }}
        maxBounds={BOUNDS}
        minZoom={15.5}
        maxZoom={20}
      />
      <CampusLayers />
    </Map>
  );
}

const styles = StyleSheet.create({ map: { flex: 1 } });
