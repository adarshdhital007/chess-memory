import { createApp } from 'vue'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import './styles/main.css'
import App from './App.vue'
import { resumeMusicOnTap, preloadMusic } from './composables/useMusic.js'

createApp(App).mount('#app')
resumeMusicOnTap()
preloadMusic()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => console.error('sw registration failed', err))
  })
}
