import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * The web app: an installable PWA that works offline.
 * BASE_PATH is the folder it is served from, e.g. /recall/ on GitHub Pages.
 */
export default defineConfig({
  root: import.meta.dirname,
  base: process.env.BASE_PATH ?? '/',
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2023' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'recall: vocabulary with spaced repetition',
        short_name: 'recall',
        description: 'Learn vocabulary with spaced repetition and a 0–5 grade scale.',
        theme_color: '#1f6feb',
        background_color: '#0d1117',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,wasm,svg,png}'], maximumFileSizeToCacheInBytes: 5_000_000 },
    }),
  ],
});
