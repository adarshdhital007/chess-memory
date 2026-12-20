<script setup>
import { computed } from 'vue'
import { LEVELS } from '../data/levels.js'
import { prefs } from '../composables/usePrefs.js'

const mode = defineModel({ type: String, required: true })
defineProps({ caption: { type: String, default: '' } })

const isCoords = computed(() => mode.value === 'coords')

const memoryModes = [
  ...LEVELS.map((l) => ({ id: String(l.id), label: String(l.id), title: `Level ${l.id} · ${l.name} (${l.pieces[0]} to ${l.pieces[1]} pieces)` })),
  { id: 'daily', label: 'Daily', wide: true, title: 'Daily position' },
  { id: 'custom', label: 'Custom', wide: true, title: 'Custom position' },
]

function setTab(tab) {
  if (tab === 'coords') {
    if (!isCoords.value) prefs.value.lastMemoryMode = mode.value
    mode.value = 'coords'
  } else if (isCoords.value) {
    mode.value = prefs.value.lastMemoryMode || '1'
  }
}
</script>

<template>
  <div class="tabs" role="tablist" aria-label="Trainer">
    <button role="tab" :aria-selected="!isCoords" :class="{ on: !isCoords }" @click="setTab('memory')">Memory</button>
    <button role="tab" :aria-selected="isCoords" :class="{ on: isCoords }" @click="setTab('coords')">Coordinates</button>
  </div>

  <div v-if="!isCoords" class="levels" role="radiogroup" aria-label="Level">
    <button
      v-for="m in memoryModes"
      :key="m.id"
      role="radio"
      :aria-checked="mode === m.id"
      :aria-label="m.title"
      :title="m.title"
      :class="{ on: mode === m.id, wide: m.wide }"
      @click="mode = m.id"
    >
      {{ m.label }}
    </button>
  </div>

  <div class="row">
    <span class="caption">{{ caption }}</span>
    <slot name="control" />
  </div>
</template>

<style scoped>
.tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
  padding: 3px;
  border-radius: 12px;
  background: var(--surface-2);
}
.tabs button {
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
  background: var(--surface-4);
  color: var(--text);
}

.levels {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr)) auto auto;
  gap: 4px;
}
.levels button {
  display: grid;
  place-items: center;
  height: 2.3rem;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  transition:
    background 0.15s,
    color 0.15s;
}
.levels button:hover {
  background: var(--surface-2);
  color: var(--text);
}
.levels button.on {
  background: var(--accent);
  color: var(--accent-ink);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 2.25rem;
}
.caption {
  font-size: 0.88rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
