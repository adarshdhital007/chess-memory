<script setup>
import { X, Eye, Music } from '@lucide/vue'
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import PracticeLayout from './PracticeLayout.vue'
import ChessBoard from './ChessBoard.vue'
import BoardEditor from './BoardEditor.vue'
import PiecePalette from './PiecePalette.vue'
import ResultSummary from './ResultSummary.vue'
import DiffList from './DiffList.vue'
import PieceTable from './PieceTable.vue'
import EditButtons from './EditButtons.vue'
import { useMediaQuery, useWindowSize } from '@vueuse/core'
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
const editor = ref(null)
const result = ref(null)
const view = ref('mine')
const hoverSquare = ref(null)
const peeking = ref(false) // eye button held: show a live diff on the recall board

const isPhone = useMediaQuery('(max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5)')
const pieceCount = computed(() => countPieces(props.fen))
const placedCount = computed(() => countPieces(attempt.value))
const countdown = useCountdown(() => beginRecall())

const onBoard = computed(() => [...fenToPieces(props.fen)].map(([key, piece]) => ({ key, piece })))
const checkKey = /Mac|iPhone|iPad/.test(navigator.platform) ? 'cmd + enter' : 'ctrl + enter'

// phones: height reserved under the board. short screens favour the board
const { width: viewportW, height: viewportH } = useWindowSize()
const mistakeCount = computed(() => (result.value ? result.value.squares.filter((s) => s.status !== STATUS.correct).length : 0))
// what is left under a board as wide as the phone, the result and the buttons
const room = computed(() => viewportH.value - viewportW.value - 220)
const hasTable = computed(() => (isPhone.value ? room.value >= 220 : viewportH.value >= 480))
const diffRows = computed(() => (isPhone.value ? Math.min(3, Math.max(1, Math.floor(room.value / 50))) : 2))
const fillMin = computed(() => {
  if (phase.value === 'study') return 72
  if (phase.value === 'recall' || phase.value === 'ready') return 124
  if (phase.value === 'result') {
    if (hasTable.value) return 220
    if (!mistakeCount.value) return 24
    const rows = Math.min(diffRows.value, Math.ceil(mistakeCount.value / 4))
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
      <BoardEditor v-if="phase === 'recall'" ref="editor" v-model="attempt" palette-target="#palette-slot" :highlights="peekBoard.highlights" :ghosts="peekBoard.ghosts" />
      <ChessBoard v-else-if="phase === 'result'" :fen="resultBoard.fen" :highlights="resultBoard.highlights" :ghosts="resultBoard.ghosts" />
      <ChessBoard v-else-if="phase === 'study'" class="study-board" :fen="fen" />
      <ChessBoard v-else :fen="EMPTY_FEN" />
    </template>

    <p v-if="phase === 'study' && !isPhone" class="big wide" :class="{ urgent: countdown.secondsLeft.value <= 3 }">{{ countdown.secondsLeft.value }} <small>seconds to look</small></p>
    <p v-else-if="phase === 'recall' && !isPhone" class="big wide">{{ placedCount }} <small>of {{ pieceCount }} placed</small></p>
    <ResultSummary v-else-if="phase === 'result'" v-model:view="view" :result="result" />

    <template #fill>
      <template v-if="phase === 'study'">
        <p v-if="isPhone" class="big middle wide" :class="{ urgent: countdown.secondsLeft.value <= 3 }">{{ countdown.secondsLeft.value }} <small>seconds to look at {{ pieceCount }} pieces</small></p>
        <PieceTable v-else :items="onBoard" />
      </template>
      <DiffList v-else-if="phase === 'result'" v-model:hover="hoverSquare" :result="result" :max="hasTable ? 0 : diffRows * 4" />
      <template v-else-if="phase === 'recall'">
        <div id="palette-slot" class="palette-slot" />
        <EditButtons v-if="isPhone" @redo="emit('redo')" @clear="editor.clear()" />
      </template>
      <slot v-else-if="isPhone" name="ready" />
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
        <button v-if="phase === 'ready'" class="btn primary" title="Space" @click="startStudy">Reveal</button>
        <button v-else-if="phase === 'study'" class="btn primary" title="Space" @click="beginRecall">I’ve got it</button>
        <button v-else class="btn primary" :title="checkKey" @click="submit">Check <span v-if="isPhone" class="count">{{ placedCount }}/{{ pieceCount }}</span></button>
        <EditButtons v-if="phase === 'recall' && !isPhone" @redo="emit('redo')" @clear="editor.clear()" />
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

.big {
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
.big small {
  font-size: 1rem;
  font-weight: 400;
  font-stretch: 100%;
  letter-spacing: 0;
  color: var(--text-soft);
}
.urgent {
  color: var(--bad);
}
/* phones: in the middle of the room under the board */
.middle {
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  font-size: clamp(2.6rem, 48cqh, 7.5rem);
}
.palette-slot {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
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
  border-color: transparent;
  background: var(--signal);
  color: var(--bg);
}
.count {
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}
</style>
