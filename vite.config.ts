import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import type { ViteSSGOptions } from 'vite-ssg'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  // Baked into both the prerendered HTML and the client bundle, so the footer
  // year cannot differ between the server render and hydration.
  define: {
    __BUILD_YEAR__: JSON.stringify(String(new Date().getFullYear())),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  ssgOptions: {
    dirStyle: 'flat', // /skills -> skills.html, /404 -> 404.html (D9)
    formatting: 'none', // hashed asset URLs must not be rewritten
    beastiesOptions: false, // critical-CSS inlining fights Tailwind v4's layering
  } satisfies ViteSSGOptions,
})
