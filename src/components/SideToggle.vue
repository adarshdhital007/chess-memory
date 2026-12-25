<script setup>
const side = defineModel({ type: String, required: true })
const OPTIONS = [
  { id: 'white', text: 'White', label: 'Play as white' },
  { id: 'black', text: 'Black', label: 'Play as black' },
  { id: 'random', text: 'Random', label: 'Random side' },
]
</script>

<template>
  <div class="side-toggle" role="radiogroup" aria-label="Board side">
    <button
      v-for="o in OPTIONS"
      :key="o.id"
      role="radio"
      :aria-checked="side === o.id"
      :aria-label="o.label"
      :title="o.label"
      :class="{ on: side === o.id }"
      @click="side = o.id"
    >
      {{ o.text }}
    </button>
  </div>
</template>

<style scoped>
.side-toggle {
  flex: none;
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 99px;
  background: var(--surface-2);
}
button {
  height: 2rem;
  padding: 0 0.85rem;
  border-radius: 99px;
  font-size: 0.94rem;
  font-weight: 600;
  white-space: nowrap;
  color: var(--text-dim);
  transition: color 0.15s;
}
button:hover,
button:focus-visible {
  color: var(--text);
}
button.on {
  background: var(--surface-4);
  color: var(--text);
}
</style>
