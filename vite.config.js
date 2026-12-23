import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, './package.json'), 'utf8')
)

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Single source of truth: injected from client/package.json at build time
    __APP_VERSION__: JSON.stringify(pkg.version || '3.5.0'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      '/manifest.webmanifest': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        rewrite: () => '/api/branding/manifest.webmanifest',
      },
      '/apple-touch-icon.png': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        rewrite: () => '/api/branding/apple-touch-icon.png',
      },
    },
  },
})
