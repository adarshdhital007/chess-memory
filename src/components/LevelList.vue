<script setup>
import { SquarePen } from '@lucide/vue'
import { LEVELS } from '../data/levels.js'
import PieceIcon from './PieceIcon.vue'

const mode = defineModel({ type: String, required: true })
</script>

<template>
  <div class="levels" role="radiogroup" aria-label="Level">
    <button
      v-for="l in LEVELS"
      :key="l.id"
      role="radio"
      :aria-checked="mode === String(l.id)"
      :aria-label="`Level ${l.id}, ${l.name}, ${l.pieces[0]} to ${l.pieces[1]} pieces`"
      :class="{ on: mode === String(l.id) }"
      @click="mode = String(l.id)"
    >
      <span class="sign" :class="{ picked: mode === String(l.id) }"><PieceIcon :piece="{ color: 'white', role: l.role }" /></span>
      <span class="name wide">{{ l.name }}</span>
      <span class="range">{{ l.pieces[0] }} to {{ l.pieces[1] }} <span class="unit">pieces</span></span>
    </button>
    <button role="radio" :aria-checked="mode === 'custom'" aria-label="Your own position" :class="{ on: mode === 'custom' }" @click="mode = 'custom'">
      <span class="sign pen" :class="{ picked: mode === 'custom' }"><SquarePen /></span>
      <span class="name wide">Your own</span>
    </button>
  </div>
</template>

<style scoped>
.levels {
  --row: min(3.9rem, 100cqh / 7);
  --piece: calc(var(--row) * 0.84);
  container-type: size;
}
button {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  width: 100%;
  height: var(--row);
  padding: 0;
  text-align: left;
  color: var(--text-dim);
  transition: color 0.15s;
}
/* the drawings have an empty edge, so they are moved to line up with the text above */
.sign {
  display: grid;
  place-items: center;
  width: var(--piece);
  height: var(--piece);
  margin-left: calc(var(--piece) * -0.12);
  opacity: 0.42;
  transition: opacity 0.15s;
}
.pen svg {
  width: 48%;
  height: 48%;
  stroke-width: 1.75;
}
.pen.picked {
  color: var(--signal);
}
.name {
  font-size: 1.2rem;
  font-weight: 600;
}
.range {
  margin-left: auto;
  font-size: 0.94rem;
  font-variant-numeric: tabular-nums;
}
button:focus-visible {
  color: var(--text);
}
button:focus-visible .sign {
  opacity: 0.8;
}
@media (hover: hover) {
  button:hover {
    color: var(--text);
  }
  button:hover .sign {
    opacity: 0.8;
  }
}
button.on {
  color: var(--text);
}
button.on .sign {
  opacity: 1;
}
button.on .range {
  color: var(--text-soft);
}
/* always there, so that no number moves */
.unit {
  visibility: hidden;
}
button.on .unit {
  visibility: visible;
}
@container (max-width: 19rem) {
  .unit {
    display: none;
  }
}
</style>
