// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");
const globals = require('globals');

module.exports = defineConfig([
  {
    ignores: ["dist/**", ".artifacts/**", ".expo/**", "modules/**/android/.gradle/**"],
  },
  expoConfig,
  {
    settings: {
      'import/resolver': {
        node: {
          extensions: ['.js', '.jsx', '.ts', '.tsx'],
        },
        typescript: true,
      },
    },
  },
  {
    files: ["**/*.cjs", "scripts/**/*.js"],
    languageOptions: {
      globals: globals.node,
    },
  },
]);
