<script setup>
import { ref, inject, watch } from 'vue'
import { useElementSize, useMediaQuery, onKeyStroke } from '@vueuse/core'
import { sheetOpen } from '../composables/useSheet.js'

const props = defineProps({
  focus: { type: Boolean, default: false },
  fillMin: { type: Number, default: 0 },
})

const isPhone = useMediaQuery('(max-width: 760px), (max-aspect-ratio: 4/5)')
const menuLabel = inject('menuLabel', null)
const close = () => (sheetOpen.value = false)
watch(isPhone, (p) => !p && close())
watch(() => props.focus, (f) => f && close(), { immediate: true })
onKeyStroke('Escape', close)

// drag down to dismiss. a drag only starts past a small threshold, so taps still work
const dragY = ref(0)
const dragging = ref(false)
let start = null
function onDown(e) {
  if (!sheetOpen.value) return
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
  <div class="layout" :class="{ focus }">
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
      <button v-if="isPhone && !focus" class="btn menu-btn" aria-label="Mode and settings" @click="sheetOpen = true">
        <span v-if="menuLabel">{{ menuLabel.text }}</span>
      </button>
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.layout {
  --panel-w: 340px;
  --pad: 20px;
  height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, calc(100dvh - 2 * var(--pad))) var(--panel-w);
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  grid-template-areas:
    'board head'
    'board body'
    'board fill'
    'board actions';
  justify-content: center;
  gap: 16px 24px;
  padding: var(--pad);
}
.stage {
  display: contents;
}
.head {
  grid-area: head;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.board-area {
  grid-area: board;
  container-type: size;
  min-width: 0;
  min-height: 0;
  display: grid;
  place-items: center;
}
.board-box {
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
}
.body {
  grid-area: body;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.fill {
  grid-area: fill;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.actions {
  grid-area: actions;
  display: flex;
  gap: 8px;
}
.actions :deep(.btn:not(.icon)) {
  flex: 1;
}
.grab,
.menu-btn {
  display: none;
}

@media (max-width: 760px), (max-aspect-ratio: 4/5) {
  .layout {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom));
  }
  .head {
    gap: 8px;
  }
  .stage {
    flex: 1 1 0;
    min-height: 0;
    container-type: size;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .board-area {
    container-type: normal;
    display: block;
  }
  /* full width unless the height left after the body is smaller */
  .board-box {
    width: min(100cqw, calc(100cqh - var(--body-h) - var(--fill-min) - 20px));
    margin: 0 auto;
  }
  .body {
    flex: none;
    gap: 8px;
  }
  .fill {
    flex: 1 1 0;
    min-height: var(--fill-min);
    overflow: hidden;
    container-type: size;
  }
  .fill:empty {
    display: none;
  }
  .actions :deep(.btn) {
    height: 3.2rem;
    font-size: 1rem;
  }
  .actions :deep(.btn.icon) {
    width: 3.2rem;
  }
  .head {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    gap: 12px;
    padding: 10px 14px calc(18px + env(safe-area-inset-bottom));
    border-radius: 20px 20px 0 0;
    background: var(--surface-1);
    border-top: 1px solid var(--line);
    box-shadow: 0 -12px 40px -8px rgb(0 0 0 / 0.7);
    transform: translateY(105%);
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .head.open {
    transform: none;
  }
  .head {
    touch-action: none;
  }
  .head.dragging {
    transition: none;
  }
  .grab {
    display: block;
    width: 40px;
    height: 4px;
    margin: 0 auto 4px;
    border-radius: 99px;
    background: var(--surface-4);
  }
  .actions .menu-btn {
    display: inline-flex;
    flex: none;
    gap: 6px;
    padding: 0 14px;
    max-width: 48%;
    font-size: 0.92rem;
    white-space: nowrap;
  }
  .menu-btn span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .menu-btn .chev {
    color: var(--text-dim);
    flex: none;
  }
}
</style>
