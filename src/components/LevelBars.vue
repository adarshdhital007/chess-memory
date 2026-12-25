<script setup>
import { LEVELS } from '../data/levels.js'

// the six levels as stacks of pieces: one block for each piece that can be on the board
const mode = defineModel({ type: String, required: true })
const MOST = Math.max(...LEVELS.map((l) => l.pieces[1]))
</script>

<template>
  <div class="bars" role="radiogroup" aria-label="Level" :style="{ '--most': MOST }">
    <button
      v-for="l in LEVELS"
      :key="l.id"
      role="radio"
      :aria-checked="mode === String(l.id)"
      :aria-label="`Level ${l.id}, ${l.name}, ${l.pieces[0]} to ${l.pieces[1]} pieces`"
      :title="`${l.name}, ${l.pieces[0]} to ${l.pieces[1]} pieces`"
      :class="{ on: mode === String(l.id) }"
      @click="mode = String(l.id)"
    >
      <span class="stack" :style="{ '--n': l.pieces[1] }" />
      <span class="num">{{ l.id }}</span>
    </button>
  </div>
</template>

<style scoped>
.bars {
  --label: 1.9rem;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
  min-height: 6.5rem;
  container-type: size;
}
button {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 100cqh;
  padding: 0;
  color: var(--surface-3);
  transition: color 0.2s;
}
/* whole px for each block, or their edges blur */
.stack {
  --block: clamp(2px, round(down, (100cqh - var(--label)) / var(--most), 1px), 9px);
  height: calc(var(--block) * var(--n));
  background: linear-gradient(to top, currentColor calc(100% - 1px), transparent 0) 0 100% / 100% var(--block);
}
.num {
  display: grid;
  place-items: end center;
  height: var(--label);
  font-size: 1rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
  transition: color 0.2s;
}
button:focus-visible {
  color: var(--surface-4);
}
@media (hover: hover) {
  button:hover {
    color: var(--surface-4);
  }
  button:hover .num {
    color: var(--text);
  }
}
button.on {
  color: var(--signal);
}
button.on .num {
  color: var(--text);
}
</style>
