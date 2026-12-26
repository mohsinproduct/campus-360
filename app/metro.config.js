const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "../content"),
];
config.resolver.assetExts = [...new Set([...(config.resolver.assetExts ?? []), "html"])]

module.exports = config;
