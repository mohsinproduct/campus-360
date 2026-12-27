import { create } from "zustand";

import raw from "../../../content/out/campus.json";

export const universityName = raw.campus.name;

export type CampusNode = {
  id: string;
  name: string;
  type: "main" | "walkway";
  gps: [number, number]; // [lng, lat]
  image: string;
  panOffset: number;
  links: string[];
};

type CampusState = {
  nodes: CampusNode[];
  activeNodeId: string | null;
  setActiveNodeId: (nodeId: string) => void;
};

export const useCampus = create<CampusState>((set) => ({
  nodes: raw.nodes as CampusNode[],
  activeNodeId: null,
  setActiveNodeId: (nodeId) => set({ activeNodeId: nodeId }),
}));
