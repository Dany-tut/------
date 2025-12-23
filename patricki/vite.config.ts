import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
      VitePWA({
      registerType: 'autoUpdate',
      // Временно отключаем требование иконок для быстрого запуска
      // includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Патрики - 3D Просмотр Недвижимости',
        short_name: 'Патрики',
        description: 'Интерактивное приложение для просмотра 3D моделей жилых комплексов',
        // Полноэкранный режим без адресной строки
        display: 'standalone',
        // Цвет фона для устранения черных полос при загрузке
        background_color: '#ffffff',
        theme_color: '#ffffff',
        // Ориентация экрана
        orientation: 'any',
        // Начальный URL
        start_url: '/',
        scope: '/',
        // Иконки можно добавить позже
        // icons: [
        //   {
        //     src: 'pwa-192x192.png',
        //     sizes: '192x192',
        //     type: 'image/png',
        //     purpose: 'any maskable'
        //   },
        //   {
        //     src: 'pwa-512x512.png',
        //     sizes: '512x512',
        //     type: 'image/png',
        //     purpose: 'any maskable'
        //   }
        // ]
      }
    })
  ],
  server: {
    port: 3002,
    open: true
  }
})

