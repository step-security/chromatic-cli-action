import { readFileSync } from 'node:fs';

import { defineConfig } from 'tsdown';

// tsdown leaves everything in `dependencies` as a plain `require()`, and the action runs from
// `dist/index.js` with no `node_modules` next to it, so tsdown bundles every runtime dependency
// itself. That includes `semver`, which action-src/resolveBundledSemver.ts hands to Storybook's
// Babel.
const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
const bundledDependencies = new Set(Object.keys(dependencies));
const packageName = (id: string) =>
  id.startsWith('@') ? id.split('/').slice(0, 2).join('/') : id.split('/')[0];
const alwaysBundle = (id: string) => bundledDependencies.has(packageName(id));

// Keep class names through minification. Dependencies such as execa and node-fetch name their
// errors after their class (`error.name`), and Sentry titles issues by it, so mangled class names
// made unreadable titles that changed whenever the bundle layout did. Function names are still
// mangled: keeping them too would grow the bundle by about 9%, this by under 1%. `compress` needs
// it as well as `mangle`, or the compressor turns some named classes into anonymous ones.
const keepClassNames = { function: false, class: true };

export default defineConfig((options) => [
  {
    entry: {
      node: 'node-src/index.ts',
    },
    splitting: true,
    minify: !options.watch && {
      compress: { keepNames: keepClassNames },
      mangle: { keepNames: keepClassNames },
    },
    format: ['cjs'],
    treeshake: true,
    sourcemap: true,
    clean: true,
    platform: 'node',
    shims: true, // Make `import.meta.url` work in CJS output (meow uses it to find package.json)
    target: 'node20', // Lowest supported Node version
    deps: { alwaysBundle },
    env: {
      SENTRY_ENVIRONMENT: process.env.SENTRY_RELEASE ? 'production' : 'development',
      SENTRY_RELEASE: process.env.SENTRY_RELEASE || 'development',
      SENTRY_DIST: 'cli',
    },
    dts: {
      entry: 'node-src/index.ts',
    },
  },
  {
    entry: ['action-src/register.js'],
    outDir: 'action',
    splitting: false,
    minify: !options.watch && {
      compress: { keepNames: keepClassNames },
      mangle: { keepNames: keepClassNames },
    },
    format: ['cjs'],
    treeshake: true,
    sourcemap: true,
    clean: true,
    platform: 'node',
    shims: true, // Make `import.meta.url` work in CJS output (meow uses it to find package.json)
    target: 'node20', // Lowest supported Node version
    deps: { alwaysBundle },
    env: {
      SENTRY_ENVIRONMENT: process.env.SENTRY_RELEASE ? 'production' : 'development',
      SENTRY_RELEASE: process.env.SENTRY_RELEASE || 'development',
      SENTRY_DIST: 'action',
    },
  },
]);
