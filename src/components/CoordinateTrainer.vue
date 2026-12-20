<script setup>
import { Play, Square, RotateCcw } from '@lucide/vue'
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import PracticeLayout from './PracticeLayout.vue'
import ChessBoard from './ChessBoard.vue'
import { prefs } from '../composables/usePrefs.js'
import { useCountdown } from '../composables/useCountdown.js'
import { randomSquare } from '../lib/squares.js'
import { EMPTY_FEN } from '../lib/fen.js'

const DURATION = 30

const phase = ref('idle')
const orientation = ref('white')
const target = ref(null)
const score = ref(0)
const misses = ref(0)
const flash = ref(new Map())
const lastScore = ref(null)
const newBest = ref(false)
const board = ref(null)
let flashTimer = 0

const countdown = useCountdown(() => finish())

// flip as soon as a fixed side is picked, random decides on start
watch(
  () => prefs.value.coordsColor,
  (c) => {
    if (phase.value !== 'running' && c !== 'random') orientation.value = c
  },
  { immediate: true },
)

const best = computed(() => prefs.value.coordsBest[orientation.value] ?? 0)
const accuracy = computed(() => {
  const total = score.value + misses.value
  return total ? Math.round((score.value / total) * 100) : 0
})

function start() {
  const pick = prefs.value.coordsColor
  orientation.value = pick === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : pick
  score.value = 0
  misses.value = 0
  newBest.value = false
  target.value = randomSquare()
  phase.value = 'running'
  countdown.start(DURATION)
}

function stop() {
  countdown.stop()
  phase.value = 'idle'
  target.value = null
}

function finish() {
  phase.value = 'done'
  lastScore.value = score.value
  if (score.value > best.value) {
    prefs.value.coordsBest[orientation.value] = score.value
    newBest.value = true
  }
  target.value = null
}

function showFlash(key, ok) {
  clearTimeout(flashTimer)
  flash.value = new Map([[key, ok ? 'cm-correct' : 'cm-incorrect']])
  flashTimer = setTimeout(() => (flash.value = new Map()), 220)
}

// uses the live rect: chessground caches bounds, which go stale when the board moves
function squareAt(el, x, y) {
  if (!el) return null
  const r = el.getBoundingClientRect()
  const col = Math.floor(((x - r.left) / r.width) * 8)
  const row = Math.floor(((y - r.top) / r.height) * 8)
  if (col < 0 || col > 7 || row < 0 || row > 7) return null
  return orientation.value === 'white' ? FILES[col] + (8 - row) : FILES[7 - col] + (row + 1)
}
const FILES = 'abcdefgh'

// capture phase: the board itself is view only
function onPress(e) {
  if (phase.value !== 'running') return
  const p = e.touches?.[0] ?? e
  const key = squareAt(e.currentTarget.querySelector('cg-board'), p.clientX, p.clientY)
  if (!key) return
  e.preventDefault()
  const ok = key === target.value
  showFlash(key, ok)
  if (ok) {
    score.value++
    target.value = randomSquare(target.value)
  } else {
    misses.value++
  }
}

function onKey(e) {
  if (e.key === ' ' && phase.value !== 'running') {
    e.preventDefault()
    start()
  } else if (e.key === 'Escape' && phase.value === 'running') stop()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  clearTimeout(flashTimer)
})
</script>

<template>
  <PracticeLayout :focus="phase === 'running'" :fill-min="phase === 'running' ? 72 : 0">
    <template #header><slot name="header" /></template>

    <template #board>
      <div class="coord-board" @mousedown.capture="onPress" @touchstart.capture="onPress">
        <ChessBoard ref="board" :fen="EMPTY_FEN" :coordinates="true" :orientation="orientation" :highlights="flash" />
        <div v-if="phase === 'running'" class="target" aria-live="polite">
          <Transition name="slide">
            <span :key="`${score}-${target}`" class="t-now">{{ target }}</span>
          </Transition>
        </div>
        <button v-else class="veil" aria-label="Start" @click="start">
          <span class="veil-play"><Play :size="26" fill="currentColor" /></span>
        </button>
      </div>
    </template>

    <div v-if="phase === 'running'" class="track"><div class="fill-bar" :style="{ transform: `scaleX(${countdown.progress.value})` }" /></div>
    <div v-else-if="phase === 'done'" class="result">
      <span class="r-score">{{ lastScore }}</span>
      <span class="r-meta">
        <b v-if="newBest">New best</b>
        <template v-else>Best {{ best }}</template>
        · {{ accuracy }}% accurate · {{ orientation }}
      </span>
    </div>

    <template #fill>
      <div class="stats">
        <div>
          <span class="n">{{ phase === 'running' ? score : best }}</span>
          <span class="l">{{ phase === 'running' ? 'found' : `best as ${prefs.coordsColor === 'random' ? 'white / black' : prefs.coordsColor}` }}</span>
        </div>
        <div v-if="phase === 'running'">
          <span class="n mono">{{ countdown.secondsLeft.value }}<small>s</small></span>
          <span class="l">left</span>
        </div>
        <div v-else-if="prefs.coordsColor === 'random'">
          <span class="n">{{ prefs.coordsBest.black ?? 0 }}</span>
          <span class="l">best as black</span>
        </div>
      </div>
    </template>

    <template #actions>
      <template v-if="phase === 'running'">
        <button class="btn" title="Stop (Esc)" @click="stop"><Square :size="16" fill="currentColor" /> Stop</button>
      </template>
      <button v-else class="btn primary" @click="start">
        <component :is="phase === 'done' ? RotateCcw : Play" :fill="phase === 'done' ? 'none' : 'currentColor'" />
        {{ phase === 'done' ? 'Again' : 'Start' }} <kbd>Space</kbd>
      </button>
    </template>
  </PracticeLayout>
</template>

<style scoped>
.coord-board {
  position: relative;
  container-type: inline-size;
}
.target {
  position: absolute;
  inset: 0;
  z-index: 15;
  overflow: hidden;
  pointer-events: none;
  font-size: 22cqw;
  font-weight: 800;
  line-height: 1;
}
.t-now {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #fff;
  text-shadow:
    0 2px 12px rgb(0 0 0 / 0.45),
    0 0 2px rgb(0 0 0 / 0.6);
  opacity: 0.92;
}
.slide-enter-active,
.slide-leave-active {
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.28s ease;
}
.slide-enter-from {
  transform: translateX(60%);
  opacity: 0;
}
.slide-leave-to {
  transform: translateX(-60%);
  opacity: 0;
}
.veil {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: rgb(20 20 20 / 0.45);
}
.veil-play {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  padding-left: 4px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--accent-ink);
  box-shadow: 0 10px 30px -6px rgb(255 255 255 / 0.25);
  transition: transform 0.15s;
}
.veil:hover .veil-play {
  transform: scale(1.06);
  background: var(--accent-hover);
}

.track {
  height: 6px;
  border-radius: 99px;
  background: var(--surface-3);
  overflow: hidden;
}
.fill-bar {
  height: 100%;
  background: var(--accent);
  transform-origin: left;
}
.result {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.r-score {
  font-size: 2.6rem;
  font-weight: 800;
  line-height: 1;
}
.r-meta {
  color: var(--text-dim);
  font-size: 0.88rem;
}
.r-meta b {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--accent);
}

.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.stats > div {
  display: flex;
  flex-direction: column;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--surface-1);
}
.n {
  font-size: 1.5rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.n small {
  font-size: 0.85rem;
  color: var(--text-dim);
}
.l {
  font-size: 0.75rem;
  color: var(--text-dim);
}
.mono {
  font-family: var(--font-mono);
}
</style>
