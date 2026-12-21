<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { onKeyStroke, useEventListener, useMediaQuery } from '@vueuse/core'
import { prefs } from '../composables/usePrefs.js'
import { sheetOpen } from '../composables/useSheet.js'

// a short tour on the first visit: each step lights up a real part of the page. the flag lives in the saved prefs
const open = ref(!prefs.value.introSeen)
const step = ref(0)

const isPhone = useMediaQuery('(max-width: 760px), (max-aspect-ratio: 4/5)')

const ALL = [
  {
    title: 'Train your chess eye',
    body: 'Two ways to train: Memory, where you rebuild positions, and Coordinates, where you name squares fast. A 30 second tour shows where everything is.',
  },
  {
    target: '.board-box',
    square: true,
    title: 'The board',
    body: 'Memory shows a position for a few seconds, then hides it. You rebuild it from memory.',
  },
  {
    target: '.head',
    drawer: true, // a bottom sheet on phones, so it is opened for this step
    title: 'Modes and settings',
    body: 'The tabs, the level and the study time live here, right above the start button.',
  },
  {
    target: '.actions .menu-btn',
    phoneOnly: true,
    title: 'Open it here',
    body: 'Tap this button any time. Tap outside, or press Esc, to close the drawer again.',
  },
  {
    target: '.actions .btn.primary',
    title: 'Start a round',
    body: 'Press Reveal, or hit Space on a keyboard. The position shows, then hides, and you place the pieces.',
  },
  {
    title: 'Your challenge',
    body: 'Can you rebuild a level 1 position, 4 to 5 pieces, with every piece right on the first try?',
    last: true,
  },
]

const STEPS = ALL.filter((s) => !s.phoneOnly || isPhone.value)
const current = computed(() => STEPS[step.value])
const first = computed(() => step.value === 0)
const last = computed(() => step.value === STEPS.length - 1)

const rect = ref(null) // the lit-up part of the page, or null for a centered card
const cardEl = ref(null)
const cardPos = ref({ top: 0, left: 0 })
const shown = ref(false) // the card stays invisible until it has its first position, so it never slides in from the corner
const GAP = 14
const PAD = 6

async function place() {
  await nextTick()
  const s0 = current.value
  const el = s0.target ? document.querySelector(s0.target) : null
  const r = el?.getBoundingClientRect()
  rect.value = r && r.width ? { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 } : null
  await nextTick()
  const card = cardEl.value
  if (!card) return
  const vw = window.innerWidth
  const vh = window.innerHeight
  const cw = card.offsetWidth
  const ch = card.offsetHeight
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  if (!rect.value) {
    cardPos.value = { top: (vh - ch) / 2, left: (vw - cw) / 2 }
    reveal()
    return
  }
  // the card always sits just above the Level and Reveal row (above the drawer while that is open), so it never covers the page
  const anchor = document.querySelector(s0.drawer && isPhone.value ? '.head' : '.actions')?.getBoundingClientRect()
  if (!anchor) {
    cardPos.value = { top: vh - ch - 12, left: (vw - cw) / 2 }
  } else {
    cardPos.value = {
      top: Math.max(12, anchor.top - GAP - ch),
      left: clamp(anchor.left + anchor.width / 2 - cw / 2, 12, vw - cw - 12),
    }
  }
  reveal()
}
function reveal() {
  if (!shown.value) requestAnimationFrame(() => requestAnimationFrame(() => (shown.value = true)))
}

watch(
  step,
  async (s) => {
    if (!open.value) return
    const wantDrawer = !!STEPS[s].drawer && isPhone.value
    if (sheetOpen.value !== wantDrawer) {
      sheetOpen.value = wantDrawer
      await new Promise((r) => setTimeout(r, 350)) // let the drawer finish moving
    }
    place()
  },
  { immediate: true },
)

useEventListener(window, 'resize', () => open.value && place())

function next() {
  if (last.value) return close()
  step.value++
}
function back() {
  if (!first.value) step.value--
}
function close() {
  sheetOpen.value = false
  prefs.value.introSeen = true
  open.value = false
}
onKeyStroke('Escape', (e) => open.value && (e.stopPropagation(), close()), { capture: true })
onKeyStroke('ArrowRight', () => open.value && next())
onKeyStroke('ArrowLeft', () => open.value && back())
onBeforeUnmount(() => open.value && (sheetOpen.value = false))
</script>

<template>
  <Transition name="intro">
    <div v-if="open" class="tour" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      <div v-if="rect" class="spot" :style="{ borderRadius: current.square ? '0' : undefined,  top: rect.top + 'px', left: rect.left + 'px', width: rect.width + 'px', height: rect.height + 'px' }" />
      <div v-else class="dim" />
      <div ref="cardEl" class="card" :class="{ shown }" :style="{ top: cardPos.top + 'px', left: cardPos.left + 'px' }">
        <p class="count">{{ step + 1 }} / {{ STEPS.length }}</p>
        <h2 id="intro-title">{{ current.title }}</h2>
        <p class="body">{{ current.body }}</p>
        <div class="dots" aria-hidden="true">
          <span v-for="(_, i) in STEPS" :key="i" :class="{ on: i === step }" />
        </div>
        <div class="foot">
          <button v-if="first" class="skip" @click="close">Skip</button>
          <button v-else class="skip" @click="back">Back</button>
          <button class="btn primary" @click="next">{{ last ? 'Let me try' : first ? 'Show me' : 'Next' }}</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.tour {
  position: fixed;
  inset: 0;
  z-index: 200;
}
.dim {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 0.65);
}
/* the cut-out: a huge shadow darkens everything except this box, and the border and glow mark it */
.spot {
  position: absolute;
  border-radius: 14px;
  border: 2px solid var(--accent);
  box-shadow:
    0 0 0 9999px rgb(0 0 0 / 0.65),
    0 0 0 5px rgb(255 255 255 / 0.1),
    0 0 28px 2px rgb(255 255 255 / 0.18);
  transition:
    top 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    left 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  animation: ring 1.8s ease-in-out infinite;
}
@keyframes ring {
  50% {
    border-color: rgb(255 255 255 / 0.35);
  }
}
.card {
  position: absolute;
  width: min(340px, calc(100vw - 24px));
  padding: 18px 18px 16px;
  border-radius: 16px;
  background: var(--surface-1);
  border: 1px solid var(--surface-4);
  box-shadow: 0 24px 60px -12px rgb(0 0 0 / 0.7);
  opacity: 0;
}
.card.shown {
  opacity: 1;
  transition:
    top 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    left 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s;
}
.count {
  margin: 0 0 4px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-dim);
}
h2 {
  margin: 0 0 6px;
  font-size: 1.15rem;
}
.body {
  margin: 0 0 14px;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--text-dim);
}
.dots {
  display: flex;
  gap: 5px;
  margin-bottom: 14px;
}
.dots span {
  width: 6px;
  height: 6px;
  border-radius: 99px;
  background: var(--surface-4);
  transition: width 0.2s, background 0.2s;
}
.dots span.on {
  width: 18px;
  background: var(--accent);
}
.foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.skip {
  padding: 8px 4px;
  color: var(--text-dim);
}
.skip:hover {
  color: var(--text);
}
.foot .btn {
  min-width: 7rem;
}
.intro-enter-active,
.intro-leave-active {
  transition: opacity 0.2s;
}
.intro-enter-from,
.intro-leave-to {
  opacity: 0;
}
</style>
