<script setup>
import { ArrowRight } from '@lucide/vue'
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import PieceIcon from './PieceIcon.vue'
import PieceTiles from './PieceTiles.vue'
import { STATUS } from '../lib/compare.js'
import { toneOf } from '../lib/squares.js'

const props = defineProps({
  result: { type: Object, required: true },
  max: { type: Number, default: 9 },
})
const isPhone = useMediaQuery('(max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5)')
const hover = defineModel('hover', { type: String, default: null })

const WHY = { incorrect: 'mixed up', missing: 'forgotten', extra: 'too many' }
const byKey = (a, b) => a.key.localeCompare(b.key)
const wrong = computed(() => props.result.squares.filter((s) => s.status !== STATUS.correct).sort(byKey))
const right = computed(() => props.result.squares.filter((s) => s.status === STATUS.correct).sort(byKey))
const rightTiles = computed(() => right.value.map((s) => ({ id: s.key, piece: s.expected, tone: toneOf(s.key) })))
// phones only have room for some of the mistakes, and none of the right squares
const wrongShown = computed(() => {
  if (!isPhone.value || wrong.value.length <= props.max) return wrong.value
  return wrong.value.slice(0, Math.max(1, props.max - 1))
})
const hidden = computed(() => wrong.value.length - wrongShown.value.length)
const toggle = (key) => (hover.value = hover.value === key ? null : key)
</script>

<template>
  <div class="diff" @mouseleave="hover = null">
    <p v-if="!wrong.length" class="clean">Every piece is on its square.</p>
    <ul v-else class="rows">
      <li v-for="m in wrongShown" :key="m.key" :class="{ on: hover === m.key }" @mouseenter="hover = m.key" @click="toggle(m.key)">
        <span class="sq wide">{{ m.key }}</span>
        <span class="why">{{ WHY[m.status] }}</span>
        <PieceIcon :piece="m.actual" :tone="toneOf(m.key)" :size="isPhone ? '28px' : '36px'" />
        <ArrowRight class="arrow" :size="14" />
        <PieceIcon :piece="m.expected" :tone="toneOf(m.key)" :size="isPhone ? '28px' : '36px'" />
      </li>
      <li v-if="hidden" class="more">+{{ hidden }} more</li>
    </ul>
    <PieceTiles v-if="right.length && !isPhone" title="Right" :items="rightTiles" @point="hover = $event" @pick="toggle" />
  </div>
</template>

<style scoped>
.diff {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.rows {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
.rows li {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 0;
  border-bottom: 1px solid var(--line);
  cursor: default;
}
.sq {
  width: 2rem;
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--bad);
}
.why {
  margin-right: auto;
  font-size: 0.94rem;
  color: var(--text-soft);
}
.arrow {
  color: var(--text-dim);
}
.clean {
  margin: 0;
  font-size: 0.98rem;
  color: var(--text-soft);
}

@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .rows {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .rows li {
    justify-content: center;
    gap: 5px;
    height: 44px;
    padding: 0 6px;
    border: 0;
    border-radius: 12px;
    background: var(--surface-1);
  }
  .rows li.on {
    background: var(--surface-3);
  }
  .sq {
    width: auto;
    margin-right: auto;
    font-size: 1rem;
  }
  .why {
    display: none;
  }
  .rows li.more {
    background: none;
    font-size: 0.94rem;
    color: var(--text-soft);
  }
  .clean {
    padding: 0 4px;
  }
}
</style>
