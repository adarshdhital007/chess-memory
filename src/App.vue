<script setup>
import { RotateCcw } from '@lucide/vue'
import { ref, computed, provide } from 'vue'
import { getLevel } from './data/levels.js'
import { prefs } from './composables/usePrefs.js'
import { sheetOpen } from './composables/useSheet.js'
import { generatePosition } from './lib/positions.js'
import { randomSeed } from './lib/rng.js'
import TrainingSession from './components/TrainingSession.vue'
import CustomSetup from './components/CustomSetup.vue'
import CoordinateTrainer from './components/CoordinateTrainer.vue'
import PlayEngine from './components/PlayEngine.vue'
import LevelPicker from './components/LevelPicker.vue'
import SideToggle from './components/SideToggle.vue'
import AppHeader from './components/AppHeader.vue'
import StudyTimePicker from './components/StudyTimePicker.vue'
import IntroDialog from './components/IntroDialog.vue'

const CUSTOM_DEFAULT_SECONDS = 30
// Play against Stockfish is not part of the site: it only exists at /chess
const chess = window.location.pathname.replace(/\/+$/, '') === '/chess'
provide('chess', chess)
const VALID_MODES = ['1', '2', '3', '4', '5', '6', 'custom', 'coords', ...(chess ? ['play'] : [])]
if (chess) prefs.value.mode = 'play'
else if (!VALID_MODES.includes(prefs.value.mode)) prefs.value.mode = '1'

const round = ref(null)
const roundId = ref(0) // bumping remounts the session
const editing = ref(false)
const phase = ref('ready')

const level = computed(() => getLevel(prefs.value.mode))

const mode = computed({
  get: () => prefs.value.mode,
  set: (id) => {
    prefs.value.mode = id
    sheetOpen.value = false
    newRound()
  },
})

const studySeconds = computed({
  get: () => prefs.value.study[mode.value] ?? level.value?.studySeconds ?? CUSTOM_DEFAULT_SECONDS,
  set: (v) => (prefs.value.study[mode.value] = v),
})

const caption = computed(() => {
  if (level.value) return `${level.value.pieces[0]}–${level.value.pieces[1]} pieces`
  if (mode.value === 'coords') return 'Play as'
  if (mode.value === 'play') return 'Stockfish · random side'
  return editing.value ? 'Set up a position' : 'Custom position'
})

const fmtTime = (t) => (t < 60 || t % 60 ? `${t}s` : `${t / 60}m`)
provide(
  'menuLabel',
  computed(() => {
    if (mode.value === 'coords') return { kind: 'coords', text: prefs.value.coordsColor[0].toUpperCase() + prefs.value.coordsColor.slice(1) }
    if (mode.value === 'play') return { kind: 'coords', text: `Stockfish · ${prefs.value.playElo === 'max' ? 'max' : prefs.value.playElo}` }
    const name = level.value ? `Level ${mode.value}` : 'Custom'
    return { kind: 'memory', text: `${name} · ${fmtTime(studySeconds.value)}` }
  }),
)

function newRound() {
  editing.value = false
  phase.value = 'ready'
  if (level.value) round.value = generatePosition(level.value, randomSeed())
  else if (mode.value === 'coords' || mode.value === 'play') round.value = null
  else {
    round.value = null
    editing.value = true
  }
  roundId.value++
}

const autostart = ref(false) // redo skips the reveal button

function again(auto = false) {
  autostart.value = auto === true
  phase.value = 'ready'
  roundId.value++
}

function startCustom(fen) {
  prefs.value.customFen = fen
  round.value = { fen, label: null }
  editing.value = false
  again()
}

const playing = computed(() => phase.value === 'study' || phase.value === 'recall')

newRound()
</script>

<template>
  <IntroDialog />
  <CoordinateTrainer v-if="mode === 'coords'" :key="roundId">
    <template #header>
      <AppHeader v-model="mode" :caption="caption"><template #control><SideToggle v-model="prefs.coordsColor" /></template></AppHeader>
    </template>
  </CoordinateTrainer>

  <PlayEngine v-else-if="mode === 'play'" :key="roundId">
    <template #header>
      <AppHeader v-model="mode" :caption="caption"><template #control><LevelPicker v-model="prefs.playElo" /></template></AppHeader>
    </template>
  </PlayEngine>

  <CustomSetup v-else-if="editing" :initial="prefs.customFen" @start="startCustom">
    <template #header>
      <AppHeader v-model="mode" :caption="caption"><template #control><StudyTimePicker v-model="studySeconds" /></template></AppHeader>
    </template>
  </CustomSetup>

  <TrainingSession
    v-else-if="round"
    :key="roundId"
    :fen="round.fen"
    :study-seconds="studySeconds"
    :autostart="autostart"
    @phase="(p) => (phase = p)"
    @abort="again()"
    @redo="again(true)"
  >
    <template #header>
      <AppHeader v-model="mode" :caption="caption" :lock="playing">
        <template #control><StudyTimePicker v-model="studySeconds" :disabled="playing" /></template>
      </AppHeader>
    </template>

    <template #result-actions>
      <button v-if="mode === 'custom'" class="btn" @click="editing = true">Edit</button>
      <button v-if="level" class="btn" @click="again(true)"><RotateCcw /> Retry</button>
      <button v-if="level" class="btn primary" @click="newRound">Next position</button>
      <button v-else class="btn primary" @click="again(true)"><RotateCcw /> Try again</button>
    </template>
  </TrainingSession>
</template>
