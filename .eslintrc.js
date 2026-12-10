module.exports = {
  root: true,
  extends: '@react-native',
  // El servidor es un proyecto Node aparte, con sus propias pruebas
  ignorePatterns: ['web/build.mjs', 'server/', '_respaldo_original/'],
};
