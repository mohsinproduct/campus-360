import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { useMemo } from 'react';

import { useCampus } from '@/data/campus';
import { toLines, toPoints } from '@/data/geojson';

const BLUE = '#2563EB';

export function CampusLayers() {
  const nodes = useCampus((s) => s.nodes);
  const lines = useMemo(() => toLines(nodes), [nodes]);
  const points = useMemo(() => toPoints(nodes), [nodes]);

  return (
    <>
      <GeoJSONSource id="links" data={lines}>
        <Layer
          id="link-lines"
          type="line"
          layout={{ 'line-cap': 'round' }}
          paint={{ 'line-color': BLUE, 'line-width': 4 }}
        />
      </GeoJSONSource>

      <GeoJSONSource
        id="spots"
        data={points}
        hitbox={{ top: 22, right: 22, bottom: 22, left: 22 }}
        onPress={(event) => {
          const id = event.nativeEvent.features[0]?.properties?.id;
          if (id) router.push({ pathname: '/tour', params: { node: String(id) } });
        }}>
        <Layer
          id="spot-dots"
          type="circle"
          paint={{
            'circle-radius': ['match', ['get', 'type'], 'main', 11, 6],
            'circle-color': ['match', ['get', 'type'], 'main', BLUE, '#FFFFFF'],
            'circle-stroke-color': BLUE,
            'circle-stroke-width': 3,
          }}
        />
        <Layer
          id="main-labels"
          type="symbol"
          filter={['==', ['get', 'type'], 'main']}
          layout={{
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 14,
            'text-anchor': 'top',
            'text-offset': [0, 1],
            'text-allow-overlap': true,
          }}
          paint={{ 'text-color': '#111827', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 }}
        />
        <Layer
          id="walkway-labels"
          type="symbol"
          minzoom={18}
          filter={['==', ['get', 'type'], 'walkway']}
          layout={{
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 12,
            'text-anchor': 'top',
            'text-offset': [0, 0.8],
          }}
          paint={{ 'text-color': '#374151', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 }}
        />
      </GeoJSONSource>
    </>
  );
}