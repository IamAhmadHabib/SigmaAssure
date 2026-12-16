import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const frontend = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')
const fixtures = decodeURIComponent(new URL('../fixtures/rules/', import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')

export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: [frontend, fixtures] },
    proxy: Object.fromEntries(['/api', '/docs', '/openapi.json'].map(path => [path, 'http://127.0.0.1:8000'])),
  },
})
