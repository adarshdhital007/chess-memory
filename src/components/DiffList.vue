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

// every mistake sits under Wrong, and this says which kind
const WHY = { incorrect: 'Different piece', missing: 'Forgotten', extra: 'Extra piece' }
const byKey = (a, b) => a.key.localeCompare(b.key)
const wrong = computed(() => props.result.squares.filter((s) => s.status !== STATUS.correct).sort(byKey))
const right = computed(() => props.result.squares.filter((s) => s.status === STATUS.correct).sort(byKey))
// phones only have room for some of the mistakes, and none of the right squares
const wrongShown = computed(() => {
  if (!isPhone.value || wrong.value.length <= props.max) return wrong.value
  return wrong.value.slice(0, Math.max(1, props.max - 1))
})
const hidden = computed(() => wrong.value.length - wrongShown.value.length)
const toggle = (key) => (hover.value = hover.value === key ? null : key)
</script>

<template>
  <div v-if="wrong.length || right.length" class="diff" @mouseleave="hover = null">
    <p v-if="!wrong.length" class="clean">Perfect recall. Every piece on its square.</p>
    <section v-if="wrong.length" class="group wrong">
      <h4 class="group-head"><i class="dot" /><span>Wrong</span><span class="n">{{ wrong.length }}</span></h4>
      <div class="cols"><span>Square</span><span>Yours</span><span /><span>Correct</span></div>
      <ul class="rows">
        <li v-for="m in wrongShown" :key="m.key" :class="m.status" @mouseenter="hover = m.key" @click="toggle(m.key)">
          <span class="sq">{{ m.key }}</span>
          <span class="cell"><PieceIcon v-if="m.actual" :piece="m.actual" size="28px" /><span v-else class="none" /></span>
          <span class="arrow">→</span>
          <span class="cell"><PieceIcon v-if="m.expected" :piece="m.expected" size="28px" /><span v-else class="none" /></span>
          <span class="why">{{ WHY[m.status] }}</span>
        </li>
        <li v-if="hidden" class="more">+{{ hidden }} more</li>
      </ul>
    </section>

    <section v-if="right.length && !isPhone" class="group right">
      <h4 class="group-head"><i class="dot" /><span>Correct</span><span class="n">{{ right.length }}</span></h4>
      <ul class="tiles">
        <li v-for="m in right" :key="m.key" @mouseenter="hover = m.key" @click="toggle(m.key)">
          <span class="sq">{{ m.key }}</span>
          <PieceIcon :piece="m.expected" size="26px" />
        </li>
      </ul>
    </section>
  </div>
  <div v-else class="clean">Perfect recall. Every piece on its square.</div>
</template>

<style scoped>
.diff {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  scrollbar-width: thin;
}
.group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* the two parents: Wrong and Correct */
.group-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 2px;
  padding: 0 10px;
  font-size: 0.82rem;
  font-weight: 700;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.wrong .dot { background: var(--bad); }
.right .dot { background: var(--good); }
.group-head .n {
  margin-left: auto;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.cols,
.rows li {
  display: grid;
  grid-template-columns: 3rem 2.6rem 1.2rem 2.6rem 1fr;
  align-items: center;
  gap: 5px;
}
.cols {
  padding: 0 10px;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-dim);
}
.cols span:nth-child(2),
.cols span:nth-child(4) {
  text-align: center;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.rows {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rows li {
  height: 2.6rem;
  padding: 0 10px;
  border-radius: 10px;
  cursor: default;
  transition: background 0.18s ease;
}
.rows li:hover,
.tiles li:hover {
  background: var(--surface-3);
}
.sq {
  justify-self: start;
  padding: 2px 6px;
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 700;
}
.wrong .sq { background: rgb(229 96 77 / 0.16); color: #f08a7a; }
.right .sq { color: #8fd093; }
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
.why {
  justify-self: end;
  font-size: 0.75rem;
  color: var(--text-dim);
}

/* the right squares are small tiles: name and piece */
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.2rem, 1fr));
  gap: 6px;
}
.tiles li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 2.5rem;
  padding: 0 8px;
  border-radius: 10px;
  background: var(--surface-2);
  cursor: default;
  transition: background 0.18s ease;
}
.tiles .sq {
  padding: 0;
  background: none;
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
  .diff {
    flex: none;
    overflow: visible;
  }
  .cols,
  .group-head {
    display: none;
  }
  .rows {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .rows li {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 40px;
    padding: 0 6px;
    border-radius: 12px;
    background: var(--surface-2);
  }
  .rows li:hover {
    background: var(--surface-2);
  }
  .rows .sq {
    padding: 0;
    background: none;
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
  .why {
    display: none;
  }
  .rows li.more {
    background: none;
    border: 1px dashed var(--surface-4);
    color: var(--text-dim);
    font-size: 0.85rem;
    font-weight: 650;
  }
}
</style>
