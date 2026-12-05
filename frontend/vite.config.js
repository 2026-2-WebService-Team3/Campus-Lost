import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // /api 요청을 로컬 Backend로 전달 (same-origin)
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
