<script setup>
defineProps({ result: { type: Object, required: true } })
const view = defineModel('view', { type: String, default: 'mine' })

const CATEGORIES = [
  { key: 'correct', label: 'Correct' },
  { key: 'incorrect', label: 'Wrong' },
  { key: 'missing', label: 'Missing' },
  { key: 'extra', label: 'Extra' },
]
</script>

<template>
  <div class="summary">
    <div class="score">
      <div class="ring" :class="{ perfect: result.perfect }" :style="{ '--p': result.accuracy }">
        <span class="pct">{{ result.accuracy }}<small>%</small></span>
      </div>
      <div class="counts">
        <div v-for="c in CATEGORIES" :key="c.key" class="count" :class="c.key">
          <span class="n">{{ result.counts[c.key] }}</span>
          <span class="l"><i />{{ c.label }}</span>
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
.score {
  display: flex;
  align-items: center;
  gap: 14px;
}
.ring {
  --p: 0;
  flex: none;
  width: 78px;
  height: 78px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background:
    radial-gradient(closest-side, var(--bg) 80%, transparent 81% 100%),
    conic-gradient(var(--accent) calc(var(--p) * 1%), var(--surface-3) 0);
}
.ring.perfect {
  background:
    radial-gradient(closest-side, var(--bg) 80%, transparent 81% 100%),
    conic-gradient(var(--good) 100%, var(--surface-3) 0);
}
.pct {
  font-size: 1.35rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.pct small {
  font-size: 0.7rem;
  color: var(--text-dim);
}
.counts {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px 12px;
}
.count {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.n {
  font-size: 1.15rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  min-width: 1.4ch;
}
.l {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  color: var(--text-dim);
}
.l i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}
.correct i { background: var(--good); }
.incorrect i { background: var(--bad); }
.missing i { background: var(--missing); }
.extra i { background: var(--extra); }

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
  .ring {
    width: 54px;
    height: 54px;
  }
  .pct {
    font-size: 1rem;
  }
  .counts {
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
  }
  .count {
    flex-direction: column;
    align-items: center;
    gap: 0;
  }
  .l {
    font-size: 0.66rem;
  }

}
</style>
