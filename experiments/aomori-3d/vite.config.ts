import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const source = (path: string) => fileURLToPath(new URL('../../' + path, import.meta.url));
export default defineConfig({
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  resolve: { alias: { '@': source('src') }, dedupe: ['preact'] },
  build: { outDir: '../../.cache/aomori-3d', emptyOutDir: true, assetsInlineLimit: 512 * 1024 },
  server: {
    fs: {
      allow: [
        '.',
        source('src'),
        source('maps/aomori-field.json'),
        source('public/worldmap.json'),
        source('assets/field-objects/aomori'),
        source('content'),
        source('assets/sprites'),
        source('node_modules'),
      ],
    },
  },
});
