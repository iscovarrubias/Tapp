const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // El servidor y los respaldos no forman parte de la app
    blockList: [/[\\/]server[\\/].*/, /[\\/]_respaldo_original[\\/].*/],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
