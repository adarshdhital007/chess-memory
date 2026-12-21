import { ref } from 'vue'
import { prefs } from './usePrefs.js'

// the music. see public/audio/CREDITS.txt for the source and licence (CC BY-SA 2.0 DE: credit required)
const TRACKS = [
  { id: 'ondine', title: 'Ravel · Ondine', src: '/audio/ondine.ogg' },
]
const VOLUME = 1

export const playing = ref(false)
export const trackTitle = ref('')

// one element per track, all loaded up front so pressing play is instant
const players = []
let index = Math.floor(Math.random() * TRACKS.length)
// music only runs while a round is being played: study and recall. the trainer sets this
let inRound = false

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
      if (inRound && prefs.value.musicOn) play()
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
  if (!inRound) return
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

// called when a round starts (study) or ends (result): music plays only in between
// the music fades out over about 1.5s when a round ends, rather than cutting off
const FADE_MS = 1500
let fadeTimer = 0

function fadeOut() {
  clearInterval(fadeTimer)
  const live = players.filter((p) => !p.paused)
  playing.value = false // the setting stays on, so the next round starts it again
  if (!live.length) return
  const started = performance.now()
  fadeTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - started) / FADE_MS)
    live.forEach((p) => (p.volume = VOLUME * (1 - k) * (1 - k)))
    if (k >= 1) {
      clearInterval(fadeTimer)
      live.forEach((p) => {
        p.pause()
        p.volume = VOLUME
      })
    }
  }, 50)
}

export function setInRound(on) {
  inRound = on
  if (on) {
    // a round that starts during a fade-out takes the music back at full volume
    clearInterval(fadeTimer)
    players.forEach((p) => (p.volume = VOLUME))
    if (prefs.value.musicOn) play()
  } else {
    fadeOut()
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
    if (prefs.value.musicOn && !playing.value && inRound) play()
  }
  window.addEventListener('pointerdown', start, true)
}
