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
  <div class="layout" :class="{ focus }">
    <Transition name="scrim">
      <div v-if="isPhone && sheetOpen" class="scrim" aria-hidden="true" @pointerdown="close" />
    </Transition>
    <div class="stage" :style="{ '--body-h': `${bodyHeight}px`, '--fill-min': `${fillMin}px` }">
      <section class="board-area">
        <div class="board-box"><slot name="board" /></div>
      </section>
      <div ref="body" class="body"><slot /></div>
      <div class="fill"><slot name="fill" /></div>
    </div>
    <div class="actions">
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
      <button v-if="isPhone && !focus" class="btn menu-btn" aria-label="Mode and settings" :aria-expanded="sheetOpen" @click="sheetOpen = !sheetOpen">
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
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-areas:
    'board body'
    'board fill'
    'board actions';
  justify-content: center;
  gap: 0 24px;
  padding: var(--pad);
}
.stage {
  display: contents;
}
/* a running round has nothing else on screen */
.layout.focus .head {
  display: none;
}
/* mode and settings: on desktop they sit right above the buttons. on phones they live in a bottom sheet */
.head {
  order: -1;
  flex: 1 1 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 4px;
}
.scrim {
  position: fixed;
  inset: 0;
  z-index: 55;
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
  margin-bottom: 16px;
}
/* an empty body takes no room, so the panel starts at the top edge */
.body:empty {
  display: none;
}
.fill {
  grid-area: fill;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
  overflow-y: auto;
  scrollbar-width: thin;
}
.actions {
  grid-area: actions;
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.actions :deep(.btn:not(.icon)) {
  flex: 1;
}
.grab {
  display: none;
}
.actions .menu-btn {
  flex: none;
  gap: 6px;
  padding: 0 14px;
  max-width: 48%;
  white-space: nowrap;
}
.actions .menu-btn span {
  overflow: hidden;
  text-overflow: ellipsis;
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
  .body,
  .fill {
    margin-bottom: 0;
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
    overflow-y: auto;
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
    order: 0;
    flex: none;
    margin: 0;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    background: var(--surface-1);
    border: 1px solid var(--surface-4);
    opacity: 1;
    visibility: visible;
    gap: 12px;
    padding: 10px 14px calc(18px + env(safe-area-inset-bottom));
    border-radius: 20px 20px 0 0;
    border-width: 1px 0 0;
    box-shadow: 0 -12px 40px -8px rgb(0 0 0 / 0.7);
    opacity: 1;
    visibility: visible;
    transform: translateY(105%);
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .head.open {
    transform: none;
  }
  .scrim {
    background: rgb(0 0 0 / 0.5);
  }
  .scrim-enter-active,
  .scrim-leave-active {
    transition: opacity 0.2s;
  }
  .scrim-enter-from,
  .scrim-leave-to {
    opacity: 0;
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
}
</style>
