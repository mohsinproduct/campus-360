import { getDefaultConfig } from "expo/metro-config";
const path = require("path");

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "../content"),
];

export default config;
