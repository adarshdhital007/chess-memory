<script setup>
import { ref, watch, onMounted, onBeforeUnmount, toRaw } from 'vue'
import { Chessground } from '@lichess-org/chessground'
import { EMPTY_FEN } from '../lib/fen.js'

const props = defineProps({
  fen: { type: String, default: EMPTY_FEN },
  editable: { type: Boolean, default: false },
  coordinates: { type: Boolean, default: true },
  orientation: { type: String, default: 'white' },
  highlights: { type: Map, default: () => new Map() },
  ghosts: { type: Array, default: () => [] },
  // a real game: { color, turnColor, dests: Map, lastMove, check }. Only legal moves can be made.
  play: { type: Object, default: null },
  // arrows drawn by the program: [{ orig, dest, brush }]
  arrows: { type: Array, default: () => [] },
})
const emit = defineEmits(['change', 'move'])

const el = ref(null)
let cg = null // not reactive on purpose

const autoShapes = () => [
  ...props.ghosts.map((g) => ({ orig: g.key, piece: { ...g.piece, scale: 0.85 } })),
  ...props.arrows.map((a) => ({ orig: a.orig, dest: a.dest, brush: a.brush ?? 'green' })),
]

// a highlight on a corner square is told which corner it is in, to be as round as the board there
const CORNERS = { a8: 'cm-tl', a1: 'cm-bl' }
const FLIPPED = { h1: 'cm-tl', h8: 'cm-bl' }
function customSquares() {
  const corners = props.orientation === 'white' ? CORNERS : FLIPPED
  return new Map([...toRaw(props.highlights)].map(([key, name]) => [key, corners[key] ? `${name} ${corners[key]}` : name]))
}

function playConfig() {
  const p = props.play
  return {
    turnColor: p.turnColor,
    lastMove: p.lastMove,
    check: p.check,
    // `after` also fires when a premove is played, with metadata.premove
    movable: { free: false, color: p.color, dests: new Map(toRaw(p.dests)), showDests: true, events: { after: (orig, dest) => emit('move', orig, dest) } },
  }
}

function mount() {
  cg?.destroy()
  if (props.play) {
    cg = Chessground(el.value, {
      fen: props.fen,
      orientation: props.orientation,
      coordinates: props.coordinates,
      disableContextMenu: true,
      animation: { enabled: true, duration: 180 },
      highlight: { lastMove: true, check: true },
      // as on Lichess: premoves while the engine thinks, and right-click drag to draw arrows and circles
      premovable: { enabled: true, showDests: true, castle: true },
      draggable: { enabled: true, showGhost: true },
      selectable: { enabled: true },
      drawable: { enabled: true, visible: true, autoShapes: autoShapes() },
      ...playConfig(),
    })
    return
  }
  cg = Chessground(el.value, {
    fen: props.fen,
    orientation: props.orientation,
    coordinates: props.coordinates,
    viewOnly: !props.editable,
    disableContextMenu: true,
    // a piece that is put on the board is there at once
    animation: { enabled: !props.editable, duration: 180 },
    highlight: { lastMove: false, check: false, custom: customSquares() },
    movable: { free: true, color: props.editable ? 'both' : undefined, showDests: false },
    premovable: { enabled: false },
    draggable: { enabled: props.editable, showGhost: true, deleteOnDropOff: true },
    selectable: { enabled: props.editable },
    drawable: { enabled: false, visible: true, autoShapes: autoShapes() },
    events: { change: () => emit('change', cg.getFen()) },
  })
}

// chessground caches its bounds; when the layout settles or the board resizes they go stale and clicks
// land on the wrong square, so redraw whenever the board's box changes
let resize = null
onMounted(() => {
  mount()
  resize = new ResizeObserver(() => cg?.redrawAll())
  resize.observe(el.value)
})
onBeforeUnmount(() => {
  resize?.disconnect()
  cg?.destroy()
})

// viewonly can't be toggled through cg.set(), so rebuild
// (two sources, compared one by one: a getter returning a new array would fire on every change of play)
watch([() => props.editable, () => !!props.play], mount)

// a game moves on: the position, whose turn, and the legal moves
watch(
  () => props.play,
  () => {
    if (!props.play || !cg) return
    cg.set({ fen: props.fen, ...playConfig() })
    // it's your move again: a premove made while the engine thought is played now, if it's still legal
    if (!props.play.color) cg.cancelPremove()
    else if (props.play.dests.size) cg.playPremove()
  },
  { deep: true },
)

watch(
  () => props.fen,
  (fen) => {
    if (cg && fen !== cg.getFen()) cg.set({ fen })
  },
)
watch(
  () => [props.coordinates, props.orientation],
  () => cg?.set({ coordinates: props.coordinates, orientation: props.orientation }),
)
watch(
  () => [props.highlights, props.ghosts, props.arrows],
  () => cg?.set({ highlight: { custom: customSquares() }, drawable: { autoShapes: autoShapes() } }),
  { deep: true },
)

defineExpose({
  api: () => cg,
  getFen: () => cg?.getFen() ?? EMPTY_FEN,
  cancelPremove: () => cg?.cancelPremove(),
})
</script>

<template>
  <div class="board-frame">
    <div ref="el" class="board" />
  </div>
</template>

<style scoped>
.board-frame {
  width: 100%;
  aspect-ratio: 1;
}
.board {
  width: 100%;
  height: 100%;
}
</style>
