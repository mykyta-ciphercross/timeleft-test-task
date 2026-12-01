/**
 * Chains two Jest resolvers:
 * - Reanimated 4 / Worklets resolver: loads their web (JS) implementation in Jest, so animated
 *   components render and animations run without native modules.
 * - React Native's preset resolver (used by jest-expo): keeps `react-native` subpath imports working.
 */
const reanimatedResolver = require('react-native-reanimated/jest/resolver');
const reactNativeResolver = require('@react-native/jest-preset/jest/resolver');

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    defaultResolver: (req, opts) =>
      reactNativeResolver(req, { ...opts, defaultResolver: options.defaultResolver }),
  });
