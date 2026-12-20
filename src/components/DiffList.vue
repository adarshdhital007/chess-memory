<script setup>
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import PieceIcon from './PieceIcon.vue'
import { STATUS } from '../lib/compare.js'

const props = defineProps({
  result: { type: Object, required: true },
  max: { type: Number, default: 9 },
})
const isPhone = useMediaQuery('(max-width: 760px), (max-aspect-ratio: 4/5)')
const hover = defineModel('hover', { type: String, default: null })

const TAG = { incorrect: 'Wrong', missing: 'Missing', extra: 'Extra' }
const mistakes = computed(() =>
  props.result.squares.filter((s) => s.status !== STATUS.correct).sort((a, b) => a.key.localeCompare(b.key)),
)
const shown = computed(() => {
  if (!isPhone.value || mistakes.value.length <= props.max) return mistakes.value
  return mistakes.value.slice(0, Math.max(1, props.max - 1))
})
const hidden = computed(() => mistakes.value.length - shown.value.length)
</script>

<template>
  <div v-if="mistakes.length" class="diff" @mouseleave="hover = null">
    <div class="diff-head"><span>Square</span><span>Yours</span><span /><span>Correct</span></div>
    <ul>
      <li v-for="m in shown" :key="m.key" :class="m.status" @mouseenter="hover = m.key" @click="hover = hover === m.key ? null : m.key">
        <span class="sq">{{ m.key }}</span>
        <span class="cell"><PieceIcon v-if="m.actual" :piece="m.actual" size="28px" /><span v-else class="none" /></span>
        <span class="arrow">→</span>
        <span class="cell"><PieceIcon v-if="m.expected" :piece="m.expected" size="28px" /><span v-else class="none" /></span>
        <span class="tag">{{ TAG[m.status] }}</span>
      </li>
      <li v-if="hidden" class="more">+{{ hidden }} more</li>
    </ul>
  </div>
  <div v-else class="clean">Perfect recall. Every piece on its square.</div>
</template>

<style scoped>
.diff {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.diff-head,
.diff li {
  display: grid;
  grid-template-columns: 3rem 2rem 1rem 2rem 1fr;
  align-items: center;
  gap: 6px;
}
.diff-head {
  padding: 0 6px 6px;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-dim);
  border-bottom: 1px solid var(--line);
}
.diff ul {
  flex: 1;
  min-height: 0;
  overflow-y: auto;  list-style: none;
  margin: 0;
  padding: 0;
  scrollbar-width: thin;
}
.diff li {
  height: 2.6rem;
  padding: 0 6px;
  border-bottom: 1px solid var(--surface-2);
  border-radius: 6px;
  cursor: default;
}
.diff li:hover {
  background: var(--surface-2);
}
.sq {
  justify-self: start;
  padding: 2px 6px;
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 700;
}
.incorrect .sq { background: rgb(229 96 77 / 0.16); color: #f08a7a; }
.missing .sq { background: rgb(90 162 232 / 0.16); color: #84bbf0; }
.extra .sq { background: rgb(214 139 224 / 0.16); color: #e0a8e8; }
.cell {
  display: grid;
  place-items: center;
}
.none {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--surface-4);
}
.arrow {
  color: var(--text-dim);
  opacity: 0.6;
}
.tag {
  justify-self: end;
  font-size: 0.78rem;
  color: var(--text-dim);
}
.clean {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--good);
  font-weight: 600;
  font-size: 0.92rem;
}

@media (max-width: 760px), (max-aspect-ratio: 4/5) {
  .diff-head {
    display: none;
  }
  .diff ul {
    flex: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    overflow: hidden;
  }
  .diff li {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 40px;
    padding: 0 6px;
    border: 0;
    border-radius: 12px;
    background: var(--surface-2);
  }
  .diff li:hover {
    background: var(--surface-2);
  }
  .sq {
    padding: 0;
    background: none !important;
    font-size: 0.9rem;
  }
  .cell,
  .cell :deep(piece) {
    width: 24px;
  }
  .none {
    width: 6px;
    height: 6px;
  }
  .tag {
    display: none;
  }
  .diff li.more {
    background: none;
    border: 1px dashed var(--surface-4);
    color: var(--text-dim);
    font-size: 0.85rem;
    font-weight: 650;
  }
}
</style>
