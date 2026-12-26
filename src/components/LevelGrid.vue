<script setup>
import { computed } from 'vue'
import PieceIcon from './PieceIcon.vue'
import { LEVELS, getLevel } from '../data/levels.js'

// phones: the levels under the board. three by two where there is room, all in one row where there is not
const mode = defineModel({ type: String, required: true })
const level = computed(() => getLevel(mode.value))
</script>

<template>
  <div class="host">
    <div class="levels">
      <div>
        <h2 class="wide">{{ level?.name ?? 'Your own' }}</h2>
        <p>{{ level?.blurb ?? 'A position that you set up.' }}</p>
      </div>
      <div class="pieces" role="radiogroup" aria-label="Level">
        <button
          v-for="l in LEVELS"
          :key="l.id"
          role="radio"
          :aria-checked="l === level"
          :aria-label="`Level ${l.id}, ${l.name}, ${l.pieces[0]} to ${l.pieces[1]} pieces`"
          :class="{ on: l === level }"
          @click="mode = String(l.id)"
        >
          <span class="sign" :class="{ picked: l === level }"><PieceIcon :piece="{ color: 'white', role: l.role }" /></span>
          <span class="range">{{ l.pieces[0] }} to {{ l.pieces[1] }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.host {
  flex: 1;
  min-height: 0;
  container-type: size;
}
.levels {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
h2 {
  margin: 0;
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1.05;
}
p {
  margin: 0.35rem 0 0;
  font-size: 0.98rem;
  line-height: 1.4;
  color: var(--text-soft);
}
.pieces {
  --piece: min(12.5cqw, 100cqh - 6.2rem);
  flex: 1;
  min-height: 0;
  max-height: 5.5rem;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
}
button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 0;
  padding: 0;
  color: var(--text-dim);
}
.sign {
  opacity: 0.42;
}
.range {
  font-size: min(0.82rem, 4cqw);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.on {
  color: var(--text);
}
.on .sign {
  opacity: 1;
}
@container (max-height: 9rem) {
  .range {
    display: none;
  }
}
@container (min-height: 16rem) {
  .pieces {
    --piece: min(5rem, 100cqw / 3 * 0.8, (100cqh - 4.6rem) / 2 - 2.2rem);
    max-height: 21rem;
    grid-template-columns: repeat(3, 1fr);
  }
  .range {
    font-size: 0.94rem;
  }
}
</style>
