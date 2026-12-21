<script setup>
import { ref } from 'vue'
import ChessBoard from './ChessBoard.vue'
import PiecePalette from './PiecePalette.vue'
import { EMPTY_FEN } from '../lib/fen.js'

const fen = defineModel({ type: String, default: EMPTY_FEN })
defineProps({
  coordinates: { type: Boolean, default: true },
  paletteTarget: { type: String, default: null },
  paletteBig: { type: Boolean, default: false },
  redo: { type: Boolean, default: false },
  highlights: { type: Map, default: () => new Map() },
  ghosts: { type: Array, default: () => [] },
})
const emit = defineEmits(['redo'])

const board = ref(null)
const tool = ref('move')

const api = () => board.value?.api()
const sync = () => (fen.value = board.value.getFen())

function clear() {
  api()?.set({ fen: EMPTY_FEN })
  sync()
}

function parseTool(t) {
  const [color, role] = t.split('-')
  return role ? { color, role } : null
}

function pointerPos(e) {
  const p = e.touches?.[0] ?? e
  return [p.clientX, p.clientY]
}

// capture phase: runs before chessground so the stamp tool can take over clicks
function onBoardPress(e) {
  const cg = api()
  if (!cg) return
  const isRightClick = e.button === 2
  const stamp = parseTool(tool.value)
  if (!isRightClick && !stamp) return

  const key = cg.getKeyAtDomPos(pointerPos(e))
  if (!key) return
  e.preventDefault()
  e.stopPropagation()

  const existing = cg.state.pieces.get(key)
  let next
  if (isRightClick) next = undefined
  else if (existing && existing.role === stamp.role && existing.color === stamp.color) next = undefined
  else next = stamp

  cg.setPieces(new Map([[key, next]]))
  sync()
}

function onPaletteDrag(piece, e) {
  api()?.dragNewPiece(piece, e, true)
}

</script>

<template>
  <div class="editor">
    <div class="board-wrap" :class="{ 'tool-stamp': tool !== 'move' }" @mousedown.capture="onBoardPress" @touchstart.capture="onBoardPress">
      <ChessBoard ref="board" :fen="fen" editable :coordinates="coordinates" :highlights="highlights" :ghosts="ghosts" @change="(f) => (fen = f)" />
    </div>
    <Teleport defer :to="paletteTarget || 'body'" :disabled="!paletteTarget">
      <PiecePalette :tool="tool" :big="paletteBig" @pick="(t) => (tool = t)" :redo="redo" @drag="onPaletteDrag" @redo="emit('redo')" @clear="clear" />
    </Teleport>
  </div>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.board-wrap.tool-stamp :deep(cg-board) {
  cursor: crosshair;
}
</style>
