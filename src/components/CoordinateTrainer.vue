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

// before a round the board shows every square's name, with one lit as the example
const EXAMPLE = 'e7'

const phase = ref('idle')
const orientation = ref('white')
const target = ref(null)
const score = ref(0)
const misses = ref(0)
const flash = ref(new Map())
// the wrong clicks of this round, newest first: kept for review after it ends, cleared when the next one starts
const missLog = ref([])
// the how-it-works card on the board, shown until it is dismissed once
const hintOpen = computed(() => phase.value === 'idle' && !prefs.value.coordsHintSeen)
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
// every square name, in the order they sit on the board from the top left
const squareNames = computed(() => {
  const files = orientation.value === 'white' ? [...'abcdefgh'] : [...'hgfedcba']
  const ranks = orientation.value === 'white' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  return ranks.flatMap((r) => files.map((f) => `${f}${r}`))
})

const fmtWhen = (t) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(t)
// the best score so far for each side, to mark the games that reached it
const bestBySide = computed(() => {
  const out = {}
  for (const g of prefs.value.coordsGames) out[g.side] = Math.max(out[g.side] ?? 0, g.score)
  return out
})
const accuracy = computed(() => {
  const total = score.value + misses.value
  return total ? Math.round((score.value / total) * 100) : 0
})

function start() {
  const pick = prefs.value.coordsColor
  orientation.value = pick === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : pick
  score.value = 0
  misses.value = 0
  missLog.value = []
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

const MAX_GAMES = 300

function finish() {
  phase.value = 'done'
  lastScore.value = score.value
  // every finished game is kept, newest first: when, which side, found, missed, accuracy
  prefs.value.coordsGames = [
    { t: Date.now(), side: orientation.value, score: score.value, misses: misses.value, acc: accuracy.value },
    ...prefs.value.coordsGames,
  ].slice(0, MAX_GAMES)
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
    missLog.value.unshift({ id: misses.value, want: target.value, got: key })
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
        <div v-if="hintOpen" class="hint" role="dialog" aria-label="How it works">
          <p>A square name shows up. Click that square on the board as fast as you can. If it says <b>{{ EXAMPLE }}</b>, click the lit square. You get 30 seconds.</p>
          <button class="btn primary" @click="prefs.coordsHintSeen = true">Got it</button>
        </div>
        <div v-if="phase === 'idle' && !prefs.coordsHintSeen" class="names" aria-hidden="true">
          <span v-for="sq in squareNames" :key="sq" :class="{ hit: sq === EXAMPLE }">{{ sq }}</span>
        </div>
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

      <!-- the squares clicked by mistake this round: what was asked, what was clicked -->
      <section v-if="missLog.length" class="misses" aria-label="Misses this round">
        <header class="misses-head">
          <span>Misses</span>
          <span class="count">{{ missLog.length }}</span>
        </header>
        <ol class="miss-list">
          <li v-for="m in missLog" :key="m.id" class="miss">
            <span class="m-want">{{ m.want }}</span>
            <span class="m-arrow" aria-hidden="true">→</span>
            <span class="m-got">{{ m.got }}</span>
            <span class="m-note">you clicked {{ m.got }}</span>
          </li>
        </ol>
      </section>

      <!-- every finished game, newest first -->
      <div v-if="phase !== 'running'" class="games" aria-label="Played games">
        <div class="games-head">
          <span>Games</span>
          <span class="count">{{ prefs.coordsGames.length }}</span>
        </div>
        <p v-if="!prefs.coordsGames.length" class="games-empty">Finished games are kept here.</p>
        <ol v-else class="games-list">
          <li v-for="g in prefs.coordsGames" :key="g.t" class="game">
            <span class="g-score" :class="{ top: g.score === bestBySide[g.side] && g.score > 0 }">{{ g.score }}</span>
            <span class="g-main">
              <span class="g-side">{{ g.side }}</span>
              <span class="g-when">{{ fmtWhen(g.t) }}</span>
            </span>
            <span class="g-acc">{{ g.acc }}%</span>
          </li>
        </ol>
      </div>
    </template>

    <template #actions>
      <template v-if="phase === 'running'">
        <button class="btn" title="Stop (Esc)" @click="stop"><Square :size="16" fill="currentColor" /> Stop</button>
      </template>
      <button v-else class="btn primary" @click="start">
        <component :is="phase === 'done' ? RotateCcw : Play" :fill="phase === 'done' ? 'none' : 'currentColor'" />
        {{ phase === 'done' ? 'Again' : 'Start' }}
      </button>
    </template>
  </PracticeLayout>
</template>

<style scoped>
/* the names written on the board before a round */
.names {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: grid;
  grid-template: repeat(8, 1fr) / repeat(8, 1fr);
  pointer-events: none;
}
.names span {
  display: grid;
  place-items: center;
  font-size: 3.2cqw;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgb(255 255 255 / 0.78);
}
.names span.hit {
  color: #fff;
  font-weight: 800;
  box-shadow: inset 0 0 0 0.5cqw rgb(255 255 255 / 0.9);
}
.hint {
  position: absolute;
  z-index: 25;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(86%, 340px);
  display: grid;
  gap: 12px;
  padding: 16px;
  border-radius: 14px;
  background: var(--surface-1);
  border: 1px solid var(--surface-4);
  box-shadow: 0 20px 50px -10px rgb(0 0 0 / 0.7);
}
.hint p {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--text-dim);
}
.hint b {
  color: var(--text);
}
.misses {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1 1 0;
  border-radius: 12px;
  background: var(--surface-1);
  border: 1px solid var(--line);
  overflow: hidden;
}
.misses-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 2.3rem;
  padding: 0 12px;
  border-bottom: 1px solid var(--line);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-dim);
}
.miss-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  scrollbar-width: thin;
}
.miss {
  display: grid;
  grid-template-columns: auto auto auto 1fr;
  align-items: baseline;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  font-variant-numeric: tabular-nums;
}
.miss:last-child {
  border-bottom: none;
}
.m-want {
  font-weight: 800;
}
.m-arrow {
  color: var(--text-dim);
}
.m-got {
  font-weight: 800;
  color: var(--bad);
}
.m-note {
  text-align: right;
  font-size: 0.78rem;
  color: var(--text-dim);
}
.teach {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--text-dim);
}
.teach b {
  color: var(--text);
}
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

/* every finished game */
.games {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin-top: 10px;
  padding: 6px;
  border-radius: 14px;
  background: var(--surface-1);
}
.games-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px 8px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-dim);
}
.count {
  font-variant-numeric: tabular-nums;
}
.games-empty {
  margin: 0;
  padding: 10px 10px 14px;
  color: var(--text-dim);
  font-size: 0.85rem;
}
.games-list {
  flex: 1 1 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  scrollbar-width: thin;
  font-variant-numeric: tabular-nums;
  padding: 4px;
}
.game {
  display: grid;
  grid-template-columns: 2.6rem 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  transition: background 0.18s ease;
}
.game:hover {
  background: var(--surface-2);
}
.g-score {
  font-size: 1.1rem;
  font-weight: 750;
}
.g-score.top {
  color: var(--accent);
}
.g-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.g-side {
  font-size: 0.88rem;
  font-weight: 650;
  text-transform: capitalize;
}
.g-when {
  font-size: 0.75rem;
  color: var(--text-dim);
}
.g-acc {
  font-size: 0.85rem;
  color: var(--text-dim);
}
</style>
