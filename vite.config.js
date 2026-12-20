import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const manifest = {
  id: '/',
  name: 'Chess Memory',
  short_name: 'Chess Memory',
  description: 'Memorize chess positions, rebuild them from memory, and drill board coordinates.',
  theme_color: '#141414',
  background_color: '#141414',
  display: 'standalone',
  scope: '/',
  start_url: '/',
  categories: ['games', 'education'],
  icons: [
    { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}

// writes the manifest and a precaching service worker after every build
function offlinePwa() {
  return {
    name: 'offline-pwa',
    transformIndexHtml(html) {
      return html.replace('</head>', '    <link rel="manifest" href="/manifest.webmanifest" />\n  </head>')
    },
    closeBundle: {
      sequential: true,
      order: 'post',
      handler() {
        const outDir = join(process.cwd(), 'dist')
        writeFileSync(join(outDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2))
        execFileSync(process.execPath, [join('scripts', 'generate-sw.mjs')], { stdio: 'inherit' })
      },
    },
  }
}

export default defineConfig({
  plugins: [
    vue({
      template: {
        // chessground renders pieces as <piece> elements
        compilerOptions: { isCustomElement: (tag) => tag === 'piece' },
      },
    }),
    offlinePwa(),
  ],
})
