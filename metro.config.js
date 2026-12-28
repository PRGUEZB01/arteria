const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Esculturas en 3D.
config.resolver.assetExts.push('glb');

module.exports = config;
