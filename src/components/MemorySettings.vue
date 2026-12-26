<script setup>
import { computed } from 'vue'
import LevelList from './LevelList.vue'
import StudyTimePicker from './StudyTimePicker.vue'
import { getLevel } from '../data/levels.js'

// what to memorize, and for how long
const mode = defineModel('mode', { type: String, required: true })
const seconds = defineModel('seconds', { type: Number, required: true })
const about = computed(() => getLevel(mode.value)?.blurb ?? 'Set up any position, or paste a FEN.')
</script>

<template>
  <div class="settings">
    <LevelList v-model="mode" class="list" />
    <p class="about">{{ about }}</p>
    <StudyTimePicker v-model="seconds" />
  </div>
</template>

<style scoped>
.settings {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.list {
  flex: 1 1 0;
  max-height: 27.3rem;
}
.about {
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.45;
  color: var(--text-soft);
}
@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .list {
    flex: none;
    height: min(24.5rem, 52dvh);
  }
}
/* a phone on its side */
@media (max-height: 480px) and (min-aspect-ratio: 4/5) {
  .settings {
    gap: 8px;
  }
  .about {
    display: none;
  }
}
</style>
