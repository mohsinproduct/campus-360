import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import { colors } from '@/components/campus-ui';
import { useCampus } from '@/data/campus';
import { nearestSpotId, toLines, toPoints } from '@/data/geojson';

export const CAMPUS_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export function CampusLayers({ compact = false, previewId, onSelect }: {
  compact?: boolean; previewId?: string; onSelect?: (id: string) => void;
}) {
  const nodes = useCampus((s) => s.nodes);
  const activeNodeId = useCampus((s) => s.activeNodeId);
  const lines = useMemo(() => toLines(nodes), [nodes]);
  const points = useMemo(() => toPoints(nodes), [nodes]);

  return (
    <>
      <GeoJSONSource id="links" data={lines}>
        <Layer
          id="route-outline"
          type="line"
          layout={{ 'line-cap': 'round' }}
          paint={{ 'line-color': colors.paper, 'line-width': compact ? 4 : 8, 'line-opacity': 0.9 }}
        />
        <Layer
          id="link-lines"
          type="line"
          layout={{ 'line-cap': 'round' }}
          paint={{ 'line-color': colors.teal, 'line-width': compact ? 2 : 4 }}
        />
      </GeoJSONSource>

      <GeoJSONSource
        id="spots"
        data={points}
        hitbox={{ top: 22, right: 22, bottom: 22, left: 22 }}
        onPress={compact ? undefined : (event) => {
          const { features, lngLat } = event.nativeEvent;
          const id = nearestSpotId(nodes, features, lngLat);
          if (id) onSelect?.(id);
        }}>
        <Layer
          id="preview-ring"
          type="circle"
          filter={['==', ['get', 'id'], previewId ?? '']}
          paint={{
            'circle-radius': 19, 'circle-color': colors.teal, 'circle-opacity': 0.18,
            'circle-stroke-color': colors.teal, 'circle-stroke-width': 1.5,
          }}
        />
        <Layer
          id="spot-dots"
          type="circle"
          filter={['!=', ['get', 'id'], compact ? activeNodeId ?? '' : '']}
          paint={{
            'circle-radius': ['match', ['get', 'type'], 'main', compact ? 4 : 11, compact ? 2.5 : 6],
            'circle-color': ['match', ['get', 'type'], 'main', colors.ink, colors.paper],
            'circle-stroke-color': ['match', ['get', 'type'], 'main', colors.paper, colors.teal],
            'circle-stroke-width': compact ? 1.5 : 3,
          }}
        />
        <Layer
          id="landmark-centers"
          type="circle"
          filter={['==', ['get', 'type'], 'main']}
          layout={{ visibility: compact ? 'none' : 'visible' }}
          paint={{ 'circle-radius': 4, 'circle-color': colors.mint }}
        />
        {/* Keep layer IDs and order stable even before the first visit. */}
        <Layer
          id="virtual-position"
          type="circle"
          filter={['==', ['get', 'id'], compact ? '' : activeNodeId ?? '']}
          paint={{
            'circle-radius': 10,
            'circle-color': colors.amber,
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
            'text-allow-overlap': false,
          }}
          paint={{ 'text-color': colors.ink, 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 }}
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
