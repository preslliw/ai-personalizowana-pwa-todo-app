import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',          // автоматично оновлює service worker
      devOptions: {
        enabled: true                      // дозволяє тестувати PWA навіть у режимі розробки
      },
      manifest: {
        name: 'AI Todo PWA',
        short_name: 'AI Todo',
        description: 'Smart todo list with AI tips',
        theme_color: '#10b981',              // зелений, як у Tailwind emerald-500
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/icon-180.png',
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']  // кешує всі основні файли
      }
    })
  ]
})
