<script setup>
import { ChevronDown } from '@lucide/vue'
import { ref, computed, inject, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { onClickOutside, onKeyStroke, useMediaQuery } from '@vueuse/core'
import MemorySettings from './MemorySettings.vue'
import { getLevel } from '../data/levels.js'
import { prefs } from '../composables/usePrefs.js'
import { thumb } from '../composables/useTabThumb.js'

const mode = defineModel({ type: String, required: true })
const seconds = defineModel('seconds', { type: Number, default: 0 })
defineProps({
  caption: { type: String, default: '' },
  folded: { type: Boolean, default: false }, // the memory settings are one line, which opens over the panel
})

const chess = inject('chess', false) // the Play tab only shows at /chess
const isPhone = useMediaQuery('(max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5)')
const isCoords = computed(() => mode.value === 'coords')
const isPlay = computed(() => mode.value === 'play')
const isMemory = computed(() => !isCoords.value && !isPlay.value)
const levelName = computed(() => getLevel(mode.value)?.name ?? 'Your own')

const isOpen = ref(false)
const root = ref(null)
onClickOutside(root, () => (isOpen.value = false))
onKeyStroke('Escape', () => (isOpen.value = false))

// the line is one box that slides under the active tab
const tabsEl = ref(null)
const measure = () => {
  const btn = tabsEl.value?.querySelector('button.on')
  if (btn) thumb.value = { left: btn.offsetLeft, width: btn.offsetWidth }
}
watch([mode, () => chess], () => nextTick(measure))
onMounted(() => {
  // first paint at the old spot, then move: that is what makes it slide
  if (thumb.value.width) requestAnimationFrame(() => requestAnimationFrame(measure))
  else measure()
  // the names are wider once their font is there
  document.fonts?.ready.then(measure)
  window.addEventListener('resize', measure)
})
onBeforeUnmount(() => window.removeEventListener('resize', measure))

function setTab(tab) {
  if (isMemory.value) prefs.value.lastMemoryMode = mode.value
  if (tab === 'coords' || tab === 'play') mode.value = tab
  else if (!isMemory.value) mode.value = /^([1-6]|custom)$/.test(prefs.value.lastMemoryMode) ? prefs.value.lastMemoryMode : '1' // an old saved 'daily' falls back to level 1
}
</script>

<template>
  <div v-if="!chess" ref="tabsEl" class="tabs" role="tablist" aria-label="Trainer">
    <button role="tab" :aria-selected="isMemory" :class="{ on: isMemory }" @click="setTab('memory')">Memory</button>
    <button role="tab" :aria-selected="isCoords" :class="{ on: isCoords }" @click="setTab('coords')">Coordinates</button>
    <button v-if="chess" role="tab" :aria-selected="isPlay" :class="{ on: isPlay }" @click="setTab('play')">Play</button>
    <span class="thumb" aria-hidden="true" :style="{ transform: `translateX(${thumb.left}px) scaleX(${thumb.width / 100})` }" />
  </div>

  <template v-if="isMemory && !chess">
    <div v-if="folded && !isPhone" ref="root" class="fold">
      <button class="line" :class="{ open: isOpen }" :aria-expanded="isOpen" aria-label="Level and study time" @click="isOpen = !isOpen">
        <span class="name">{{ levelName }}</span>
        <span class="time">{{ seconds }} seconds</span>
        <ChevronDown :size="16" class="chev" />
      </button>
      <Transition name="pop">
        <div v-if="isOpen" class="sheet"><MemorySettings v-model:mode="mode" v-model:seconds="seconds" /></div>
      </Transition>
    </div>
    <MemorySettings v-else v-model:mode="mode" v-model:seconds="seconds" />
  </template>
  <div v-else class="row">
    <span class="caption">{{ caption }}</span>
    <slot name="control" />
  </div>
</template>

<style scoped>
.tabs {
  position: relative;
  flex: none;
  display: flex;
  gap: 22px;
  border-bottom: 1px solid var(--line);
}
.thumb {
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 100px;
  height: 2px;
  background: var(--signal);
  transform-origin: left;
  transition: transform 0.32s var(--settle);
}
.tabs button {
  height: 2.6rem;
  padding: 0 0 0.35rem;
  font-weight: 600;
  font-size: 1.05rem;
  color: var(--text-dim);
  transition: color 0.15s;
}
.tabs button:hover,
.tabs button:focus-visible,
.tabs button.on {
  color: var(--text);
}

.fold {
  position: relative;
}
.line {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 2rem;
  padding: 0;
  font-size: 0.98rem;
  color: var(--text-soft);
  transition: color 0.15s;
}
.line:hover,
.line:focus-visible {
  color: var(--text);
}
.name {
  font-weight: 600;
  color: var(--text);
}
.time {
  margin-right: auto;
  font-variant-numeric: tabular-nums;
}
.chev {
  transition: transform 0.2s var(--settle);
}
.open .chev {
  transform: rotate(180deg);
}
.sheet {
  position: absolute;
  z-index: 100;
  top: calc(100% + 8px);
  left: -16px;
  right: -8px;
  display: flex;
  height: 21rem;
  padding: 18px 16px 16px;
  border-radius: 18px;
  background: var(--surface-1);
  box-shadow:
    0 0 0 1px var(--line),
    0 24px 60px -12px rgb(0 0 0 / 0.8);
}
.pop-enter-active,
.pop-leave-active {
  transition:
    opacity 0.15s,
    transform 0.2s var(--settle);
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* the row holds the caption and the picker */
.row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 2.4rem;
}
.caption {
  flex: 1;
  min-width: 0;
  font-size: 0.98rem;
  color: var(--text-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
