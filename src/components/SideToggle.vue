<script setup>
const side = defineModel({ type: String, required: true })
const OPTIONS = [
  { id: 'white', text: 'White', label: 'Play as white' },
  { id: 'black', text: 'Black', label: 'Play as black' },
  { id: 'random', text: 'Random', label: 'Random side' },
]
</script>

<template>
  <div class="sides" role="radiogroup" aria-label="Board side">
    <button v-for="o in OPTIONS" :key="o.id" role="radio" class="choice" :aria-checked="side === o.id" :aria-label="o.label" :title="o.label" :class="{ picked: side === o.id }" @click="side = o.id">{{ o.text }}</button>
  </div>
</template>

<style scoped>
.sides {
  flex: none;
  display: flex;
  gap: 1.1rem;
}
</style>
