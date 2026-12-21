<script setup>
import { ref } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'

const seconds = defineModel({ type: Number, required: true })
defineProps({ disabled: { type: Boolean, default: false } })

const PRESETS = [5, 10, 15, 20, 30, 45, 60, 90, 120]
const open = ref(false)
const root = ref(null)

onClickOutside(root, () => (open.value = false))
onKeyStroke('Escape', () => (open.value = false))

const label = (s) => (s < 60 || s % 60 ? `${s}s` : `${s / 60}m`)

function choose(s) {
  seconds.value = s
  open.value = false
}
</script>

<template>
  <div ref="root" class="picker">
    <button class="pill" :class="{ open }" :disabled="disabled" aria-haspopup="listbox" :aria-expanded="open" title="Study time" @click="open = !open">
      <span class="pre">Study</span> <span class="val">{{ label(seconds) }}</span>
    </button>
    <Transition name="pop">
      <div v-if="open" class="menu" role="listbox" aria-label="Study time">
        <p class="menu-title">Study time</p>
        <div class="grid">
          <button v-for="s in PRESETS" :key="s" role="option" :aria-selected="s === seconds" class="opt" :class="{ on: s === seconds }" @click="choose(s)">
            {{ label(s) }}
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
  width: 216px;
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
  grid-template-columns: repeat(3, 1fr);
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
