<script setup>
import { ref, computed, inject, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import MemoryLevelPicker from './MemoryLevelPicker.vue'
import { prefs } from '../composables/usePrefs.js'
import { thumb } from '../composables/useTabThumb.js'

const mode = defineModel({ type: String, required: true })
defineProps({ caption: { type: String, default: '' }, lock: { type: Boolean, default: false } })

const chess = inject('chess', false) // the Play tab only shows at /chess
const isCoords = computed(() => mode.value === 'coords')
const isPlay = computed(() => mode.value === 'play')
const isMemory = computed(() => !isCoords.value && !isPlay.value)

// the highlight is one box that slides under the active tab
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
    <span class="thumb" aria-hidden="true" :style="{ left: thumb.left + 'px', width: thumb.width + 'px' }" />
    <button role="tab" :aria-selected="isMemory" :class="{ on: isMemory }" @click="setTab('memory')">Memory</button>
    <button role="tab" :aria-selected="isCoords" :class="{ on: isCoords }" @click="setTab('coords')">Coordinates</button>
    <button v-if="chess" role="tab" :aria-selected="isPlay" :class="{ on: isPlay }" @click="setTab('play')">Play</button>
  </div>

  <div class="row">
    <span class="caption">{{ caption }}</span>
    <MemoryLevelPicker v-if="isMemory && !chess" v-model="mode" :disabled="lock" />
    <slot name="control" />
  </div>
</template>

<style scoped>
.tabs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  border-radius: 12px;
  background: var(--surface-2);
  position: relative;
}
.thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  border-radius: 9px;
  background: var(--surface-4);
  transition: left 0.32s cubic-bezier(0.22, 1, 0.36, 1), width 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.tabs button {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 2.4rem;
  border-radius: 9px;
  font-weight: 650;
  font-size: 0.92rem;
  color: var(--text-dim);
  transition:
    background 0.15s,
    color 0.15s;
}
.tabs button:hover {
  color: var(--text);
}
.tabs button.on {
  color: var(--text);
}

/* the row holds the caption and the pickers */
.row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 2.25rem;
}
.caption {
  flex: 1;
  min-width: 0;
  font-size: 0.88rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
