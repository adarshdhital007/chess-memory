<script setup>
import { Play, X, Eye, Music } from '@lucide/vue'
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import PracticeLayout from './PracticeLayout.vue'
import ChessBoard from './ChessBoard.vue'
import BoardEditor from './BoardEditor.vue'
import PiecePalette from './PiecePalette.vue'
import ResultSummary from './ResultSummary.vue'
import DiffList from './DiffList.vue'
import PieceTiles from './PieceTiles.vue'
import { useWindowSize } from '@vueuse/core'
import { useCountdown } from '../composables/useCountdown.js'
import { comparePositions, STATUS } from '../lib/compare.js'
import { EMPTY_FEN, countPieces, fenToPieces } from '../lib/fen.js'
import { playing, trackTitle, toggleMusic, musicSupported, setInRound } from '../composables/useMusic.js'

const props = defineProps({
  fen: { type: String, required: true },
  studySeconds: { type: Number, required: true },
  autostart: { type: Boolean, default: false },
})
const emit = defineEmits(['phase', 'abort', 'redo'])

// redo mounts straight into study so the reveal veil never flashes
const phase = ref(props.autostart ? 'study' : 'ready')
const attempt = ref(EMPTY_FEN)
const result = ref(null)
const view = ref('mine')
const hoverSquare = ref(null)
const peeking = ref(false) // eye button held: show a live diff on the recall board

const pieceCount = computed(() => countPieces(props.fen))
const placedCount = computed(() => countPieces(attempt.value))
const countdown = useCountdown(() => beginRecall())

// what is on the board, side by side: a help to count the pieces while they are there
const ROLES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn']
const armies = computed(() => {
  const all = [...fenToPieces(props.fen)].sort(([, a], [, b]) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role))
  return [
    { title: 'White', color: 'white', tone: 'dark' },
    { title: 'Black', color: 'black', tone: 'light' },
  ].map(({ title, color, tone }) => ({ title, items: all.filter(([, p]) => p.color === color).map(([id, piece]) => ({ id, piece, tone })) }))
})
const checkKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ enter' : 'ctrl enter'

// phones: height reserved under the board. short screens favour the board
const { height: viewportH } = useWindowSize()
const mistakeCount = computed(() => (result.value ? result.value.squares.filter((s) => s.status !== STATUS.correct).length : 0))
const diffRows = computed(() => (viewportH.value >= 800 ? 3 : viewportH.value >= 700 ? 2 : 1))
const diffMax = computed(() => diffRows.value * 3)
const fillMin = computed(() => {
  if (phase.value === 'study') return 72
  if (phase.value === 'recall' || phase.value === 'ready') return 124
  if (phase.value === 'result') {
    if (!mistakeCount.value) return 36
    const rows = Math.min(diffRows.value, Math.ceil(mistakeCount.value / 3))
    return rows * 44 + (rows - 1) * 6
  }
  return 0
})

function setPhase(p) {
  peeking.value = false
  phase.value = p
  emit('phase', p)
}

function startStudy() {
  attempt.value = EMPTY_FEN
  setPhase('study')
  countdown.start(props.studySeconds)
}

function beginRecall() {
  countdown.stop()
  attempt.value = EMPTY_FEN
  setPhase('recall')
}

function submit() {
  result.value = comparePositions(props.fen, attempt.value)
  view.value = 'mine'
  setPhase('result')
}

// live comparison while the eye is held; nothing is submitted or stored
const peekBoard = computed(() => {
  if (!peeking.value) return { highlights: new Map(), ghosts: [] }
  const sq = comparePositions(props.fen, attempt.value).squares
  return {
    highlights: new Map(sq.map((s) => [s.key, `cm-${s.status}`])),
    ghosts: sq.filter((s) => s.status === STATUS.missing).map((s) => ({ key: s.key, piece: s.expected })),
  }
})

function peekStart(e) {
  e.currentTarget.setPointerCapture?.(e.pointerId)
  peeking.value = true
}
const peekEnd = () => (peeking.value = false)

