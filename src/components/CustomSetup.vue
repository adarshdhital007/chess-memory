<script setup>
import { ref, computed, watch } from 'vue'
import PracticeLayout from './PracticeLayout.vue'
import BoardEditor from './BoardEditor.vue'
import { LEVELS } from '../data/levels.js'
import { generatePosition } from '../lib/positions.js'
import { randomSeed } from '../lib/rng.js'
import { boardFen, validateBoardFen, countPieces } from '../lib/fen.js'

const props = defineProps({ initial: { type: String, required: true } })
const emit = defineEmits(['start'])

const fen = ref(props.initial)
const editor = ref(null)
const fenInput = ref(props.initial)
const fenError = ref(null)
const pieceCount = computed(() => countPieces(fen.value))

watch(fen, (f) => {
  fenError.value = null
  fenInput.value = f
})

function applyFen() {
  fenError.value = validateBoardFen(fenInput.value)
  if (!fenError.value) fen.value = boardFen(fenInput.value)
}

let shuffleLevel = 2
function shuffle() {
  shuffleLevel = (shuffleLevel + 1) % LEVELS.length
  fen.value = generatePosition(LEVELS[shuffleLevel], randomSeed()).fen
}
</script>

<template>
  <PracticeLayout :fill-min="124">
    <template #header><slot name="header" /></template>
    <template #board>
      <BoardEditor ref="editor" v-model="fen" palette-target="#setup-palette" />
    </template>

    <div class="fen-row">
      <input v-model="fenInput" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Paste a FEN" aria-label="FEN" :class="{ invalid: fenError }" :title="fenError || ''" @keydown.enter="applyFen" @blur="applyFen" />
      <button class="btn" @click="shuffle">Random</button>
      <button class="btn" title="Remove every piece from the board" @click="editor.clear()">Clear</button>
    </div>
    <small v-if="fenError" class="error">{{ fenError }}</small>

    <template #fill><div id="setup-palette" class="palette-slot" /></template>

    <template #actions>
      <button class="btn primary" :disabled="pieceCount === 0" @click="emit('start', fen)">Memorize {{ pieceCount }} {{ pieceCount === 1 ? 'piece' : 'pieces' }}</button>
    </template>
  </PracticeLayout>
</template>

<style scoped>
.palette-slot {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
}
.fen-row {
  display: flex;
  gap: 6px;
}
.fen-row input {
  flex: 1;
  min-width: 0;
  height: 2.4rem;
  padding: 0 1.1rem;
  border-radius: 99px;
  border: 1px solid var(--line);
  background: none;
  font-family: var(--font-mono);
  font-stretch: 75%;
  font-size: 16px; /* 16px+ stops ios zooming on focus */
}
.fen-row input:focus {
  border-color: var(--signal);
  outline: none;
}
.fen-row input.invalid {
  border-color: var(--bad);
}
.error {
  color: var(--bad);
}
</style>
