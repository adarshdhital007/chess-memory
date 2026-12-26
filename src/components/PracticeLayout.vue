<script setup>
import { ref, inject, watch } from 'vue'
import { useElementSize, useMediaQuery, onKeyStroke } from '@vueuse/core'
import { sheetOpen } from '../composables/useSheet.js'

const props = defineProps({
  focus: { type: Boolean, default: false },
  fillMin: { type: Number, default: 0 },
  tall: { type: Boolean, default: false }, // the settings have the whole panel
})

const isPhone = useMediaQuery('(max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5)')
const menuLabel = inject('menuLabel', null)
const close = () => (sheetOpen.value = false)
watch(() => props.focus, (f) => f && close(), { immediate: true })
onKeyStroke('Escape', close)

// drag down to dismiss. a drag only starts past a small threshold, so taps still work
const dragY = ref(0)
const dragging = ref(false)
let start = null
function onDown(e) {
  if (!isPhone.value || !sheetOpen.value) return
  start = { y: e.clientY, t: performance.now(), id: e.pointerId }
}
function onMove(e) {
  if (!start || e.pointerId !== start.id) return
  const dy = e.clientY - start.y
  if (!dragging.value && dy > 8) {
    dragging.value = true
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  if (dragging.value) dragY.value = Math.max(0, dy)
}
function onUp(e) {
  if (!start) return
  const dy = dragY.value
  const speed = dy / Math.max(1, performance.now() - start.t)
  if (dragging.value && (dy > 80 || speed > 0.5)) close()
  start = null
  dragY.value = 0
  // swallow the click that follows a drag
  if (dragging.value) setTimeout(() => (dragging.value = false))
}
function onClickCapture(e) {
  if (dragging.value) {
    e.stopPropagation()
    e.preventDefault()
  }
}

const body = ref(null)
const { height: bodyHeight } = useElementSize(body, undefined, { box: 'border-box' })
</script>

<template>
  <div class="layout" :class="{ focus, tall }">
    <div class="map" aria-hidden="true"><span class="lines" /><span class="signal" /></div>
    <div class="card" aria-hidden="true" />
    <Transition name="scrim">
      <div v-if="isPhone && sheetOpen" class="scrim" aria-hidden="true" @pointerdown="close" />
    </Transition>
    <div
      class="head"
      :class="{ open: sheetOpen, dragging }"
      :style="isPhone && dragY ? { transform: `translateY(${dragY}px)` } : null"
      :inert="(isPhone && !sheetOpen) || undefined"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @click.capture="onClickCapture"
    >
      <span class="grab" aria-hidden="true" />
      <slot name="header" />
    </div>
    <div class="stage" :style="{ '--body-h': `${bodyHeight}px`, '--fill-min': `${fillMin}px` }">
      <section class="board-area">
        <div class="board-box"><slot name="board" /></div>
      </section>
      <div ref="body" class="body"><slot /></div>
      <div class="fill"><slot name="fill" /></div>
    </div>
    <div class="actions">
      <button v-if="isPhone && !focus" class="btn menu-btn" aria-label="Mode and settings" :aria-expanded="sheetOpen" @click="sheetOpen = !sheetOpen">
        <span v-if="menuLabel">{{ menuLabel.text }}</span>
      </button>
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
/* one card: the board on the left, and everything else in the panel beside it */
.layout {
  --pad: 22px;
  --in: 1.5rem;
  --panel-w: clamp(23rem, 34vw, 25rem);
  /* whole px for each square, so the board fills its side of the card exactly */
  --board: round(down, min(100dvh - 2 * var(--pad) - 2px, 100vw - 2 * var(--pad) - var(--panel-w) - 2px), 8px);
  position: relative;
  isolation: isolate;
  height: 100dvh;
  padding-block: calc((100dvh - var(--board)) / 2);
  display: grid;
  grid-template-columns: var(--board) var(--panel-w);
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  grid-template-areas:
    'board head'
    'board body'
    'board fill'
    'board actions';
  justify-content: center;
}
.card {
  grid-area: 1 / 1 / -1 / -1;
  z-index: -1;
  margin: -1px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface-1);
}
/* the contour map of adarshdhital.me, quiet behind the card */
.map,
.map span {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}
.map {
  mask-image: linear-gradient(to bottom, #000, rgb(0 0 0 / 0.35) 55%, transparent 90%);
}
.map .lines {
  background: var(--text-dim);
  opacity: 0.32;
  mask: url('../assets/map/lines.svg') -240px -330px / 1600px 1200px;
}
.map .signal {
  background: var(--signal);
  opacity: 0.6;
  mask: url('../assets/map/signal.svg') -240px -330px / 1600px 1200px;
}
.stage {
  display: contents;
}
/* a running round has nothing else on screen */
.layout.focus .head {
  display: none;
}
/* mode and settings: on desktop at the top of the panel. on phones they live in a bottom sheet */
.head {
  grid-area: head;
  position: relative;
  z-index: 4;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  margin: calc(var(--in) - 0.4rem) var(--in) 1.5rem;
}
.layout.tall .head {
  grid-row: 1 / 4;
  margin-bottom: 1.1rem;
}
/* above the panel, so a piece dragged from the palette is seen on its whole way */
.board-area {
  grid-area: board;
  position: relative;
  z-index: 3;
  min-width: 0;
  min-height: 0;
  /* as round as the card on its outer side */
  --round-tl: 9px;
  --round-bl: 9px;
}
.board-box {
  aspect-ratio: 1;
}
.body {
  grid-area: body;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin: 0 var(--in) 1.5rem;
}
.layout.focus .body {
  margin-top: var(--in);
}
/* an empty body takes no room */
.body:empty {
  display: none;
}
.fill {
  grid-area: fill;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin: 0 var(--in) 1.1rem calc(var(--in) - 8px);
  /* the drawings of the pieces reach a little to the left of the text, and must not be cut there */
  padding-left: 8px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--surface-3) transparent;
}
.actions {
  grid-area: actions;
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0 var(--in) var(--in);
}
.grab {
  display: none;
}

