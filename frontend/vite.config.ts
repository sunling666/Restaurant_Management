import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    sourcemap: process.env.NODE_ENV !== 'production',
    target: 'es2019',
    chunkSizeWarningLimit: 1024,
  },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: {
    port: 5173,
    host: true,
    allowedHosts: buildAllowedHosts(process.env.VITE_ALLOWED_HOSTS || ''),
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET || 'http://localhost:3001',
        changeOrigin: true,
        followRedirects: false,
      },
      '/invitation': {
        target: process.env.VITE_API_TARGET || 'http://localhost:3001',
        changeOrigin: true,
        followRedirects: false,
      },
    },
  },
})

function buildAllowedHosts(commaList: string): string[] {
  const explicit = commaList.split(',').map((s) => s.trim()).filter(Boolean)
  if (explicit.length > 0) return explicit
  return [
    'localhost',
    '*.localhost',
    '127.0.0.1',
    '::1',
    '192.168.*',
    '10.*',
    '172.16.*',
    '172.17.*',
    '172.18.*',
    '172.19.*',
    '172.2[0-9].*',
    '172.3[01].*',
  ]
}