const resultBoard = computed(() => {
  if (!result.value) return null
  const sq = result.value.squares
  const cls = (s) => `cm-${s.status}${s.key === hoverSquare.value ? ' cm-focus' : ''}`
  if (view.value === 'original') {
    return {
      fen: props.fen,
      highlights: new Map(sq.filter((s) => s.status !== STATUS.extra).map((s) => [s.key, cls(s)])),
      ghosts: [],
    }
  }
  return {
    fen: attempt.value,
    highlights: new Map(sq.map((s) => [s.key, cls(s)])),
    // ghosts show what belonged on empty squares
    ghosts: sq.filter((s) => s.status === STATUS.missing).map((s) => ({ key: s.key, piece: s.expected })),
  }
})

function onKey(e) {
  if (e.target.closest?.('input, textarea, select')) return
  const go = e.key === ' ' || e.key === 'Enter'
  if (phase.value === 'ready' && go) startStudy()
  else if (phase.value === 'study' && go) beginRecall()
  else if (phase.value === 'recall' && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit()
  else if (phase.value === 'result' && (e.key === 'o' || e.key === 'O')) view.value = view.value === 'mine' ? 'original' : 'mine'
  else return
  e.preventDefault()
}

onMounted(() => {
  emit('phase', phase.value)
  if (props.autostart) countdown.start(props.studySeconds)
  window.addEventListener('keydown', onKey)
})
watch(phase, (p) => setInRound(p === 'study' || p === 'recall'), { immediate: true })
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  setInRound(false)
})

</script>

<template>
  <PracticeLayout :focus="phase === 'study' || phase === 'recall'" :tall="phase === 'ready'" :fill-min="fillMin">
    <template #header><slot name="header" /></template>

    <template #board>
      <BoardEditor v-if="phase === 'recall'" v-model="attempt" palette-target="#palette-slot" palette-big redo :highlights="peekBoard.highlights" :ghosts="peekBoard.ghosts" @redo="emit('redo')" />
      <ChessBoard v-else-if="phase === 'result'" :fen="resultBoard.fen" :highlights="resultBoard.highlights" :ghosts="resultBoard.ghosts" />
      <ChessBoard v-else-if="phase === 'study'" class="study-board" :fen="fen" />
      <ChessBoard v-else :fen="EMPTY_FEN" />
    </template>

    <div v-if="phase === 'study'" class="timer" :class="{ urgent: countdown.secondsLeft.value <= 3 }">
      <p class="secs wide desktop-only">{{ countdown.secondsLeft.value }} <small>seconds to look</small></p>
      <div class="track"><div class="left" :style="{ transform: `scaleX(${countdown.progress.value})` }" /></div>
    </div>
    <div v-else-if="phase === 'recall'" class="placed desktop-only">
      <p class="secs wide">{{ placedCount }} <small>of {{ pieceCount }} placed</small></p>
      <div class="track"><div class="left" :style="{ transform: `scaleX(${Math.min(1, placedCount / pieceCount)})` }" /></div>
    </div>
    <ResultSummary v-else-if="phase === 'result'" v-model:view="view" :result="result" />

    <template #fill>
      <template v-if="phase === 'study'">
        <div class="big-count mobile-only" :class="{ urgent: countdown.secondsLeft.value <= 3 }">
          <span class="big-n wide">{{ countdown.secondsLeft.value }}</span>
          <span class="big-sub">seconds to look at {{ pieceCount }} pieces</span>
        </div>
        <div class="armies desktop-only"><PieceTiles v-for="a in armies" :key="a.title" :title="a.title" :items="a.items" /></div>
      </template>
      <DiffList v-else-if="phase === 'result'" v-model:hover="hoverSquare" :result="result" :max="diffMax" />
      <div v-else-if="phase === 'recall'" id="palette-slot" class="palette-slot" />
      <div v-else class="before mobile-only"><slot name="ready" /></div>
    </template>

    <template #actions>
      <template v-if="phase === 'result'"><slot name="result-actions" /></template>
      <template v-else>
        <button v-if="musicSupported()" class="btn icon music" :class="{ on: playing }" :aria-pressed="playing" :aria-label="playing ? 'Turn the music off' : 'Play piano music'" :title="playing ? `Music on · ${trackTitle}` : 'Play piano music'" @click="toggleMusic"><Music /></button>
        <button v-if="phase !== 'ready'" class="btn icon" aria-label="Quit round" title="Quit round" @click="emit('abort')"><X /></button>
        <button
          v-if="phase === 'recall'"
          class="btn icon peek"
          :class="{ held: peeking }"
          aria-label="Hold to compare with the original"
          title="Hold to compare with the original"
          @pointerdown.prevent="peekStart"
          @pointerup="peekEnd"
          @pointercancel="peekEnd"
          @lostpointercapture="peekEnd"
          @keydown.space.enter.prevent="peeking = true"
          @keyup.space.enter="peekEnd"
          @blur="peekEnd"
          @contextmenu.prevent
        ><Eye /></button>
        <button v-if="phase === 'ready'" class="btn primary" @click="startStudy"><Play fill="currentColor" /> Reveal <kbd>space</kbd></button>
        <button v-else-if="phase === 'study'" class="btn primary" @click="beginRecall">I’ve got it <kbd>space</kbd></button>
        <button v-else class="btn primary check" @click="submit">
          Check <span class="count">{{ placedCount }}/{{ pieceCount }}</span> <kbd>{{ checkKey }}</kbd>
        </button>
      </template>
    </template>
  </PracticeLayout>
