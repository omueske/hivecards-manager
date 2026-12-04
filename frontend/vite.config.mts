import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

/** matches files of the given npm packages (incl. scoped prefixes like `@vue/`) */
const pkgs = (...names: string[]) =>
  new RegExp(`[\\\\/]node_modules[\\\\/](${names.join('|')})[\\\\/]`)

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE || '/',
    plugins: [vue()],
    build: {
      rolldownOptions: {
        output: {
          // long-lived vendor chunks; higher priority wins for shared modules
          codeSplitting: {
            groups: [
              { name: 'vendor-vue', test: pkgs('vue', '@vue/[^\\\\/]+', 'vue-router', 'pinia'), priority: 50 },
              { name: 'vendor-quasar', test: pkgs('quasar'), priority: 40 },
              { name: 'vendor-i18n', test: pkgs('vue-i18n', '@intlify/[^\\\\/]+'), priority: 30 },
              { name: 'vendor-marked', test: pkgs('marked'), priority: 20 },
              { name: 'vendor-axios', test: pkgs('axios'), priority: 20 },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      fs: {
        // Allow importing files from the monorepo root (e.g. CHANGELOG.md)
        allow: [resolve(import.meta.dirname, '..'), import.meta.dirname],
      },
    },
  }
})
