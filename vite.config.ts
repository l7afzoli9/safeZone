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
      includeManifestIcons: false,
      manifest: {
        id: '/',
        name: 'Amin',
        short_name: 'Amin',
        description: 'Community safety, anonymous incident reporting, route map, and emergency assistance PWA',
        theme_color: '#F5F7FC',
        background_color: '#F5F7FC',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'fr',
        dir: 'auto',
        start_url: '/',
        scope: '/',
        categories: ['utilities', 'navigation'],
        icons: [
          {
            src: '/pwa-64x64.png',
            sizes: '64x64',
            type: 'image/png',
            purpose: 'any',
          },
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
            purpose: 'any',
          },
        ],
        shortcuts: [
          {
            name: 'Signaler un incident',
            short_name: 'Signaler',
            url: '/report',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Carte et itinéraires',
            short_name: 'Carte',
            url: '/routes',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Mode sécurité',
            short_name: 'Sécurité',
            url: '/safety',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,geojson}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/mock\//, /^\/maps\//, /^\/data\//, /^\/privacy\.html$/],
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
