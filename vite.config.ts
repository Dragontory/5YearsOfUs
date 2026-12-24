import { defineConfig } from 'vitest/config';
import { leaveOutDevOnlyFiles, privateContent } from './vite.plugins.ts';

export default defineConfig({
  // A relative base makes every URL in the build relative to index.html, so the same
  // build works on a GitHub Pages project subpath (https://<user>.github.io/5YearsOfUs/),
  // on a custom domain root, and under `npm run preview` — no repository name hardcoded.
  base: './',

  // The sandbox stays out of the published site; `--mode private` adds private/ (see
  // vite.plugins.ts and docs/deployment.md).
  plugins: [leaveOutDevOnlyFiles(), privateContent()],

  build: {
    // Generated JS/CSS goes to dist/bundle/ so it never mixes with the hand-placed art,
    // audio and photos that are copied from public/assets/ to dist/assets/.
    assetsDir: 'bundle',

    // Phaser alone is ~1.2 MB minified. It goes into its own chunk so that game-code
    // updates don't force a re-download of the engine.
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ }],
        },
      },
    },
  },

  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
