import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import prerender from './scripts/prerender.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), prerender()],
  // Browsers from spring 2022 on: every iPhone with iOS 15.4 can open the page.
  build: { target: ['chrome100', 'edge100', 'firefox102', 'safari15.4'] },
})
