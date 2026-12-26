<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import ChessBoard from './ChessBoard.vue'
import PiecePalette from './PiecePalette.vue'
import { EMPTY_FEN, fenToPieces } from '../lib/fen.js'

const fen = defineModel({ type: String, default: EMPTY_FEN })
defineProps({
  coordinates: { type: Boolean, default: true },
  paletteTarget: { type: String, default: null },
  highlights: { type: Map, default: () => new Map() },
  ghosts: { type: Array, default: () => [] },
})

const board = ref(null)
const tool = ref('move')
const items = computed(() => [...fenToPieces(fen.value)].map(([key, piece]) => ({ key, piece })))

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

// capture phase: runs before chessground so the stamp tool can take over clicks.
// with a piece picked: left click puts that piece, right click puts the same kind in the other colour.
// touch has no right click, so a tap puts the picked piece. with no piece picked, right click erases
function onBoardPress(e) {
  const cg = api()
  if (!cg) return
  const isRightClick = e.button === 2
  const isTouch = e.type === 'touchstart'
  const picked = parseTool(tool.value)
  if (!isRightClick && !picked) return

  const key = cg.getKeyAtDomPos(pointerPos(e))
  if (!key) return
  e.preventDefault()
  e.stopPropagation()

  let stamp = null
  if (picked) stamp = isRightClick && !isTouch ? { color: picked.color === 'white' ? 'black' : 'white', role: picked.role } : picked

  const existing = cg.state.pieces.get(key)
  let next
  if (!stamp) next = undefined
  else if (existing && existing.role === stamp.role && existing.color === stamp.color) next = undefined
  else next = stamp

  cg.setPieces(new Map([[key, next]]))
  sync()
}

// a press only picks the piece. it is in the hand once the pointer has moved this many px
const DRAG = 5
let stopWaiting = null

function onPaletteDrag(piece, e) {
  stopWaiting?.()
  const [x, y] = pointerPos(e)
  const waiting = new AbortController()
  stopWaiting = () => waiting.abort()
  const on = (type, fn) => document.addEventListener(type, fn, { signal: waiting.signal, passive: true })
  const onMove = (move) => {
    const [mx, my] = pointerPos(move)
    if (Math.hypot(mx - x, my - y) < DRAG) return
    stopWaiting()
    api()?.dragNewPiece(piece, move, true)
  }
  for (const type of ['mousemove', 'touchmove']) on(type, onMove)
  for (const type of ['mouseup', 'touchend', 'touchcancel']) on(type, stopWaiting)
}
onBeforeUnmount(() => stopWaiting?.())

defineExpose({ clear })
</script>

<template>
  <div class="editor">
    <div class="board-wrap" :class="{ 'tool-stamp': tool !== 'move' }" @mousedown.capture="onBoardPress" @touchstart.capture="onBoardPress">
      <ChessBoard ref="board" :fen="fen" editable :coordinates="coordinates" :highlights="highlights" :ghosts="ghosts" @change="(f) => (fen = f)" />
    </div>
    <Teleport defer :to="paletteTarget || 'body'" :disabled="!paletteTarget">
      <PiecePalette :tool="tool" :items="items" @pick="(t) => (tool = t)" @drag="onPaletteDrag" />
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
