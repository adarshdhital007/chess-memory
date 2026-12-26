<script setup>
const emit = defineEmits(['redo', 'clear'])
</script>

<template>
  <div class="edits">
    <button class="choice" title="Look at this same position again" @click="emit('redo')">Redo</button>
    <button class="choice" title="Remove every piece from the board" @click="emit('clear')">Clear</button>
  </div>
</template>

<style scoped>
.edits {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  margin-left: auto;
}
.choice {
  padding: 0;
  color: var(--text-soft);
}
@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .edits {
    margin: 0;
  }
  .choice {
    flex: 1;
    height: 2.5rem;
  }
}
</style>
