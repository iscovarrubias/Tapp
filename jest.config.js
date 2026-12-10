module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  moduleNameMapper: { '\\.wav$': '<rootDir>/__mocks__/sound.js' },
  modulePathIgnorePatterns: [
    '<rootDir>/server/',
    '<rootDir>/_respaldo_original/',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-safe-area-context|react-native-gesture-handler|react-native-screens)/)',
  ],
};
