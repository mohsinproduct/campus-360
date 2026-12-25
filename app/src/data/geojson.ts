import type { LngLatBounds } from "@maplibre/maplibre-react-native";

import type { CampusNode } from "./campus";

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
