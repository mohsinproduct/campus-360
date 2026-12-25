import { create } from "zustand";

import raw from "../../../content/out/campus.json";

export type CampusNode = {
  id: string;
  name: string;
  type: "main" | "walkway";
  gps: [number, number]; // [lng, lat]
  image: string;
  panOffset: number;
  links: string[];
};

export const useCampus = create<{ nodes: CampusNode[] }>(() => ({
  nodes: raw.nodes as CampusNode[],
}));
