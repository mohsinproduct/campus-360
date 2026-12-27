import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { useMemo } from 'react';

import { useCampus } from '@/data/campus';
import { nearestSpotId, toLines, toPoints } from '@/data/geojson';

const BLUE = '#2563EB';
export const CAMPUS_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export function CampusLayers({ compact = false }: { compact?: boolean }) {
  const nodes = useCampus((s) => s.nodes);
  const activeNodeId = useCampus((s) => s.activeNodeId);
  const lines = useMemo(() => toLines(nodes), [nodes]);
  const points = useMemo(() => toPoints(nodes), [nodes]);

  return (
    <>
      <GeoJSONSource id="links" data={lines}>
        <Layer
          id="link-lines"
          type="line"
          layout={{ 'line-cap': 'round' }}
          paint={{ 'line-color': BLUE, 'line-width': compact ? 2 : 4 }}
        />
      </GeoJSONSource>

      <GeoJSONSource
        id="spots"
        data={points}
        hitbox={{ top: 22, right: 22, bottom: 22, left: 22 }}
        onPress={compact ? undefined : (event) => {
          const { features, lngLat } = event.nativeEvent;
          const id = nearestSpotId(nodes, features, lngLat);
          if (id) router.push({ pathname: '/tour', params: { node: id } });
        }}>
        <Layer
          id="spot-dots"
          type="circle"
          paint={{
            'circle-radius': ['match', ['get', 'type'], 'main', compact ? 4 : 11, compact ? 2.5 : 6],
            'circle-color': ['match', ['get', 'type'], 'main', BLUE, '#FFFFFF'],
            'circle-stroke-color': BLUE,
            'circle-stroke-width': compact ? 1.5 : 3,
          }}
        />
        {/* Keep layer IDs and order stable even before the first visit. */}
        <Layer
          id="virtual-position"
          type="circle"
          filter={['==', ['get', 'id'], activeNodeId ?? '']}
          paint={{
            'circle-radius': compact ? 7 : 10,
            'circle-color': '#E11D48',
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2.5,
          }}
        />
        <Layer
          id="main-labels"
          type="symbol"
          filter={['==', ['get', 'type'], 'main']}
          layout={{
            visibility: compact ? 'none' : 'visible',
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
            visibility: compact ? 'none' : 'visible',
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
