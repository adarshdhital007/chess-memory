<script setup>
import { ref, computed } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { LEVELS } from '../lib/strength.js'

// 'max' is Stockfish at full strength; a number limits it to about that Elo
const level = defineModel({ type: [String, Number], required: true })
defineProps({ disabled: { type: Boolean, default: false } })


const open = ref(false)
const root = ref(null)
onClickOutside(root, () => (open.value = false))
onKeyStroke('Escape', () => (open.value = false))

const label = computed(() => (level.value === 'max' ? 'Max' : level.value))

function choose(id) {
  level.value = id
  open.value = false
}
</script>

<template>
  <div ref="root" class="picker">
    <button class="pill" :class="{ open }" :disabled="disabled" aria-haspopup="listbox" :aria-expanded="open" title="Stockfish strength" @click="open = !open">
      <span class="pre">Elo</span> <span class="val">{{ label }}</span>
    </button>
    <Transition name="pop">
      <div v-if="open" class="menu" role="listbox" aria-label="Stockfish strength">
        <p class="menu-title">Stockfish strength</p>
        <button v-for="l in LEVELS" :key="l.id" role="option" :aria-selected="l.id === level" class="opt" :class="{ on: l.id === level }" @click="choose(l.id)">
          <span>{{ l.name }}</span>
          <span class="elo">{{ l.id === 'max' ? 'full strength' : `≈ ${l.id}` }}</span>
        </button>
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
.pre {
  color: var(--text-dim);
  font-weight: 500;
}
.val {
  font-weight: 700;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.menu {
  position: absolute;
  z-index: 100;
  top: calc(100% + 6px);
  right: 0;
  width: 232px;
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
.opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  height: 2.2rem;
  padding: 0 10px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
}
.opt:hover {
  background: var(--surface-4);
}
.opt.on {
  background: var(--accent);
  color: var(--accent-ink);
}
.elo {
  font-weight: 500;
  font-size: 0.8rem;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.opt.on .elo {
  color: inherit;
  opacity: 0.7;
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

/* in the phone sheet the menu spans the whole row, so it never runs off the screen */
@media (max-width: 760px), (max-aspect-ratio: 4/5) {
  .picker {
    position: static;
  }
  .menu {
    left: 0;
    right: 0;
    width: auto;
    bottom: calc(100% + 10px);
  }
}
</style>
