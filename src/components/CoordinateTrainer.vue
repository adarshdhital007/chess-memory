<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import PracticeLayout from './PracticeLayout.vue'
import ChessBoard from './ChessBoard.vue'
import { prefs } from '../composables/usePrefs.js'
import { useCountdown } from '../composables/useCountdown.js'
import { randomSquare, toneOf } from '../lib/squares.js'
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
  flash.value = new Map([[key, ok ? 'cm-hit' : 'cm-incorrect']])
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
          <span v-for="sq in squareNames" :key="sq" :class="[toneOf(sq), { hit: sq === EXAMPLE }]">{{ sq }}</span>
        </div>
      </div>
    </template>

    <div v-if="phase === 'running'" class="pair">
      <p class="big wide">{{ score }} <small>found</small></p>
      <p class="clock wide" :class="{ urgent: countdown.secondsLeft.value <= 3 }">{{ countdown.secondsLeft.value }} <small>seconds</small></p>
    </div>
    <div v-else-if="phase === 'done'">
      <p class="big wide">{{ lastScore }} <small>found in {{ DURATION }} seconds</small></p>
      <p class="note"><b v-if="newBest">New best as {{ orientation }}.</b><template v-else>Your best as {{ orientation }} is {{ best }}.</template> {{ accuracy }}% of your clicks were right.</p>
    </div>
    <div v-else>
      <div v-if="prefs.coordsColor === 'random'" class="pair even">
        <p class="big wide">{{ prefs.coordsBest.white ?? 0 }} <small>best as white</small></p>
        <p class="big wide">{{ prefs.coordsBest.black ?? 0 }} <small>best as black</small></p>
      </div>
      <p v-else class="big wide">{{ best }} <small>best as {{ prefs.coordsColor }}</small></p>
      <p class="note">Find as many squares as you can in {{ DURATION }} seconds.</p>
    </div>

    <template #fill>
      <!-- the squares clicked by mistake this round: what was asked, what was clicked -->
      <section v-if="missLog.length" class="misses" aria-label="Misses this round">
        <header class="list-head">Missed <span>{{ missLog.length }}</span></header>
        <ol class="miss-list">
          <li v-for="m in missLog" :key="m.id" class="miss">
            <span class="m-want wide">{{ m.want }}</span>
            <span class="m-note">you pressed <b>{{ m.got }}</b></span>
          </li>
        </ol>
      </section>

      <!-- every finished game, newest first -->
      <div v-if="phase !== 'running'" class="games" aria-label="Played games">
        <div class="games-head list-head">Games <span>{{ prefs.coordsGames.length }}</span></div>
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
        <button class="btn" title="Esc" @click="stop">Stop</button>
      </template>
      <button v-else class="btn primary" title="Space" @click="start">{{ phase === 'done' ? 'Again' : 'Start' }}</button>
    </template>
  </PracticeLayout>
</template>

<style scoped>
.coord-board {
  position: relative;
  container-type: inline-size;
}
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
}
.names .light {
  color: #5d7f70;
}
.names .dark {
  color: #c9dccf;
}
.names span.hit {
  background: var(--signal);
  color: var(--bg);
}
.hint {
  position: absolute;
  z-index: 25;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(86%, 340px);
  display: grid;
  gap: 16px;
  padding: 20px;
  border-radius: 18px;
  background: var(--surface-1);
  box-shadow: 0 24px 60px -10px rgb(0 0 0 / 0.7);
}
.hint p {
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.5;
  color: var(--text-soft);
}
.hint b {
  color: var(--text);
}
/* the square to find, in ink: it reads on light and on dark squares */
.target {
  position: absolute;
  inset: 0;
  z-index: 15;
  overflow: hidden;
  pointer-events: none;
  font-size: 30cqw;
  font-weight: 700;
  font-stretch: 116%;
  letter-spacing: -0.04em;
  line-height: 1;
}
.t-now {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--bg);
}
.slide-enter-active,
.slide-leave-active {
  transition:
    transform 0.28s var(--settle),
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

.pair {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.pair.even {
  justify-content: flex-start;
  gap: 1.75rem;
}
.big,
.clock {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  margin: 0;
  font-size: 4.6rem;
  font-weight: 600;
  line-height: 0.8;
  letter-spacing: -0.045em;
  font-variant-numeric: tabular-nums;
  color: var(--signal);
}
.pair.even .big {
  flex-direction: column;
  font-size: 3.4rem;
}
.clock {
  gap: 0.5rem;
  font-size: 2.2rem;
  color: var(--text);
}
.clock.urgent {
  color: var(--bad);
}
.big small,
.clock small {
  font-size: 1rem;
  font-weight: 400;
  font-stretch: 100%;
  letter-spacing: 0;
  color: var(--text-soft);
}
.note {
  margin: 0.9rem 0 0;
  font-size: 0.98rem;
  line-height: 1.45;
  color: var(--text-soft);
}
.note b {
  font-weight: 600;
  color: var(--signal);
}
.list-head {
  flex: none;
  padding-bottom: 6px;
  font-size: 0.98rem;
  font-weight: 600;
}
.list-head span {
  margin-left: 4px;
  font-weight: 400;
  color: var(--text-dim);
}
.misses,
.games {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.miss-list,
.games-list {
  flex: 1 1 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  scrollbar-width: thin;
  scrollbar-color: var(--surface-3) transparent;
  font-variant-numeric: tabular-nums;
}
.miss {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding: 0.45rem 0;
}
.m-want {
  width: 2.2rem;
  font-size: 1.2rem;
  font-weight: 600;
}
.m-note {
  font-size: 0.94rem;
  color: var(--text-soft);
}
.m-note b {
  font-weight: 600;
  color: var(--bad);
}
.games-empty {
  margin: 0;
  padding: 12px 0;
  color: var(--text-dim);
  font-size: 0.94rem;
}
.game {
  display: grid;
  grid-template-columns: 2.4rem 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 0.45rem 0;
}
.g-score {
  font-size: 1.5rem;
  font-weight: 600;
  font-stretch: 112%;
  letter-spacing: -0.02em;
}
.g-score.top {
  color: var(--signal);
}
.g-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.g-side {
  font-size: 0.94rem;
  font-weight: 500;
  text-transform: capitalize;
}
.g-when {
  font-size: 0.82rem;
  color: var(--text-dim);
}
.g-acc {
  font-size: 0.94rem;
  color: var(--text-soft);
}

@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .big {
    font-size: 3.6rem;
  }
  .note {
    margin-top: 10px;
    font-size: 0.94rem;
  }
}
</style>
