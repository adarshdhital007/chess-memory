<script setup>
import { computed } from 'vue'

const props = defineProps({ result: { type: Object, required: true } })
const view = defineModel('view', { type: String, default: 'mine' })

const total = computed(() => props.result.squares.length)
// one tick for each piece: the right ones first
const ticks = computed(() => Array.from({ length: total.value }, (_, i) => i < props.result.counts.correct))
const summary = computed(() => {
  const { correct, incorrect, missing, extra } = props.result.counts
  // no-break spaces, so that a number stays with its word when the line wraps
  const slips = [missing && `${missing}\u00a0forgotten`, incorrect && `${incorrect}\u00a0mixed\u00a0up`, extra && `${extra}\u00a0too\u00a0many`].filter(Boolean)
  return `${correct} of ${total.value} right${slips.length ? `, ${slips.join(', ')}` : ''}.`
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
    <div class="score">
      <strong class="wide">{{ result.accuracy }}<small>%</small></strong>
      <div>
        <h3 class="wide">{{ verdict }}</h3>
        <p>{{ summary }}</p>
      </div>
    </div>
    <div class="ticks" aria-hidden="true"><i v-for="(isRight, i) in ticks" :key="i" :class="{ slip: !isRight }" /></div>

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
  gap: 16px;
}
.score {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.score strong {
  font-size: 5rem;
  font-weight: 600;
  line-height: 0.85;
  letter-spacing: -0.045em;
  font-variant-numeric: tabular-nums;
  color: var(--signal);
}
.score small {
  margin-left: 0.04em;
  font-size: 0.5em;
  letter-spacing: 0;
}
h3 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
}
p {
  margin: 3px 0 0;
  font-size: 0.98rem;
  line-height: 1.45;
  color: var(--text-soft);
  text-wrap: balance;
  font-variant-numeric: tabular-nums;
}
.ticks {
  display: flex;
  gap: 3px;
}
.ticks i {
  flex: 1;
  height: 10px;
  border-radius: 2px;
  background: var(--signal);
}
.ticks i.slip {
  background: var(--bad);
}

.toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
  padding: 3px;
  border-radius: 99px;
  background: var(--surface-2);
}
.toggle button {
  height: 2.1rem;
  border-radius: 99px;
  font-weight: 600;
  font-size: 0.94rem;
  color: var(--text-dim);
  transition: color 0.15s;
}
.toggle button:hover,
.toggle button:focus-visible {
  color: var(--text);
}
.toggle button.on {
  background: var(--surface-4);
  color: var(--text);
}

@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .summary {
    flex: none;
    gap: 12px;
  }
  .score {
    flex-direction: row;
    align-items: center;
    gap: 16px;
    padding: 4px 4px 0;
  }
  .score strong {
    font-size: 3.6rem;
  }
  h3 {
    font-size: 1.15rem;
  }
  p {
    font-size: 0.9rem;
  }
  .ticks i {
    height: 7px;
  }
}
</style>
