<script setup>
import PieceIcon from './PieceIcon.vue'

// a row of small squares with pieces on them: [{ id, piece, tone }]
defineProps({
  title: { type: String, required: true },
  items: { type: Array, required: true },
})
const emit = defineEmits(['point', 'pick'])
</script>

<template>
  <section class="tiles">
    <h4>{{ title }} <span>{{ items.length }}</span></h4>
    <ul>
      <li v-for="it in items" :key="it.id" @mouseenter="emit('point', it.id)" @click="emit('pick', it.id)">
        <PieceIcon :piece="it.piece" :tone="it.tone" size="36px" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
h4 {
  margin: 0 0 10px;
  font-size: 0.94rem;
  font-weight: 600;
}
h4 span {
  margin-left: 4px;
  font-weight: 400;
  color: var(--text-dim);
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
