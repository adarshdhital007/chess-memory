<script setup>
import { useMediaQuery } from '@vueuse/core'
import PieceIcon from './PieceIcon.vue'
import PieceTable from './PieceTable.vue'

const props = defineProps({
  tool: { type: String, default: '' },
  items: { type: Array, default: () => [] }, // what is on the board: [{ key, piece }]
})
const emit = defineEmits(['pick', 'drag'])
const isPhone = useMediaQuery('(max-width: 760px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5)')

const ROLES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn']
const COLORS = ['white', 'black']

function press({ color, role }, e) {
  e.preventDefault()
  const id = `${color}-${role}`
  emit('pick', props.tool === id ? 'move' : id)
  emit('drag', { color, role }, e)
}
</script>

<template>
  <PieceTable v-if="!isPhone" :items="items" spare :tool="tool" @press="press" />
  <div v-else class="host">
    <div class="pieces">
      <template v-for="color in COLORS" :key="color">
        <button v-for="role in ROLES" :key="role" :aria-label="`${color} ${role}`" @mousedown="press({ color, role }, $event)" @touchstart="press({ color, role }, $event)">
          <span :class="{ picked: tool === `${color}-${role}` }"><PieceIcon :piece="{ color, role }" /></span>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.host {
  --cols: 3;
  --rows: 4;
  flex: 1 1 0;
  min-height: 0;
  container-type: size;
}
.pieces {
  --piece: min(4.6rem, 100cqw / var(--cols) * 0.86, 100cqh / var(--rows) * 0.88);
  height: 100%;
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
  user-select: none;
  -webkit-user-select: none;
}
/* a low strip under the board: 6 x 2 */
@container (min-aspect-ratio: 3/2) {
  .pieces {
    --cols: 6;
    --rows: 2;
  }
}
button {
  display: grid;
  place-items: center;
  min-height: 0;
  padding: 0;
  touch-action: none;
  -webkit-touch-callout: none;
}
button span {
  pointer-events: none;
}
</style>
