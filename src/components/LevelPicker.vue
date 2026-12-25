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
  height: 2.4rem;
  padding: 0 1rem;
  border-radius: 99px;
  background: var(--surface-2);
  font-size: 0.94rem;
  color: var(--text-soft);
  transition: background 0.15s;
}
.pill:hover:not(:disabled),
.pill:focus-visible,
.pill.open {
  background: var(--surface-3);
}
.pill:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.val {
  font-weight: 600;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.menu {
  position: absolute;
  z-index: 100;
  top: calc(100% + 8px);
  right: 0;
  width: 240px;
  padding: 8px;
  border-radius: 18px;
  background: var(--surface-1);
  box-shadow:
    0 0 0 1px var(--line),
    0 24px 60px -12px rgb(0 0 0 / 0.8);
}
.menu-title {
  margin: 6px 10px 8px;
  font-size: 0.94rem;
  font-weight: 600;
}
.opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  height: 2.2rem;
  padding: 0 10px;
  border-radius: 10px;
  font-weight: 500;
  font-size: 0.94rem;
}
.opt:hover,
.opt:focus-visible {
  background: var(--surface-2);
}
.opt.on {
  background: var(--surface-2);
  color: var(--signal);
}
.elo {
  font-weight: 400;
  font-size: 0.88rem;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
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

/* in the phone sheet the menu spans the whole row and opens upward, so it never runs off the screen */
@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .picker {
    position: static;
  }
  .menu {
    left: 0;
    right: 0;
    top: auto;
    width: auto;
    bottom: calc(100% + 10px);
  }
}
</style>
