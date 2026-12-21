<script setup>
import { computed } from 'vue'

const props = defineProps({ result: { type: Object, required: true } })
const view = defineModel('view', { type: String, default: 'mine' })

// two kinds: right, and wrong (a wrong piece, a piece on an empty square, or a piece you forgot)
const CATEGORIES = [
  { key: 'correct', label: 'Correct' },
  { key: 'incorrect', label: 'Wrong' },
]
const counts = computed(() => ({
  correct: props.result.counts.correct,
  incorrect: props.result.counts.incorrect + props.result.counts.extra + props.result.counts.missing,
}))

const total = computed(() => CATEGORIES.reduce((n, c) => n + counts.value[c.key], 0))
// the ring: green for the share you got right, red for the rest
const ring = computed(() => {
  if (!total.value) return 'var(--surface-3)'
  const deg = (counts.value.correct / total.value) * 360
  return `conic-gradient(var(--good) 0deg ${deg}deg, var(--bad) ${deg}deg 360deg)`
})
const verdict = computed(() => {
  const a = props.result.accuracy
  if (a >= 100) return 'Perfect recall'
  if (a >= 90) return 'Near perfect'
  if (a >= 75) return 'Sharp eye'
  if (a >= 50) return 'Half the board'
  if (a >= 25) return 'Fuzzy picture'
  return 'Look again'
})
</script>

<template>
  <div class="summary">
    <div class="card">
      <div class="ring" :style="{ background: ring }" role="img" :aria-label="`${result.accuracy}% accuracy`">
        <div class="ring-inner">
          <strong>{{ result.accuracy }}<small>%</small></strong>
          <span>ACCURACY</span>
        </div>
      </div>
      <div class="info">
        <h3>{{ verdict }}</h3>
        <p>{{ counts.correct }} out of {{ total }} correct.</p>
        <div class="legend">
          <div v-for="c in CATEGORIES" :key="c.key" class="count" :class="c.key">
            <span class="l"><i />{{ c.label }}</span>
            <span class="n">{{ counts[c.key] }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="toggle" role="tablist" aria-label="Board shown">
      <button role="tab" :aria-selected="view === 'mine'" :class="{ on: view === 'mine' }" @click="view = 'mine'">
        Yours
      </button>
      <button role="tab" :aria-selected="view === 'original'" :class="{ on: view === 'original' }" @click="view = 'original'">
        Original
      </button>
    </div>

  </div>
</template>

<style scoped>
.summary {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
/* score card: a ring for the accuracy, the counts beside it */
.card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 18px;
  border-radius: 16px;
  background: var(--surface-1);
  border: 1px solid var(--line);
}
.ring {
  display: grid;
  place-items: center;
  flex: none;
  width: 118px;
  height: 118px;
  border-radius: 50%;
}
.ring-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: var(--surface-1);
}
.ring-inner strong {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 1px;
  font-size: 1.7rem;
  font-weight: 650;
  line-height: 1;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}
.ring-inner small {
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--text-dim);
}
.ring-inner span {
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: var(--text-dim);
}
.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.info h3 {
  margin: 0 0 2px;
  font-size: 1.15rem;
}
.info p {
  margin: 0 0 12px;
  font-size: 0.8rem;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.legend {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 11rem;
}
/* dot, name and number on one line */
.count {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.n {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.l {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-dim);
}
.l i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.correct i { background: var(--good); }
.incorrect i { background: var(--bad); }

.toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
  padding: 3px;
  border-radius: 10px;
  background: var(--surface-2);
}
.toggle button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 2.2rem;
  border-radius: 8px;
  font-weight: 650;
  font-size: 0.88rem;
  color: var(--text-dim);
}
.toggle button.on {
  background: var(--surface-4);
  color: var(--text);
}

@media (max-width: 760px), (max-aspect-ratio: 4/5) {
  .summary {
    flex: none;
    gap: 8px;
  }
  .card {
    gap: 14px;
    padding: 12px 14px;
  }
  .ring {
    width: 96px;
    height: 96px;
  }
  .ring-inner {
    width: 78px;
    height: 78px;
  }
  .ring-inner strong {
    font-size: 1.4rem;
  }
}
</style>
