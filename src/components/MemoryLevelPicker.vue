<script setup>
import { ref, computed } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'

import { LEVELS } from '../data/levels.js'

// the memory mode: levels 1 to 6, or a custom position
const mode = defineModel({ type: String, required: true })
defineProps({ disabled: { type: Boolean, default: false } })

const MODES = [
  ...LEVELS.map((l) => ({ id: String(l.id), label: String(l.id), title: `Level ${l.id} · ${l.name} (${l.pieces[0]} to ${l.pieces[1]} pieces)` })),
  { id: 'custom', label: 'Custom', title: 'Custom position' },
]
const open = ref(false)
const root = ref(null)

onClickOutside(root, () => (open.value = false))
onKeyStroke('Escape', () => (open.value = false))

const label = computed(() => (/^\d$/.test(mode.value) ? `Level ${mode.value}` : 'Custom'))

function choose(id) {
  open.value = false
  mode.value = id
}
</script>

<template>
  <div ref="root" class="picker">
    <button class="pill" :class="{ open }" :disabled="disabled" aria-haspopup="listbox" :aria-expanded="open" title="Level" @click="open = !open">
      <span class="val">{{ label }}</span>
    </button>
    <Transition name="pop">
      <div v-if="open" class="menu" role="listbox" aria-label="Level">
        <p class="menu-title">Level</p>
        <div class="grid">
          <button v-for="m in MODES" :key="m.id" role="option" :aria-selected="m.id === mode" :title="m.title" class="opt" :class="{ on: m.id === mode, wide: m.id.length > 1 }" @click="choose(m.id)">
            {{ m.label }}
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
  flex: none;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 2.25rem;
  padding: 0 0.7rem;
  border-radius: 99px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--text-dim);
  transition:
    background 0.15s,
    border-color 0.15s;
}
.pill:hover:not(:disabled),
.pill.open {
  background: var(--surface-3);
  color: var(--text);
}
.pill:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.val {
  font-weight: 700;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.chev {
  transition: transform 0.15s;
}
.open .chev {
  transform: rotate(180deg);
}
.menu {
  position: absolute;
  z-index: 100;
  top: calc(100% + 6px);
  right: 0;
  width: 280px;
  padding: 10px;
  border-radius: 12px;
  background: var(--surface-3);
  border: 1px solid var(--surface-4);
  box-shadow: 0 16px 40px -8px rgb(0 0 0 / 0.6);
}
.menu-title {
  margin: 0 0 8px 2px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-dim);
}
.grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}
.opt {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 2.2rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}
.opt.wide {
  grid-column: span 6;
}
.opt:hover {
  background: var(--surface-4);
}
.opt.on {
  background: var(--accent);
  color: var(--accent-ink);
}
.pop-enter-active,
.pop-leave-active {
  transition:
    opacity 0.12s,
    transform 0.12s;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
/* the pickers sit at the bottom of the screen, so open upward */
.menu {
  top: auto;
  bottom: calc(100% + 6px);
}
.pre {
  color: var(--text-dim);
  font-weight: 500;
}

/* the menu spans the whole settings row, so it stays inside the side panel and never covers the board */
.picker {
  position: static;
}
.menu {
  left: 0;
  right: 0;
  width: auto;
  bottom: calc(100% + 10px);
}
</style>
