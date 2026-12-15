import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: { outDir: '../../.cache/aomori-3d', emptyOutDir: true },
  server: {
    fs: {
      allow: [
        '.',
        fileURLToPath(new URL('../../src/core', import.meta.url)),
        '../../src/rendering/palette.ts',
        '../../src/ui/fonts',
        '../../node_modules',
      ],
    },
  },
});
