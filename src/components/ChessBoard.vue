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
})
const emit = defineEmits(['change'])

const el = ref(null)
let cg = null // not reactive on purpose

const autoShapes = () => props.ghosts.map((g) => ({ orig: g.key, piece: { ...g.piece, scale: 0.85 } }))

function mount() {
  cg?.destroy()
  cg = Chessground(el.value, {
    fen: props.fen,
    orientation: props.orientation,
    coordinates: props.coordinates,
    viewOnly: !props.editable,
    disableContextMenu: true,
    animation: { enabled: true, duration: 180 },
    highlight: { lastMove: false, check: false, custom: new Map(toRaw(props.highlights)) },
    movable: { free: true, color: props.editable ? 'both' : undefined, showDests: false },
    premovable: { enabled: false },
    draggable: { enabled: props.editable, showGhost: true, deleteOnDropOff: true },
    selectable: { enabled: props.editable },
    drawable: { enabled: false, visible: true, autoShapes: autoShapes() },
    events: { change: () => emit('change', cg.getFen()) },
  })
}

onMounted(mount)
onBeforeUnmount(() => cg?.destroy())

// viewonly can't be toggled through cg.set(), so rebuild
watch(() => props.editable, mount)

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
  () => [props.highlights, props.ghosts],
  () => cg?.set({ highlight: { custom: new Map(toRaw(props.highlights)) }, drawable: { autoShapes: autoShapes() } }),
  { deep: true },
)

defineExpose({
  api: () => cg,
  getFen: () => cg?.getFen() ?? EMPTY_FEN,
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
  border-radius: 6px;
  box-shadow:
    0 0 0 1px rgb(0 0 0 / 0.35),
    0 18px 40px -12px rgb(0 0 0 / 0.55);
  overflow: hidden;
}
.board {
  width: 100%;
  height: 100%;
}
</style>
