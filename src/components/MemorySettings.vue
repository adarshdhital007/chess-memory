<script setup>
import { SquarePen } from '@lucide/vue'
import LevelTitle from './LevelTitle.vue'
import LevelBars from './LevelBars.vue'
import StudyTimePicker from './StudyTimePicker.vue'

// what to memorize, and for how long
const mode = defineModel('mode', { type: String, required: true })
const seconds = defineModel('seconds', { type: Number, required: true })
</script>

<template>
  <div class="settings">
    <LevelTitle :mode="mode" />
    <LevelBars v-model="mode" class="bars" />
    <div class="row">
      <button class="own" :class="{ on: mode === 'custom' }" :aria-pressed="mode === 'custom'" @click="mode = 'custom'"><SquarePen :size="16" /> Your own</button>
      <StudyTimePicker v-model="seconds" />
    </div>
  </div>
</template>

<style scoped>
.settings {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.bars {
  flex: 1 1 0;
  max-height: 20rem;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: auto;
}
.own {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 2.4rem;
  padding: 0;
  font-size: 0.94rem;
  font-weight: 500;
  color: var(--text-soft);
  transition: color 0.15s;
}
.own:hover,
.own:focus-visible {
  color: var(--text);
}
.own.on {
  color: var(--signal);
}
@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .bars {
    flex: none;
    height: 8.5rem;
  }
}
/* a phone on its side */
@media (max-height: 480px) and (min-aspect-ratio: 4/5) {
  .settings {
    gap: 10px;
  }
  .settings .bars {
    min-height: 4rem;
  }
}
</style>
