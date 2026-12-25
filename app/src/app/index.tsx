import {
  Camera,
  Map,
  type LngLatBounds,
} from "@maplibre/maplibre-react-native";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CampusLayers } from "@/components/campus-layers";
import { useCampus } from "@/data/campus";
import { boundsOf } from "@/data/geojson";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const BOUNDS: LngLatBounds = [73.0645, 31.4275, 73.0715, 31.4335]; // [west, south, east, north]

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const nodes = useCampus((s) => s.nodes);

  return (
    <Map
      style={styles.map}
      mapStyle={STYLE_URL}
      attribution
      attributionPosition={{ bottom: insets.bottom + 8, right: 8 }}
    >
      <Camera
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
