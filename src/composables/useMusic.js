import { ref } from 'vue'
import { prefs } from './usePrefs.js'

// piano pieces that are free to use. see public/audio/CREDITS.txt for where each one comes from
const TRACKS = [
  { id: 'gymnopedie-1', title: 'Satie · Gymnopédie No. 1', src: '/audio/gymnopedie-1.ogg' },
  { id: 'gnossienne-1', title: 'Satie · Gnossienne No. 1', src: '/audio/gnossienne-1.ogg' },
  { id: 'goldberg-aria', title: 'Bach · Goldberg Variations, Aria', src: '/audio/goldberg-aria.ogg' },
]
const VOLUME = 1

export const playing = ref(false)
export const trackTitle = ref('')

// one element per track, all loaded up front so pressing play is instant
const players = []
let index = Math.floor(Math.random() * TRACKS.length)

// some browsers (Safari) cannot play Ogg Vorbis: then there is simply no music
export const musicSupported = () => !!document.createElement('audio').canPlayType('audio/ogg; codecs=vorbis')

function build() {
  if (players.length) return
  for (const [i, t] of TRACKS.entries()) {
    const a = new Audio()
    a.preload = 'auto'
    a.volume = VOLUME
    a.src = t.src
    // when one ends the next follows, and the list goes round
    a.addEventListener('ended', () => {
      index = (i + 1) % TRACKS.length
      if (prefs.value.musicOn) play()
    })
    players.push(a)
  }
  trackTitle.value = TRACKS[index].title
}

// start fetching all the tracks once the page has settled, so the first load stays fast
export function preloadMusic() {
  if (!musicSupported()) return
  const go = () => build()
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 })
  else setTimeout(go, 1500)
}

async function play() {
  build()
  const a = players[index]
  trackTitle.value = TRACKS[index].title
  try {
    await a.play()
    playing.value = true
  } catch {
    playing.value = false // the browser wants a tap first
  }
}

export function toggleMusic() {
  if (playing.value) {
    players.forEach((p) => p.pause())
    playing.value = false
    prefs.value.musicOn = false
  } else {
    prefs.value.musicOn = true
    play()
  }
}

// a saved "on" cannot start by itself: browsers only allow sound after a tap, so it starts with the first one
export function resumeMusicOnTap() {
  if (!prefs.value.musicOn || !musicSupported()) return
  const start = () => {
    window.removeEventListener('pointerdown', start, true)
    if (prefs.value.musicOn && !playing.value) play()
  }
  window.addEventListener('pointerdown', start, true)
}
