<script setup>
import { Play, X, Check, Eye } from '@lucide/vue'
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import PracticeLayout from './PracticeLayout.vue'
import ChessBoard from './ChessBoard.vue'
import BoardEditor from './BoardEditor.vue'
import PiecePalette from './PiecePalette.vue'
import ResultSummary from './ResultSummary.vue'
import DiffList from './DiffList.vue'
import { useWindowSize } from '@vueuse/core'
import { useCountdown } from '../composables/useCountdown.js'
import { comparePositions, STATUS } from '../lib/compare.js'
import { EMPTY_FEN, countPieces } from '../lib/fen.js'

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

// phones: height reserved under the board. short screens favour the board
const { height: viewportH } = useWindowSize()
const mistakeCount = computed(() => (result.value ? result.value.squares.filter((s) => s.status !== STATUS.correct).length : 0))
const diffRows = computed(() => (viewportH.value >= 800 ? 3 : viewportH.value >= 700 ? 2 : 1))
const diffMax = computed(() => diffRows.value * 3)
const fillMin = computed(() => {
  if (phase.value === 'study') return 72
  if (phase.value === 'recall') return 124
  if (phase.value === 'result') {
    if (!mistakeCount.value) return 36
    const rows = Math.min(diffRows.value, Math.ceil(mistakeCount.value / 3))
    return rows * 40 + (rows - 1) * 6 + 4
  }
  return 0
})

function setPhase(p) {
  peeking.value = false
  phase.value = p
  emit('phase', p)
}

function startStudy() {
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
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
})

</script>

<template>
  <PracticeLayout :focus="phase === 'study' || phase === 'recall'" :fill-min="fillMin">
    <template #header><slot name="header" /></template>

    <template #board>
      <BoardEditor v-if="phase === 'recall'" v-model="attempt" palette-target="#palette-slot" palette-big redo :highlights="peekBoard.highlights" :ghosts="peekBoard.ghosts" @redo="emit('redo')" />
      <ChessBoard v-else-if="phase === 'result'" :fen="resultBoard.fen" :highlights="resultBoard.highlights" :ghosts="resultBoard.ghosts" />
      <div v-else class="study-board">
        <!-- empty until revealed: a blurred position would leak silhouettes -->
        <ChessBoard :fen="phase === 'ready' ? EMPTY_FEN : fen" />
        <Transition name="fade">
          <button v-if="phase === 'ready'" class="veil" aria-label="Reveal position" @click="startStudy">
            <span class="veil-play"><Play :size="26" fill="currentColor" /></span>
          </button>
        </Transition>
      </div>
    </template>

    <div v-if="phase === 'study'" class="timer" :class="{ urgent: countdown.secondsLeft.value <= 3 }">
      <span class="label">Memorize</span>
      <div class="timer-row">
        <span class="secs">{{ countdown.secondsLeft.value }}<small>s</small></span>
        <span class="meta">{{ pieceCount }} pieces</span>
      </div>
      <div class="track"><div class="fill" :style="{ transform: `scaleX(${countdown.progress.value})` }" /></div>
    </div>
    <ResultSummary v-else-if="phase === 'result'" v-model:view="view" :result="result" />

    <template #fill>
      <div v-if="phase === 'study'" class="big-count mobile-only" :class="{ urgent: countdown.secondsLeft.value <= 3 }">
        <span class="big-n">{{ countdown.secondsLeft.value }}</span>
        <span class="big-sub">seconds · {{ pieceCount }} pieces</span>
      </div>

      <DiffList v-else-if="phase === 'result'" v-model:hover="hoverSquare" :result="result" :max="diffMax" />

      <div v-if="phase !== 'result'" id="palette-slot" class="palette-slot" :class="{ 'desktop-only': phase === 'study' }">
        <PiecePalette v-if="phase !== 'recall'" big disabled redo />
      </div>
    </template>

    <template #actions>
      <template v-if="phase === 'result'"><slot name="result-actions" /></template>
      <template v-else>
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
        <button v-if="phase === 'ready'" class="btn primary" @click="startStudy"><Play fill="currentColor" /> Reveal <kbd>Space</kbd></button>
        <button v-else-if="phase === 'study'" class="btn primary" @click="beginRecall">I’ve got it <kbd>Space</kbd></button>
        <button v-else class="btn primary" @click="submit">
          <Check /> Check <span class="count">{{ placedCount }}/{{ pieceCount }}</span> <kbd>⌘ Enter</kbd>
        </button>
      </template>
    </template>
  </PracticeLayout>
</template>

<style scoped>
.study-board {
  position: relative;
}
.veil {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border-radius: 6px;
  background: rgb(20 20 20 / 0.62);
  color: var(--text-dim);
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

.big-count {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.big-n {
  font-size: clamp(2.2rem, 55cqh, 7rem);
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.big-sub {
  color: var(--text-dim);
  font-size: 0.85rem;
}
.big-count.urgent .big-n {
  color: var(--bad);
}

.mobile-only {
  display: none;
}
.palette-slot {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
}

.timer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  border-radius: 12px;
  background: var(--surface-2);
}
.label {
  font-size: 0.62rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-dim);
  font-weight: 700;
}
.timer-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.secs {
  font-size: 3.4rem;
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}
.secs small {
  margin-left: 4px;
  font-size: 1.1rem;
  letter-spacing: 0;
  color: var(--text-dim);
}
.meta {
  margin-left: auto;
  font-size: 0.75rem;
  color: var(--text-dim);
}
.track {
  height: 6px;
  border-radius: 99px;
  background: var(--surface-3);
  overflow: hidden;
}
.fill {
  height: 100%;
  background: var(--accent);
  transform-origin: left;
}
.urgent .fill {
  background: var(--bad);
}
.urgent .secs {
  color: var(--bad);
}

.peek {
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.peek.held {
  background: var(--accent);
  color: var(--accent-ink);
}

.count {
  display: none;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}

.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 760px), (max-aspect-ratio: 4/5) {
  .mobile-only {
    display: flex;
  }
  .desktop-only {
    display: none;
  }
  /* phones show the big count below the board, so only the bar remains */
  .timer {
    padding: 0;
    background: none;
  }
  .label,
  .timer-row {
    display: none;
  }
  .count {
    display: inline;
  }
}
</style>
