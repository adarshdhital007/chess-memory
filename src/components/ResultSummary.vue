<script setup>
import { computed } from 'vue'

const props = defineProps({ result: { type: Object, required: true } })
const view = defineModel('view', { type: String, default: 'mine' })

const CATEGORIES = [
  { key: 'correct', label: 'Correct' },
  { key: 'incorrect', label: 'Wrong' },
  { key: 'missing', label: 'Missing' },
  { key: 'extra', label: 'Extra' },
]

const total = computed(() => CATEGORIES.reduce((n, c) => n + props.result.counts[c.key], 0))
const segments = computed(() =>
  CATEGORIES.filter((c) => props.result.counts[c.key] > 0).map((c) => ({
    key: c.key,
    width: (props.result.counts[c.key] / total.value) * 100,
  })),
)
const verdict = computed(() => {
  const a = props.result.accuracy
  return a >= 100 ? 'Flawless' : a >= 80 ? 'Strong' : a >= 50 ? 'Getting there' : 'Keep practicing'
})
</script>

<template>
  <div class="summary">
    <div class="card">
      <div class="head">
        <div class="headline">
          <span class="eyebrow">ACCURACY</span>
          <span class="pct">{{ result.accuracy }}<small>%</small></span>
        </div>
        <div class="meta">
          <span class="verdict">{{ verdict }}</span>
          <span class="sub">{{ result.counts.correct }} / {{ total }} correct</span>
        </div>
      </div>

      <div class="bar" role="img" :aria-label="`${result.accuracy}% accuracy`">
        <div v-for="s in segments" :key="s.key" class="seg" :class="s.key" :style="{ width: s.width + '%' }" />
      </div>

      <div class="counts">
        <div v-for="c in CATEGORIES" :key="c.key" class="count" :class="c.key">
          <span class="l"><i />{{ c.label }}</span>
          <span class="n">{{ result.counts[c.key] }}</span>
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
/* light editorial score card */
.card {
  --ink: #0f1720;
  --ink-dim: #55606e;
  --track: #dde2e8;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 14px;
  background: #f2f4f6;
  color: var(--ink);
}
.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.headline {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.eyebrow {
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: var(--ink-dim);
}
.pct {
  display: flex;
  align-items: flex-start;
  gap: 3px;
  font-size: 3.6rem;
  font-weight: 700;
  line-height: 0.85;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}
.pct small {
  margin-top: 1px;
  font-size: 1.5rem;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0;
  color: var(--ink-dim);
}
.meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}
.verdict {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--ink);
  color: #f2f4f6;
  font-size: 0.7rem;
  font-weight: 600;
  white-space: nowrap;
}
.sub {
  font-size: 0.7rem;
  color: var(--ink-dim);
  font-variant-numeric: tabular-nums;
}
.bar {
  display: flex;
  gap: 2px;
  height: 10px;
  border-radius: 5px;
  overflow: hidden;
  background: var(--track);
}
.seg.correct { background: #15803d; }
.seg.incorrect { background: #b91c1c; }
.seg.missing { background: #1d4ed8; }
.seg.extra { background: #a21caf; }

.counts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.count {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.n {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.l {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.7rem;
  font-weight: 500;
  color: var(--ink-dim);
}
.l i {
  width: 6px;
  height: 6px;
  border-radius: 2px;
}
.correct i { background: #15803d; }
.incorrect i { background: #b91c1c; }
.missing i { background: #1d4ed8; }
.extra i { background: #a21caf; }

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
    gap: 12px;
    padding: 12px 14px;
  }
  .pct {
    font-size: 2.6rem;
  }
  .pct small {
    font-size: 1.1rem;
  }
}
</style>
