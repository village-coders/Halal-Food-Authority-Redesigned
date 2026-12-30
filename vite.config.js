import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import path from 'node:path'

function autoTranslatePlugin() {
  const enLocalePath = path.resolve(process.cwd(), 'src', 'locales', 'en.json')
  const scriptPath = path.resolve(process.cwd(), 'scripts', 'translate-locales.js')

  let debounceTimer = null
  let isRunning = false
  let pendingRerun = false

  function runTranslate() {
    if (isRunning) {
      pendingRerun = true
      return
    }
    isRunning = true
    console.log('\n[auto-translate] en.json changed → syncing fr, de, es, it...')

    const child = spawn(process.execPath, [scriptPath, '--optional'], {
      stdio: 'inherit',
      cwd: process.cwd(),
    })

    child.on('close', (code) => {
      isRunning = false
      if (code === 0) {
        console.log('[auto-translate] ✓ Locales synced.\n')
      } else {
        console.warn(`[auto-translate] Exited with code ${code}.\n`)
      }
      if (pendingRerun) {
        pendingRerun = false
        runTranslate()
      }
    })
  }

  return {
    name: 'hfa-auto-translate',
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (path.resolve(file) !== enLocalePath) return
        clearTimeout(debounceTimer)
        debounceTimer = setTimeout(runTranslate, 600)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), autoTranslatePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', 'react-helmet-async'],
          'i18n-vendor': ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
          'motion-vendor': ['framer-motion'],
          'swiper-vendor': ['swiper'],
          'icons-vendor': ['lucide-react', 'react-icons'],
        },
      },
    },
  },
})
