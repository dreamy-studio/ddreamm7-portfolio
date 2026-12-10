import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import type { ViteSSGOptions } from 'vite-ssg'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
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