</template>

<style scoped>
/* the pieces come up together, not all of a sudden */
.study-board :deep(piece) {
  animation: appear 0.25s ease-out;
}
@keyframes appear {
  from {
    opacity: 0;
  }
}

.secs {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0 0 16px;
  font-size: 5rem;
  font-weight: 600;
  line-height: 0.85;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  color: var(--signal);
}
.secs small {
  font-size: 1rem;
  font-weight: 400;
  font-stretch: 100%;
  letter-spacing: 0;
  color: var(--text-soft);
}
.track {
  height: 4px;
  border-radius: 99px;
  background: var(--surface-3);
  overflow: hidden;
}
.left {
  height: 100%;
  background: var(--signal);
  transform-origin: left;
}
.placed .left {
  transition: transform 0.25s var(--settle);
}
.urgent .left {
  background: var(--bad);
}
.urgent .secs,
.urgent .big-n {
  color: var(--bad);
}

.armies {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-top: 6px;
}
.palette-slot {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
}
.mobile-only {
  display: none;
}

.music.on {
  color: var(--signal);
}
.peek {
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.btn.peek.held {
  background: var(--signal);
  color: var(--bg);
}

.check {
  padding: 0 0.9rem;
}
.count {
  display: none;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .mobile-only {
    display: flex;
  }
  .desktop-only {
    display: none;
  }
  .big-count {
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .big-n {
    font-size: clamp(2.4rem, 52cqh, 8rem);
    font-weight: 600;
    line-height: 0.9;
    font-variant-numeric: tabular-nums;
    color: var(--signal);
  }
  .big-sub {
    color: var(--text-soft);
    font-size: 0.94rem;
  }
  /* the level, and the stacks as high as there is room for */
  .before {
    flex: 1;
    min-height: 0;
    flex-direction: column;
    gap: 12px;
    padding: 6px 6px 0;
  }
  .before :slotted(.ready-bars) {
    flex: 1 1 0;
    min-height: 0;
    max-height: 15rem;
  }
  .count {
    display: inline;
  }
}
/* a low phone only has room for the words */
@media (max-width: 760px) and (max-height: 640px) {
  .before :slotted(.ready-bars) {
    display: none;
  }
}
</style>