@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  /* phones: the board from edge to edge, everything else under it */
  .layout {
    --in: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: env(safe-area-inset-top) 0 calc(14px + env(safe-area-inset-bottom));
  }
  .card {
    display: none;
  }
  /* only at the foot, never behind the pieces */
  .map {
    mask-image: linear-gradient(to top, rgb(0 0 0 / 0.6), transparent 22%);
  }
  .body,
  .layout.focus .body,
  .actions {
    margin: 0 var(--in);
  }
  .fill {
    margin: 0 var(--in) 0 calc(var(--in) - 8px);
  }
  .stage {
    flex: 1 1 0;
    min-height: 0;
    container-type: size;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .board-area {
    --round-tl: 0;
    --round-bl: 0;
  }
  /* full width unless the height left after the body is smaller */
  .board-box {
    width: min(100cqw, calc(100cqh - var(--body-h) - var(--fill-min) - 28px));
    margin: 0 auto;
  }
  .body {
    flex: none;
    gap: 8px;
  }
  .fill {
    flex: 1 1 0;
    min-height: var(--fill-min);
    overflow-y: auto;
    container-type: size;
  }
  .fill:empty {
    display: none;
  }
  .actions {
    z-index: 4;
    gap: 8px;
  }
  .actions :deep(.btn) {
    height: 3.2rem;
    font-size: 1rem;
  }
  .actions :deep(.btn:not(.icon)) {
    flex: 1;
  }
  .actions :deep(.btn.icon) {
    width: 3.2rem;
  }
  .actions .menu-btn {
    flex: none;
    padding: 0 18px;
    max-width: 48%;
  }
  .actions .menu-btn span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* only its sign, so all of the buttons fit in one row and the board stays large */
  .actions :deep(.btn.round-on-phone) {
    flex: none;
    width: 3.2rem;
    padding: 0;
  }
  .actions :deep(.btn.round-on-phone span) {
    display: none;
  }
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 55;
    background: rgb(8 10 15 / 0.62);
  }
  .scrim-enter-active,
  .scrim-leave-active {
    transition: opacity 0.2s;
  }
  .scrim-enter-from,
  .scrim-leave-to {
    opacity: 0;
  }
  .head,
  .layout.tall .head {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    gap: 18px;
    margin: 0;
    padding: 10px 20px calc(18px + env(safe-area-inset-bottom));
    border-radius: 24px 24px 0 0;
    background: var(--surface-1);
    touch-action: none;
    transform: translateY(105%);
    transition: transform 0.32s var(--settle);
  }
  .layout .head.open {
    transform: none;
    box-shadow: 0 -16px 50px -10px rgb(0 0 0 / 0.7);
  }
  .layout .head.dragging {
    transition: none;
  }
  .grab {
    display: block;
    flex: none;
    width: 40px;
    height: 4px;
    margin: 0 auto -8px;
    border-radius: 99px;
    background: var(--surface-4);
  }
}
/* the smallest phones: all buttons still in one row */
@media (max-width: 350px) {
  .actions {
    gap: 6px;
  }
  .actions :deep(.btn) {
    height: 2.8rem;
    padding: 0 10px;
    font-size: 0.9rem;
  }
  .actions :deep(.btn.icon),
  .actions :deep(.btn.round-on-phone) {
    width: 2.8rem;
  }
}
/* a phone on its side */
@media (max-height: 480px) and (min-aspect-ratio: 4/5) {
  .layout {
    --pad: 12px;
    --in: 14px;
  }
  .head {
    gap: 8px;
    margin-bottom: 10px;
  }
  .layout.tall .head,
  .body,
  .fill {
    margin-bottom: 10px;
  }
}
</style>
