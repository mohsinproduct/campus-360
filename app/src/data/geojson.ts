import type { LngLatBounds } from "@maplibre/maplibre-react-native";

import type { CampusNode } from "./campus";

// A tap can hit several dots and labels. MapLibre orders hits by layer, not proximity.
export function nearestSpotId(
  nodes: CampusNode[],
  features: GeoJSON.Feature[],
  [lng, lat]: [number, number],
) {
  const hits = new Set(features.map((feature) => feature.properties?.id));
  const lngScale = Math.cos((lat * Math.PI) / 180);
  let nearest: string | undefined;
  let bestDistance = Infinity;
  for (const node of nodes) {
    if (!hits.has(node.id)) continue;
    const distance = Math.hypot((node.gps[0] - lng) * lngScale, node.gps[1] - lat);
    if (distance < bestDistance) {
      bestDistance = distance;
      nearest = node.id;
    }
  }
  return nearest;
}

export function toPoints(nodes: CampusNode[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: nodes.map((n) => ({
      type: "Feature",
      properties: { id: n.id, name: n.name, type: n.type },
      geometry: { type: "Point", coordinates: n.gps },
    })),
  };
}

// Links are mutual, so keep only one line for each pair.
export function toLines(nodes: CampusNode[]): GeoJSON.FeatureCollection {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const features: GeoJSON.Feature[] = [];

  for (const node of nodes) {
    for (const linkId of node.links) {
      const other = byId.get(linkId);
      if (!other || node.id >= other.id) continue;
      features.push({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: [node.gps, other.gps] },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

export function boundsOf(nodes: CampusNode[]): LngLatBounds {
  const lngs = nodes.map((n) => n.gps[0]);
  const lats = nodes.map((n) => n.gps[1]);
  return [
    Math.min(...lngs),
    Math.min(...lats),
    Math.max(...lngs),
    Math.max(...lats),
  ];
}
