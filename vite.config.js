import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        // Let static hosts cache the renderer separately from campus changes.
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
