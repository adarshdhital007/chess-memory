<script setup>
import { Minus, Plus } from '@lucide/vue'
import { computed } from 'vue'

const seconds = defineModel({ type: Number, required: true })

const STEPS = [5, 10, 15, 20, 25, 30, 40, 45, 60, 90, 120]
const less = computed(() => STEPS.findLast((s) => s < seconds.value))
const more = computed(() => STEPS.find((s) => s > seconds.value))
</script>

<template>
  <div class="time" role="group" aria-label="Study time">
    <span class="label">Time to look</span>
    <button aria-label="Less time" :disabled="!less" @click="seconds = less"><Minus :size="16" /></button>
    <span class="val" aria-live="polite">{{ seconds }} seconds</span>
    <button aria-label="More time" :disabled="!more" @click="seconds = more"><Plus :size="16" /></button>
  </div>
</template>

<style scoped>
.time {
  display: flex;
  align-items: center;
  height: 2.4rem;
  font-size: 0.98rem;
}
.label {
  margin-right: auto;
  color: var(--text-soft);
}
button {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--line);
  color: var(--text-soft);
  transition:
    border-color 0.15s,
    color 0.15s;
}
button:hover:not(:disabled),
button:focus-visible {
  border-color: var(--text-dim);
  color: var(--text);
}
button:disabled {
  opacity: 0.3;
  cursor: default;
}
/* as wide as the longest, so the buttons stay under the finger */
.val {
  width: 6.4rem;
  text-align: center;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
