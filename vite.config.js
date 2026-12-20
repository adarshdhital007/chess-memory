import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [
    vue({
      template: {
        // chessground renders pieces as <piece> elements
        compilerOptions: { isCustomElement: (tag) => tag === 'piece' },
      },
    }),
  ],
})
