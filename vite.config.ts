/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative base so the build works on any static host or sub-path (GitHub Pages, free hosts…).
  base: './',
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png'],
      manifest: {
        name: 'YasumiDoko — When is my next day off?',
        short_name: 'YasumiDoko',
        description: 'Countdown to your next day off: weekends, public holidays, weather and a little motivation.',
        theme_color: '#14123a', // matches the dark background
        background_color: '#0d0b26',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // Other Inter subsets still load on demand; no need to precache them.
        globIgnores: ['**/inter-{cyrillic,greek,vietnamese}*'],
        runtimeCaching: [
          {
            // Holiday data barely changes; serve from cache and refresh in the background.
            urlPattern: /^https:\/\/date\.nager\.at\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'holidays', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: /^https:\/\/(api|geocoding-api)\.open-meteo\.com\//,
            handler: 'NetworkFirst',
            options: { cacheName: 'weather', networkTimeoutSeconds: 5, expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 6 } },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
