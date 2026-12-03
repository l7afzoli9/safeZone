import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'apple-touch-icon-180x180.png',
        'pwa-*.png',
        'maskable-icon-512x512.png',
        'data/pois.json',
        'mock/*.json',
        'mock/*.geojson',
      ],
      manifest: {
        name: 'Amin',
        short_name: 'Amin',
        description: 'Community safety, anonymous incident reporting, route heat map, and emergency assistance PWA',
        theme_color: '#0E5A63',
        background_color: '#F3F6F7',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'monochrome',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,geojson}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/mock\//, /^\/maps\//, /^\/data\//],
        runtimeCaching: [
          {
            urlPattern: /\.pmtiles$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pmtiles-cache',
              cacheableResponse: {
                statuses: [200],
              },
              expiration: {
                maxEntries: 2,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
});
