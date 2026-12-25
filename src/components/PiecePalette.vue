<script setup>
const props = defineProps({
  tool: { type: String, default: '' },
  big: { type: Boolean, default: false },
  redo: { type: Boolean, default: false },
})
const emit = defineEmits(['pick', 'drag', 'redo', 'clear'])

const ROLES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn']
const COLORS = ['white', 'black']

function press(color, role, e) {
  const id = `${color}-${role}`
  emit('pick', props.tool === id ? 'move' : id)
  emit('drag', { color, role }, e)
}
</script>

<template>
  <div class="host" :class="{ big }">
  <div class="palette">
    <div class="pieces">
      <template v-for="color in COLORS" :key="color">
        <button
          v-for="role in ROLES"
          :key="role"
          class="spare cg-wrap"
          :class="[color === 'white' ? 'on-dark' : 'on-light', { active: tool === `${color}-${role}` }]"
          :aria-label="`${color} ${role}`"
          :title="`${color} ${role}: tap squares to place, or drag onto the board`"
          @mousedown.prevent="press(color, role, $event)"
          @touchstart.prevent="press(color, role, $event)"
        >
          <piece :class="[role, color]" />
        </button>
      </template>
    </div>
    <div class="actions">
      <button v-if="redo" class="act" title="Start this same position again" @click="emit('redo')">Redo</button>
      <button class="act" title="Remove every piece from the board" @click="emit('clear')">Clear</button>
    </div>

  </div>
  </div>
</template>

<style scoped>
.palette {
  display: flex;
  flex-direction: column;
  gap: 8px;
  user-select: none;
  -webkit-user-select: none;
}
.pieces {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}
/* a square of the board: white pieces on dark ones and black pieces on light ones, so all of them stand out */
.spare {
  position: relative;
  aspect-ratio: 1;
  padding: 7%;
  border-radius: 8px;
  cursor: grab;
  touch-action: none;
  -webkit-touch-callout: none;
  transition:
    transform 0.15s var(--settle),
    box-shadow 0.15s;
}
.spare:active {
  transform: scale(0.95);
}
/* the one in hand */
.spare.active {
  box-shadow:
    0 0 0 3px var(--bg),
    0 0 0 5px var(--signal);
  z-index: 1;
}
@media (hover: hover) {
  .pieces .spare:not(.active):hover {
    transform: translateY(-2px);
  }
}
.spare piece {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  background-size: cover;
  pointer-events: none;
}
.host.big {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  container-type: size;
}
.big .palette {
  --gap: 6px;
  --cols: 3;
  --rows: 4;
  flex: 1;
  /* room for the ring of the one in hand */
  padding: 5px;
}
/* wide strip under the board: 6 x 2 */
@container (min-aspect-ratio: 3/2) {
  .big .palette {
    --cols: 6;
    --rows: 2;
  }
}
/* tall column in the desktop panel: 2 x 6 */
@container (max-aspect-ratio: 1/2) {
  .big .palette {
    --cols: 2;
    --rows: 6;
  }
}
/* too little room to be useful: hide */
@container (max-height: 100px) {
  .big .palette {
    display: none;
  }
}
.big .pieces {
  flex: 1;
  min-height: 0;
  max-height: 30rem;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
  gap: var(--gap);
}
.big .spare {
  aspect-ratio: auto;
  min-height: 0;
  padding: 6%;
}
.big .spare piece {
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
}
.actions {
  display: flex;
  gap: 8px;
}
.act {
  flex: 1;
  height: 40px;
  border-radius: 99px;
  color: var(--text-soft);
  font-weight: 500;
  font-size: 0.94rem;
  transition:
    background 0.15s,
    color 0.15s;
}
.act:hover,
.act:focus-visible {
  background: var(--surface-2);
  color: var(--text);
}
</style>
