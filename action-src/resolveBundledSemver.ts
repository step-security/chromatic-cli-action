import Module from 'node:module';

import semver from 'semver';

/**
 * Storybook ships a pre-bundled Babel that loads `semver` with a dynamic `require()`. A bundler
 * can't trace that call, and the action runs from `dist/index.js` with no `node_modules` next to
 * it, so without this the action crashes on startup with `Cannot find module 'semver'`. Answer that
 * one request from the `semver` already bundled into the action.
 *
 * Only requests that come from the action's own bundle are answered, so the user's project still
 * gets its own `semver` when it loads a Storybook config.
 */
type Load = (request: string, parent?: { filename?: string }, isMain?: boolean) => unknown;

const moduleInternals = Module as unknown as { _load: Load };
const originalLoad = moduleInternals._load;

moduleInternals._load = function load(request, parent, isMain) {
  // `__filename` is the path of the bundle, since this runs as part of `dist/index.js`.
  // eslint-disable-next-line unicorn/prefer-module
  if (request === 'semver' && parent?.filename === __filename) {
    return semver;
  }
  return originalLoad.call(this, request, parent, isMain);
};
