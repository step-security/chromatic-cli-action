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

export default defineConfig((options) => [
  {
    entry: {
      node: 'node-src/index.ts',
    },
    splitting: true,
    minify: !options.watch,
    format: ['cjs'],
    treeshake: true,
    sourcemap: true,
    clean: true,
    platform: 'node',
    shims: true, // Make `import.meta.url` work in CJS output (meow uses it to find package.json)
    target: 'node20', // Lowest supported Node version
    deps: { alwaysBundle },
    env: {
      SENTRY_ENVIRONMENT: process.env.CI ? 'production' : 'development',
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
    minify: !options.watch,
    format: ['cjs'],
    treeshake: true,
    sourcemap: true,
    clean: true,
    platform: 'node',
    shims: true, // Make `import.meta.url` work in CJS output (meow uses it to find package.json)
    target: 'node20', // Lowest supported Node version
    deps: { alwaysBundle },
    env: {
      SENTRY_ENVIRONMENT: process.env.CI ? 'production' : 'development',
      SENTRY_RELEASE: process.env.SENTRY_RELEASE || 'development',
      SENTRY_DIST: 'action',
    },
  },
]);
