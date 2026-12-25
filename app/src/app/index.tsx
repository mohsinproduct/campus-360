import { Camera, Map, type LngLatBounds } from '@maplibre/maplibre-react-native';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const CENTER: [number, number] = [73.0679, 31.4304]; // [lng, lat]
const BOUNDS: LngLatBounds = [73.0645, 31.4275, 73.0715, 31.4335]; // [west, south, east, north]

export default function MapScreen() {
  const insets = useSafeAreaInsets();

  return (
    <Map
      style={styles.map}
      mapStyle={STYLE_URL}
      attribution
      attributionPosition={{ bottom: insets.bottom + 8, right: 8 }}>
      <Camera
        initialViewState={{ center: CENTER, zoom: 17 }}
        maxBounds={BOUNDS}
        minZoom={15.5}
        maxZoom={20}
      />
    </Map>
  );
}

const styles = StyleSheet.create({ map: { flex: 1 } });