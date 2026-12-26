import { getDefaultConfig } from "expo/metro-config";
import path from "node:path";

const metroConfig = getDefaultConfig(__dirname);
metroConfig.watchFolders = [
  ...(metroConfig.watchFolders ?? []),
  path.resolve(__dirname, "../content"),
];
metroConfig.resolver.assetExts = [...new Set([...(metroConfig.resolver.assetExts ?? []), "html"])]

export default metroConfig;
