<script setup>
import { computed } from 'vue'
import { getLevel } from '../data/levels.js'

const props = defineProps({ mode: { type: String, required: true } })
const level = computed(() => getLevel(props.mode))
</script>

<template>
  <div>
    <h2 class="wide">{{ level?.name ?? 'Your own' }}</h2>
    <p v-if="level">{{ level.pieces[0] }} to {{ level.pieces[1] }} pieces. {{ level.blurb }}</p>
    <p v-else>Set up any position, or paste a FEN.</p>
  </div>
</template>

<style scoped>
h2 {
  margin: 0;
  font-size: 2.35rem;
  font-weight: 600;
  line-height: 1.05;
}
p {
  margin: 0.5rem 0 0;
  font-size: 0.98rem;
  line-height: 1.5;
  color: var(--text-soft);
  text-wrap: pretty;
}
@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  h2 {
    font-size: 1.9rem;
  }
  p {
    margin-top: 0.3rem;
    font-size: 0.94rem;
  }
}
/* a phone on its side */
@media (max-height: 480px) and (min-aspect-ratio: 4/5) {
  h2 {
    font-size: 1.5rem;
  }
  p {
    display: none;
  }
}
</style>
