import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mockApiPlugin } from './src/api/mockApi'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), mockApiPlugin()],
  server: {
    allowedHosts: [
      'managers-shuttle-dietary-offerings.trycloudflare.com',
      '.trycloudflare.com',
    ],
  },
})
