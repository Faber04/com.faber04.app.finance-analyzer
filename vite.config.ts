import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // PR16: PWA — webapp installabile + offline (service worker generateSW, autoUpdate)
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: "Finance Analyzer — The Value Investor's Cockpit",
        short_name: 'Finance Analyzer',
        description: 'Analisi value investing (Graham/Buffett): screener multi-azienda, portfolio e journal. Dati FMP, storico locale.',
        theme_color: '#0369a1',
        background_color: '#0a0f1c',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // HashRouter: basta servire index.html per la navigazione
        navigateFallback: '/app/finance-analyzer/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        // BACKLOG Step 2: nuova versione si attiva subito (skipWaiting) e prende
        // il controllo delle pagine aperte (clientsClaim) → main.tsx ricarica al controllerchange
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  base: '/app/finance-analyzer/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom', 'zustand'],
          ui: ['lucide-react', 'recharts'],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environment: 'node',
  },
})
