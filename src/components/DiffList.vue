<script setup>
import { computed } from 'vue'
import PieceIcon from './PieceIcon.vue'
import PieceTable from './PieceTable.vue'
import { STATUS } from '../lib/compare.js'

const props = defineProps({
  result: { type: Object, required: true },
  max: { type: Number, default: 0 }, // phones: how many mistakes fit, where there is no room for the table
})
const hover = defineModel('hover', { type: String, default: null })

const nameOf = (p) => `${p.color} ${p.role}`
// a wrong piece is there twice: missed where the right one belongs, and too many where it was put
const items = computed(() =>
  props.result.squares.flatMap(({ key, status, expected, actual }) => [
    ...(expected ? [{ key, piece: expected, ...(status !== STATUS.correct && { mark: 'missed', why: `You ${actual ? `put a ${nameOf(actual)} here` : 'forgot this one'}` }) }] : []),
    ...(actual && status !== STATUS.correct ? [{ key, piece: actual, mark: 'extra', why: expected ? `This is a ${nameOf(expected)}` : 'This square is empty' }] : []),
  ]),
)

const wrong = computed(() => props.result.squares.filter((s) => s.status !== STATUS.correct).sort((a, b) => a.key.localeCompare(b.key)))
const shown = computed(() => (wrong.value.length <= props.max ? wrong.value : wrong.value.slice(0, props.max - 1)))
</script>

<template>
  <PieceTable v-if="!max" v-model:hover="hover" :items="items" />
  <p v-else-if="!wrong.length" class="clean">Every piece is on its square.</p>
  <ul v-else class="wrong">
    <li v-for="m in shown" :key="m.key" :class="{ extra: !m.expected }" @click="hover = hover === m.key ? null : m.key">
      <PieceIcon :piece="m.expected ?? m.actual" />
      <span class="wide">{{ m.key }}</span>
    </li>
    <li v-if="shown.length < wrong.length" class="more">+{{ wrong.length - shown.length }} more</li>
  </ul>
</template>

<style scoped>
.wrong {
  --piece: 2.4rem;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 44px;
  row-gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--bad);
}
/* a piece that should not be there */
.extra {
  text-decoration: line-through;
}
.extra > :first-child {
  opacity: 0.5;
}
.more {
  font-size: 0.94rem;
  font-weight: 400;
  color: var(--text-soft);
}
.clean {
  margin: 0;
  font-size: 0.98rem;
  color: var(--text-soft);
}
</style>
