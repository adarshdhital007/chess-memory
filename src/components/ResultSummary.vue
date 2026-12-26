<script setup>
import { computed } from 'vue'

const props = defineProps({ result: { type: Object, required: true } })
const view = defineModel('view', { type: String, default: 'mine' })

const total = computed(() => props.result.squares.length)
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
const VIEWS = [
  { id: 'mine', text: 'Yours' },
  { id: 'original', text: 'Original' },
]
</script>

<template>
  <div class="summary">
    <strong class="score wide">{{ result.accuracy }}<small>%</small></strong>
    <div class="toggle" role="tablist" aria-label="Board shown">
      <button v-for="v in VIEWS" :key="v.id" role="tab" class="choice" :aria-selected="view === v.id" :class="{ picked: view === v.id }" @click="view = v.id">{{ v.text }}</button>
    </div>
    <div class="words">
      <h3 class="wide">{{ verdict }}</h3>
      <p>{{ summary }}</p>
    </div>
  </div>
</template>

<style scoped>
.summary {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}
.score {
  font-size: 4.6rem;
  font-weight: 600;
  line-height: 0.8;
  letter-spacing: -0.045em;
  font-variant-numeric: tabular-nums;
  color: var(--signal);
}
.score small {
  margin-left: 0.04em;
  font-size: 0.5em;
  letter-spacing: 0;
}
.toggle {
  display: flex;
  gap: 1.1rem;
}
.words {
  flex-basis: 100%;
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

@media (max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5) {
  .summary {
    gap: 12px 16px;
  }
  .score {
    font-size: min(3.6rem, 15.5vw);
  }
  h3 {
    font-size: 1.15rem;
  }
  p {
    font-size: 0.94rem;
  }
}
</style>
